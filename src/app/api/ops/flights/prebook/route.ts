import { NextResponse } from "next/server";
import { z } from "zod";
import { createFlightPrebook, opsTags } from "@/lib/liteapi";
import { readIds, recordPrebook } from "@/lib/ops/store";

export const runtime = "nodejs";

const BodySchema = z.object({
  agentId: z.string().min(1).max(80),
  agentEmail: z.string().email().optional(),
  agentName: z.string().max(120).optional(),
  voucherCode: z.string().optional(),
  offerId: z.string().min(1),
  contact: z.record(z.string(), z.unknown()),
  passengers: z.array(z.record(z.string(), z.unknown())).min(1),
}).passthrough();

export async function POST(req: Request) {
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }
  const { agentId, agentEmail, agentName, voucherCode, ...rest } = parsed.data;
  const clientReference = `${agentId}-${Date.now()}`;
  const payload = { ...rest, usePaymentSdk: true, voucherCode };
  const result = await createFlightPrebook(payload);
  const ids = result.ok ? readIds(result.data) : readIds(null);
  let opsId: string | null = null;
  try {
    const row = await recordPrebook({
      productType: "FLIGHT",
      step: "FLIGHT_PREBOOK",
      agentId,
      email: agentEmail,
      name: agentName,
      clientReference,
      voucherCode,
      prebookId: ids.prebookId,
      transactionId: ids.transactionId,
      request: { ...payload, customTags: opsTags(agentId, agentEmail), clientReference },
      response: result.ok ? result.data : result.errorBody,
      httpStatus: result.status,
      ok: result.ok && Boolean(ids.prebookId && ids.transactionId),
    });
    opsId = row.id;
  } catch {
    opsId = null;
  }
  if (!result.ok || !ids.secretKey) {
    return NextResponse.json({ error: "prebook_failed", errorBody: result.ok ? null : result.errorBody, clientReference, opsId }, { status: result.ok ? 502 : result.status });
  }
  return NextResponse.json({
    opsId,
    prebookId: ids.prebookId,
    transactionId: ids.transactionId,
    secretKey: ids.secretKey,
    clientReference,
  });
}
