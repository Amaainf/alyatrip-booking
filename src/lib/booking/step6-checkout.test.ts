import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetPublicLimits } from "@/lib/http/public-guard";

const SECRET = "pi_test_secret_abcdefghijklmnopqrstuvwxyz";
const state = vi.hoisted(() => ({
  sessions: new Map<string, Record<string, unknown>>(),
  bookings: new Map<string, Record<string, unknown>>(),
  payments: [] as Record<string, unknown>[],
  logs: [] as string[],
}));

function matches(row: Record<string, unknown>, where: Record<string, unknown>) {
  if (where.id && row.id !== where.id) return false;
  if (where.clientReference && row.clientReference !== where.clientReference) return false;
  if (where.checkoutTokenHash && row.checkoutTokenHash !== where.checkoutTokenHash) return false;
  if (where.secretRetrievedAt === null && row.secretRetrievedAt) return false;
  if (where.checkoutTokenUsedAt === null && row.checkoutTokenUsedAt) return false;
  const expiry = where.checkoutTokenExpiresAt as { gt?: Date } | undefined;
  if (expiry?.gt) {
    const value = row.checkoutTokenExpiresAt ? new Date(String(row.checkoutTokenExpiresAt)) : null;
    if (!value || value <= new Date(expiry.gt)) return false;
  }
  const status = where.status as { notIn?: string[]; not?: string } | undefined;
  if (status?.notIn?.includes(String(row.status))) return false;
  if (status?.not && row.status === status.not) return false;
  const clauses = where.OR as Record<string, unknown>[] | undefined;
  if (clauses) {
    const ok = clauses.some((clause) => {
      if (clause.bookingStartedAt === null) return !row.bookingStartedAt;
      const older = clause.bookingStartedAt as { lt?: Date } | undefined;
      return Boolean(older?.lt && row.bookingStartedAt && new Date(String(row.bookingStartedAt)) < new Date(older.lt));
    });
    if (!ok) return false;
  }
  return true;
}

vi.mock("@/lib/prisma", () => ({
  prisma: {
    prebookSession: {
      findUnique: async ({ where }: { where: { clientReference: string } }) =>
        state.sessions.get(where.clientReference) ?? null,
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const row = {
          id: `sess-${state.sessions.size + 1}`,
          bookingStartedAt: null,
          secretRetrievedAt: null,
          checkoutTokenUsedAt: null,
          bookingId: null,
          ...data,
        };
        state.sessions.set(String(data.clientReference), row);
        return row;
      },
      update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const row = [...state.sessions.values()].find((item) => item.id === where.id);
        if (!row) throw new Error("missing session");
        Object.assign(row, data);
        return row;
      },
      updateMany: async ({ where, data }: { where: Record<string, unknown>; data: Record<string, unknown> }) => {
        const rows = [...state.sessions.values()].filter((row) => matches(row, where));
        for (const row of rows) Object.assign(row, data);
        return { count: rows.length };
      },
    },
    booking: {
      findUnique: async ({ where }: { where: { clientReference: string } }) =>
        state.bookings.get(where.clientReference) ?? null,
      upsert: async ({ where, create, update }: { where: { clientReference: string }; create: Record<string, unknown>; update: Record<string, unknown> }) => {
        const current = state.bookings.get(where.clientReference);
        const next = current ? { ...current, ...update } : { id: "book-1", ...create };
        state.bookings.set(where.clientReference, next);
        return next;
      },
    },
    payment: {
      upsert: async ({ create, update }: { create: Record<string, unknown>; update: Record<string, unknown> }) => {
        const next = { ...create, ...update };
        state.payments.push(next);
        return next;
      },
    },
    sessionLog: {
      create: async ({ data }: { data: unknown }) => {
        state.logs.push(JSON.stringify(data));
        return {};
      },
    },
  },
}));

vi.mock("@/lib/booking/record", () => ({
  appendOpsEvent: vi.fn(async () => undefined),
  saveBookingRecord: vi.fn(async () => undefined),
}));

vi.mock("@/lib/nuitee/hotels", () => ({
  prebookRate: vi.fn(),
  bookRate: vi.fn(),
}));

import { POST as book } from "@/app/api/checkout/book/route";
import { POST as prebook } from "@/app/api/checkout/prebook/route";
import { bookRate, prebookRate } from "@/lib/nuitee/hotels";

const reference = "11111111-1111-4111-8111-111111111111";

