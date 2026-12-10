import { NextResponse } from "next/server";
import { z } from "zod";
import { acceptInvite, previewInvite } from "@/lib/auth/invites";
import { hashPassword } from "@/lib/auth/password";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const Schema = z.object({
  token: z.string().trim().min(32).max(200),
  password: z.string().min(12).max(200),
});

export async function POST(req: Request) {
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: { message: "Invitation invalide." } }, { status: 400 });
  const preview = await previewInvite(parsed.data.token);
  if (!preview.ok) return NextResponse.json({ ok: false, error: { message: preview.message } }, { status: 409 });
  const existing = await prisma.adminUser.findUnique({ where: { email: preview.invite.email }, select: { id: true } });
  if (existing) return NextResponse.json({ ok: false, error: { message: "Un compte existe déjà pour cette adresse." } }, { status: 409 });
  const user = await prisma.adminUser.create({
    data: {
      email: preview.invite.email,
      role: preview.invite.role,
      passwordHash: await hashPassword(parsed.data.password),
    },
    select: { id: true, email: true, role: true },
  });
  const accepted = await acceptInvite(parsed.data.token);
  if (!accepted.ok) {
    await prisma.adminUser.delete({ where: { id: user.id } }).catch(() => undefined);
    return NextResponse.json({ ok: false, error: { message: accepted.message } }, { status: 409 });
  }
  return NextResponse.json({ ok: true, user });
}
