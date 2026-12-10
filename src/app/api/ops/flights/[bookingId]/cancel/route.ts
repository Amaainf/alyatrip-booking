import { z } from "zod";
import { actionResponse } from "@/lib/actions/http";
import { runAction } from "@/lib/actions/runAction";
import { assertStep1Write } from "@/lib/booking/step1";
import { loadFlight, loadFlightQuote } from "@/lib/booking/office";
import { cancelFlightBooking } from "@/lib/nuitee/flights";

export const runtime = "nodejs";

const BodySchema = z.object({
  confirm: z.literal("yes"),
  confirmText: z.string().optional(),
});

export async function POST(req: Request, ctx: { params: Promise<{ bookingId: string }> }) {
  const { bookingId } = await ctx.params;
  const body = await req.json().catch(() => ({}));
  const result = await runAction({
    action: "flight.cancel",
    targetType: "FLIGHT",
    targetId: bookingId,
    permission: "booking.cancel",
    input: body,
    confirmText: typeof body?.confirmText === "string" ? body.confirmText : undefined,
    opsReference: bookingId,
    parse: (input) => {
      const parsed = BodySchema.safeParse(input);
      if (!parsed.success) throw new Error("La case de confirmation est obligatoire.");
      return parsed.data;
    },
    loadBefore: async () => ({
      flight: await loadFlight(bookingId),
      quote: await loadFlightQuote(bookingId),
    }),
    execute: (ctx) => {
      assertStep1Write(ctx);
      return cancelFlightBooking(bookingId, {}, { environment: "sandbox" });
    },
  });
  return actionResponse(result);
}
