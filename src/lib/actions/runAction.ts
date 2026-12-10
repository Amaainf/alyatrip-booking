import { randomUUID } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import { maskSnapshot, maskText } from "@/lib/audit/mask";
import type { ActionContext, ActionResult, RunActionInput } from "@/lib/actions/types";
import { appendOpsEvent } from "@/lib/booking/record";
import { requirePermission } from "@/lib/auth/guard";
import { NuiteeApiError, isNuiteeDryRun } from "@/lib/nuitee/client";
import { getNuiteeEnvironment } from "@/lib/nuitee/environment";
import { databaseEngine, mysqlLockName, withMysqlLock } from "@/lib/db/dialect";
import { prisma } from "@/lib/prisma";

const PENDING_MS = 60_000;

class ActionLocked extends Error {
  constructor() {
    super("duplicate");
    this.name = "ActionLocked";
  }
}

function fail(
  requestId: string,
  httpStatus: number,
  code: string,
  message: string,
  auditLogId?: string,
): ActionResult<never> {
  return {
    ok: false,
    auditLogId,
    error: { httpStatus, code, message: maskText(message), requestId },
  };
}

function asJson(value: unknown): Prisma.InputJsonValue | undefined {
  if (value === undefined) return undefined;
  return maskSnapshot(value) as Prisma.InputJsonValue;
}

function normalizeError(err: unknown, requestId: string) {
  if (err instanceof NuiteeApiError) {
    const message = err.body?.description || err.body?.message || err.message;
    return {
      httpStatus: err.status,
      code: err.body?.code != null ? String(err.body.code) : `HTTP_${err.status}`,
      message: maskText(message),
      requestId: err.requestId || requestId,
    };
  }
  const message = err instanceof Error ? err.message : "Action failed";
  return { httpStatus: 500, code: "ACTION_FAILED", message: maskText(message), requestId };
}

async function recordDenied(input: {
  requestId: string;
  actorId: string | null;
  actorEmail: string | null;
  actorRole: "AGENT" | "SUPERVISOR" | "ADMIN" | null;
  action: string;
  targetType: string;
  targetId: string;
  code: string;
  message: string;
  httpStatus: number;
}) {
  try {
    const row = await prisma.auditLog.create({
      data: {
        requestId: input.requestId,
        actorId: input.actorId,
        actorEmail: input.actorEmail,
        actorRole: input.actorRole,
        action: input.action,
        targetType: input.targetType,
        targetId: input.targetId,
        environment: getNuiteeEnvironment().name,
        status: "DENIED",
        httpStatus: input.httpStatus,
        errorCode: input.code,
        errorMessage: maskText(input.message),
      },
    });
    return row.id;
  } catch {
    return undefined;
  }
}

