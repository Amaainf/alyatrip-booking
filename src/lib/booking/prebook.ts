/**
 * Checkout session handling — the critical path.
 *
 * The spec requires that the (prebookId, transactionId) pair is persisted
 * BEFORE the guest is redirected to the payment form:
 *
 *   "Each prebook call generates a new transactionId and prebookId, so it is
 *    important that you save the transactionId sent to the payment SDK and
 *    its corresponding prebookId as you will not be able to get them back.
 *    In the case of a lost booking, the payment hold will stay for 1-2
 *    business days before being released."
 *
 * It also requires that a booking attempt is idempotent:
 *
 *   "An optional client-defined reference ID acts as an idempotency key to
 *    prevent duplicate bookings. If a booking already exists with the same
 *    client reference, the API will return a 4005 error."
 *
 * And that a concurrent booking of the same prebook is not retried:
 *
 *   409 "Another request is already booking this prebook; do not retry and
 *        do not refund, poll the booking by prebook id for its result."
 */

import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { NuiteeApiError } from "@/lib/nuitee/client";
import { maskText } from "@/lib/audit/mask";
import { checkoutTtlMs, redactCheckout } from "@/lib/booking/checkout-guard";
import { sealClientSecret } from "@/lib/booking/secret-box";
import type { Product } from "@/generated/prisma/enums";

export interface CheckoutContext {
  product: Product;
  environment: "sandbox" | "production";
  clientReference?: string;
  /** The prebook request body, kept so a 503 can be retried as-is. */
  requestPayload: unknown;
  prebookId?: string;
  transactionId?: string;
  secretKey?: string;
  checkoutTokenHash?: string;
  checkoutTokenExpiresAt?: Date;
  offerId?: string;
  hotelId?: string;
  rateId?: string;
  price?: number | string;
  currency?: string;
}

/** Generates the idempotency key sent as clientReference. */
export function newClientReference(prefix = "bk") {
  return `${prefix}_${randomUUID().replace(/-/g, "").slice(0, 24)}`;
}

/**
 * Persists a prebook session.
 *
 * `secretKey` is the Stripe client secret — it is sensitive. It is stored so
 * the payment page can be served after a page reload, and must never be
 * logged or returned in an error payload.
 */
export async function savePrebookSession(ctx: CheckoutContext) {
  const clientReference = ctx.clientReference ?? newClientReference();

  const existing = await prisma.prebookSession.findUnique({
    where: { clientReference },
  });
  if (existing) return existing;

  const sealed = ctx.secretKey ? sealClientSecret(ctx.secretKey) : null;
  if (ctx.secretKey && !sealed) {
    throw new Error("CLIENT_SECRET_NOT_STORED");
  }

  return prisma.prebookSession.create({
    data: {
      product: ctx.product,
      environment: ctx.environment,
      clientReference,
      prebookId: ctx.prebookId,
      transactionId: ctx.transactionId,
      secretKey: sealed,
      checkoutTokenHash: ctx.checkoutTokenHash,
      checkoutTokenExpiresAt: ctx.checkoutTokenExpiresAt,
      offerId: ctx.offerId,
      hotelId: ctx.hotelId,
      rateId: ctx.rateId,
      price: ctx.price,
      currency: ctx.currency,
      requestPayload: ctx.requestPayload
        ? JSON.stringify(redactCheckout(ctx.requestPayload))
        : null,
      status: ctx.transactionId ? "AWAITING_PAYMENT" : "PREBOOKED",
      expiresAt: ctx.checkoutTokenExpiresAt ?? new Date(Date.now() + checkoutTtlMs()),
    },
  });
}

/** Records an API call in the audit trail. */
export async function logCall(params: {
  prebookId?: string;
  bookingId?: string;
  step: string;
  endpoint?: string;
  method?: string;
  requestBody?: unknown;
  responseBody?: unknown;
  statusCode?: number;
  errorCode?: number;
  errorMessage?: string;
  durationMs?: number;
}) {
  try {
    await prisma.sessionLog.create({
      data: {
        prebookId: params.prebookId,
        bookingId: params.bookingId,
        step: params.step,
        endpoint: params.endpoint,
        method: params.method,
        requestBody: params.requestBody
          ? JSON.stringify(redactCheckout(params.requestBody))
          : null,
        responseBody: params.responseBody
          ? JSON.stringify(redactCheckout(params.responseBody))
          : null,
        statusCode: params.statusCode,
        errorCode: params.errorCode,
        errorMessage: params.errorMessage,
        durationMs: params.durationMs,
      },
    });
  } catch {
    // Never let logging break a booking flow.
  }
}

/**
 * Classifies a Nuitee error into a decision for the caller.
 *
 * - 409 → the prebook is already being booked: do NOT retry, do NOT refund.
 *         Poll for the result instead.
 * - 410 → the rate expired or the room is gone: the prebook is dead.
 * - 503 → retry with the SAME prebook id.
 * - 4005 → duplicate clientReference: the booking already exists.
 */
export function classifyBookingError(error: unknown) {
  if (!(error instanceof NuiteeApiError)) {
    return { kind: "unknown" as const, retryable: false };
  }

  const code = error.body?.code;

  if (error.status === 409) {
    return {
      kind: "already_booking" as const,
      retryable: false,
      shouldRefund: false,
      pollForBooking: true,
      message:
        "This prebook is already being booked by another request. Do not retry and do not refund — poll for the result.",
    };
  }

  if (error.status === 410) {
    return {
      kind: "expired" as const,
      retryable: false,
      shouldRefund: true,
      message:
        "The provider did not confirm the booking: the room is no longer available or the rate expired.",
    };
  }

  if (error.status === 503) {
    return {
      kind: "service_unavailable" as const,
      retryable: true,
      samePrebookId: true,
      message: "The booking could not be processed right now. Retry with the same prebook id.",
    };
  }

  if (code === 4005) {
    return {
      kind: "duplicate" as const,
      retryable: false,
      message:
        "A booking already exists with this client reference. Retrieve it instead of booking again.",
    };
  }

  if (error.status === 429) {
    return { kind: "rate_limited" as const, retryable: true, retryAfter: error.retryAfter };
  }

  if (error.status >= 500) {
    return { kind: "server_error" as const, retryable: true };
  }

  return {
    kind: "rejected" as const,
    retryable: false,
    message: error.body?.message ?? error.message,
  };
}

/** Marks a session as failed with the classified error. */
export async function markSessionFailed(
  clientReference: string,
  error: unknown,
) {
  const classified = classifyBookingError(error);
  const code = error instanceof NuiteeApiError ? error.body?.code : undefined;
  const message = maskText(error instanceof Error ? error.message : String(error));

  await prisma.prebookSession.updateMany({
    where: { clientReference },
    data: {
      status: "FAILED",
      errorCode: code,
      errorMessage: message.slice(0, 500),
    },
  });

  return classified;
}
