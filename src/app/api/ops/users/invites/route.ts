import { NextResponse } from "next/server";
import { z } from "zod";
import { ADMIN_ROLES } from "@/lib/actions/permissions";
import { requirePermission } from "@/lib/auth/guard";
import { createInvite, emailDeliveryConfigured, listInvites } from "@/lib/auth/invites";
import { getNuiteeEnvironment } from "@/lib/nuitee/environment";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const Schema = z.object({
  email: z.string().trim().email().max(160),
  role: z.enum(ADMIN_ROLES),
});

export async function GET() {
  const auth = await requirePermission("users.manage");
  if (!auth.ok) return NextResponse.json({ ok: false }, { status: auth.httpStatus });
  const rows = await listInvites();
  return NextResponse.json({
    ok: true,
    email: emailDeliveryConfigured() ? "configured" : "email_not_configured",
    invites: rows.map((row) => ({
      id: row.id,
      email: row.email,
      role: row.role,
      delivery: row.delivery,
      expiresAt: row.expiresAt,
      usedAt: row.usedAt,
      revokedAt: row.revokedAt,
    })),
  });
}

export async function POST(req: Request) {
  const auth = await requirePermission("users.manage");
  if (!auth.ok) return NextResponse.json({ ok: false, error: { message: "Permission refusée." } }, { status: auth.httpStatus });
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: { message: "Invitation invalide." } }, { status: 400 });
  const created = await createInvite(parsed.data);
  await prisma.auditLog.create({
    data: {
      requestId: crypto.randomUUID(),
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      actorRole: auth.user.role,
      action: "user.invite",
      targetType: "USER",
      targetId: created.invite.id,
      environment: getNuiteeEnvironment().name,
      status: "SUCCESS",
      httpStatus: 200,
      after: { email: created.invite.email, role: created.invite.role, delivery: created.invite.delivery },
    },
  }).catch(() => undefined);
  return NextResponse.json({
    ok: true,
    email: created.invite.delivery,
    invite: { id: created.invite.id, email: created.invite.email, role: created.invite.role, delivery: created.invite.delivery },
  });
}
