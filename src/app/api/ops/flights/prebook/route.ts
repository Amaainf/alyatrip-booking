import { z } from "zod";
import { actionResponse } from "@/lib/actions/http";
import { runAction } from "@/lib/actions/runAction";
import { assertStep1Write, isSimulatedNuiteeBody } from "@/lib/booking/step1";
import { createFlightPrebook } from "@/lib/liteapi";

export const runtime = "nodejs";

const BodySchema = z.object({
  agentId: z.string().min(1).max(80),
  agentEmail: z.string().email().optional(),
  agentName: z.string().max(120).optional(),
  voucherCode: z.string().optional(),
  offerId: z.string().min(1),
  contact: z.record(z.string(), z.unknown()),
  passengers: z.array(z.record(z.string(), z.unknown())).min(1),
}).passthrough();

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const offerId = body && typeof body === "object" && typeof body.offerId === "string" ? body.offerId : "invalid";
  const result = await runAction({
    action: "flight.prebook",
    targetType: "FLIGHT",
    targetId: offerId,
    permission: "booking.create",
    input: body,
    parse: (input) => {
      const parsed = BodySchema.safeParse(input);
      if (!parsed.success) throw new Error("Requête invalide.");
      return parsed.data;
    },
    loadBefore: async () => ({ offerId }),
    execute: async (ctx, input) => {
      assertStep1Write(ctx);
      const forwarded: Record<string, unknown> = { ...input, usePaymentSdk: true };
      delete forwarded.agentId;
      delete forwarded.agentEmail;
      delete forwarded.agentName;
      const booked = await createFlightPrebook(forwarded);
      if (!booked.ok || !isSimulatedNuiteeBody(booked.data)) {
        throw new Error("Aucune pré-réservation confirmée. Aucune clé de paiement n'est renvoyée.");
      }
      return { simulated: true, status: "SIMULATED" as const };
    },
  });
  return actionResponse(result);
}
