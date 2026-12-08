import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  const connectionString =
    process.env.DATABASE_URL ?? "postgresql://localhost:5432/booking";

  const log =
    process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"];

  // The adapter must match the datasource provider in prisma/schema.prisma.
  // SQLite for local development, Postgres in production.
  if (connectionString.startsWith("file:")) {
    return new PrismaClient({
      adapter: new PrismaBetterSqlite3({
        url: connectionString.replace(/^file:/, ""),
      }),
      log,
    } as ConstructorParameters<typeof PrismaClient>[0]);
  }

  return new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
    log,
  } as ConstructorParameters<typeof PrismaClient>[0]);
}

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
