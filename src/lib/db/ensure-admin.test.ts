import { describe, expect, it } from "vitest";
import { adminCredentials } from "@/lib/db/ensure-admin";

describe("admin credentials", () => {
  it("accepts a long password and ignores a short one", () => {
    expect(adminCredentials({ ADMIN_EMAIL: "Admin@Example.com", ADMIN_PASSWORD: "a".repeat(12) })).toEqual({
      email: "admin@example.com",
      password: "a".repeat(12),
    });
    expect(adminCredentials({ ADMIN_EMAIL: "admin@example.com", ADMIN_PASSWORD: "short" })).toBeNull();
    expect(adminCredentials({})).toBeNull();
  });
});
