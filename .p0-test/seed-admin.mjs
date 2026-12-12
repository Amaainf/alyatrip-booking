// Creates the test-only admin the step9 guard test expects. Test database only.
import { Client } from "pg";
import { createHash } from "node:crypto";
const c = new Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
const hash = createHash("sha256").update("test-only").digest("hex");
const r = await c.query(
  `insert into "AdminUser" (id, email, "passwordHash", role, active, "createdAt")
   values ($1,$2,$3,'ADMIN',true,now()) on conflict (email) do nothing returning id`,
  ["p0-test-admin", "p0-test-admin@alyatrip.local", hash],
);
console.log("admin:", r.rowCount > 0 ? "created" : "already present");
const a = await c.query(`select count(*)::int n from "AdminUser" where role='ADMIN' and active`);
console.log("active admins:", a.rows[0].n);
await c.end();
