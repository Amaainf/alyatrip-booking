import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { acceptInvite, createInvite, previewInvite } from "@/lib/auth/invites";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { commitUserChange } from "@/lib/auth/users";
import { issueDocument } from "@/lib/booking/doc-store";
import { withMysqlLock } from "@/lib/db/dialect";
import { moneyJson } from "@/lib/booking/money";
import { isNuiteeDryRun } from "@/lib/nuitee/client";
import { createMariaDbClient } from "@/lib/prisma";

const url = process.env.MARIADB_TEST_URL ?? "";
const draft = {
  guest: "Test Office",
  email: "office-test@example.com",
  title: "Séjour test",
  when: "2026-12-10",
  amount: 10,
  currency: "EUR",
  price: "10 EUR",
  status: "CONFIRMED",
  payment: "paid",
  reference: "step12",
};

type SqlClient = ReturnType<typeof createMariaDbClient>;

function statements(sql: string) {
  return sql
    .split(/;\s*\n/)
    .map((part) => part.replace(/^--.*$/gm, "").trim())
    .filter(Boolean);
}

describe.skipIf(!url)("step 12 mariadb", () => {
  let client: SqlClient;
  const summary: Record<string, string | number | boolean> = {};

  beforeAll(async () => {
    client = createMariaDbClient(url);
    const version = await client.$queryRaw<{ version: string }[]>`SELECT VERSION() AS version`;
    summary.version = String(version[0]?.version ?? "");
    const ready = await client.$queryRaw<{ n: number }[]>`
      SELECT COUNT(*) AS n FROM information_schema.tables
      WHERE table_schema = DATABASE() AND table_name = 'OfficeCounter'
    `;
    if (Number(ready[0]?.n ?? 0) === 0) {
      const sql = readFileSync("prisma/mariadb/migrations/0001_init/migration.sql", "utf8");
      for (const statement of statements(sql)) {
        await client.$executeRawUnsafe(statement);
      }
    }
    const charset = await client.$queryRaw<{ charset: string }[]>`
      SELECT DEFAULT_CHARACTER_SET_NAME AS charset FROM information_schema.SCHEMATA
      WHERE SCHEMA_NAME = DATABASE()
    `;
    summary.charset = String(charset[0]?.charset ?? "");
    const columns = await client.$queryRaw<{ name: string; kind: string; prec: number | null }[]>`
      SELECT COLUMN_NAME AS name, DATA_TYPE AS kind, DATETIME_PRECISION AS prec
      FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND (
          (TABLE_NAME = 'OfficeDocument' AND COLUMN_NAME = 'body')
          OR (TABLE_NAME = 'PrebookSession' AND COLUMN_NAME = 'requestPayload')
          OR (TABLE_NAME = 'OfficeDocument' AND COLUMN_NAME = 'createdAt')
        )
    `;
    summary.columns = columns.map((column) => `${column.name}:${column.kind}:${column.prec ?? ""}`).join(",");
    const priceColumn = await client.$queryRaw<{ kind: string; scale: number | null }[]>`
      SELECT DATA_TYPE AS kind, NUMERIC_SCALE AS scale
      FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'PrebookSession' AND COLUMN_NAME = 'price'
    `;
    if (String(priceColumn[0]?.kind ?? "") !== "decimal" || Number(priceColumn[0]?.scale ?? -1) !== 3) {
      const moneySql = readFileSync("prisma/mariadb/migrations/0002_money_decimal/migration.sql", "utf8");
      for (const statement of statements(moneySql)) {
        await client.$executeRawUnsafe(statement);
      }
    }
    summary.priceColumn = "decimal:3";
  }, 120_000);

  afterAll(async () => {
    if (!client) return;
    mkdirSync("artifacts/step12", { recursive: true });
    writeFileSync("artifacts/step12/summary.json", JSON.stringify(summary, null, 2));
    await client.$disconnect();
  });

  it("stores a three-decimal amount and returns it as a JSON string", async () => {
    await client.prebookSession.create({
      data: { id: "step12-money", clientReference: "step12-money", product: "HOTEL", price: "10.125", currency: "KWD" },
    });
    const read = await client.prebookSession.findUnique({ where: { id: "step12-money" } });
    expect(moneyJson(read?.price)).toBe("10.125");
    expect(JSON.stringify({ price: moneyJson(read?.price) })).toBe('{"price":"10.125"}');
    await client.prebookSession.delete({ where: { id: "step12-money" } });
  });

  it("stores French and Arabic text", async () => {
    const text = "Séjour à l'hôtel — رحلة";
    await client.prebookSession.create({
      data: { id: "step12-text", clientReference: "step12-text", product: "HOTEL", requestPayload: text },
    });
    const row = await client.prebookSession.findUnique({ where: { id: "step12-text" }, select: { requestPayload: true } });
    expect(row?.requestPayload).toBe(text);
    await client.prebookSession.delete({ where: { id: "step12-text" } });
  });

  it("rejects a payment whose booking does not exist", async () => {
    await expect(client.payment.create({
      data: { id: "step12-pay", method: "CREDIT", status: "CREATED", bookingId: "step12-missing-booking" },
    })).rejects.toBeTruthy();
  });

  it("keeps decimal sums exact and shows binary float drift", async () => {
    await client.$executeRawUnsafe("DROP TABLE IF EXISTS step12_money");
    await client.$executeRawUnsafe(
      "CREATE TABLE step12_money (id INT PRIMARY KEY, cents DECIMAL(14,2) NOT NULL, approx DOUBLE NOT NULL)",
    );
    await client.$executeRawUnsafe(
      "INSERT INTO step12_money (id, cents, approx) VALUES (1, 0.10, 0.10), (2, 0.10, 0.10), (3, 0.10, 0.10)",
    );
    const rows = await client.$queryRaw<{ cents: string; approx: number; prec?: number }[]>`
      SELECT CAST(SUM(cents) AS CHAR) AS cents, SUM(approx) AS approx FROM step12_money
    `;
    summary.decimalSum = String(rows[0]?.cents);
    summary.doubleSum = Number(rows[0]?.approx);
    expect(String(rows[0]?.cents)).toBe("0.30");
    const product = await client.$queryRaw<{ value: string }[]>`SELECT CAST(19.99 * 3 AS CHAR) AS value`;
    expect(String(product[0]?.value)).toBe("59.97");
    await client.$executeRawUnsafe("DROP TABLE step12_money");
  });

  it("gives twelve concurrent invoices twelve numbers and rolls a failed bump back", async () => {
    delete process.env.OFFICE_DATA_DIR;
    process.env.AGENCY_LEGAL_NAME = "Alya Trip Test";
    process.env.AGENCY_ADDRESS = "Adresse de test";
    process.env.AGENCY_TAX_ID = "TEST-STEP12";
    const stamp = Date.now();
    const ids = Array.from({ length: 12 }, (_, index) => `step12-${stamp}-${index}`);
    const db = { client, engine: "mysql" as const };
    const issued = await Promise.all(ids.map((bookingId) => issueDocument({
      kind: "invoice",
      product: "stay",
      bookingId,
      locale: "fr",
      draftInput: { ...draft, id: bookingId },
    }, db)));
    const numbers = issued.map((row) => (row.ok ? row.doc.number : ""));
    expect(numbers.every((number) => /^AT-\d{4}-\d{4}$/.test(number))).toBe(true);
    expect(new Set(numbers).size).toBe(12);
    const before = await client.officeCounter.findUnique({ where: { id: "step12-rollback" } });
    await expect(client.$transaction(async (tx) => {
      await tx.$executeRaw`
        INSERT INTO OfficeCounter (id, value) VALUES ('step12-rollback', 1)
        ON DUPLICATE KEY UPDATE value = value + 1
      `;
      throw new Error("rollback");
    })).rejects.toThrow("rollback");
    const after = await client.officeCounter.findUnique({ where: { id: "step12-rollback" } });
    expect(after?.value ?? null).toBe(before?.value ?? null);
    await client.officeDocument.deleteMany({ where: { bookingId: { startsWith: `step12-${stamp}-` } } });
  });

  it("keeps one admin, refuses self-demotion, and releases a lock after an error", async () => {
    const first = await client.adminUser.create({
      data: { email: `step12-a-${Date.now()}@alyatrip.local`, role: "ADMIN", active: true, passwordHash: "not-a-login-hash" },
      select: { id: true },
    });
    const second = await client.adminUser.create({
      data: { email: `step12-b-${Date.now()}@alyatrip.local`, role: "ADMIN", active: true, passwordHash: "not-a-login-hash" },
      select: { id: true },
    });
    const db = { client, engine: "mysql" as const };
    const self = await commitUserChange({
      actorId: first.id,
      targetId: first.id,
      nextRole: "SUPERVISOR",
      nextActive: true,
    }, db);
    expect(self.ok).toBe(false);
    const [left, right] = await Promise.all([
      commitUserChange({ actorId: second.id, targetId: first.id, nextRole: "AGENT", nextActive: true }, db),
      commitUserChange({ actorId: first.id, targetId: second.id, nextRole: "AGENT", nextActive: true }, db),
    ]);
    const winners = [left, right].filter((row) => row.ok).length;
    const admins = await client.adminUser.count({ where: { role: "ADMIN", active: true, id: { in: [first.id, second.id] } } });
    expect(winners).toBe(1);
    expect(admins).toBe(1);
    await expect(client.$transaction(async (tx) => withMysqlLock(tx, "alya-step12-throw", async () => {
      throw new Error("boom");
    }))).rejects.toThrow("boom");
    const locked = await client.$queryRaw<{ got: number }[]>`SELECT GET_LOCK('alya-step12-throw', 2) AS got`;
    summary.lockAfterError = Number(locked[0]?.got);
    expect(Number(locked[0]?.got)).toBe(1);
    await client.$executeRaw`SELECT RELEASE_LOCK('alya-step12-throw')`;
    await client.adminUser.deleteMany({ where: { id: { in: [first.id, second.id] } } });
  });

  it("releases a lock when the holding client disconnects", async () => {
    const hold = createMariaDbClient(url);
    await hold.$executeRaw`SELECT GET_LOCK('alya-step12-drop', 2)`;
    await hold.$disconnect();
    const next = await client.$queryRaw<{ got: number }[]>`SELECT GET_LOCK('alya-step12-drop', 3) AS got`;
    summary.lockAfterDisconnect = Number(next[0]?.got);
    expect(Number(next[0]?.got)).toBe(1);
    await client.$executeRaw`SELECT RELEASE_LOCK('alya-step12-drop')`;
  });

  it("accepts one invite, refuses a second and an expired token, and stores a password hash", async () => {
    delete process.env.OFFICE_DATA_DIR;
    process.env.SMTP_HOST = "smtp.example.test";
    const db = client as unknown as Parameters<typeof createInvite>[0]["client"];
    const created = await createInvite({ email: `step12-${Date.now()}@alyatrip.local`, role: "AGENT", client: db });
    expect(created.token).toBeTruthy();
    const now = new Date();
    const [first, second] = await Promise.all([
      acceptInvite(created.token!, now, db),
      acceptInvite(created.token!, now, db),
    ]);
    expect([first.ok, second.ok].filter(Boolean).length).toBe(1);
    const expired = await createInvite({
      email: `step12-old-${Date.now()}@alyatrip.local`,
      role: "AGENT",
      now: new Date("2020-01-01T00:00:00Z"),
      client: db,
    });
    const old = await previewInvite(expired.token!, new Date(), db);
    expect(old.ok).toBe(false);
    const invalid = await previewInvite("not-a-token", new Date(), db);
    expect(invalid.ok).toBe(false);
    const passwordHash = await hashPassword("step12-password-ok");
    expect(passwordHash).not.toBe("step12-password-ok");
    expect(await verifyPassword("step12-password-ok", passwordHash)).toBe(true);
    const user = await client.adminUser.create({
      data: { email: `step12-login-${Date.now()}@alyatrip.local`, role: "AGENT", active: true, passwordHash },
      select: { id: true, passwordHash: true },
    });
    expect(user.passwordHash.startsWith("$2")).toBe(true);
    await client.adminUser.delete({ where: { id: user.id } });
    await client.officeInvite.deleteMany({ where: { email: { contains: "step12-" } } });
  });

  it("writes an audit row and keeps supplier writes disabled", async () => {
    expect(isNuiteeDryRun()).toBe(true);
    const row = await client.auditLog.create({
      data: {
        id: `step12-audit-${Date.now()}`,
        action: "step12.probe",
        targetType: "test",
        targetId: "step12",
        environment: "SANDBOX",
        status: "DRY_RUN",
        requestId: "step12",
      },
      select: { id: true, status: true },
    });
    const stored = await client.auditLog.findUnique({ where: { id: row.id }, select: { status: true } });
    expect(stored?.status).toBe("DRY_RUN");
    await client.auditLog.delete({ where: { id: row.id } });
  });
});
