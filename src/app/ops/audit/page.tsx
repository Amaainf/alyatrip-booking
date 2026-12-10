import Link from "next/link";
import { hasPermission } from "@/lib/actions/permissions";
import { requirePageUser } from "@/lib/auth/guard";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

function queryOf(current: Record<string, string>, page: number) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(current)) {
    if (value) params.set(key, value);
  }
  params.set("page", String(page));
  return `/ops/audit?${params.toString()}`;
}

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requirePageUser();
  if (!hasPermission(user.role, "audit.read")) {
    return <p className="text-[14px] text-ink-700">Accès refusé.</p>;
  }

  const raw = await searchParams;
  const filters = {
    actor: one(raw.actor),
    action: one(raw.action),
    status: one(raw.status),
    target: one(raw.target),
    targetType: one(raw.targetType),
    targetId: one(raw.targetId),
    from: one(raw.from),
    to: one(raw.to),
    id: one(raw.id),
  };
  const page = Math.max(1, Number(one(raw.page) || "1") || 1);

  const createdAt: { gte?: Date; lte?: Date } = {};
  if (filters.from) createdAt.gte = new Date(`${filters.from}T00:00:00.000Z`);
  if (filters.to) createdAt.lte = new Date(`${filters.to}T23:59:59.999Z`);

  const where = {
    ...(filters.actor ? { actorEmail: { contains: filters.actor, mode: "insensitive" as const } } : {}),
    ...(filters.action ? { action: filters.action } : {}),
    ...(filters.status ? { status: filters.status as "PENDING" | "SUCCESS" | "FAILED" | "DENIED" | "DRY_RUN" } : {}),
    ...(filters.targetType ? { targetType: filters.targetType } : {}),
    ...(filters.targetId ? { targetId: filters.targetId } : {}),
    ...(filters.target ? { targetId: { contains: filters.target } } : {}),
    ...(createdAt.gte || createdAt.lte ? { createdAt } : {}),
  };

  let rows: Awaited<ReturnType<typeof prisma.auditLog.findMany>> = [];
  let total = 0;
  let detail: Awaited<ReturnType<typeof prisma.auditLog.findUnique>> = null;
  let dbError = "";
  try {
    const [found, count, selected] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
      prisma.auditLog.count({ where }),
      filters.id ? prisma.auditLog.findUnique({ where: { id: filters.id } }) : Promise.resolve(null),
    ]);
    rows = found;
    total = count;
    detail = selected;
  } catch {
    dbError = "Le journal est indisponible.";
  }

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const kept = {
    actor: filters.actor,
    action: filters.action,
    status: filters.status,
    target: filters.target,
    targetType: filters.targetType,
    targetId: filters.targetId,
    from: filters.from,
    to: filters.to,
  };

  return (
    <div>
      <h1 className="text-[26px] font-bold text-ink-950">Audit</h1>
      <form className="mt-4 grid gap-2 sm:grid-cols-4" method="get">
        <input className="rounded-lg border border-ink-200 px-3 py-2 text-[13px]" name="actor" defaultValue={filters.actor} placeholder="Acteur" />
        <input className="rounded-lg border border-ink-200 px-3 py-2 text-[13px]" name="action" defaultValue={filters.action} placeholder="Action" />
        <input className="rounded-lg border border-ink-200 px-3 py-2 text-[13px]" name="status" defaultValue={filters.status} placeholder="Statut" />
        <input className="rounded-lg border border-ink-200 px-3 py-2 text-[13px]" name="target" defaultValue={filters.target} placeholder="Cible" />
        <input className="rounded-lg border border-ink-200 px-3 py-2 text-[13px]" name="from" type="date" defaultValue={filters.from} />
        <input className="rounded-lg border border-ink-200 px-3 py-2 text-[13px]" name="to" type="date" defaultValue={filters.to} />
        <button className="rounded-lg bg-ink-950 px-4 py-2 text-[13px] text-white" type="submit">Filtrer</button>
      </form>
      {dbError ? <p className="mt-3 text-[14px] text-rose-700">{dbError}</p> : null}
      <p className="mt-3 text-[12px] text-ink-500">{total} ligne{total > 1 ? "s" : ""}</p>
      <div className="mt-2 overflow-x-auto rounded-xl border border-ink-200 bg-white">
        <table className="w-full text-left text-[13px]">
          <thead className="border-b border-ink-100 text-ink-400">
            <tr>
              <th className="px-3 py-2 font-medium">Date</th>
              <th className="px-3 py-2 font-medium">Acteur</th>
              <th className="px-3 py-2 font-medium">Action</th>
              <th className="px-3 py-2 font-medium">Cible</th>
              <th className="px-3 py-2 font-medium">Statut</th>
              <th className="px-3 py-2 font-medium">HTTP</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-ink-50">
                <td className="px-3 py-2">{row.createdAt.toISOString().slice(0, 16).replace("T", " ")}</td>
                <td className="px-3 py-2">{row.actorEmail || "—"}</td>
                <td className="px-3 py-2">{row.action}</td>
                <td className="px-3 py-2">{row.targetType} {row.targetId}</td>
                <td className="px-3 py-2">{row.status}</td>
                <td className="px-3 py-2">
                  <Link href={queryOf({ ...kept, id: row.id }, page)}>{row.httpStatus ?? "—"}</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex gap-3 text-[13px]">
        {page > 1 ? <Link href={queryOf(kept, page - 1)}>Précédent</Link> : null}
        <span>{page} / {pages}</span>
        {page < pages ? <Link href={queryOf(kept, page + 1)}>Suivant</Link> : null}
      </div>
      {detail ? (
        <div className="mt-4 rounded-xl border border-ink-200 bg-white p-4 text-[13px]">
          <p>Requête {detail.requestId}</p>
          <p>Environnement {detail.environment}</p>
          <p>Résultat {detail.status}</p>
          <p>HTTP {detail.httpStatus ?? "—"}</p>
          <p>Code {detail.errorCode || "—"}</p>
          <p>Message {detail.errorMessage || "—"}</p>
          <pre className="mt-2 overflow-x-auto whitespace-pre-wrap text-[12px]">{JSON.stringify({ before: detail.before, after: detail.after }, null, 2)}</pre>
        </div>
      ) : null}
    </div>
  );
}
