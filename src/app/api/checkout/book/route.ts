import { NextResponse } from "next/server";
import { z } from "zod";
import { bookRate } from "@/lib/nuitee/hotels";
import { NuiteeApiError } from "@/lib/nuitee/client";
import { maskText } from "@/lib/audit/mask";
import { isSimulatedNuiteeBody, SIMULATED_MESSAGE } from "@/lib/booking/step1";
import { prisma } from "@/lib/prisma";
import { classifyBookingError, logCall, markSessionFailed } from "@/lib/booking/prebook";
import {
  authorizeCheckout,
  claimCheckout,
  clearStoredSecret,
  intentIdFromStoredSecret,
  pricesDisagree,
  releaseCheckoutClaim,
  supplierDecision,
} from "@/lib/booking/checkout-guard";
import { appendOpsEvent, saveBookingRecord } from "@/lib/booking/record";
import { limitPublicRequest, serverCheckoutEnvironment } from "@/lib/http/public-guard";

export const runtime = "nodejs";

const HolderSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email(),
  phone: z.string().min(1),
});

const GuestSchema = z.object({
  occupancyNumber: z.number().int().min(1),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional(),
  remarks: z.string().optional(),
});

const MetadataSchema = z.object({
  ip: z.string().optional(),
  country: z.string().optional(),
  language: z.string().optional(),
  platform: z.string().optional(),
  device_id: z.string().optional(),
  user_agent: z.string().optional(),
  utm_medium: z.string().optional(),
  utm_source: z.string().optional(),
  utm_campaign: z.string().optional(),
});

const BodySchema = z.object({
  prebookId: z.string().min(1),
  clientReference: z.string().regex(/^[A-Za-z0-9_-]{20,80}$/),
  checkoutToken: z.string().min(20),
  holder: HolderSchema,
  guests: z.array(GuestSchema).min(1),
  metadata: MetadataSchema.optional(),
  transactionId: z.string().min(1).optional(),
  customTags: z.record(z.string(), z.string()).optional(),
});

function safeMessage(error: unknown, fallback: string) {
  return publicText(
    error instanceof NuiteeApiError
      ? error.body?.description || error.body?.message || error.message
      : error instanceof Error
        ? error.message
        : fallback,
    fallback,
  );
}

function publicText(value: string | undefined, fallback: string) {
  return maskText(value || fallback).slice(0, 300);
}

/**
 * POST /api/checkout/book
 *
 * Confirms a hotel stay. The supplier environment is the server environment.
 * `transactionId` in the body is ignored: the stored session is the source.
 * CONFIRMED is stored only when Nuitee returns a booking id and status CONFIRMED,
 * and the returned amount does not contradict the session.
 */
