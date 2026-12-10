import { z } from "zod";
import { actionResponse, unwrapLite } from "@/lib/actions/http";
import { runAction } from "@/lib/actions/runAction";
import { assertStep1Write, isSimulatedNuiteeBody } from "@/lib/booking/step1";
import { getVoucher, setVoucherStatus } from "@/lib/liteapi";

export const runtime = "nodejs";

const BodySchema = z.object({
  status: z.enum(["active", "inactive"]),
  confirmText: z.string().optional(),
});

export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = await req.json().catch(() => null);
  const result = await runAction({
    action: "voucher.status",
    targetType: "VOUCHER",
    targetId: id,
    permission: "voucher.write",
    input: body,
    confirmText: typeof body?.confirmText === "string" ? body.confirmText : undefined,
    parse: (input) => {
      const parsed = BodySchema.safeParse(input);
      if (!parsed.success) throw new Error("Requête invalide.");
      return parsed.data;
    },
    loadBefore: async () => {
      const current = await getVoucher(id);
      return current.ok ? current.data : { unavailable: true };
    },
    execute: async (ctx, input) => {
      assertStep1Write(ctx);
      const before = await getVoucher(id);
      const data = unwrapLite(await setVoucherStatus(id, input.status, "sandbox"), "/vouchers/status");
      if (!isSimulatedNuiteeBody(data)) {
        throw new Error("Réponse inattendue. Le statut n'est pas considéré comme modifié.");
      }
      return {
        simulated: true,
        status: "SIMULATED" as const,
        previousStatus: before.ok ? before.data : null,
        nextStatus: input.status,
      };
    },
  });
  return actionResponse(result);
}
