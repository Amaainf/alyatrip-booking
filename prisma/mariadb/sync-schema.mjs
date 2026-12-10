import { readFileSync, writeFileSync } from "node:fs";

const source = readFileSync(new URL("../schema.prisma", import.meta.url), "utf8");
const schema = source
  .replace('provider = "postgresql"', 'provider = "mysql"')
  .replace('output   = "../src/generated/prisma"', 'output   = "../../src/generated/prisma-mariadb"')
  .replace(
    "//   - This schema is the PostgreSQL reference. Do not change its provider.\n//   - Hostinger MariaDB uses prisma/mariadb/schema.prisma and prisma/mariadb/migrations.\n//     Those migrations must never be applied to this database.",
    "//   - MariaDB copy for Hostinger. Generated from prisma/schema.prisma.\n//   - Apply only prisma/mariadb/migrations, and only on MariaDB.\n//   - Regenerate with: node prisma/mariadb/sync-schema.mjs",
  );
const mariadb = schema.replaceAll("@db.Text // payload", "@db.LongText");
if (!schema.includes('provider = "mysql"') || schema.includes('provider = "postgresql"')) {
  throw new Error("MariaDB schema was not switched off PostgreSQL.");
}
writeFileSync(new URL("./schema.prisma", import.meta.url), mariadb);
