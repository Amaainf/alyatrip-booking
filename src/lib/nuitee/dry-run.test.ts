import { afterEach, describe, expect, it, vi } from "vitest";

describe("NUITEE_DRY_RUN", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
    delete process.env.NUITEE_DRY_RUN;
  });

  it("does not send a write when the flag is on, even if the body asks for a real call", async () => {
    process.env.NUITEE_DRY_RUN = "true";
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { nuiteeFetch } = await import("@/lib/nuitee/client");
    const result = await nuiteeFetch<Record<string, unknown>>("/bookings/B1", {
      method: "PUT",
      body: JSON.stringify({ dryRun: false }),
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.dryRun).toBe(true);
    expect(result.simulated).toBe(true);
  });

  it("sends a hotel rate search to the sandbox while dry-run stays on", async () => {
    process.env.NUITEE_DRY_RUN = "true";
    process.env.LITEAPI_API_KEY = "sandbox-key";
    process.env.LITEAPI_PROD_API_KEY = "prod-key";
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ data: [] }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const { nuiteePost } = await import("@/lib/nuitee/client");
    await nuiteePost("/hotels/rates", { occupancies: [{ adults: 2 }] }, { environment: "production" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as unknown as [URL, RequestInit];
    expect(init.method).toBe("POST");
    expect(new Headers(init.headers).get("X-API-Key")).toBe("sandbox-key");
  });

  it("still blocks a booking write while dry-run is on", async () => {
    process.env.NUITEE_DRY_RUN = "true";
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { nuiteePost } = await import("@/lib/nuitee/client");
    const result = await nuiteePost<Record<string, unknown>>("/rates/book", { prebookId: "p1" });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.simulated).toBe(true);
  });

  it("sends the write only when the server flag is exactly false", async () => {
    process.env.NUITEE_DRY_RUN = "false";
    process.env.LITEAPI_API_KEY = "test-key";
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ data: { ok: true } }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const { nuiteePost } = await import("@/lib/nuitee/client");
    await nuiteePost("/bookings/B1", { id: "B1" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [URL, RequestInit];
    expect(String(url)).toContain("/bookings/B1");
    expect(init.method).toBe("POST");
  });
});
