/**
 * Nuitee Connect API client — server side only.
 *
 * The API key is read from the environment and never leaves the server.
 * This module must never be imported into a client component.
 *
 * Docs: /doc/reference__authentication, /doc/reference__rate-limiting
 */

export const BASE_URL = "https://api.liteapi.travel/v3.0";
/** Hotel prebook, book, list and cancel. Official host, not the content API. */
export const BOOK_URL = "https://book.liteapi.travel/v3.0";
/** Vouchers and analytics. */
export const ANALYTICS_URL = "https://da.liteapi.travel";

/**
 * Card details must be sent to the PCI endpoint, not the main API:
 * "The card details must be sent to the secure endpoint
 *  https://pci-book.liteapi.travel (the spec repeats it, and returns an
 *  error if you send it to the wrong endpoint)."
 *
 * Requires the CREDIT_CARD method to be enabled on the API key.
 */
export const PCI_BASE_URL = "https://pci-book.liteapi.travel/v3.0";

export type Environment = "sandbox" | "production";

export interface NuiteeError {
  code: number;
  message: string;
  description?: string;
}

export class NuiteeApiError extends Error {
  readonly status: number;
  readonly body: NuiteeError | null;
  readonly retryAfter: number | null;

  readonly requestId: string | null;

  constructor(
    status: number,
    body: NuiteeError | null,
    retryAfter: number | null,
    endpoint: string,
    requestId: string | null = null,
  ) {
    super(
      body?.message
        ? `Nuitee API ${status} on ${endpoint}: ${body.message}`
        : `Nuitee API ${status} on ${endpoint}`,
    );
    this.name = "NuiteeApiError";
    this.status = status;
    this.body = body;
    this.retryAfter = retryAfter;
    this.requestId = requestId;
  }

  /** 2001 = no availability found — a business answer, not a failure. */
  get isNoAvailability() {
    return this.body?.code === 2001;
  }
}

export interface NuiteeOptions {
  environment?: Environment;
  /** Send the request to the PCI host (required for CREDIT_CARD payments). */
  pci?: boolean;
  /** book = hotel checkout host. analytics = vouchers and reports. */
  host?: "api" | "book" | "analytics";
  signal?: AbortSignal;
  timeoutMs?: number;
  /** Override the API key (used for per-tenant keys). */
  apiKey?: string;
  /** Extra query string parameters appended to the request. */
  query?: Record<string, string | number | boolean | undefined>;
}

const WRITE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * These POSTs only read availability and price. While dry-run is on they
 * still reach the sandbox. Prebook, book, cancel and payment stay simulated.
 */
const RATE_READS = new Set([
  "/hotels/rates",
  "/hotels/min-rates",
  "/flights/rates",
  "/flights/rates/matrix",
]);

export function isDryRunRateRead(method: string, path: string) {
  const clean = path.split("?")[0];
  return method.toUpperCase() === "POST" && RATE_READS.has(clean);
}

/**
 * Server-only. A browser parameter cannot turn this off.
 * Real writes happen only when NUITEE_DRY_RUN is exactly "false".
 */
export function isNuiteeDryRun() {
  return process.env.NUITEE_DRY_RUN !== "false";
}

function simulatedWrite<T>(method: string, path: string): T {
  return {
    dryRun: true,
    simulated: true,
    method,
    path,
    data: {
      status: "SIMULATED",
      message: "DRY_RUN: no request was sent to Nuitee",
    },
  } as T;
}

/** Retry budget: the sandbox allows 5 rps, production 250 rps (spec). */
const MAX_RETRIES = 3;
const BASE_BACKOFF_MS = 400;
const MAX_BACKOFF_MS = 8_000;

function sleep(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new Error("Request aborted"));
      },
      { once: true },
    );
  });
}

/**
 * Exponential backoff with jitter, per the rate-limiting guide.
 * Honours Retry-After when the server sends one.
 */
function backoffDelay(attempt: number, retryAfter: number | null) {
  if (retryAfter != null) return Math.min(retryAfter * 1000, MAX_BACKOFF_MS);
  const ceiling = Math.min(BASE_BACKOFF_MS * 2 ** attempt, MAX_BACKOFF_MS);
  return Math.random() * ceiling;
}

function parseRetryAfter(header: string | null): number | null {
  if (!header) return null;
  const seconds = Number(header);
  if (!Number.isNaN(seconds)) return seconds;
  const date = Date.parse(header);
  if (!Number.isNaN(date)) {
    return Math.max(0, Math.round((date - Date.now()) / 1000));
  }
  return null;
}

