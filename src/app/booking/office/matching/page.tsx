import Link from "next/link";
import { MatchNav } from "@/components/booking/office/MatchNav";
import { loadPartners } from "@/lib/booking/office-tools";
import { filterPartners, partnerPage, partnerRows } from "@/lib/booking/matching";

export const dynamic = "force-dynamic";

function one(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function PartnersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const q = one(query.q).trim();
  const status = one(query.status).trim();
  const page = Number(one(query.page)) || 1;
  const perPage = Number(one(query.perPage)) || 20;
  const loaded = await loadPartners();
  const rows = loaded.ok ? filterPartners(partnerRows(loaded.data), q, status) : [];
  const slice = partnerPage(rows, page, perPage);
  const href = (next: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    params.set("perPage", String(slice.perPage));
    params.set("page", String(next));
    return `/booking/office/matching?${params.toString()}`;
  };

  return (
    <div>
      <h1 className="text-[26px] font-bold text-ink-950">Partenaires</h1>
      <p className="mt-2 text-[14px] text-ink-500">GET /hotels/match/partners. Pas de création : aucun endpoint de création de partenaire.</p>
      <MatchNav current="/booking/office/matching" />
      {loaded.ok ? null : <p className="mt-3 text-[14px] text-rose-700">{loaded.error}</p>}
      <form action="/booking/office/matching" className="mt-4 flex flex-wrap gap-2">
        <input className="min-w-[180px] rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="q" defaultValue={q} placeholder="Nom ou id" />
        <input className="w-36 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="status" defaultValue={status} placeholder="Statut" />
        <select className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="perPage" defaultValue={String(slice.perPage)}>
          <option value="10">10</option>
          <option value="20">20</option>
          <option value="50">50</option>
        </select>
        <input type="hidden" name="page" value="1" />
        <button className="rounded-lg bg-ink-950 px-4 py-2 text-[14px] font-medium text-white" type="submit">Filtrer</button>
      </form>
      <p className="mt-3 text-[13px] text-ink-500">{slice.total} partenaire{slice.total > 1 ? "s" : ""} · page {slice.page} / {slice.pages}. Découpe serveur : l&apos;API n&apos;a pas de page.</p>
      <div className="mt-3 overflow-x-auto rounded-xl border border-ink-200 bg-white">
        <table className="w-full text-left text-[13px]">
          <thead className="border-b border-ink-100 text-ink-400">
            <tr>
              <th className="px-3 py-2 font-medium">Partenaire</th>
              <th className="px-3 py-2 font-medium">Correspondances</th>
              <th className="px-3 py-2 font-medium">Statut</th>
            </tr>
          </thead>
          <tbody>
            {slice.rows.map((row) => (
              <tr key={row.key} className="border-b border-ink-50">
                <td className="px-3 py-2">
                  <Link href={`/booking/office/matching/partners/${encodeURIComponent(row.key)}`} className="font-medium text-ink-950">{row.name || row.key}</Link>
                </td>
                <td className="px-3 py-2">{row.mappings || "—"}</td>
                <td className="px-3 py-2">{row.status || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {slice.empty ? <p className="mt-3 text-[14px] text-ink-500">Aucun partenaire sur cette page.</p> : null}
      <div className="mt-3 flex gap-3 text-[14px]">
        {slice.page > 1 ? <Link href={href(slice.page - 1)}>Précédent</Link> : <span className="text-ink-400">Précédent</span>}
        {slice.page < slice.pages ? <Link href={href(slice.page + 1)}>Suivant</Link> : <span className="text-ink-400">Suivant</span>}
      </div>
    </div>
  );
}
