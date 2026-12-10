import { NextResponse } from "next/server";
import { z } from "zod";
import { ADMIN_ROLES } from "@/lib/actions/permissions";
import { requirePermission } from "@/lib/auth/guard";
import { commitUserChange } from "@/lib/auth/users";
import { getNuiteeEnvironment } from "@/lib/nuitee/environment";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const PatchSchema = z.object({
  role: z.enum(ADMIN_ROLES).optional(),
  active: z.boolean().optional(),
}).refine((value) => value.role !== undefined || value.active !== undefined);

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requirePermission("users.manage");
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: { message: auth.code === "UNAUTHENTICATED" ? "Connexion requise." : "Permission refusée." } },
      { status: auth.httpStatus },
    );
  }
  const { id } = await context.params;
  const parsed = PatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: { message: "Rôle ou statut invalide." } }, { status: 400 });
  }
  const current = await prisma.adminUser.findUnique({ where: { id }, select: { role: true, active: true } });
  if (!current) return NextResponse.json({ ok: false, error: { message: "Utilisateur introuvable." } }, { status: 404 });
  const nextRole = parsed.data.role ?? current.role;
  const nextActive = parsed.data.active ?? current.active;
  const changed = await commitUserChange({
    actorId: auth.user.id,
    targetId: id,
    nextRole,
    nextActive,
  });
  if (!changed.ok) return NextResponse.json({ ok: false, error: { message: changed.message } }, { status: changed.http });
  await prisma.auditLog.create({
    data: {
      requestId: crypto.randomUUID(),
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      actorRole: auth.user.role,
      action: "user.update",
      targetType: "USER",
      targetId: changed.user.id,
      environment: getNuiteeEnvironment().name,
      status: "SUCCESS",
      httpStatus: 200,
      before: changed.before,
      after: { role: changed.user.role, active: changed.user.active },
    },
  }).catch(() => undefined);
  return NextResponse.json({ ok: true, user: changed.user });
}
