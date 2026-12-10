import { z } from "zod";
import { actionResponse } from "@/lib/actions/http";
import { runAction } from "@/lib/actions/runAction";
import { assertStep1Write } from "@/lib/booking/step1";
import { loadStayDetail } from "@/lib/booking/office";
import { cancelBooking } from "@/lib/nuitee/hotels";

export const runtime = "nodejs";

const BodySchema = z.object({ confirmText: z.string().optional() });

export async function POST(req: Request, ctx: { params: Promise<{ bookingId: string }> }) {
  const { bookingId } = await ctx.params;
  const body = await req.json().catch(() => ({}));
  const result = await runAction({
    action: "stay.cancel",
    targetType: "STAY",
    targetId: bookingId,
    permission: "booking.cancel",
    input: body,
    confirmText: typeof body?.confirmText === "string" ? body.confirmText : undefined,
    opsReference: bookingId,
    parse: (input) => {
      const parsed = BodySchema.safeParse(input);
      if (!parsed.success) throw new Error("Requête invalide.");
      return parsed.data;
    },
    loadBefore: () => loadStayDetail(bookingId),
    execute: (ctx) => {
      assertStep1Write(ctx);
      return cancelBooking(bookingId, {}, { environment: "sandbox", host: "book" });
    },
  });
  return actionResponse(result);
}