function request(url: string, body: unknown) {
  return new Request(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function createStay() {
  vi.mocked(prebookRate).mockResolvedValue({
    data: {
      prebookId: "pb_1",
      transactionId: "tr_1",
      secretKey: SECRET,
      price: 120,
      currency: "EUR",
    },
  } as never);
  const response = await prebook(
    request("http://localhost/api/checkout/prebook", {
      offerId: "offer-1",
      clientReference: reference,
      environment: "production",
      usePaymentSdk: true,
    }),
  );
  return { response, json: await response.json() };
}

describe("checkout routes", () => {
  beforeEach(() => {
    state.sessions.clear();
    state.bookings.clear();
    state.payments.length = 0;
    state.logs.length = 0;
    resetPublicLimits();
    vi.stubEnv("NUITEE_DRY_RUN", "true");
    vi.stubEnv("LITEAPI_ENV", "sandbox");
    vi.stubEnv("LITEAPI_API_KEY", "sandbox-key-should-stay-server");
    vi.stubEnv("LITEAPI_PROD_API_KEY", "");
    vi.stubEnv("AUTH_SECRET", "a".repeat(40));
    vi.stubEnv("RATE_LIMIT_PREBOOK_MAX", "100");
    vi.stubEnv("RATE_LIMIT_BOOK_MAX", "100");
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("uses the sandbox server environment when the browser sends production", async () => {
    const { response, json } = await createStay();
    expect(response.status).toBe(200);
    expect(vi.mocked(prebookRate)).toHaveBeenCalledWith(
      expect.objectContaining({ offerId: "offer-1" }),
      { environment: "sandbox" },
    );
    expect(json.secretKey).toBe(SECRET);
    expect(json.checkoutToken).toEqual(expect.any(String));
    expect(JSON.stringify(json)).not.toContain("sandbox-key-should-stay-server");
    expect(vi.mocked(fetch)).not.toHaveBeenCalled();
    const stored = JSON.stringify([...state.sessions.values()]);
    expect(stored).not.toContain(SECRET);
    expect(stored).toContain("enc:v1:");
    expect(state.logs.join("\n")).not.toContain(SECRET);
    expect(state.logs.join("\n")).not.toContain(json.checkoutToken);
  });

  it("uses the production server environment when the browser sends sandbox", async () => {
    vi.stubEnv("LITEAPI_ENV", "production");
    vi.stubEnv("LITEAPI_PROD_API_KEY", "prod-key-not-used");
    const { response } = await createStay();
    expect(response.status).toBe(200);
    expect(vi.mocked(prebookRate)).toHaveBeenCalledWith(expect.anything(), { environment: "production" });
    expect(vi.mocked(fetch)).not.toHaveBeenCalled();
  });

  it("refuses checkout when the server environment and the sandbox key are both missing", async () => {
    // A missing LITEAPI_ENV falls back to sandbox only when a sandbox key is
    // present. Without any key there is nothing to authenticate with, so the
    // checkout must be refused.
    vi.stubEnv("LITEAPI_ENV", "");
    vi.stubEnv("LITEAPI_API_KEY", "");
    const response = await prebook(
      request("http://localhost/api/checkout/prebook", {
        offerId: "offer-1",
        clientReference: reference,
        environment: "production",
      }),
    );
    expect(response.status).toBe(503);
    expect(vi.mocked(prebookRate)).not.toHaveBeenCalled();
    const json = await response.json();
    expect(JSON.stringify(json)).not.toContain(SECRET);
  });

  it("falls back to sandbox when LITEAPI_ENV is missing but a sandbox key is set", async () => {
    // Hostinger deployments omit LITEAPI_ENV. The fallback must stay sandbox
    // and must never reach production.
    vi.stubEnv("LITEAPI_ENV", "");
    vi.stubEnv("LITEAPI_API_KEY", "sandbox-key-should-stay-server");
    const response = await prebook(
      request("http://localhost/api/checkout/prebook", {
        offerId: "offer-1",
        clientReference: reference,
        environment: "production",
      }),
    );
    expect(response.status).toBe(200);
    expect(vi.mocked(prebookRate)).toHaveBeenCalledWith(
      expect.anything(),
      { environment: "sandbox" },
    );
  });

  it("does not return the secret for clientReference alone, a second use, or another session", async () => {
    const created = await createStay();
    const token = created.json.checkoutToken as string;

    const bare = await prebook(
      request("http://localhost/api/checkout/prebook", {
        offerId: "offer-1",
        clientReference: reference,
      }),
    );
    const bareJson = await bare.json();
    expect(bareJson).not.toHaveProperty("secretKey");
    expect(JSON.stringify(bareJson)).not.toContain(SECRET);

    const replay = await prebook(
      request("http://localhost/api/checkout/prebook", {
        offerId: "offer-1",
        clientReference: reference,
        checkoutToken: token,
      }),
    );
    expect((await replay.json()).secretKey).toBe(SECRET);

    const again = await prebook(
      request("http://localhost/api/checkout/prebook", {
        offerId: "offer-1",
        clientReference: reference,
        checkoutToken: token,
      }),
    );
    expect(again.status).toBe(403);
    expect(JSON.stringify(await again.json())).not.toContain(SECRET);

    const other = "22222222-2222-4222-8222-222222222222";
    vi.mocked(prebookRate).mockResolvedValue({
      data: {
        prebookId: "pb_2",
        transactionId: "tr_2",
        secretKey: "pi_other_secret_zzzzzzzzzzzzzzzzzzzz",
        price: 80,
        currency: "USD",
      },
    } as never);
    const second = await prebook(
      request("http://localhost/api/checkout/prebook", {
        offerId: "offer-2",
        clientReference: other,
      }),
    );
    const secondJson = await second.json();
    const crossed = await prebook(
      request("http://localhost/api/checkout/prebook", {
        offerId: "offer-2",
        clientReference: other,
        checkoutToken: token,
      }),
    );
    expect(crossed.status).toBe(403);
    expect(JSON.stringify(await crossed.json())).not.toContain(secondJson.secretKey);
  });

  it("rejects an expired checkout bearer", async () => {
    const created = await createStay();
    const row = state.sessions.get(reference);
    if (!row) throw new Error("session missing");
    row.checkoutTokenExpiresAt = new Date(Date.now() - 1000);
    row.secretRetrievedAt = null;
    const response = await prebook(
      request("http://localhost/api/checkout/prebook", {
        offerId: "offer-1",
        clientReference: reference,
        checkoutToken: created.json.checkoutToken,
      }),
    );
    expect(response.status).toBe(403);
    expect(JSON.stringify(await response.json())).not.toContain(SECRET);
  });

  it("does not confirm a simulated book or a supplier response without CONFIRMED", async () => {
    const created = await createStay();
    const holder = { firstName: "Ada", lastName: "Lovelace", email: "ada@example.com", phone: "+213555000111" };
    vi.mocked(bookRate).mockResolvedValue({
      dryRun: true,
      simulated: true,
      data: { status: "SIMULATED", message: "DRY_RUN: no request was sent to Nuitee" },
    } as never);
    const simulated = await book(
      request("http://localhost/api/checkout/book", {
        prebookId: "pb_1",
        clientReference: reference,
        checkoutToken: created.json.checkoutToken,
        environment: "production",
        transactionId: "from-browser",
        holder,
        guests: [{ occupancyNumber: 1, ...holder }],
      }),
    );
    const simulatedJson = await simulated.json();
    expect(simulatedJson.status).toBe("SIMULATED");
    expect(simulatedJson.confirmed).toBe(false);
    expect(simulatedJson).not.toHaveProperty("secretKey");
    expect(state.sessions.get(reference)?.status).not.toBe("CONFIRMED");
    expect(vi.mocked(bookRate)).toHaveBeenCalledWith(
      expect.objectContaining({ payment: { method: "TRANSACTION_ID", transactionId: "tr_1" } }),
      { environment: "sandbox" },
    );

    vi.mocked(bookRate).mockResolvedValue({ data: { bookingId: "B1", price: 120, currency: "EUR" } } as never);
    const incomplete = await book(
      request("http://localhost/api/checkout/book", {
        prebookId: "pb_1",
        clientReference: reference,
        checkoutToken: created.json.checkoutToken,
        holder,
        guests: [{ occupancyNumber: 1, ...holder }],
      }),
    );
    const incompleteJson = await incomplete.json();
    expect(incompleteJson.confirmed).toBe(false);
    expect(incompleteJson.status).not.toBe("CONFIRMED");
    expect(state.sessions.get(reference)?.status).not.toBe("CONFIRMED");
    expect(state.payments.at(-1)?.status).not.toBe("SUCCEEDED");
  });

  it("confirms only a supplier CONFIRMED booking and then clears the stored secret", async () => {
    const created = await createStay();
    const holder = { firstName: "Ada", lastName: "Lovelace", email: "ada@example.com", phone: "+213555000111" };
    vi.mocked(bookRate).mockResolvedValue({
      data: {
        bookingId: "B9",
        status: "CONFIRMED",
        price: 120,
        currency: "EUR",
        payment: { status: "succeeded" },
      },
    } as never);
    const response = await book(
      request("http://localhost/api/checkout/book", {
        prebookId: "pb_1",
        clientReference: reference,
        checkoutToken: created.json.checkoutToken,
        holder,
        guests: [{ occupancyNumber: 1, ...holder }],
      }),
    );
    const json = await response.json();
    expect(json.confirmed).toBe(true);
    expect(json.status).toBe("CONFIRMED");
    expect(state.sessions.get(reference)?.secretKey).toBeNull();
    expect(state.sessions.get(reference)?.checkoutTokenUsedAt).toBeInstanceOf(Date);
    expect(state.payments.at(-1)?.status).toBe("SUCCEEDED");
    expect(JSON.stringify(state.logs)).not.toContain(SECRET);
    expect(vi.mocked(fetch)).not.toHaveBeenCalled();
  });
});
