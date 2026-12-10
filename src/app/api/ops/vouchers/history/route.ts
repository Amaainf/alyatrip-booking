import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth/guard";
import { listVoucherHistory } from "@/lib/liteapi";

export const runtime = "nodejs";

export async function GET() {
  const auth = await requirePermission("office.read");
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: { message: auth.code === "UNAUTHENTICATED" ? "Connexion requise." : "Permission refusée." } },
      { status: auth.httpStatus },
    );
  }
  const result = await listVoucherHistory();
  if (!result.ok) return NextResponse.json({ errorBody: result.errorBody }, { status: result.status });
  return NextResponse.json(result.data);
}
