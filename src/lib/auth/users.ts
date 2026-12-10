import type { AdminRoleName } from "@/lib/actions/permissions";
import { databaseEngine, withMysqlLock, type Engine } from "@/lib/db/dialect";

type UserDb = {
  $transaction: <T>(fn: (tx: UserTx) => Promise<T>) => Promise<T>;
};

type UserTx = {
  $executeRaw: (query: TemplateStringsArray, ...values: unknown[]) => Promise<unknown>;
  $queryRaw: <T>(query: TemplateStringsArray, ...values: unknown[]) => Promise<T>;
  adminUser: {
    findUnique: (args: unknown) => Promise<{ id: string; role: AdminRoleName; active: boolean; email: string } | null>;
    count: (args: unknown) => Promise<number>;
    update: (args: unknown) => Promise<{ id: string; email: string; role: AdminRoleName; active: boolean }>;
  };
};

export function assertUserChange(input: {
  actorId: string;
  target: { id: string; role: AdminRoleName; active: boolean };
  nextRole: AdminRoleName;
  nextActive: boolean;
  activeAdminCount: number;
}): { ok: true } | { ok: false; message: string } {
  const same =
    input.actorId === input.target.id &&
    (input.nextRole !== input.target.role || input.nextActive !== input.target.active);
  if (same) {
    return { ok: false, message: "Un administrateur ne modifie pas son propre rôle ni son accès." };
  }
  const removesLast =
    input.target.role === "ADMIN" &&
    input.target.active &&
    input.activeAdminCount <= 1 &&
    (input.nextRole !== "ADMIN" || !input.nextActive);
  if (removesLast) {
    return { ok: false, message: "Le dernier administrateur actif ne peut pas être rétrogradé ni désactivé." };
  }
  return { ok: true };
}

/** Recounts admins inside a transaction. Postgres uses an advisory lock. MariaDB uses GET_LOCK on the same connection. */
export async function commitUserChange(input: {
  actorId: string;
  targetId: string;
  nextRole: AdminRoleName;
  nextActive: boolean;
}, db?: { client: unknown; engine: Engine }) {
  const { prisma } = await import("@/lib/prisma");
  const client = (db ? db.client : prisma) as unknown as UserDb;
  return client.$transaction(async (tx) => {
    const engine = db?.engine ?? databaseEngine();
    const apply = async () => {
    const target = await tx.adminUser.findUnique({
      where: { id: input.targetId },
      select: { id: true, role: true, active: true, email: true },
    });
    if (!target) return { ok: false as const, http: 404, message: "Utilisateur introuvable." };
    const activeAdminCount = await tx.adminUser.count({ where: { role: "ADMIN", active: true } });
    const check = assertUserChange({
      actorId: input.actorId,
      target,
      nextRole: input.nextRole,
      nextActive: input.nextActive,
      activeAdminCount,
    });
    if (!check.ok) return { ok: false as const, http: 409, message: check.message };
    const user = await tx.adminUser.update({
      where: { id: target.id },
      data: { role: input.nextRole, active: input.nextActive },
      select: { id: true, email: true, role: true, active: true },
    });
    return { ok: true as const, before: { role: target.role, active: target.active }, user };
    };
    if (engine === "mysql") return withMysqlLock(tx, "alya-last-admin", apply);
    if (engine === "postgres") {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('alya-last-admin'))`;
    }
    return apply();
  });
}
