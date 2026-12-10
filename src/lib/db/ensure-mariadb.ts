import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { databaseEngine } from "@/lib/db/dialect";
import { prisma } from "@/lib/prisma";

const FILES = ["0001_init/migration.sql", "0002_money_decimal/migration.sql", "0003_travel_catalogue/migration.sql"];

function migrationFile(name: string) {
  const roots = [process.cwd(), path.join(process.cwd(), ".next", "standalone")];
  for (const root of roots) {
    const file = path.join(root, "prisma", "mariadb", "migrations", name);
    if (existsSync(file)) return file;
  }
  return "";
}

export function sqlStatements(sql: string) {
  return sql
    .split(/;\s*\n/)
    .map((part) => part.replace(/^--.*$/gm, "").trim())
    .filter(Boolean);
}

let pending: Promise<void> | null = null;

/** Creates the MariaDB tables when this database is still empty. PostgreSQL is left untouched. */
export function ensureMariaDbSchema() {
  if (databaseEngine() !== "mysql") return Promise.resolve();
  if (!pending) {
    pending = apply().catch((error: unknown) => {
      pending = null;
      const message = error instanceof Error ? error.message : "MariaDB schema was not applied.";
      console.error(message.replace(/mysql:\/\/\S+/gi, "mysql://redacted"));
      throw error;
    });
  }
  return pending;
}

async function tableExists(name: string) {
  const found = await prisma.$queryRaw<{ n: number }[]>`
    SELECT COUNT(*) AS n FROM information_schema.tables
    WHERE table_schema = DATABASE() AND table_name = ${name}
  `;
  return Number(found[0]?.n ?? 0) > 0;
}

async function applyFile(name: string) {
  const file = migrationFile(name);
  if (!file) throw new Error(`MariaDB migration file is missing: ${name}`);
  for (const statement of sqlStatements(readFileSync(file, "utf8"))) {
    await prisma.$executeRawUnsafe(statement);
  }
}

async function apply() {
  const hasAdmin = await tableExists("AdminUser");
  if (!hasAdmin) {
    for (const name of FILES) await applyFile(name);
    return;
  }
  if (!(await tableExists("TravelOffer"))) {
    await applyFile("0003_travel_catalogue/migration.sql");
  }
}
