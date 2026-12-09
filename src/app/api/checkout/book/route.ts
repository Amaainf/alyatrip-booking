import { NextResponse } from "next/server";
import { z } from "zod";
import { bookRate } from "@/lib/nuitee/hotels";
import { NuiteeApiError } from "@/lib/nuitee/client";
import { prisma } from "@/lib/prisma";
import {
  classifyBookingError,
  logCall,
  markSessionFailed,
} from "@/lib/booking/prebook";
import { appendOpsEvent, saveBookingRecord } from "@/lib/booking/record";

export const runtime = "nodejs";

// spec: holder — required: firstName, lastName, email, phone
const HolderSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email(),
  phone: z.string().min(1),
});

// spec: guests[] item — required: occupancyNumber, firstName, lastName, email
const GuestSchema = z.object({
  occupancyNumber: z.number().int().min(1),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional(),
  remarks: z.string().optional(),
});

// spec: metadata — the guest's browser context, used for fraud checks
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
  clientReference: z.string().min(1),
  holder: HolderSchema,
  guests: z.array(GuestSchema).min(1),
  metadata: MetadataSchema.optional(),
  transactionId: z.string().min(1).optional(),
  /** spec: up to 12 key/value labels persisted with the booking */
  customTags: z.record(z.string(), z.string()).optional(),
  environment: z.enum(["sandbox", "production"]).default("sandbox"),
});

/**
 * POST /api/checkout/book
 *
 * Confirms the reservation.
 *
 * Idempotency: `clientReference` is the idempotency key. A second call with
 * the same reference returns the existing booking instead of booking twice
 * (Nuitee answers 4005 when a duplicate is attempted).
 *
 * 409 — the prebook is already being booked by another request: do NOT
 *       retry and do NOT refund; poll for the result instead.
 * 410 — the rate expired: the prebook is dead.
 * 503 — retry with the same prebook id.
 */
export async function POST(req: Request) {
  const started = Date.now();
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid_request", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const body = parsed.data;

  let existingBooking: { supplierBookingId: string | null; status: string } | null = null;
  let session: { id: string; transactionId: string | null; product: "HOTEL" | "FLIGHT" | "EXPERIENCE" | "ESIM"; hotelId: string | null; rateId: string | null; offerId: string | null; price: number | null; currency: string | null; secretKey: string | null } | null = null;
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

  if (existingBooking && existingBooking.status === "CONFIRMED") {
    return NextResponse.json({
      bookingId: existingBooking.supplierBookingId,
      status: existingBooking.status,
      alreadyBooked: true,
    });
  }

  const transactionId = session?.transactionId || body.transactionId;

  if (!transactionId) {
    return NextResponse.json(
      {
        error: "no_transaction",
        message:
          "No payment transaction found for this client reference. The prebook session must exist before booking.",
      },
      { status: 400 },
    );
  }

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
        payment: {
          method: "TRANSACTION_ID",
          transactionId,
        },
      },
      { environment: body.environment },
    );

    const data = response.data;

    try {
      await saveBookingRecord(data.bookingId, "hotel", {
        bookingId: data.bookingId,
        status: data.status,
        price: data.price ?? session?.price,
        currency: data.currency ?? session?.currency,
        hotelId: session?.hotelId,
        prebookId: body.prebookId,
        clientReference: body.clientReference,
        holder: body.holder,
        guests: body.guests,
      });
    } catch {
      // The supplier booking id is still returned.
    }

    if (session) {
    try {
    const booking = await prisma.booking.upsert({
      where: { clientReference: body.clientReference },
      create: {
        prebookSessionId: session.id,
        clientReference: body.clientReference,
        product: session.product,
        status: "CONFIRMED",
        environment: body.environment,
        supplierBookingId: data.bookingId,
        hotelId: session.hotelId,
        hotelName: session.hotelId ? undefined : undefined,
        rateId: session.rateId,
        offerId: session.offerId,
        totalAmount: session.price,
        currency: session.currency,
        guests: JSON.stringify(body.guests),
        holder: JSON.stringify(body.holder),
        customTags: body.customTags ? JSON.stringify(body.customTags) : null,
        metadata: body.metadata ? JSON.stringify(body.metadata) : null,
      },
      update: {
        status: "CONFIRMED",
        supplierBookingId: data.bookingId,
      },
    });

    await prisma.prebookSession.update({
      where: { id: session.id },
      data: { status: "CONFIRMED", bookingId: data.bookingId },
    });

    await prisma.payment.upsert({
      where: { prebookId: session.id },
      create: {
        prebookId: session.id,
        bookingId: booking.id,
        transactionId,
        paymentIntentId: session.secretKey?.split("_secret_")[0],
        method: "TRANSACTION_ID",
        status: "SUCCEEDED",
        amount: session.price,
        currency: session.currency,
      },
      update: { status: "SUCCEEDED", bookingId: booking.id },
    });

    await logCall({
      prebookId: body.prebookId,
      bookingId: data.bookingId,
      step: "book",
      endpoint: "/rates/book",
      method: "POST",
      requestBody: requestPayload,
      responseBody: { bookingId: data.bookingId },
      statusCode: 200,
      durationMs: Date.now() - started,
    });

    } catch {
      // The file copy is already written. The supplier id is still returned.
    }
    }

    return NextResponse.json({
      bookingId: data.bookingId,
      status: data.status ?? "CONFIRMED",
    });
  } catch (error) {
    const classified = classifyBookingError(error);
    const status = error instanceof NuiteeApiError ? error.status : 500;
    const apiMessage =
      error instanceof NuiteeApiError
        ? error.body?.description || error.body?.message || error.message
        : error instanceof Error
          ? error.message
          : "book failed";
    try {
      await appendOpsEvent({
        at: new Date().toISOString(),
        step: "book",
        clientReference: body.clientReference,
        status,
        code: error instanceof NuiteeApiError ? error.body?.code : undefined,
        message: apiMessage,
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
      errorCode:
        error instanceof NuiteeApiError ? error.body?.code : undefined,
      errorMessage: error instanceof Error ? error.message : undefined,
      durationMs: Date.now() - started,
    });

    await markSessionFailed(body.clientReference, error);

    // 409: another request is already booking this prebook.
    // Do not retry, do not refund — poll for the result.
    if (classified.kind === "already_booking") {
      return NextResponse.json(
        {
          error: "already_booking",
          message: classified.message,
          pollForBooking: true,
          prebookId: body.prebookId,
        },
        { status: 409 },
      );
    }

    // 410: the rate expired, the prebook is dead.
    if (classified.kind === "expired") {
      return NextResponse.json(
        { error: "expired", message: classified.message, shouldRefund: true },
        { status: 410 },
      );
    }

    // 503: retryable with the same prebook id.
    if (classified.kind === "service_unavailable") {
      return NextResponse.json(
        {
          error: "service_unavailable",
          message: classified.message,
          retryable: true,
          samePrebookId: true,
          prebookId: body.prebookId,
        },
        { status: 503 },
      );
    }

    // 4005: a booking already exists for this client reference.
    if (classified.kind === "duplicate") {
      const existing = await prisma.booking.findUnique({
        where: { clientReference: body.clientReference },
      });
      return NextResponse.json(
        {
          error: "duplicate",
          message: classified.message,
          bookingId: existing?.supplierBookingId ?? null,
        },
        { status: 409 },
      );
    }

    return NextResponse.json(
      {
        error: "booking_failed",
        message: classified.message ?? "Booking failed",
        code: error instanceof NuiteeApiError ? error.body?.code : undefined,
      },
      { status },
    );
  }
}
