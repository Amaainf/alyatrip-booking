import { NextResponse } from "next/server";
import { z } from "zod";
import { prebookRate } from "@/lib/nuitee/hotels";
import { NuiteeApiError } from "@/lib/nuitee/client";
import { maskText } from "@/lib/audit/mask";
import { isSimulatedNuiteeBody, SIMULATED_MESSAGE } from "@/lib/booking/step1";
import { prisma } from "@/lib/prisma";
import { logCall, newClientReference, savePrebookSession } from "@/lib/booking/prebook";
import { issueCheckoutToken, takeSecretReplay } from "@/lib/booking/checkout-guard";
import { appendOpsEvent } from "@/lib/booking/record";
import { limitPublicRequest, serverCheckoutEnvironment } from "@/lib/http/public-guard";
import { moneyJson } from "@/lib/booking/money";

export const runtime = "nodejs";

const REFERENCE = /^[A-Za-z0-9_-]{20,80}$/;

const BodySchema = z.object({
  offerId: z.string().min(1),
  hotelId: z.string().optional(),
  rateId: z.string().optional(),
  price: z.union([z.number().finite(), z.string().regex(/^-?\d+(\.\d{1,3})?$/)]).optional(),
  currency: z.string().optional(),
  clientReference: z.string().optional(),
  checkoutToken: z.string().optional(),
  usePaymentSdk: z.boolean().default(true),
});

function safeMessage(error: unknown) {
  const raw =
    error instanceof NuiteeApiError
      ? error.body?.description || error.body?.message || error.message
      : error instanceof Error
        ? error.message
        : "Prebook failed";
  return maskText(raw).slice(0, 300);
}

/**
 * POST /api/checkout/prebook
 *
 * The supplier environment comes from LITEAPI_ENV. A browser `environment`
 * field is not part of this contract and is ignored.
 * The client secret is returned to the caller that creates the session, and
 * once more only when that caller presents the checkout bearer.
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
  if (body.clientReference && !REFERENCE.test(body.clientReference)) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }
  const clientReference = body.clientReference ?? newClientReference();

  let existing: {
    prebookId: string | null;
    transactionId: string | null;
    price: import("@/generated/prisma/client").Prisma.Decimal | null;
    currency: string | null;
    status: string;
    environment: string;
  } | null = null;
  try {
    existing = await prisma.prebookSession.findUnique({ where: { clientReference } });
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
        clientReference,
        reused: true,
      });
    }
    const secret = await takeSecretReplay(clientReference, body.checkoutToken).catch(() => null);
    if (!secret) {
      return NextResponse.json({ error: "checkout_forbidden" }, { status: 403 });
    }
    return NextResponse.json({
      prebookId: existing.prebookId,
      transactionId: existing.transactionId,
      secretKey: secret,
      price: moneyJson(existing.price),
      currency: existing.currency,
      status: existing.status,
      clientReference,
      reused: true,
    });
  }

  const requestPayload = {
    offerId: body.offerId,
    usePaymentSdk: body.usePaymentSdk,
  };

  try {
    const response = await prebookRate(
      { offerId: body.offerId, usePaymentSdk: body.usePaymentSdk },
      { environment: server.environment },
    );

    if (isSimulatedNuiteeBody(response)) {
      return NextResponse.json({
        simulated: true,
        status: "SIMULATED",
        message: SIMULATED_MESSAGE,
      });
    }

    const data = response.data;
    if (!data.prebookId || !data.transactionId || !data.secretKey) {
      return NextResponse.json(
        { error: "prebook_incomplete", message: "Nuitee n'a pas renvoyé le paiement." },
        { status: 502 },
      );
    }

    const grant = issueCheckoutToken();
    try {
      await savePrebookSession({
        product: "HOTEL",
        environment: server.environment,
        clientReference,
        prebookId: data.prebookId,
        transactionId: data.transactionId,
        secretKey: data.secretKey,
        checkoutTokenHash: grant.hash,
        checkoutTokenExpiresAt: grant.expiresAt,
        offerId: body.offerId,
        hotelId: body.hotelId,
        rateId: body.rateId,
        price: data.price ?? body.price,
        currency: data.currency ?? body.currency,
        requestPayload,
      });
    } catch {
      return NextResponse.json(
        { error: "session_not_stored", message: "La session de paiement n'a pas été enregistrée." },
        { status: 503 },
      );
    }

    await logCall({
      prebookId: data.prebookId,
      step: "prebook",
      endpoint: "/rates/prebook",
      method: "POST",
      requestBody: requestPayload,
      responseBody: { prebookId: data.prebookId, price: moneyJson(data.price) },
      statusCode: 200,
      durationMs: Date.now() - started,
    });

    return NextResponse.json({
      prebookId: data.prebookId,
      transactionId: data.transactionId,
      secretKey: data.secretKey,
      checkoutToken: grant.token,
      price: moneyJson(data.price ?? body.price),
      currency: data.currency ?? body.currency,
      clientReference,
      status: "AWAITING_PAYMENT",
    });
  } catch (error) {
    const status = error instanceof NuiteeApiError ? error.status : 500;
    const code = error instanceof NuiteeApiError ? error.body?.code : undefined;
    const message = safeMessage(error);

    try {
      await appendOpsEvent({
        at: new Date().toISOString(),
        step: "prebook",
        clientReference,
        status,
        code,
        message,
      });
    } catch {
      // The API error is still returned.
    }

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

    try {
      await prisma.prebookSession.updateMany({
        where: { clientReference },
        data: { status: "FAILED", errorCode: code, errorMessage: message.slice(0, 500) },
      });
    } catch {
      // The Nuitee error is still returned.
    }

    return NextResponse.json(
      {
        error: "prebook_failed",
        code,
        message,
        noAvailability: error instanceof NuiteeApiError && error.isNoAvailability,
      },
      { status },
    );
  }
}
