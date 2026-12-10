import { afterEach, describe, expect, it } from "vitest";
import { createMariaDbClient, createPostgresClient } from "@/lib/prisma";
import { databaseEngine, driverFor, invoiceNumber, mysqlInvoiceSql, mysqlLockName, postgresInvoiceSql, withMysqlLock } from "@/lib/db/dialect";

const previous = process.env.DATABASE_URL;

afterEach(() => {
  process.env.DATABASE_URL = previous;
});

describe("database engine", () => {
  it("keeps postgres and sqlite apart from mariadb", () => {
    expect(databaseEngine("postgresql://localhost/booking")).toBe("postgres");
    expect(databaseEngine("file:./dev.db")).toBe("sqlite");
    expect(databaseEngine("mysql://localhost/booking")).toBe("mysql");
    expect(databaseEngine("mariadb://localhost/booking")).toBe("mysql");
    expect(driverFor("mysql://127.0.0.1/booking")).toBe("mariadb");
    expect(driverFor("postgresql://127.0.0.1/booking")).toBe("pg");
    expect(() => createPostgresClient("mysql://127.0.0.1:3307/booking")).toThrow(/PostgreSQL/);
    expect(() => createMariaDbClient("postgresql://127.0.0.1:5432/booking")).toThrow(/MariaDB/);
  });

  it("builds a MariaDB invoice statement without PostgreSQL syntax", () => {
    const sql = mysqlInvoiceSql();
    expect(sql.bump).toContain("ON DUPLICATE KEY UPDATE value = value + 1");
    expect(sql.bump).not.toContain("ON CONFLICT");
    expect(sql.bump).not.toContain("RETURNING");
    expect(sql.read).toContain("SELECT value FROM OfficeCounter");
    expect(postgresInvoiceSql()).toContain("ON CONFLICT");
    expect(invoiceNumber(2026, 12)).toBe("AT-2026-0012");
  });

  it("keeps MariaDB lock names within 64 characters", () => {
    const name = mysqlLockName(["users.update", "target-with-a-long-identifier"]);
    expect(name.startsWith("alya-")).toBe(true);
    expect(name.length).toBeLessThanOrEqual(64);
    expect(name).not.toContain("users.update");
  });

  it("releases a MariaDB lock when the work throws", async () => {
    const events: string[] = [];
    const tx = {
      $queryRaw: async () => {
        events.push("get");
        return [{ got: 1 }];
      },
      $executeRaw: async () => {
        events.push("release");
      },
    };
    await expect(
      withMysqlLock(tx, "alya-last-admin", async () => {
        events.push("work");
        throw new Error("stop");
      }),
    ).rejects.toThrow("stop");
    expect(events).toEqual(["get", "work", "release"]);
  });

  it("does not release a lock that was not acquired", async () => {
    const events: string[] = [];
    const tx = {
      $queryRaw: async () => {
        events.push("get");
        return [{ got: 0 }];
      },
      $executeRaw: async () => {
        events.push("release");
      },
    };
    await expect(withMysqlLock(tx, "alya-last-admin", async () => "no")).rejects.toThrow("Verrou MariaDB non obtenu.");
    expect(events).toEqual(["get"]);
  });
});
