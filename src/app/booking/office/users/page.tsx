import Link from "next/link";
import { OfficeTable, StatusText } from "@/components/booking/office/OfficeTable";
import { hasPermission } from "@/lib/actions/permissions";
import { requirePageUser } from "@/lib/auth/guard";
import { InviteForm } from "@/components/booking/office/InviteForm";
import { UserCreateForm } from "@/components/booking/office/UserForms";
import { listInvites } from "@/lib/auth/invites";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

async function Invites() {
  const rows = await listInvites().catch(() => []);
  if (rows.length === 0) return <p className="mt-2 text-[13px] text-ink-500">Aucune invitation enregistrée.</p>;
  return (
    <ul className="mt-2 overflow-hidden rounded-xl border border-ink-200 bg-white">
      {rows.map((row) => (
        <li key={row.id} className="border-b border-ink-50 px-4 py-2 text-[13px]">
          <span data-pii>{row.email}</span> · {row.role} · {row.delivery === "email_not_configured" ? "e-mail non configuré" : "jeton stocké (hash)"}
          {row.revokedAt ? " · révoquée" : ""}
          {row.usedAt ? " · utilisée" : ""}
        </li>
      ))}
    </ul>
  );
}

function one(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requirePageUser();
  if (!hasPermission(user.role, "users.manage")) {
    return <p className="text-[14px] text-ink-700">La gestion des comptes est réservée à un administrateur.</p>;
  }
  const q = one((await searchParams).q).trim().toLowerCase();
  let rows: { id: string; email: string; role: string; active: boolean; createdAt: Date; lastLoginAt: Date | null }[] = [];
  let failed = "";
  try {
    rows = await prisma.adminUser.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: { id: true, email: true, role: true, active: true, createdAt: true, lastLoginAt: true },
    });
  } catch {
    failed = "Données indisponibles. La base des comptes n'a pas répondu.";
  }
  const visible = rows.filter((row) => !q || row.email.toLowerCase().includes(q) || row.role.toLowerCase().includes(q));

  return (
    <div>
      <h1 className="text-[26px] font-bold">Utilisateurs</h1>
      <p className="mt-2 max-w-3xl text-[14px] text-ink-500">
        Rôles existants : ADMIN, SUPERVISOR, AGENT. Un administrateur ne change pas son propre accès. Le dernier administrateur actif est protégé dans la même transaction que la modification.
      </p>
      <InviteForm />
      <Invites />
      <form action="/booking/office/users" className="mt-4 flex gap-2">
        <input className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="q" defaultValue={q} placeholder="E-mail ou rôle" aria-label="Recherche" />
        <button className="rounded-lg bg-ink-950 px-4 py-2 text-[14px] text-white" type="submit">Chercher</button>
      </form>
      {failed ? <p className="mt-3 text-[14px] text-rose-700">{failed}</p> : <UserCreateForm />}
      <OfficeTable
        caption="Utilisateurs"
        empty="Aucun compte pour cette recherche."
        columns={[
          { key: "id", label: "User ID", wide: true },
          { key: "name", label: "Nom" },
          { key: "email", label: "E-mail" },
          { key: "role", label: "Rôle" },
          { key: "status", label: "Statut" },
          { key: "created", label: "Création", wide: true },
          { key: "login", label: "Connexion", wide: true },
          { key: "open", label: "Actions" },
        ]}
        rows={visible.map((row) => ({
          id: row.id,
          cells: {
            id: row.id.slice(0, 8),
            name: "Non disponible",
            email: <span data-pii>{row.email}</span>,
            role: row.role,
            status: <StatusText value={row.active ? "actif" : "inactif"} />,
            created: row.createdAt.toISOString().slice(0, 10),
            login: row.lastLoginAt ? row.lastLoginAt.toISOString().slice(0, 10) : "Jamais",
            open: <Link href={`/booking/office/users/${row.id}`}>Fiche</Link>,
          },
        }))}
      />
    </div>
  );
}
