import { hashPassword } from "@/lib/auth/password";
import { prisma } from "@/lib/prisma";

export function adminCredentials(env: NodeJS.ProcessEnv = process.env) {
  const email = env["ADMIN_EMAIL"]?.trim().toLowerCase() ?? "";
  const password = env["ADMIN_PASSWORD"] ?? "";
  if (!email || password.length < 12) return null;
  return { email, password };
}

let pending: Promise<void> | null = null;
let warnedShortPassword = false;

/** Creates the first office admin from the environment. An existing account is left unchanged. */
export function ensureAdminUser() {
  const credentials = adminCredentials();
  if (!credentials) {
    const password = process.env["ADMIN_PASSWORD"] ?? "";
    if (!warnedShortPassword && password.length > 0 && password.length < 12) {
      warnedShortPassword = true;
      console.error("ADMIN_PASSWORD must be at least 12 characters. No admin was created.");
    }
    return Promise.resolve();
  }
  if (!pending) {
    pending = apply(credentials).catch((error: unknown) => {
      pending = null;
      const message = error instanceof Error ? error.message : "Admin was not created.";
      console.error(message.replace(/mysql:\/\/\S+/gi, "mysql://redacted"));
      throw error;
    });
  }
  return pending;
}

async function apply(credentials: { email: string; password: string }) {
  const existing = await prisma.adminUser.findUnique({ where: { email: credentials.email } });
  if (existing) return;
  const passwordHash = await hashPassword(credentials.password);
  try {
    await prisma.adminUser.create({
      data: { email: credentials.email, passwordHash, role: "ADMIN", active: true },
    });
  } catch (error) {
    const again = await prisma.adminUser.findUnique({ where: { email: credentials.email } });
    if (again) return;
    throw error;
  }
  console.log("Office admin is ready.");
}
