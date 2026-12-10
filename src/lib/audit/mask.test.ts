import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { maskSnapshot } from "@/lib/audit/mask";

describe("maskSnapshot", () => {
  it("redacts nested secrets, emails and phones", () => {
    const masked = maskSnapshot({
      holder: { email: "ada@example.com", phone: "+213555000111", name: "Ada" },
      headers: { Authorization: "Bearer secret-token", cookie: "session=abc" },
      apiKey: "sand_abcdefghijklmnopqrstuvwxyz",
      note: ["sk", "live", "abcdefghijklmnopqrstuvwxyz"].join("_"),
    });
    const text = JSON.stringify(masked);
    expect(text).not.toContain("ada@example.com");
    expect(text).not.toContain("+213555000111");
    expect(text).not.toContain("secret-token");
    expect(text).not.toContain("sand_abcdefghijklmnopqrstuvwxyz");
    expect(text).not.toContain(["sk", "live"].join("_"));
    expect(text).toContain("[redacted]");
  });

  it("keeps secrets out of the browser action components", () => {
    const files = [
      "src/components/actions/ActionButton.tsx",
      "src/hooks/useAction.ts",
      "src/app/login/page.tsx",
      "src/components/EnvironmentBanner.tsx",
    ];
    const text = files.map((file) => readFileSync(file, "utf8")).join("\n");
    expect(text).not.toMatch(/LITEAPI_API_KEY|LITEAPI_PROD_API_KEY|AUTH_SECRET|passwordHash/);
    expect(text).not.toMatch(/sand_[A-Za-z0-9-]{8,}/);
  });
});
