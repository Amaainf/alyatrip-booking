import { z } from "zod";
import { actionResponse } from "@/lib/actions/http";
import { runAction } from "@/lib/actions/runAction";
import { assertStep1Write, isSimulatedNuiteeBody } from "@/lib/booking/step1";
import { bookFlight, opsTags } from "@/lib/liteapi";

export const runtime = "nodejs";

const BodySchema = z.object({
  agentId: z.string().min(1).max(80),
  agentEmail: z.string().email().optional(),
  prebookId: z.string().min(1),
  transactionId: z.string().min(1),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const prebookId = body && typeof body === "object" && typeof body.prebookId === "string" ? body.prebookId : "invalid";
  const result = await runAction({
    action: "flight.book",
    targetType: "FLIGHT",
    targetId: prebookId,
    permission: "booking.create",
    input: body,
    parse: (input) => {
      const parsed = BodySchema.safeParse(input);
      if (!parsed.success) throw new Error("Requête invalide.");
      return parsed.data;
    },
    loadBefore: async () => ({ prebookId }),
    execute: async (ctx, input) => {
      assertStep1Write(ctx);
      const payload = {
        prebookId: input.prebookId,
        payment: { method: "TRANSACTION_ID" as const, transactionId: input.transactionId },
        customTags: opsTags(input.agentId, input.agentEmail),
      };
      const booked = await bookFlight(payload);
      if (!booked.ok || !isSimulatedNuiteeBody(booked.data)) {
        throw new Error("Aucune confirmation fournisseur. Le billet n'est pas enregistré.");
      }
      return { simulated: true, status: "SIMULATED" as const, bookingId: null };
    },
  });
  return actionResponse(result);
}
