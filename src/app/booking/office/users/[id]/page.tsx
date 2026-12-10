import Link from "next/link";
import { notFound } from "next/navigation";
import { UserAccessForm } from "@/components/booking/office/UserForms";
import { hasPermission } from "@/lib/actions/permissions";
import { requirePageUser } from "@/lib/auth/guard";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function UserDetail({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requirePageUser();
  if (!hasPermission(actor.role, "users.manage")) {
    return <p className="text-[14px] text-ink-700">La gestion des comptes est réservée à un administrateur.</p>;
  }
  const { id } = await params;
  const user = await prisma.adminUser.findUnique({
    where: { id },
    select: { id: true, email: true, role: true, active: true, createdAt: true, lastLoginAt: true },
  }).catch(() => null);
  if (!user) notFound();
  const history = await prisma.auditLog.findMany({
    where: { actorId: user.id },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: { id: true, createdAt: true, action: true, targetType: true, status: true },
  }).catch(() => []);

  return (
    <div>
      <Link href="/booking/office/users" className="text-[13px] text-ink-500">Utilisateurs</Link>
      <h1 className="mt-2 text-[26px] font-bold" data-pii>{user.email}</h1>
      <dl className="mt-4 rounded-xl border border-ink-200 bg-white">
        <div className="flex justify-between gap-4 border-b border-ink-50 px-4 py-2 text-[14px]"><dt>Rôle</dt><dd>{user.role}</dd></div>
        <div className="flex justify-between gap-4 border-b border-ink-50 px-4 py-2 text-[14px]"><dt>Accès</dt><dd>{user.active ? "actif" : "inactif"}</dd></div>
        <div className="flex justify-between gap-4 px-4 py-2 text-[14px]"><dt>Créé</dt><dd>{user.createdAt.toISOString().slice(0, 10)}</dd></div>
      </dl>
      <h2 className="mt-6 text-[16px] font-semibold">Rôle et accès</h2>
      <UserAccessForm id={user.id} role={user.role} active={user.active} />
      <h2 className="mt-6 text-[16px] font-semibold">Actions récentes</h2>
      {history.length === 0 ? (
        <p className="mt-2 text-[14px] text-ink-500">Aucune action journalisée pour ce compte.</p>
      ) : (
        <ul className="mt-2 overflow-hidden rounded-xl border border-ink-200 bg-white">
          {history.map((row) => (
            <li key={row.id} className="border-b border-ink-50 px-4 py-2 text-[13px]">
              {row.createdAt.toISOString().slice(0, 16).replace("T", " ")} · {row.action} · {row.targetType} · {row.status}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