function apiKeyFor(environment: Environment, override?: string) {
  if (override) return override;
  return environment === "production"
    ? process.env.LITEAPI_PROD_API_KEY
    : process.env.LITEAPI_API_KEY;
}

/**
 * Performs a request against the Nuitee Connect API.
 *
 * Retries on 429 (rate limit), 503 and network errors. Does NOT retry
 * 400/401/403/404 — those are caller errors. The caller is responsible
 * for 409 (prebook already being booked) and 503 on /rates/book, which
 * the spec says to retry with the same prebook id.
 */
export async function nuiteeFetch<T>(
  path: string,
  init: RequestInit & { query?: Record<string, string | number | boolean | undefined> } = {},
  options: NuiteeOptions = {},
): Promise<T> {
  const {
    signal,
    timeoutMs = 30_000,
    apiKey: apiKeyOverride,
  } = options;

  const { query: initQuery, headers: initHeaders, ...rest } = init;
  const method = (rest.method ?? "GET").toUpperCase();
  const rateRead = isDryRunRateRead(method, path);
  if (WRITE_METHODS.has(method) && isNuiteeDryRun() && !rateRead) {
    return simulatedWrite<T>(method, path);
  }

  // A browser body cannot point a dry-run rate search at production.
  const environment =
    isNuiteeDryRun() && rateRead ? "sandbox" : (options.environment ?? "sandbox");

  const apiKey = apiKeyFor(environment, apiKeyOverride);
  if (!apiKey) {
    throw new Error(
      `Missing Nuitee API key for the ${environment} environment. ` +
        `Set ${environment === "production" ? "LITEAPI_PROD_API_KEY" : "LITEAPI_API_KEY"}.`,
    );
  }

  const base = options.pci
    ? PCI_BASE_URL
    : options.host === "book"
      ? BOOK_URL
      : options.host === "analytics"
        ? ANALYTICS_URL
        : BASE_URL;
  const url = new URL(path.startsWith("http") ? path : `${base}${path}`);
  for (const source of [initQuery, options.query]) {
    if (!source) continue;
    for (const [key, value] of Object.entries(source)) {
      if (value !== undefined && value !== null) {
        url.searchParams.set(key, String(value));
      }
    }
  }

  const headers: Record<string, string> = {
    "X-API-Key": apiKey,
    accept: "application/json",
    ...((initHeaders as Record<string, string>) ?? {}),
  };

  let lastError: unknown;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const onAbort = () => controller.abort();
    signal?.addEventListener("abort", onAbort, { once: true });

    try {
      const res = await fetch(url, {
        ...rest,
        headers,
        signal: controller.signal,
      });

      const text = await res.text();
      let parsed: unknown = null;
      if (text) {
        try {
          parsed = JSON.parse(text);
        } catch {
          parsed = text;
        }
      }

      if (res.ok) {
        return parsed as T;
      }

      const errorBody =
        parsed && typeof parsed === "object" && "error" in parsed
          ? ((parsed as { error: NuiteeError }).error ?? null)
          : null;

      const retryAfter = parseRetryAfter(res.headers.get("retry-after"));
      const requestId = res.headers.get("x-request-id");

      // 429 rate limit, 503 service unavailable → retry with backoff
      if ((res.status === 429 || res.status === 503) && attempt < MAX_RETRIES) {
        lastError = new NuiteeApiError(res.status, errorBody, retryAfter, path, requestId);
        await sleep(backoffDelay(attempt, retryAfter), signal);
        continue;
      }

      throw new NuiteeApiError(res.status, errorBody, retryAfter, path, requestId);
    } catch (err) {
      // Network / timeout errors → retry
      if (err instanceof NuiteeApiError) throw err;
      if (signal?.aborted) throw err;
      lastError = err;
      if (attempt < MAX_RETRIES) {
        await sleep(backoffDelay(attempt, null), signal);
        continue;
      }
      throw err;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
    }
  }

  throw lastError ?? new Error("Nuitee API request failed");
}

/** Convenience wrapper for GET endpoints. */
export function nuiteeGet<T>(
  path: string,
  query?: Record<string, string | number | boolean | undefined>,
  options?: NuiteeOptions,
) {
  return nuiteeFetch<T>(path, { method: "GET", query }, options);
}

/** Convenience wrapper for POST endpoints. */
export function nuiteePost<T>(
  path: string,
  body: unknown,
  options?: NuiteeOptions,
) {
  return nuiteeFetch<T>(
    path,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
    options,
  );
}
