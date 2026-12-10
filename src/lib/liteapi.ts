import {
  ANALYTICS_URL,
  BASE_URL,
  BOOK_URL,
  NuiteeApiError,
  nuiteeFetch,
} from "@/lib/nuitee/client";

/** Hotel prebook and book. */
export const HOTEL_BASE = BOOK_URL;
/** Flights. */
export const FLIGHT_BASE = BASE_URL;
/**
 * Vouchers. voucher.json server is https://da.liteapi.travel
 * and the paths are /vouchers, /vouchers/{id}, /vouchers/{id}/status, /vouchers/history.
 * GET /v3.0/vouchers returns 404 Cannot GET:/v3.0/vouchers.
 */
export const VOUCHER_BASE = ANALYTICS_URL;

export type LiteResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; status: number; errorBody: unknown };

/** Drops payment secrets before anything is stored or logged. */
export function redact(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redact);
  if (!value || typeof value !== "object") return value;
  const out: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    out[key] = /secretkey|api[_-]?key/i.test(key) ? "[redacted]" : redact(item);
  }
  return out;
}

/**
 * LiteAPI call. Non-2xx comes back as { status, errorBody }.
 * The API key stays in the existing server client and is never written here.
 */
export async function liteapiFetch<T>(
  baseUrl: string,
  path: string,
  init: { method?: string; body?: unknown; query?: Record<string, string | number | undefined> } = {},
  options?: { environment?: "sandbox" | "production" },
): Promise<LiteResult<T>> {
  const host = baseUrl === HOTEL_BASE ? "book" : baseUrl === VOUCHER_BASE ? "analytics" : "api";
  try {
    const data = await nuiteeFetch<T>(
      path,
      {
        method: init.method ?? "GET",
        query: init.query,
        headers: init.body ? { "Content-Type": "application/json" } : undefined,
        body: init.body ? JSON.stringify(redact(init.body)) : undefined,
      },
      { host, environment: options?.environment },
    );
    return { ok: true, status: 200, data };
  } catch (err) {
    if (err instanceof NuiteeApiError) {
      return { ok: false, status: err.status, errorBody: redact(err.body ?? { message: err.message }) };
    }
    return { ok: false, status: 500, errorBody: { message: err instanceof Error ? err.message : "request failed" } };
  }
}

export function opsTags(agentId: string, email?: string) {
  const customTags: Record<string, string> = {
    AGENT_ID: agentId.slice(0, 255),
    CHANNEL: "BACKOFFICE",
  };
  if (email) customTags.AGENT_EMAIL = email.slice(0, 255);
  return customTags;
}

export function createHotelPrebook(payload: unknown) {
  return liteapiFetch<unknown>(HOTEL_BASE, "/rates/prebook", { method: "POST", body: payload });
}

export function bookHotel(payload: unknown) {
  return liteapiFetch<unknown>(HOTEL_BASE, "/rates/book", { method: "POST", body: payload });
}

export function createFlightPrebook(payload: unknown) {
  return liteapiFetch<unknown>(FLIGHT_BASE, "/flights/prebooks", { method: "POST", body: payload });
}

export function bookFlight(payload: unknown) {
  return liteapiFetch<unknown>(FLIGHT_BASE, "/flights/bookings", { method: "POST", body: payload });
}

export function createVoucher(payload: unknown, environment?: "sandbox" | "production") {
  return liteapiFetch<unknown>(VOUCHER_BASE, "/vouchers", { method: "POST", body: payload }, { environment });
}

export function listVouchers(page = 1, limit = 20) {
  return liteapiFetch<unknown>(VOUCHER_BASE, "/vouchers", { query: { page, limit } });
}

export function getVoucher(id: string) {
  return liteapiFetch<unknown>(VOUCHER_BASE, `/vouchers/${encodeURIComponent(id)}`);
}

export function updateVoucher(id: string, payload: unknown, environment?: "sandbox" | "production") {
  return liteapiFetch<unknown>(
    VOUCHER_BASE,
    `/vouchers/${encodeURIComponent(id)}`,
    { method: "PUT", body: payload },
    { environment },
  );
}

export function setVoucherStatus(
  id: string,
  status: "active" | "inactive",
  environment?: "sandbox" | "production",
) {
  return liteapiFetch<unknown>(
    VOUCHER_BASE,
    `/vouchers/${encodeURIComponent(id)}/status`,
    { method: "PUT", body: { status } },
    { environment },
  );
}

export function listVoucherHistory() {
  return liteapiFetch<unknown>(VOUCHER_BASE, "/vouchers/history");
}

/** Hotel prebook body sent to LiteAPI. */
export const HOTEL_PREBOOK_EXAMPLE = {
  offerId: "offer_id",
  usePaymentSdk: true,
  voucherCode: "OPTIONAL",
};

/**
 * Hotel book body. holder and guests are required by POST /rates/book.
 * payment.method stays TRANSACTION_ID after the Payment SDK.
 */
export const HOTEL_BOOK_EXAMPLE = {
  prebookId: "pb_id",
  clientReference: "agent-1-1730000000000",
  holder: { firstName: "Ada", lastName: "Lovelace", email: "ada@example.com", phone: "+213555000000" },
  guests: [{ occupancyNumber: 1, firstName: "Ada", lastName: "Lovelace", email: "ada@example.com" }],
  payment: { method: "TRANSACTION_ID", transactionId: "tr_ct_example" },
  customTags: { AGENT_ID: "agent-1", CHANNEL: "BACKOFFICE" },
};

export const FLIGHT_BOOK_EXAMPLE = {
  prebookId: "pb_id",
  payment: { method: "TRANSACTION_ID", transactionId: "tr_ct_example" },
  customTags: { AGENT_ID: "agent-1", CHANNEL: "BACKOFFICE" },
};
