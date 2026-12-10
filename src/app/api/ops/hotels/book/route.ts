import { z } from "zod";
import { actionResponse } from "@/lib/actions/http";
import { runAction } from "@/lib/actions/runAction";
import { assertStep1Write, isSimulatedNuiteeBody } from "@/lib/booking/step1";
import { bookHotel, opsTags } from "@/lib/liteapi";

export const runtime = "nodejs";

const BodySchema = z.object({
  agentId: z.string().min(1).max(80),
  agentEmail: z.string().email().optional(),
  prebookId: z.string().min(1),
  transactionId: z.string().min(1),
  clientReference: z.string().min(1),
  holder: z.object({
    firstName: z.string().min(1),
    lastName: z.string().min(1),
    email: z.string().email(),
    phone: z.string().min(1),
  }),
  guests: z.array(z.object({
    occupancyNumber: z.number().int().min(1),
    firstName: z.string().min(1),
    lastName: z.string().min(1),
    email: z.string().email(),
  })).min(1),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const prebookId = body && typeof body === "object" && typeof body.prebookId === "string" ? body.prebookId : "invalid";
  const result = await runAction({
    action: "hotel.book",
    targetType: "STAY",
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
        clientReference: input.clientReference,
        holder: input.holder,
        guests: input.guests,
        payment: { method: "TRANSACTION_ID" as const, transactionId: input.transactionId },
        customTags: opsTags(input.agentId, input.agentEmail),
      };
      const booked = await bookHotel(payload);
      if (!booked.ok || !isSimulatedNuiteeBody(booked.data)) {
        throw new Error("Aucune confirmation fournisseur. La réservation n'est pas enregistrée.");
      }
      return { simulated: true, status: "SIMULATED" as const, bookingId: null };
    },
  });
  return actionResponse(result);
}
