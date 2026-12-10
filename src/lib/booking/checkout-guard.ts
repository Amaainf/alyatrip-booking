import { createHash, randomBytes } from "node:crypto";
import { moneyEquals, type MoneyInput } from "@/lib/booking/money";
import { prisma } from "@/lib/prisma";
import { openClientSecret, paymentIntentIdFromSecret } from "@/lib/booking/secret-box";

const CLAIM_MS = 60_000;
const SENSITIVE_KEY = /secret|token|authorization|api[-_]?key|password|cookie/i;

export type CheckoutDecision =
  | "ok"
  | "missing"
  | "mismatch"
  | "expired"
  | "used"
  | "environment"
  | "prebook";

export function checkoutTtlMs() {
  const raw = Number(process.env.CHECKOUT_TOKEN_TTL_SECONDS);
  const seconds = Number.isFinite(raw) && raw >= 60 ? raw : 1800;
  return seconds * 1000;
}

export function hashCheckoutToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function issueCheckoutToken(now = Date.now()) {
  const token = randomBytes(32).toString("base64url");
  return {
    token,
    hash: hashCheckoutToken(token),
    expiresAt: new Date(now + checkoutTtlMs()),
  };
}

export function authorizeCheckout(
  row: {
    checkoutTokenHash: string | null;
    checkoutTokenExpiresAt: Date | null;
    checkoutTokenUsedAt: Date | null;
    status: string;
    environment: string;
    expiresAt: Date | null;
    prebookId: string | null;
  },
  token: string | undefined,
  prebookId: string,
  serverEnvironment: string,
  now: Date,
): CheckoutDecision {
  if (!token || !row.checkoutTokenHash) return "missing";
  if (hashCheckoutToken(token) !== row.checkoutTokenHash) return "mismatch";
  if (row.environment !== serverEnvironment) return "environment";
  if (!row.prebookId || row.prebookId !== prebookId) return "prebook";
  const sessionEnds = row.expiresAt?.getTime() ?? 0;
  const tokenEnds = row.checkoutTokenExpiresAt?.getTime() ?? 0;
  if (!sessionEnds || !tokenEnds || sessionEnds <= now.getTime() || tokenEnds <= now.getTime()) {
    return "expired";
  }
  if (row.checkoutTokenUsedAt && row.status !== "CONFIRMED") return "used";
  return "ok";
}

/**
 * One extra disclosure of the client secret. The create response is the first
 * disclosure and does not consume this flag. A second caller must present the
 * bearer. The update is conditional so two callers cannot both receive it.
 */
export async function takeSecretReplay(clientReference: string, token: string, now = new Date()) {
  const updated = await prisma.prebookSession.updateMany({
    where: {
      clientReference,
      checkoutTokenHash: hashCheckoutToken(token),
      secretRetrievedAt: null,
      checkoutTokenUsedAt: null,
      checkoutTokenExpiresAt: { gt: now },
    },
    data: { secretRetrievedAt: now },
  });
  if (updated.count !== 1) return null;
  const row = await prisma.prebookSession.findUnique({ where: { clientReference } });
  return row ? openClientSecret(row.secretKey) : null;
}

export async function claimCheckout(sessionId: string, now = new Date()) {
  const result = await prisma.prebookSession.updateMany({
    where: {
      id: sessionId,
      status: { notIn: ["CONFIRMED", "CANCELLED", "EXPIRED"] },
      OR: [{ bookingStartedAt: null }, { bookingStartedAt: { lt: new Date(now.getTime() - CLAIM_MS) } }],
    },
    data: { bookingStartedAt: now },
  });
  return result.count === 1;
}

export async function releaseCheckoutClaim(sessionId: string) {
  await prisma.prebookSession.updateMany({
    where: { id: sessionId, status: { not: "CONFIRMED" } },
    data: { bookingStartedAt: null },
  });
}

export async function clearStoredSecret(sessionId: string, consumeToken: boolean) {
  await prisma.prebookSession.update({
    where: { id: sessionId },
    data: {
      secretKey: null,
      ...(consumeToken ? { checkoutTokenUsedAt: new Date() } : {}),
    },
  });
}

export function pricesDisagree(
  expectedAmount: MoneyInput,
  expectedCurrency: string | null | undefined,
  actualAmount: unknown,
  actualCurrency: unknown,
) {
  const currency =
    typeof actualCurrency === "string" && actualCurrency.trim() ? actualCurrency.trim().toUpperCase() : "";
  const expected = expectedCurrency?.trim().toUpperCase() ?? "";
  if (currency && expected && currency !== expected) return true;
  return moneyEquals(expectedAmount, actualAmount) === false;
}

/**
 * Local CONFIRMED requires a supplier booking id and the exact status CONFIRMED.
 * Local payment success requires a supplier payment status this codebase already
 * treats as paid. Neither value is invented when the field is absent.
 */
export function supplierDecision(input: {
  bookingId?: unknown;
  status?: unknown;
  paymentStatus?: unknown;
}) {
  const bookingId = typeof input.bookingId === "string" && input.bookingId.trim() ? input.bookingId.trim() : null;
  const status = typeof input.status === "string" ? input.status.trim() : "";
  const paymentStatus = typeof input.paymentStatus === "string" ? input.paymentStatus.trim() : "";
  const confirmed = Boolean(bookingId) && status === "CONFIRMED";
  const paid = /succeed|paid|captured|completed/i.test(paymentStatus);
  return { bookingId, status, paymentStatus, confirmed, paid };
}

export function redactCheckout(value: unknown): unknown {
  return walk(value, new WeakSet());
}

function walk(value: unknown, seen: WeakSet<object>): unknown {
  if (typeof value === "string") {
    return value.replace(/\bpi_[A-Za-z0-9]+_secret_[A-Za-z0-9]+\b/g, "[redacted]");
  }
  if (!value || typeof value !== "object") return value;
  if (seen.has(value)) return "[circular]";
  seen.add(value);
  if (Array.isArray(value)) return value.map((item) => walk(item, seen));
  const out: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    out[key] = SENSITIVE_KEY.test(key) ? "[redacted]" : walk(item, seen);
  }
  return out;
}

export function intentIdFromStoredSecret(stored: string | null | undefined) {
  return paymentIntentIdFromSecret(openClientSecret(stored));
}
