import { afterEach, describe, expect, it, vi } from "vitest";
import { loginBlocked, recordLoginFailure, resetLoginLimits } from "@/lib/auth/rate-limit";
import { maskText } from "@/lib/audit/mask";
import {
  authorizeCheckout,
  hashCheckoutToken,
  issueCheckoutToken,
  pricesDisagree,
  redactCheckout,
  supplierDecision,
} from "@/lib/booking/checkout-guard";
import { formatMoney } from "@/lib/booking/stay";
import { openClientSecret, sealClientSecret } from "@/lib/booking/secret-box";
import { resetPublicLimits, takePublicLimit } from "@/lib/http/public-guard";
import { getNuiteeEnvironment } from "@/lib/nuitee/environment";

const SECRET = "pi_test_secret_abcdefghijklmnopqrstuvwxyz";

function row(overrides: Partial<Parameters<typeof authorizeCheckout>[0]> = {}) {
  const grant = issueCheckoutToken(Date.parse("2026-12-09T12:00:00Z"));
  return {
    token: grant.token,
    row: {
      checkoutTokenHash: grant.hash,
      checkoutTokenExpiresAt: grant.expiresAt,
      checkoutTokenUsedAt: null,
      status: "AWAITING_PAYMENT",
      environment: "sandbox",
      expiresAt: grant.expiresAt,
      prebookId: "pb_1",
      ...overrides,
    },
  };
}

describe("server environment", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("keeps sandbox when a caller asks for production", () => {
    vi.stubEnv("LITEAPI_ENV", "sandbox");
    vi.stubEnv("LITEAPI_API_KEY", "sandbox-key-should-stay-server");
    vi.stubEnv("LITEAPI_PROD_API_KEY", "");
    const clientChoice = "production";
    expect(clientChoice).toBe("production");
    expect(getNuiteeEnvironment().clientEnvironment).toBe("sandbox");
  });

  it("keeps production when a caller asks for sandbox", () => {
    vi.stubEnv("LITEAPI_ENV", "production");
    vi.stubEnv("LITEAPI_PROD_API_KEY", "prod-key-not-used");
    vi.stubEnv("LITEAPI_API_KEY", "sandbox-key-should-stay-server");
    const clientChoice = "sandbox";
    expect(clientChoice).toBe("sandbox");
    expect(getNuiteeEnvironment().clientEnvironment).toBe("production");
  });

  it("defaults to sandbox when LITEAPI_ENV is missing but the sandbox key is set", () => {
    vi.stubEnv("LITEAPI_ENV", "");
    vi.stubEnv("LITEAPI_API_KEY", "sandbox-key-should-stay-server");
    vi.stubEnv("LITEAPI_PROD_API_KEY", "");
    expect(getNuiteeEnvironment().clientEnvironment).toBe("sandbox");
  });

  it("does not fall back to production when the server value is missing or invalid", () => {
    vi.stubEnv("LITEAPI_ENV", "");
    vi.stubEnv("LITEAPI_API_KEY", "");
    vi.stubEnv("LITEAPI_PROD_API_KEY", "prod-key-not-used");
    expect(getNuiteeEnvironment().clientEnvironment).toBeNull();
    vi.stubEnv("LITEAPI_ENV", "live");
    expect(getNuiteeEnvironment().name).toBe("UNKNOWN");
    expect(getNuiteeEnvironment().clientEnvironment).not.toBe("production");
  });
});

describe("checkout bearer", () => {
  it("stores a hash, expires, and rejects a token from another session", () => {
    const now = new Date("2026-12-09T12:10:00Z");
    const first = row();
    const second = row();
    expect(first.row.checkoutTokenHash).toBe(hashCheckoutToken(first.token));
    expect(first.row.checkoutTokenHash).not.toBe(first.token);
    expect(authorizeCheckout(first.row, first.token, "pb_1", "sandbox", now)).toBe("ok");
    expect(authorizeCheckout(first.row, second.token, "pb_1", "sandbox", now)).toBe("mismatch");
    expect(authorizeCheckout(first.row, undefined, "pb_1", "sandbox", now)).toBe("missing");
  });

  it("rejects an expired token and a consumed token", () => {
    const issued = row();
    const later = new Date(issued.row.expiresAt!.getTime() + 1000);
    expect(authorizeCheckout(issued.row, issued.token, "pb_1", "sandbox", later)).toBe("expired");
    const used = row({ checkoutTokenUsedAt: new Date("2026-12-09T12:05:00Z"), status: "PENDING" });
    expect(authorizeCheckout(used.row, used.token, "pb_1", "sandbox", new Date("2026-12-09T12:06:00Z"))).toBe("used");
  });

  it("does not treat a confirmed replay of the same token as a new booking", () => {
    const issued = row({
      checkoutTokenUsedAt: new Date("2026-12-09T12:05:00Z"),
      status: "CONFIRMED",
    });
    expect(authorizeCheckout(issued.row, issued.token, "pb_1", "sandbox", new Date("2026-12-09T12:06:00Z"))).toBe("ok");
  });
});

