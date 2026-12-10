import { NextResponse } from "next/server";
import { z } from "zod";
import { actionResponse, unwrapLite } from "@/lib/actions/http";
import { runAction } from "@/lib/actions/runAction";
import { requirePermission } from "@/lib/auth/guard";
import { assertStep1Write, isSimulatedNuiteeBody } from "@/lib/booking/step1";
import { voucherCreateCheck, voucherPageQuery } from "@/lib/booking/vouchers";
import { createVoucher, listVouchers } from "@/lib/liteapi";

export const runtime = "nodejs";

const CreateSchema = z.object({
  voucher_code: z.string().min(1),
  discount_type: z.string().min(1),
  discount_value: z.number(),
  minimum_spend: z.number(),
  maximum_discount_amount: z.number(),
  usages_limit: z.number(),
  currency: z.string().min(1),
  validity_start: z.string().min(8),
  validity_end: z.string().min(8),
  description: z.string().optional(),
  confirmText: z.string().optional(),
});

export async function GET(req: Request) {
  const auth = await requirePermission("office.read");
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: { message: auth.code === "UNAUTHENTICATED" ? "Connexion requise." : "Permission refusée." } },
      { status: auth.httpStatus },
    );
  }
  const url = new URL(req.url);
  const requested = voucherPageQuery(Number(url.searchParams.get("page") ?? 1), Number(url.searchParams.get("limit") ?? 20));
  const result = await listVouchers(requested.page, requested.limit);
  if (!result.ok) return NextResponse.json({ errorBody: result.errorBody }, { status: result.status });
  return NextResponse.json(result.data);
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const code = typeof body?.voucher_code === "string" ? body.voucher_code : "voucher";
  const result = await runAction({
    action: "voucher.create",
    targetType: "VOUCHER",
    targetId: code,
    permission: "voucher.write",
    input: body,
    confirmText: typeof body?.confirmText === "string" ? body.confirmText : undefined,
    parse: (input) => {
      const parsed = CreateSchema.safeParse(input);
      if (!parsed.success) throw new Error("Requête invalide.");
      const checked = voucherCreateCheck(parsed.data);
      if (!checked.ok) throw new Error(checked.message);
      return checked.value;
    },
    loadBefore: async () => null,
    execute: async (ctx, input) => {
      assertStep1Write(ctx);
      const saved = unwrapLite(await createVoucher(input, "sandbox"), "/vouchers");
      if (!isSimulatedNuiteeBody(saved)) {
        throw new Error("Réponse inattendue. Le bon n'est pas considéré comme créé.");
      }
      return { simulated: true, status: "SIMULATED" as const };
    },
  });
  return actionResponse(result);
}
