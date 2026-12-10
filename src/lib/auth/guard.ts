import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { hasPermission, type Permission } from "@/lib/actions/permissions";
import { readSessionToken, SESSION_COOKIE } from "@/lib/auth/token";
import { prisma } from "@/lib/prisma";

export async function getOfficeUser() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await readSessionToken(token);
  if (!session) return null;
  try {
    const user = await prisma.adminUser.findUnique({ where: { id: session.sub } });
    if (!user || !user.active) return null;
    return user;
  } catch {
    return null;
  }
}

export async function requirePageUser() {
  const user = await getOfficeUser();
  if (!user) redirect("/login");
  return user;
}

export async function requirePermission(permission: Permission) {
  const user = await getOfficeUser();
  if (!user) {
    return { ok: false as const, httpStatus: 401, code: "UNAUTHENTICATED" };
  }
  if (!hasPermission(user.role, permission)) {
    return { ok: false as const, httpStatus: 403, code: "FORBIDDEN", user };
  }
  return { ok: true as const, user };
}
