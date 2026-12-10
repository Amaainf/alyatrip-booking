import { NextResponse } from "next/server";
import { z } from "zod";
import { prebookFlight, verifyFlightOffer } from "@/lib/nuitee/flights";
import { NuiteeApiError } from "@/lib/nuitee/client";
import { maskText } from "@/lib/audit/mask";
import { isSimulatedNuiteeBody, SIMULATED_MESSAGE } from "@/lib/booking/step1";
import { prisma } from "@/lib/prisma";
import { logCall, savePrebookSession } from "@/lib/booking/prebook";
import { issueCheckoutToken, takeSecretReplay } from "@/lib/booking/checkout-guard";
import { appendOpsEvent } from "@/lib/booking/record";
import { limitPublicRequest, serverCheckoutEnvironment } from "@/lib/http/public-guard";
import { moneyJson } from "@/lib/booking/money";

export const runtime = "nodejs";

const REFERENCE = /^[A-Za-z0-9_-]{20,80}$/;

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
  clientReference: z.string().regex(REFERENCE),
  checkoutToken: z.string().optional(),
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
 * Verify the offer, then open a payment session.
 * The supplier environment is LITEAPI_ENV. The client secret is not replayed
 * from clientReference alone.
 */
export async function POST(req: Request) {
  const limited = limitPublicRequest(req, "prebook");
  if (limited) return limited;

  const started = Date.now();
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  const server = serverCheckoutEnvironment();
  if (!server.ok) return server.response;

  const body = parsed.data;
  let existing: {
    prebookId: string | null;
    transactionId: string | null;
    price: import("@/generated/prisma/client").Prisma.Decimal | null;
    currency: string | null;
    status: string;
    environment: string;
  } | null = null;
  try {
    existing = await prisma.prebookSession.findUnique({
      where: { clientReference: body.clientReference },
    });
  } catch {
    existing = null;
  }

  if (existing?.prebookId) {
    if (existing.environment !== server.environment) {
      return NextResponse.json({ error: "checkout_forbidden" }, { status: 403 });
    }
    if (!body.checkoutToken) {
      return NextResponse.json({
        prebookId: existing.prebookId,
        price: moneyJson(existing.price),
        currency: existing.currency,
        status: existing.status,
        clientReference: body.clientReference,
        reused: true,
      });
    }
    const secret = await takeSecretReplay(body.clientReference, body.checkoutToken).catch(() => null);
    if (!secret) {
      return NextResponse.json({ error: "checkout_forbidden" }, { status: 403 });
    }
    return NextResponse.json({
      prebookId: existing.prebookId,
      transactionId: existing.transactionId,
      secretKey: secret,
      price: moneyJson(existing.price),
      currency: existing.currency,
      clientReference: body.clientReference,
      reused: true,
    });
  }

  const requestPayload = {
    offerId: body.offerId,
    usePaymentSdk: true,
    passengers: body.passengers.length,
  };

  try {
    const verified = await verifyFlightOffer(
      { offerId: body.offerId },
      { environment: server.environment },
    );
    if (isSimulatedNuiteeBody(verified)) {
      return NextResponse.json({ simulated: true, status: "SIMULATED", message: SIMULATED_MESSAGE });
    }

    const response = await prebookFlight(
      {
        offerId: body.offerId,
        usePaymentSdk: true,
        contact: body.contact,
        passengers: body.passengers,
        travelPurpose: "LEISURE",
      },
      { environment: server.environment },
    );

    if (isSimulatedNuiteeBody(response)) {
      return NextResponse.json({ simulated: true, status: "SIMULATED", message: SIMULATED_MESSAGE });
    }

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
        { error: "prebook_incomplete", message: "Nuitee n'a pas renvoyé le paiement." },
        { status: 502 },
      );
    }

    const grant = issueCheckoutToken();
    try {
      await savePrebookSession({
        product: "FLIGHT",
        environment: server.environment,
        clientReference: body.clientReference,
        prebookId,
        transactionId,
        secretKey,
        checkoutTokenHash: grant.hash,
        checkoutTokenExpiresAt: grant.expiresAt,
        offerId: body.offerId,
        price,
        currency,
        requestPayload,
      });
    } catch {
      return NextResponse.json(
        { error: "session_not_stored", message: "La session de paiement n'a pas été enregistrée." },
        { status: 503 },
      );
    }

    await logCall({
      prebookId,
      step: "prebook",
      endpoint: "/flights/prebooks",
      method: "POST",
      requestBody: requestPayload,
      responseBody: { prebookId, price: moneyJson(price) },
      statusCode: 200,
      durationMs: Date.now() - started,
    });

    return NextResponse.json({
      prebookId,
      transactionId,
      secretKey,
      checkoutToken: grant.token,
      price: moneyJson(price),
      currency,
      clientReference: body.clientReference,
    });
  } catch (error) {
    const status = error instanceof NuiteeApiError ? error.status : 500;
    const message = maskText(
      error instanceof NuiteeApiError
        ? error.body?.description || error.body?.message || error.message
        : error instanceof Error
          ? error.message
          : "Pré-réservation impossible",
    ).slice(0, 300);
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
    return NextResponse.json({ error: "prebook_failed", message }, { status });
  }
}
