import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { sqlStatements } from "@/lib/db/ensure-mariadb";

describe("mariadb schema files", () => {
  it("keeps the init script and the decimal changes as separate MariaDB statements", () => {
    const init = sqlStatements(readFileSync("prisma/mariadb/migrations/0001_init/migration.sql", "utf8"));
    const money = sqlStatements(readFileSync("prisma/mariadb/migrations/0002_money_decimal/migration.sql", "utf8"));
    expect(init.some((statement) => statement.includes("CREATE TABLE `AdminUser`"))).toBe(true);
    expect(init.join("\n")).not.toMatch(/postgresql|pg_advisory/i);
    expect(money).toHaveLength(8);
    expect(money[0]).toContain("DECIMAL(18,3)");
  });
});