async function openPending(input: {
  requestId: string;
  actorId: string;
  actorEmail: string;
  actorRole: "AGENT" | "SUPERVISOR" | "ADMIN";
  action: string;
  targetType: string;
  targetId: string;
  environment: "SANDBOX" | "PRODUCTION";
  before: unknown;
}) {
  const lockTarget = `${input.targetType}:${input.targetId}`;
  return prisma.$transaction(async (tx) => {
    const open = async () => {
    const existing = await tx.auditLog.findFirst({
      where: {
        action: input.action,
        targetType: input.targetType,
        targetId: input.targetId,
        status: "PENDING",
        createdAt: { gt: new Date(Date.now() - PENDING_MS) },
      },
      select: { id: true },
    });
    if (existing) throw new ActionLocked();
    return tx.auditLog.create({
      data: {
        requestId: input.requestId,
        actorId: input.actorId,
        actorEmail: input.actorEmail,
        actorRole: input.actorRole,
        action: input.action,
        targetType: input.targetType,
        targetId: input.targetId,
        environment: input.environment,
        status: "PENDING",
        before: asJson(input.before),
      },
    });
    };
    if (databaseEngine() === "mysql") {
      return withMysqlLock(tx, mysqlLockName([input.action, lockTarget]), open);
    }
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${input.action}), hashtext(${lockTarget}))`;
    return open();
  });
}

async function noteBooking(
  targetType: string,
  targetId: string,
  opsReference: string | undefined,
  status: number,
  message: string,
) {
  if (targetType !== "STAY" && targetType !== "FLIGHT") return;
  const reference = opsReference || targetId;
  try {
    await appendOpsEvent({
      at: new Date().toISOString(),
      step: "cancel",
      clientReference: reference,
      status,
      message: maskText(message),
    });
  } catch {
    // The supplier result is still returned. The file journal is best-effort.
  }
}

export async function runAction<TInput, TResult>(
  input: RunActionInput<TInput, TResult>,
): Promise<ActionResult<TResult>> {
  const requestId = randomUUID();
  try {
    const auth = await requirePermission(input.permission);
    if (!auth.ok) {
      const deniedUser = auth.code === "FORBIDDEN" ? auth.user : null;
      const auditLogId =
        deniedUser
          ? await recordDenied({
              requestId,
              actorId: deniedUser.id,
              actorEmail: deniedUser.email,
              actorRole: deniedUser.role,
              action: input.action,
              targetType: input.targetType,
              targetId: input.targetId,
              code: "FORBIDDEN",
              message: "Permission refusée.",
              httpStatus: 403,
            })
          : undefined;
      return fail(
        requestId,
        auth.httpStatus,
        auth.code,
        auth.code === "UNAUTHENTICATED" ? "Connexion requise." : "Permission refusée.",
        auditLogId,
      );
    }

    const env = getNuiteeEnvironment();
    if (env.name === "UNKNOWN" || !env.clientEnvironment) {
      const auditLogId = await recordDenied({
        requestId,
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: input.action,
        targetType: input.targetType,
        targetId: input.targetId,
        code: "ENVIRONMENT_UNKNOWN",
        message: env.reason,
        httpStatus: 409,
      });
      return fail(requestId, 409, "ENVIRONMENT_UNKNOWN", env.reason, auditLogId);
    }

    if (env.name === "PRODUCTION" && input.confirmText !== input.targetId) {
      const auditLogId = await recordDenied({
        requestId,
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: input.action,
        targetType: input.targetType,
        targetId: input.targetId,
        code: "CONFIRM_REQUIRED",
        message: "La confirmation doit être égale à l'identifiant de la cible.",
        httpStatus: 409,
      });
      return fail(
        requestId,
        409,
        "CONFIRM_REQUIRED",
        "La confirmation doit être égale à l'identifiant de la cible.",
        auditLogId,
      );
    }

    let parsed: TInput;
    try {
      parsed = input.parse(input.input);
    } catch (err) {
      return fail(requestId, 400, "INVALID_INPUT", err instanceof Error ? err.message : "Requête invalide.");
    }

    let before: unknown = null;
    try {
      before = await input.loadBefore();
    } catch (err) {
      return fail(requestId, 409, "BEFORE_UNAVAILABLE", err instanceof Error ? err.message : "État initial indisponible.");
    }

    let pendingId: string;
    try {
      const pending = await openPending({
        requestId,
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: input.action,
        targetType: input.targetType,
        targetId: input.targetId,
        environment: env.name,
        before,
      });
      pendingId = pending.id;
    } catch (err) {
      if (err instanceof ActionLocked) {
        return fail(requestId, 409, "DUPLICATE", "Une action identique est déjà en cours sur cette cible.");
      }
      return fail(requestId, 503, "AUDIT_WRITE_FAILED", "Le journal d'audit n'a pas pu être écrit. Action non exécutée.");
    }

    const dryRun = isNuiteeDryRun();
    const ctx: ActionContext = { dryRun, environment: env.clientEnvironment };
    try {
      const data = await input.execute(ctx, parsed);
      const status = dryRun ? "DRY_RUN" : "SUCCESS";
      try {
        await prisma.auditLog.update({
          where: { id: pendingId },
          data: { status, httpStatus: 200, after: asJson(data) },
        });
      } catch {
        await noteBooking(input.targetType, input.targetId, input.opsReference, 200, status);
        return fail(
          requestId,
          500,
          "AUDIT_UPDATE_FAILED",
          dryRun
            ? "La simulation a abouti mais le journal n'a pas pu être mis à jour."
            : "L'action a été envoyée mais le journal n'a pas pu être mis à jour.",
          pendingId,
        );
      }
      await noteBooking(input.targetType, input.targetId, input.opsReference, 200, status);
      return { ok: true, data, auditLogId: pendingId, status, requestId };
    } catch (err) {
      const normalized = normalizeError(err, requestId);
      try {
        await prisma.auditLog.update({
          where: { id: pendingId },
          data: {
            status: "FAILED",
            httpStatus: normalized.httpStatus,
            errorCode: normalized.code,
            errorMessage: normalized.message,
            after: asJson({ error: normalized }),
          },
        });
      } catch {
        // The failure is still returned to the caller.
      }
      await noteBooking(input.targetType, input.targetId, input.opsReference, normalized.httpStatus, normalized.message);
      return { ok: false, auditLogId: pendingId, error: normalized };
    }
  } catch (err) {
    const normalized = normalizeError(err, requestId);
    return { ok: false, error: normalized };
  }
}
