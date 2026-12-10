import { z } from "zod";
import { actionResponse } from "@/lib/actions/http";
import { runAction } from "@/lib/actions/runAction";
import { assertStep1Write } from "@/lib/booking/step1";
import { loadLoyalty } from "@/lib/booking/office-tools";
import { nuiteeFetch } from "@/lib/nuitee/client";

export const runtime = "nodejs";

const BodySchema = z.object({
  status: z.enum(["enabled", "disabled"]),
  cashbackRate: z.number().min(0).max(1),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const result = await runAction({
    action: "loyalty.update",
    targetType: "LOYALTY",
    targetId: "program",
    permission: "loyalty.write",
    input: body,
    parse: (input) => {
      const parsed = BodySchema.safeParse(input);
      if (!parsed.success) throw new Error("Statut ou taux invalide.");
      return parsed.data;
    },
    loadBefore: () => loadLoyalty(),
    execute: (ctx, input) => {
      assertStep1Write(ctx);
      return nuiteeFetch(
        "/loyalties",
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: input.status, cashbackRate: input.cashbackRate }),
        },
        { environment: "sandbox" },
      );
    },
  });
  return actionResponse(result);
}
