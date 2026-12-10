import { createHash } from "node:crypto";

export type Engine = "postgres" | "mysql" | "sqlite";

/** Which driver may open this URL. A MySQL URL never selects the PostgreSQL driver. */
export function driverFor(url: string): "pg" | "mariadb" | "sqlite" {
  const engine = databaseEngine(url);
  if (engine === "mysql") return "mariadb";
  if (engine === "sqlite") return "sqlite";
  return "pg";
}

/** postgresql stays the local reference. mysql and mariadb share one engine. */
export function databaseEngine(url?: string): Engine {
  const value = (url ?? process.env["DATABASE_URL"] ?? "").trim();
  if (value.startsWith("file:")) return "sqlite";
  if (value.startsWith("mysql:") || value.startsWith("mariadb:")) return "mysql";
  return "postgres";
}

/** MariaDB GET_LOCK names are limited to 64 characters. */
export function mysqlLockName(parts: string[]): string {
  const digest = createHash("sha256").update(parts.join("\0")).digest("hex").slice(0, 32);
  return `alya-${digest}`;
}

export function invoiceNumber(year: number, value: number): string {
  return `AT-${year}-${String(value).padStart(4, "0")}`;
}

/**
 * Statement text used by the MariaDB branch.
 * The live call binds the id through the Prisma client of the active provider.
 * The first insert sets value to 1. A duplicate increments the locked row.
 * The following SELECT reads that value in the same transaction.
 * LAST_INSERT_ID() is not used: this table has no autoincrement column.
 */
export function mysqlInvoiceSql(): { bump: string; read: string } {
  return {
    bump: "INSERT INTO OfficeCounter (id, value) VALUES (?, 1) ON DUPLICATE KEY UPDATE value = value + 1",
    read: "SELECT value FROM OfficeCounter WHERE id = ?",
  };
}

export function postgresInvoiceSql(): string {
  return 'INSERT INTO "OfficeCounter" ("id", "value") VALUES ($1, 1) ON CONFLICT ("id") DO UPDATE SET "value" = "OfficeCounter"."value" + 1 RETURNING "value"';
}

type LockTx = {
  $queryRaw: (query: TemplateStringsArray, ...values: unknown[]) => Promise<unknown>;
  $executeRaw: (query: TemplateStringsArray, ...values: unknown[]) => Promise<unknown>;
};

function lockHeld(value: unknown): boolean {
  return Number(value) === 1;
}

/**
 * Session lock on the transaction connection.
 * RELEASE_LOCK runs if the lock was acquired, including when work throws.
 * A refused lock is not released: this connection does not hold it.
 * GET_LOCK is not transaction-scoped. The caller must use one Prisma transaction
 * so acquire, work and release share the pooled connection.
 */
export async function withMysqlLock<T>(tx: LockTx, name: string, work: () => Promise<T>): Promise<T> {
  const rows = (await tx.$queryRaw`SELECT GET_LOCK(${name}, 10) AS got`) as { got?: unknown }[];
  if (!lockHeld(rows[0]?.got)) {
    throw new Error("Verrou MariaDB non obtenu.");
  }
  try {
    return await work();
  } finally {
    await tx.$executeRaw`SELECT RELEASE_LOCK(${name})`;
  }
}
