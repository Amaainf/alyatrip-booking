import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { ADMIN_ROLES } from "@/lib/actions/permissions";
import { requirePermission } from "@/lib/auth/guard";
import { hashPassword } from "@/lib/auth/password";
import { getNuiteeEnvironment } from "@/lib/nuitee/environment";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const CreateSchema = z.object({
  email: z.string().email().max(160),
  password: z.string().min(12).max(200),
  role: z.enum(ADMIN_ROLES),
});

export async function POST(req: Request) {
  const auth = await requirePermission("users.manage");
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: { message: auth.code === "UNAUTHENTICATED" ? "Connexion requise." : "Permission refusée." } },
      { status: auth.httpStatus },
    );
  }
  const body = await req.json().catch(() => null);
  const parsed = CreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: { message: "E-mail, rôle ou mot de passe invalide. 12 caractères minimum." } }, { status: 400 });
  }
  const email = parsed.data.email.trim().toLowerCase();
  const passwordHash = await hashPassword(parsed.data.password);
  const env = getNuiteeEnvironment().name;
  let pendingId = "";
  try {
    const pending = await prisma.auditLog.create({
      data: {
        requestId: crypto.randomUUID(),
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        actorRole: auth.user.role,
        action: "user.create",
        targetType: "USER",
        targetId: email,
        environment: env,
        status: "PENDING",
      },
    });
    pendingId = pending.id;
  } catch {
    return NextResponse.json({ ok: false, error: { message: "Le journal n'a pas pu être écrit. Compte non créé." } }, { status: 503 });
  }
  try {
    const created = await prisma.adminUser.create({
      data: { email, passwordHash, role: parsed.data.role, active: true },
      select: { id: true, email: true, role: true, active: true },
    });
    await prisma.auditLog.update({
      where: { id: pendingId },
      data: { status: "SUCCESS", httpStatus: 200, targetId: created.id, after: { email: created.email, role: created.role, active: true } },
    }).catch(() => undefined);
    return NextResponse.json({ ok: true, user: created });
  } catch (err) {
    const duplicate = err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
    await prisma.auditLog.update({
      where: { id: pendingId },
      data: { status: "FAILED", httpStatus: duplicate ? 409 : 500, errorCode: duplicate ? "DUPLICATE" : "USER_CREATE_FAILED" },
    }).catch(() => undefined);
    return NextResponse.json(
      { ok: false, error: { message: duplicate ? "Cet e-mail existe déjà." : "Le compte n'a pas pu être créé." } },
      { status: duplicate ? 409 : 500 },
    );
  }
}
