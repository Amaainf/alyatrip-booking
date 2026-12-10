import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth/guard";
import { revokeInvite } from "@/lib/auth/invites";

export const runtime = "nodejs";

export async function DELETE(_req: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requirePermission("users.manage");
  if (!auth.ok) return NextResponse.json({ ok: false }, { status: auth.httpStatus });
  const { id } = await context.params;
  const result = await revokeInvite(id);
  if (!result.ok) return NextResponse.json({ ok: false, error: { message: result.message } }, { status: 404 });
  return NextResponse.json({ ok: true });
}
