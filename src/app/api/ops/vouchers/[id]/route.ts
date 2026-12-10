import { NextResponse } from "next/server";
import { actionResponse, unwrapLite } from "@/lib/actions/http";
import { runAction } from "@/lib/actions/runAction";
import { requirePermission } from "@/lib/auth/guard";
import { assertStep1Write } from "@/lib/booking/step1";
import { getVoucher, updateVoucher } from "@/lib/liteapi";

export const runtime = "nodejs";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requirePermission("office.read");
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: { message: auth.code === "UNAUTHENTICATED" ? "Connexion requise." : "Permission refusée." } },
      { status: auth.httpStatus },
    );
  }
  const { id } = await ctx.params;
  const result = await getVoucher(id);
  if (!result.ok) return NextResponse.json({ errorBody: result.errorBody }, { status: result.status });
  return NextResponse.json(result.data);
}

export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = await req.json().catch(() => null);
  const result = await runAction({
    action: "voucher.update",
    targetType: "VOUCHER",
    targetId: id,
    permission: "voucher.write",
    input: body,
    parse: (input) => {
      if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Requête invalide.");
      return input as Record<string, unknown>;
    },
    loadBefore: async () => {
      const current = await getVoucher(id);
      return current.ok ? current.data : { unavailable: true };
    },
    execute: async (actionCtx, input) => {
      assertStep1Write(actionCtx);
      return unwrapLite(await updateVoucher(id, input, "sandbox"), `/vouchers/${id}`);
    },
  });
  return actionResponse(result);
}
