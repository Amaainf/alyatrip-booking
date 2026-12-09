import { NextResponse } from "next/server";
import { z } from "zod";
import { bookFlight } from "@/lib/nuitee/flights";
import { NuiteeApiError } from "@/lib/nuitee/client";
import { prisma } from "@/lib/prisma";
import { appendOpsEvent, saveBookingRecord } from "@/lib/booking/record";

export const runtime = "nodejs";

const BodySchema = z.object({
  prebookId: z.string().min(1),
  clientReference: z.string().min(8),
  transactionId: z.string().min(1),
});

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function bookingRecord(value: unknown): Record<string, unknown> {
  const root = asRecord(value) ?? {};
  let data: unknown = root.data ?? root;
  if (Array.isArray(data)) data = data[0];
  const record = asRecord(data) ?? {};
  if (Array.isArray(record.bookings)) {
    const nested = asRecord(record.bookings[0]);
    if (nested) return nested;
  }
  const wrapped = asRecord(record.booking);
  if (typeof wrapped?.bookingId === "string") return wrapped;
  return record;
}

function bookingRef(record: Record<string, unknown>): string | undefined {
  for (const key of ["bookingId", "id", "supplierBookingId"]) {
    if (typeof record[key] === "string") return record[key];
  }
  return undefined;
}

function pnrOf(record: Record<string, unknown>): string | null {
  const locs = record.airlineLocators;
  if (Array.isArray(locs)) {
    const row = asRecord(locs.find((item) => asRecord(item)?.airlinePnr) ?? locs[0]);
    if (typeof row?.airlinePnr === "string") return row.airlinePnr;
  }
  const bookings = asRecord(asRecord(record.order)?.reference)?.airlineBookings;
  if (Array.isArray(bookings)) {
    const carrier = bookings.find((item) => {
      const row = asRecord(item);
      return row?.airlineCode !== "1G" && typeof row?.airlinePnr === "string";
    });
    const row = asRecord(carrier);
    if (typeof row?.airlinePnr === "string") return row.airlinePnr;
  }
  if (typeof record.airlinePnr === "string") return record.airlinePnr;
  if (typeof record.pnr === "string") return record.pnr;
  return null;
}

/**
 * POST /api/flights/checkout/book
 * Confirms the ticket after Stripe. Payment method is TRANSACTION_ID.
 */
export async function POST(req: Request) {
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid_request", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const body = parsed.data;
  let transactionId = body.transactionId;

  try {
    const session = await prisma.prebookSession.findUnique({
      where: { clientReference: body.clientReference },
    });
    if (session?.transactionId) transactionId = session.transactionId;
  } catch {
    // Fall back to the id returned by the prebook.
  }

  try {
    const response = await bookFlight({
      prebookId: body.prebookId,
      clientReference: body.clientReference,
      payment: { method: "TRANSACTION_ID", transactionId },
    });
    const record = bookingRecord(response);
    const id = bookingRef(record);

    if (id) {
      try {
        await saveBookingRecord(id, "flight", record);
      } catch {
        // The supplier id is still returned.
      }
    }

    try {
      await prisma.prebookSession.updateMany({
        where: { clientReference: body.clientReference },
        data: { status: "CONFIRMED", bookingId: id },
      });
    } catch {
      // Confirmation still returns the supplier id.
    }

    return NextResponse.json({
      bookingId: id ?? null,
      status: typeof record.status === "string" ? record.status : "CONFIRMED",
      pnr: pnrOf(record),
    });
  } catch (error) {
    const status = error instanceof NuiteeApiError ? error.status : 500;
    const message =
      error instanceof NuiteeApiError
        ? error.body?.description || error.body?.message || error.message
        : error instanceof Error
          ? error.message
          : "Réservation impossible";
    try {
      await appendOpsEvent({
        at: new Date().toISOString(),
        step: "flight-book",
        clientReference: body.clientReference,
        status,
        code: error instanceof NuiteeApiError ? error.body?.code : undefined,
        message,
      });
    } catch {
      // The API error is still returned.
    }
    return NextResponse.json(
      {
        error: "booking_failed",
        message,
      },
      { status },
    );
  }
}
