import { afterEach, describe, expect, it, vi } from "vitest";
import { resetPublicLimits } from "@/lib/http/public-guard";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    prebookSession: {
      findUnique: async () => null,
      create: async () => {
        throw new Error("not stored");
      },
      updateMany: async () => ({ count: 0 }),
    },
    sessionLog: { create: async () => ({}) },
  },
}));

vi.mock("@/lib/booking/record", () => ({
  appendOpsEvent: vi.fn(async () => undefined),
  saveBookingRecord: vi.fn(async () => undefined),
}));

import { POST as prebook } from "@/app/api/checkout/prebook/route";

describe("checkout dry run", () => {
  afterEach(() => {
    resetPublicLimits();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("returns SIMULATED before fetch when the browser asks for a real production prebook", async () => {
    vi.stubEnv("NUITEE_DRY_RUN", "true");
    vi.stubEnv("LITEAPI_ENV", "sandbox");
    vi.stubEnv("LITEAPI_API_KEY", "sandbox-key-should-stay-server");
    vi.stubEnv("LITEAPI_PROD_API_KEY", "prod-key-not-used");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await prebook(
      new Request("http://localhost/api/checkout/prebook", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          offerId: "offer-1",
          clientReference: "11111111-1111-4111-8111-111111111111",
          environment: "production",
          usePaymentSdk: true,
        }),
      }),
    );
    const json = await response.json();
    expect(response.status).toBe(200);
    expect(json.status).toBe("SIMULATED");
    expect(json).not.toHaveProperty("secretKey");
    expect(JSON.stringify(json)).not.toContain("sandbox-key-should-stay-server");
    expect(JSON.stringify(json)).not.toContain("prod-key-not-used");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
