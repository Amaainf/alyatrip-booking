import { NextResponse } from "next/server";
import { z } from "zod";
import { bookFlight } from "@/lib/nuitee/flights";
import { NuiteeApiError } from "@/lib/nuitee/client";
import { maskText } from "@/lib/audit/mask";
import { isSimulatedNuiteeBody, SIMULATED_MESSAGE } from "@/lib/booking/step1";
import { prisma } from "@/lib/prisma";
import {
  authorizeCheckout,
  claimCheckout,
  clearStoredSecret,
  pricesDisagree,
  releaseCheckoutClaim,
  supplierDecision,
} from "@/lib/booking/checkout-guard";
import { appendOpsEvent, saveBookingRecord } from "@/lib/booking/record";
import { limitPublicRequest, serverCheckoutEnvironment } from "@/lib/http/public-guard";

export const runtime = "nodejs";

const BodySchema = z.object({
  prebookId: z.string().min(1),
  clientReference: z.string().regex(/^[A-Za-z0-9_-]{20,80}$/),
  checkoutToken: z.string().min(20),
  transactionId: z.string().min(1).optional(),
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
    if (typeof record[key] === "string" && record[key]) return record[key];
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
 * Confirms the ticket after Stripe. The stored transaction id is used.
 * A browser transaction id or environment cannot select the supplier.
 */
export async function POST(req: Request) {
  const limited = limitPublicRequest(req, "book");
  if (limited) return limited;

  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  const server = serverCheckoutEnvironment();
  if (!server.ok) return server.response;

  const body = parsed.data;
  let session: {
    id: string;
    transactionId: string | null;
    secretKey: string | null;
    status: string;
    environment: string;
    expiresAt: Date | null;
    prebookId: string | null;
    bookingId: string | null;
    price: import("@/generated/prisma/client").Prisma.Decimal | null;
    currency: string | null;
    checkoutTokenHash: string | null;
    checkoutTokenExpiresAt: Date | null;
    checkoutTokenUsedAt: Date | null;
  } | null = null;

  try {
    session = await prisma.prebookSession.findUnique({
      where: { clientReference: body.clientReference },
    });
  } catch {
    session = null;
  }

  if (!session) {
    return NextResponse.json({ error: "checkout_forbidden" }, { status: 403 });
  }

  const access = authorizeCheckout(
    session,
    body.checkoutToken,
    body.prebookId,
    server.environment,
    new Date(),
  );
  if (access === "expired") {
    return NextResponse.json(
      { error: "expired", message: "La session de paiement a expiré." },
      { status: 410 },
    );
  }
  if (access !== "ok") {
    return NextResponse.json({ error: "checkout_forbidden" }, { status: 403 });
  }

  if (session.status === "CONFIRMED") {
    return NextResponse.json({
      bookingId: session.bookingId,
      status: "CONFIRMED",
      confirmed: true,
      alreadyBooked: true,
      pnr: null,
    });
  }

  if (!session.transactionId) {
    return NextResponse.json(
      { error: "no_transaction", message: "Aucun paiement n'est associé à cette session." },
      { status: 400 },
    );
  }

  let claimed = false;
  try {
    claimed = await claimCheckout(session.id);
  } catch {
    claimed = false;
  }
  if (!claimed) {
    return NextResponse.json(
      { error: "already_booking", message: "Cette pré-réservation est déjà en cours de confirmation.", pollForBooking: true },
      { status: 409 },
    );
  }

  try {
    const response = await bookFlight(
      {
        prebookId: body.prebookId,
        clientReference: body.clientReference,
        payment: { method: "TRANSACTION_ID", transactionId: session.transactionId },
      },
      { environment: server.environment },
    );
    if (isSimulatedNuiteeBody(response)) {
      await releaseCheckoutClaim(session.id).catch(() => undefined);
      return NextResponse.json({
        simulated: true,
        status: "SIMULATED",
        bookingId: null,
        pnr: null,
        confirmed: false,
        message: SIMULATED_MESSAGE,
      });
    }

    const record = bookingRecord(response);
    const id = bookingRef(record);
    const payment = asRecord(record.payment);
    const outcome = supplierDecision({
      bookingId: id,
      status: record.status,
      paymentStatus: record.paymentStatus ?? payment?.status,
    });
    const mismatch = pricesDisagree(session.price, session.currency, record.price, record.currency);
    const confirmed = outcome.confirmed && !mismatch;

    if (!outcome.bookingId) {
      await releaseCheckoutClaim(session.id).catch(() => undefined);
      await clearStoredSecret(session.id, false).catch(() => undefined);
      return NextResponse.json(
        { error: "booking_incomplete", message: "Nuitée n'a pas renvoyé de billet.", confirmed: false },
        { status: 502 },
      );
    }

    try {
      await saveBookingRecord(outcome.bookingId, "flight", record);
    } catch {
      // The supplier id is still returned.
    }

    try {
      await prisma.prebookSession.update({
        where: { id: session.id },
        data: {
          status: confirmed ? "CONFIRMED" : "PENDING",
          bookingId: outcome.bookingId,
          secretKey: null,
          bookingStartedAt: null,
          ...(confirmed ? { checkoutTokenUsedAt: new Date() } : {}),
        },
      });
    } catch {
      await clearStoredSecret(session.id, confirmed).catch(() => undefined);
    }

    return NextResponse.json({
      bookingId: outcome.bookingId,
      status: confirmed ? "CONFIRMED" : outcome.status || "PENDING",
      confirmed,
      amountMismatch: mismatch,
      pnr: pnrOf(record),
    });
  } catch (error) {
    await releaseCheckoutClaim(session.id).catch(() => undefined);
    const status = error instanceof NuiteeApiError ? error.status : 500;
    if (status !== 503) {
      await clearStoredSecret(session.id, false).catch(() => undefined);
    }
    const message = maskText(
      error instanceof NuiteeApiError
        ? error.body?.description || error.body?.message || error.message
        : error instanceof Error
          ? error.message
          : "Réservation impossible",
    ).slice(0, 300);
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
    return NextResponse.json({ error: "booking_failed", message }, { status });
  }
}