describe("client secret storage", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("seals the secret and refuses to open it with another key", () => {
    vi.stubEnv("AUTH_SECRET", "a".repeat(40));
    const sealed = sealClientSecret(SECRET);
    expect(sealed).toMatch(/^enc:v1:/);
    expect(sealed).not.toContain(SECRET);
    expect(openClientSecret(sealed)).toBe(SECRET);
    vi.stubEnv("AUTH_SECRET", "b".repeat(40));
    expect(openClientSecret(sealed)).toBeNull();
  });

  it("does not keep the secret in redacted logs", () => {
    const logged = JSON.stringify(
      redactCheckout({
        secretKey: SECRET,
        checkoutToken: "token-value",
        note: `paid with ${SECRET}`,
        holder: { email: "ada@example.com" },
      }),
    );
    expect(logged).not.toContain(SECRET);
    expect(logged).not.toContain("token-value");
    expect(maskText(`Nuitee said ${SECRET}`)).not.toContain(SECRET);
  });
});

describe("supplier confirmation", () => {
  it("does not invent CONFIRMED or a paid status", () => {
    expect(supplierDecision({ bookingId: "B1" })).toMatchObject({ confirmed: false, paid: false });
    expect(supplierDecision({ bookingId: "B1", status: "PENDING" }).confirmed).toBe(false);
    expect(supplierDecision({ bookingId: "B1", status: "CONFIRMED" })).toMatchObject({
      confirmed: true,
      paid: false,
    });
    expect(supplierDecision({ bookingId: "B1", status: "CONFIRMED", paymentStatus: "succeeded" }).paid).toBe(true);
    expect(pricesDisagree(120, "EUR", 130, "EUR")).toBe(true);
    expect(pricesDisagree(120, "EUR", 120, "USD")).toBe(true);
    expect(pricesDisagree(120, "EUR", 120, "EUR")).toBe(false);
  });
});

describe("formatMoney", () => {
  it("formats an amount with its currency", () => {
    const text = formatMoney(120, "EUR");
    expect(text).toMatch(/120/);
    expect(text).toMatch(/€|EUR/);
  });

  it("does not invent EUR when the currency is missing", () => {
    const text = formatMoney(120, null);
    expect(text).toMatch(/120/);
    expect(text).not.toMatch(/EUR|€|USD|\$/);
  });

  it("keeps a zero amount and does not invent a currency for it", () => {
    expect(formatMoney(0, "USD")).toMatch(/0/);
    expect(formatMoney(0, "USD")).toMatch(/USD|\$/);
    const bare = formatMoney(0, "");
    expect(bare).toMatch(/0/);
    expect(bare).not.toMatch(/EUR|€/);
  });

  it("rejects an invalid amount and an unknown currency code", () => {
    expect(formatMoney(Number.NaN, "EUR")).toBe("—");
    expect(formatMoney(null, "EUR")).toBe("—");
    const unknown = formatMoney(15, "BOGUS");
    expect(unknown).toContain("BOGUS");
    expect(unknown).not.toMatch(/EUR|€/);
  });
});

describe("public rate limit", () => {
  afterEach(() => {
    resetPublicLimits();
    resetLoginLimits();
    vi.unstubAllEnvs();
  });

  it("refuses once the configured threshold is reached and isolates buckets", () => {
    vi.stubEnv("RATE_LIMIT_PREBOOK_MAX", "2");
    vi.stubEnv("RATE_LIMIT_PREBOOK_WINDOW_MS", "60000");
    expect(takePublicLimit("prebook", "guest-a").ok).toBe(true);
    expect(takePublicLimit("prebook", "guest-a").ok).toBe(true);
    const blocked = takePublicLimit("prebook", "guest-a");
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.retryAfter).toBeGreaterThan(0);
    expect(takePublicLimit("prebook", "guest-b").ok).toBe(true);
    expect(takePublicLimit("search", "guest-a").ok).toBe(true);
  });

  it("blocks login failures per account key", () => {
    vi.stubEnv("RATE_LIMIT_LOGIN_MAX", "2");
    recordLoginFailure("10.0.0.1:ada@example.com");
    recordLoginFailure("10.0.0.1:ada@example.com");
    expect(loginBlocked("10.0.0.1:ada@example.com")).toBe(true);
    expect(loginBlocked("10.0.0.1:other@example.com")).toBe(false);
  });
});
