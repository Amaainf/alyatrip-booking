import { NextResponse } from "next/server";
import { z } from "zod";
import { prebookRate } from "@/lib/nuitee/hotels";
import { NuiteeApiError } from "@/lib/nuitee/client";
import { prisma } from "@/lib/prisma";
import {
  logCall,
  newClientReference,
  savePrebookSession,
} from "@/lib/booking/prebook";

export const runtime = "nodejs";

const BodySchema = z.object({
  offerId: z.string().min(1),
  hotelId: z.string().optional(),
  rateId: z.string().optional(),
  price: z.number().optional(),
  currency: z.string().optional(),
  clientReference: z.string().optional(),
  environment: z.enum(["sandbox", "production"]).default("sandbox"),
  usePaymentSdk: z.boolean().default(true),
});

/**
 * POST /api/checkout/prebook
 *
 * Creates the checkout session for a hotel stay.
 *
 * The (prebookId, transactionId) pair returned by Nuitee is persisted
 * BEFORE the guest is sent to the payment form — the spec is explicit that
 * these cannot be retrieved later, and that a lost pair leaves the payment
 * hold stuck for 1-2 business days.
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
  const clientReference = body.clientReference ?? newClientReference();

  // Idempotency: the same client reference returns the same session.
  const existing = await prisma.prebookSession.findUnique({
    where: { clientReference },
  });
  if (existing?.prebookId) {
    return NextResponse.json({
      prebookId: existing.prebookId,
      transactionId: existing.transactionId,
      secretKey: existing.secretKey,
      price: existing.price,
      currency: existing.currency,
      status: existing.status,
      reused: true,
    });
  }

  const requestPayload = {
    offerId: body.offerId,
    usePaymentSdk: body.usePaymentSdk,
  };

  try {
    const response = await prebookRate(
      {
        offerId: body.offerId,
        usePaymentSdk: body.usePaymentSdk,
      },
      { environment: body.environment },
    );

    const data = response.data;

    const session = await savePrebookSession({
      product: "HOTEL",
      environment: body.environment,
      clientReference,
      prebookId: data.prebookId,
      transactionId: data.transactionId,
      secretKey: data.secretKey,
      offerId: body.offerId,
      hotelId: body.hotelId,
      rateId: body.rateId,
      price: data.price ?? body.price,
      currency: data.currency ?? body.currency,
      requestPayload,
    });

    await logCall({
      prebookId: data.prebookId,
      step: "prebook",
      endpoint: "/rates/prebook",
      method: "POST",
      requestBody: requestPayload,
      responseBody: { prebookId: data.prebookId, price: data.price },
      statusCode: 200,
      durationMs: Date.now() - started,
    });

    return NextResponse.json({
      prebookId: data.prebookId,
      transactionId: data.transactionId,
      secretKey: data.secretKey,
      price: data.price ?? body.price,
      currency: data.currency ?? body.currency,
      status: session.status,
    });
  } catch (error) {
    const status = error instanceof NuiteeApiError ? error.status : 500;
    const code = error instanceof NuiteeApiError ? error.body?.code : undefined;
    const message =
      error instanceof Error ? error.message : "Prebook failed";

    await logCall({
      step: "prebook",
      endpoint: "/rates/prebook",
      method: "POST",
      requestBody: requestPayload,
      statusCode: status,
      errorCode: code,
      errorMessage: message,
      durationMs: Date.now() - started,
    });

    await prisma.prebookSession.updateMany({
      where: { clientReference },
      data: { status: "FAILED", errorCode: code, errorMessage: message.slice(0, 500) },
    });

    return NextResponse.json(
      {
        error: "prebook_failed",
        code,
        message,
        // 2001 = no availability — a business answer, not a failure
        noAvailability:
          error instanceof NuiteeApiError && error.isNoAvailability,
      },
      { status },
    );
  }
}
