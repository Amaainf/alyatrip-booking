import { NextResponse } from "next/server";
import { z } from "zod";
import { prebookFlight, verifyFlightOffer } from "@/lib/nuitee/flights";
import { NuiteeApiError } from "@/lib/nuitee/client";
import { logCall, savePrebookSession } from "@/lib/booking/prebook";
import { appendOpsEvent } from "@/lib/booking/record";

export const runtime = "nodejs";

const PassengerSchema = z.object({
  passengerType: z.number().int().min(0).max(2),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  birthday: z.string().min(8),
  gender: z.string().min(1),
  nationality: z.string().length(2),
  documentNumber: z.string().min(3),
  documentType: z.string().min(2),
  documentIssueCountry: z.string().length(2),
  documentExpiry: z.string().min(8),
});

const BodySchema = z.object({
  offerId: z.string().min(1),
  clientReference: z.string().min(8),
  contact: z.object({
    firstName: z.string().min(1),
    lastName: z.string().min(1),
    email: z.string().email(),
    phoneCountryCode: z.string().min(1),
    phoneNumber: z.string().min(4),
  }),
  passengers: z.array(PassengerSchema).min(1),
});

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

/**
 * POST /api/flights/checkout/prebook
 * Verify the offer, then open a Stripe checkout session.
 * Passengers and the travel document are required by POST /flights/prebooks.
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
  const requestPayload = {
    offerId: body.offerId,
    usePaymentSdk: true,
    contact: body.contact,
    passengers: body.passengers,
  };

  try {
    await verifyFlightOffer({ offerId: body.offerId });

    const response = await prebookFlight({
      offerId: body.offerId,
      usePaymentSdk: true,
      contact: body.contact,
      passengers: body.passengers,
      travelPurpose: "LEISURE",
    });

    const root = asRecord(response);
    const nested = root.data ?? root;
    const data = asRecord(Array.isArray(nested) ? nested[0] : nested);
    const prebookId = String(data.prebookId ?? "");
    const transactionId = data.transactionId ? String(data.transactionId) : undefined;
    const secretKey = data.secretKey ? String(data.secretKey) : undefined;
    const price = typeof data.price === "number" ? data.price : undefined;
    const currency = data.currency ? String(data.currency) : undefined;

    if (!prebookId || !secretKey || !transactionId) {
      return NextResponse.json(
        { error: "prebook_incomplete", message: "Nuitee n’a pas renvoyé le paiement Stripe." },
        { status: 502 },
      );
    }

    try {
      await savePrebookSession({
        product: "FLIGHT",
        environment: "sandbox",
        clientReference: body.clientReference,
        prebookId,
        transactionId,
        secretKey,
        offerId: body.offerId,
        price,
        currency,
        requestPayload,
      });
    } catch {
      // The payment can continue from the ids returned here.
    }

    await logCall({
      prebookId,
      step: "prebook",
      endpoint: "/flights/prebooks",
      method: "POST",
      requestBody: { offerId: body.offerId, passengers: body.passengers.length },
      responseBody: { prebookId, price },
      statusCode: 200,
      durationMs: Date.now() - started,
    });

    return NextResponse.json({
      prebookId,
      transactionId,
      secretKey,
      price,
      currency,
      clientReference: body.clientReference,
    });
  } catch (error) {
    const status = error instanceof NuiteeApiError ? error.status : 500;
    const detail =
      error instanceof NuiteeApiError
        ? error.body?.description || error.body?.message
        : undefined;
    const message = detail || (error instanceof Error ? error.message : "Pré-réservation impossible");
    try {
      await appendOpsEvent({
        at: new Date().toISOString(),
        step: "flight-prebook",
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
        error: "prebook_failed",
        message,
      },
      { status },
    );
  }
}