export async function POST(req: Request) {
  const limited = limitPublicRequest(req, "book");
  if (limited) return limited;

  const started = Date.now();
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  const server = serverCheckoutEnvironment();
  if (!server.ok) return server.response;

  const body = parsed.data;
  let existingBooking: { supplierBookingId: string | null; status: string } | null = null;
  let session: {
    id: string;
    transactionId: string | null;
    product: "HOTEL" | "FLIGHT" | "EXPERIENCE" | "ESIM";
    hotelId: string | null;
    rateId: string | null;
    offerId: string | null;
    price: import("@/generated/prisma/client").Prisma.Decimal | null;
    currency: string | null;
    secretKey: string | null;
    status: string;
    environment: string;
    expiresAt: Date | null;
    prebookId: string | null;
    bookingId: string | null;
    checkoutTokenHash: string | null;
    checkoutTokenExpiresAt: Date | null;
    checkoutTokenUsedAt: Date | null;
  } | null = null;

  try {
    existingBooking = await prisma.booking.findUnique({
      where: { clientReference: body.clientReference },
    });
    session = await prisma.prebookSession.findUnique({
      where: { clientReference: body.clientReference },
    });
  } catch {
    existingBooking = null;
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
    try {
      await prisma.prebookSession.updateMany({
        where: { id: session.id, status: { not: "CONFIRMED" } },
        data: { status: "EXPIRED", secretKey: null },
      });
    } catch {
      // The refusal still stands.
    }
    return NextResponse.json(
      { error: "expired", message: "La session de paiement a expiré." },
      { status: 410 },
    );
  }
  if (access !== "ok") {
    return NextResponse.json({ error: "checkout_forbidden" }, { status: 403 });
  }

  if (existingBooking?.status === "CONFIRMED" || session.status === "CONFIRMED") {
    return NextResponse.json({
      bookingId: existingBooking?.supplierBookingId ?? session.bookingId,
      status: "CONFIRMED",
      confirmed: true,
      alreadyBooked: true,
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
      {
        error: "already_booking",
        message: "Cette pré-réservation est déjà en cours de confirmation.",
        pollForBooking: true,
        prebookId: body.prebookId,
      },
      { status: 409 },
    );
  }

  const transactionId = session.transactionId;
  const requestPayload = {
    prebookId: body.prebookId,
    clientReference: body.clientReference,
    holder: body.holder,
    guests: body.guests,
    metadata: body.metadata,
    customTags: body.customTags,
    payment: { method: "TRANSACTION_ID", transactionId },
  };

  try {
    const response = await bookRate(
      {
        prebookId: body.prebookId,
        clientReference: body.clientReference,
        holder: body.holder,
        guests: body.guests,
        metadata: body.metadata,
        customTags: body.customTags,
        payment: { method: "TRANSACTION_ID", transactionId },
      },
      { environment: server.environment },
    );

    if (isSimulatedNuiteeBody(response)) {
      await releaseCheckoutClaim(session.id).catch(() => undefined);
      return NextResponse.json({
        simulated: true,
        status: "SIMULATED",
        bookingId: null,
        confirmed: false,
        message: SIMULATED_MESSAGE,
      });
    }

    const data = response.data;
    const outcome = supplierDecision({
      bookingId: data.bookingId,
      status: data.status,
      paymentStatus: data.payment?.status,
    });
    const mismatch = pricesDisagree(session.price, session.currency, data.price, data.currency);
    const confirmed = outcome.confirmed && !mismatch;

    if (!outcome.bookingId) {
      await releaseCheckoutClaim(session.id).catch(() => undefined);
      await clearStoredSecret(session.id, false).catch(() => undefined);
      return NextResponse.json(
        {
          error: "booking_incomplete",
          message: "Nuitée n'a pas renvoyé de réservation.",
          confirmed: false,
        },
        { status: 502 },
      );
    }

    const paymentIntentId = intentIdFromStoredSecret(session.secretKey);

    try {
      await saveBookingRecord(outcome.bookingId, "hotel", {
        bookingId: outcome.bookingId,
        status: data.status,
        price: data.price ?? session.price,
        currency: data.currency ?? session.currency,
        hotelId: session.hotelId,
        prebookId: body.prebookId,
        clientReference: body.clientReference,
        holder: body.holder,
        guests: body.guests,
      });
    } catch {
      // The supplier booking id is still returned.
    }

    try {
      const booking = await prisma.booking.upsert({
        where: { clientReference: body.clientReference },
        create: {
          prebookSessionId: session.id,
          clientReference: body.clientReference,
          product: session.product,
          status: confirmed ? "CONFIRMED" : "PENDING",
          environment: server.environment,
          supplierBookingId: outcome.bookingId,
          hotelId: session.hotelId,
          rateId: session.rateId,
          offerId: session.offerId,
          totalAmount: typeof data.price === "number" ? data.price : session.price,
          currency: typeof data.currency === "string" ? data.currency : session.currency,
          guests: JSON.stringify(body.guests),
          holder: JSON.stringify(body.holder),
          customTags: body.customTags ? JSON.stringify(body.customTags) : null,
          metadata: body.metadata ? JSON.stringify(body.metadata) : null,
        },
        update: {
          status: confirmed ? "CONFIRMED" : "PENDING",
          supplierBookingId: outcome.bookingId,
        },
      });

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

      await prisma.payment.upsert({
        where: { prebookId: session.id },
        create: {
          prebookId: session.id,
          bookingId: booking.id,
          transactionId,
          paymentIntentId,
          method: "TRANSACTION_ID",
          status: outcome.paid ? "SUCCEEDED" : "CREATED",
          amount: typeof data.price === "number" ? data.price : session.price,
          currency: typeof data.currency === "string" ? data.currency : session.currency,
        },
        update: {
          status: outcome.paid ? "SUCCEEDED" : "CREATED",
          bookingId: booking.id,
          paymentIntentId,
        },
      });

      await logCall({
        prebookId: body.prebookId,
        bookingId: outcome.bookingId,
        step: "book",
        endpoint: "/rates/book",
        method: "POST",
        requestBody: requestPayload,
        responseBody: { bookingId: outcome.bookingId, status: data.status, confirmed },
        statusCode: 200,
        durationMs: Date.now() - started,
      });
    } catch {
      await clearStoredSecret(session.id, confirmed).catch(() => undefined);
    }

    return NextResponse.json({
      bookingId: outcome.bookingId,
      status: confirmed ? "CONFIRMED" : outcome.status || "PENDING",
      confirmed,
      amountMismatch: mismatch,
    });
  } catch (error) {
    const classified = classifyBookingError(error);
    const status = error instanceof NuiteeApiError ? error.status : 500;
    const message = safeMessage(error, classified.message ?? "Booking failed");

    if (classified.kind !== "already_booking") {
      await releaseCheckoutClaim(session.id).catch(() => undefined);
    }
    if (classified.kind !== "service_unavailable") {
      await clearStoredSecret(session.id, classified.kind === "expired").catch(() => undefined);
    }

    try {
      await appendOpsEvent({
        at: new Date().toISOString(),
        step: "book",
        clientReference: body.clientReference,
        status,
        code: error instanceof NuiteeApiError ? error.body?.code : undefined,
        message,
      });
    } catch {
      // The API error is still returned.
    }

    await logCall({
      prebookId: body.prebookId,
      step: "book",
      endpoint: "/rates/book",
      method: "POST",
      requestBody: requestPayload,
      statusCode: status,
      errorCode: error instanceof NuiteeApiError ? error.body?.code : undefined,
      errorMessage: message,
      durationMs: Date.now() - started,
    });

    await markSessionFailed(body.clientReference, error).catch(() => undefined);

    if (classified.kind === "already_booking") {
      return NextResponse.json(
        {
          error: "already_booking",
          message: publicText(classified.message, "Cette pré-réservation est déjà en cours."),
          pollForBooking: true,
          prebookId: body.prebookId,
        },
        { status: 409 },
      );
    }

    if (classified.kind === "expired") {
      return NextResponse.json(
        { error: "expired", message: publicText(classified.message, "La pré-réservation a expiré.") },
        { status: 410 },
      );
    }

    if (classified.kind === "service_unavailable") {
      return NextResponse.json(
        {
          error: "service_unavailable",
          message: publicText(classified.message, "La réservation n'a pas abouti."),
          retryable: true,
          samePrebookId: true,
          prebookId: body.prebookId,
        },
        { status: 503 },
      );
    }

    if (classified.kind === "duplicate") {
      const existing = await prisma.booking
        .findUnique({
          where: { clientReference: body.clientReference },
        })
        .catch(() => null);
      return NextResponse.json(
        {
          error: "duplicate",
          message: publicText(classified.message, "Cette réservation existe déjà."),
          bookingId: existing?.supplierBookingId ?? null,
        },
        { status: 409 },
      );
    }

    return NextResponse.json(
      {
        error: "booking_failed",
        message: publicText(classified.message, "Booking failed"),
        code: error instanceof NuiteeApiError ? error.body?.code : undefined,
      },
      { status },
    );
  }
}
