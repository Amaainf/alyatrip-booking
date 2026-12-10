import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaClient as MariaPrismaClient } from "@/generated/prisma-mariadb/client";
import { driverFor } from "@/lib/db/dialect";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function logLevels() {
  return process.env.NODE_ENV === "development" ? (["warn", "error"] as const) : (["error"] as const);
}

/** Opens MariaDB only. A PostgreSQL URL is refused before any connection. */
export function createMariaDbClient(connectionString: string) {
  if (driverFor(connectionString) !== "mariadb") {
    throw new Error("Refusing to open a non-MySQL URL with the MariaDB client.");
  }
  return new MariaPrismaClient({
    adapter: new PrismaMariaDb(connectionString),
    log: [...logLevels()],
  });
}

/** Opens PostgreSQL only. A MySQL URL is refused before any connection. */
export function createPostgresClient(connectionString: string) {
  if (driverFor(connectionString) !== "pg") {
    throw new Error("Refusing to open a MySQL URL with the PostgreSQL client.");
  }
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
    log: [...logLevels()],
  } as ConstructorParameters<typeof PrismaClient>[0]);
}

function createClient() {
  const connectionString = process.env["DATABASE_URL"] ?? "postgresql://localhost:5432/booking";
  const driver = driverFor(connectionString);
  if (driver === "mariadb") {
    return createMariaDbClient(connectionString) as unknown as PrismaClient;
  }
  if (driver === "sqlite") {
    return new PrismaClient({
      adapter: new PrismaBetterSqlite3({
        url: connectionString.replace(/^file:/, ""),
      }),
      log: [...logLevels()],
    } as ConstructorParameters<typeof PrismaClient>[0]);
  }
  return createPostgresClient(connectionString);
}

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
