import { z } from "zod";
import { actionResponse } from "@/lib/actions/http";
import { runAction } from "@/lib/actions/runAction";
import { assertStep1Write } from "@/lib/booking/step1";
import { loadStayDetail } from "@/lib/booking/office";
import { amendBookingGuests } from "@/lib/nuitee/hotels";

export const runtime = "nodejs";

const BodySchema = z.object({
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(120),
  phone: z.string().trim().max(30).optional(),
  confirmText: z.string().optional(),
});

export async function POST(req: Request, ctx: { params: Promise<{ bookingId: string }> }) {
  const { bookingId } = await ctx.params;
  const body = await req.json().catch(() => ({}));
  const result = await runAction({
    action: "stay.amend",
    targetType: "STAY",
    targetId: bookingId,
    permission: "booking.amend",
    input: body,
    confirmText: typeof body?.confirmText === "string" ? body.confirmText : undefined,
    opsReference: bookingId,
    parse: (input) => {
      const parsed = BodySchema.safeParse(input);
      if (!parsed.success) throw new Error("Nom, prénom ou e-mail invalide.");
      return parsed.data;
    },
    loadBefore: () => loadStayDetail(bookingId),
    execute: (actionCtx, input) => {
      assertStep1Write(actionCtx);
      const holder: Record<string, string> = {
        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email,
      };
      if (input.phone) holder.phone = input.phone;
      return amendBookingGuests(bookingId, { holder }, { environment: "sandbox", host: "book" });
    },
  });
  return actionResponse(result);
}
