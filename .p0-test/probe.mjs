import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.ts";
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });
try {
  const n = await prisma.adminUser.count();
  console.log("adminUser.count =", n);
  const row = await prisma.prebookSession.create({ data: { clientReference: "probe_" + Date.now(), product: "HOTEL" } });
  console.log("prebookSession.create OK", row.id);
  await prisma.prebookSession.delete({ where: { id: row.id } });
  console.log("delete OK");
} catch (e) { console.log("KO:", e.message.slice(0,200)); }
await prisma.$disconnect();
