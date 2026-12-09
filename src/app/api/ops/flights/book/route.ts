import { NextResponse } from "next/server";
import { z } from "zod";
import { bookFlight, opsTags } from "@/lib/liteapi";
import { readIds, recordBook } from "@/lib/ops/store";

export const runtime = "nodejs";

const BodySchema = z.object({
  agentId: z.string().min(1).max(80),
  agentEmail: z.string().email().optional(),
  prebookId: z.string().min(1),
  transactionId: z.string().min(1),
});

export async function POST(req: Request) {
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }
  const body = parsed.data;
  const payload = {
    prebookId: body.prebookId,
    payment: { method: "TRANSACTION_ID" as const, transactionId: body.transactionId },
    customTags: opsTags(body.agentId, body.agentEmail),
  };
  const result = await bookFlight(payload);
  const ids = result.ok ? readIds(result.data) : { bookingId: "" };
  try {
    await recordBook({
      prebookId: body.prebookId,
      transactionId: body.transactionId,
      step: "FLIGHT_BOOK",
      request: payload,
      response: result.ok ? result.data : result.errorBody,
      httpStatus: result.status,
      ok: result.ok && Boolean(ids.bookingId),
      bookingId: ids.bookingId,
    });
  } catch {
    // The supplier result is still returned.
  }
  if (!result.ok) {
    return NextResponse.json({ error: "book_failed", errorBody: result.errorBody }, { status: result.status });
  }
  return NextResponse.json({ bookingId: ids.bookingId || null, status: "BOOKED" });
}
