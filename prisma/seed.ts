import "dotenv/config";
import { hashPassword } from "../src/lib/auth/password";
import { prisma } from "../src/lib/prisma";
import { seedTravelCatalogue } from "../src/lib/travel/catalog-seed";

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;

if (!email || !password) {
  console.error("ADMIN_EMAIL and ADMIN_PASSWORD are required. No default admin is created.");
  process.exit(1);
}

if (password.length < 12) {
  console.error("ADMIN_PASSWORD must be at least 12 characters.");
  process.exit(1);
}

async function main(adminEmail: string, adminPassword: string) {
  const existing = await prisma.adminUser.findUnique({ where: { email: adminEmail } });
  if (existing) {
    console.log("Admin already exists. Password was left unchanged.");
  } else {
    const passwordHash = await hashPassword(adminPassword);
    await prisma.adminUser.create({
      data: { email: adminEmail, passwordHash, role: "ADMIN", active: true },
    });
    console.log("Admin created.");
  }

  const travel = await seedTravelCatalogue();
  console.log(`Travel catalogue: created=${travel.created} skipped=${travel.skipped}`);
}

main(email, password)
  .catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : "Seed failed");
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
