import Link from "next/link";
import { MatchNav } from "@/components/booking/office/MatchNav";
import { filterMatches, matchViews } from "@/lib/booking/matching";
import { pageSlice } from "@/lib/booking/step1";
import { loadRoomMatches } from "@/lib/booking/office-tools";

export const dynamic = "force-dynamic";

function one(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function MatchesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const hotelId = one(query.hotelId).trim().slice(0, 64);
  const q = one(query.q).trim();
  const page = Number(one(query.page)) || 1;
  const loaded = hotelId ? await loadRoomMatches(hotelId) : null;
  const rows = loaded?.ok ? filterMatches(matchViews(loaded.data), q) : [];
  const slice = pageSlice(rows, page, 20);
  const href = (next: number) => {
    const params = new URLSearchParams({ hotelId, page: String(next) });
    if (q) params.set("q", q);
    return `/booking/office/matching/matches?${params.toString()}`;
  };

  return (
    <div>
      <h1 className="text-[26px] font-bold text-ink-950">Correspondances</h1>
      <p className="mt-2 text-[14px] text-ink-500">GET /rooms/match/async/matches/{"{hotelId}"}. Pas de liste globale.</p>
      <MatchNav current="/booking/office/matching/matches" />
      <form action="/booking/office/matching/matches" className="mt-4 flex flex-wrap gap-2">
        <input className="min-w-[180px] rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="hotelId" defaultValue={hotelId} placeholder="Id hôtel" />
        <input className="min-w-[180px] rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="q" defaultValue={q} placeholder="Filtrer les champs renvoyés" />
        <button className="rounded-lg bg-ink-950 px-4 py-2 text-[14px] font-medium text-white" type="submit">Voir</button>
      </form>
      {!hotelId ? <p className="mt-3 text-[14px] text-ink-500">Indiquez un hôtel pour charger ses correspondances.</p> : null}
      {loaded && !loaded.ok ? <p className="mt-3 text-[14px] text-rose-700">{loaded.error}</p> : null}
      {loaded?.ok ? <p className="mt-3 text-[13px] text-ink-500">{slice.total} ligne{slice.total > 1 ? "s" : ""}. Le score affiché est celui du fournisseur. Aucune bande n&apos;est calculée.</p> : null}
      <div className="mt-3 space-y-3">
        {slice.rows.map((row) => (
          <article key={row.key} className="rounded-xl border border-ink-200 bg-white p-4">
            <p className="text-[14px] font-medium text-ink-950">{row.key}</p>
            <p className="mt-1 text-[13px] text-ink-700">Score : {row.score || "non renvoyé"} · Qualification : {row.band || "non renvoyée"}</p>
            {row.fields.length === 0 ? <p className="mt-2 text-[13px] text-ink-500">Aucun champ scalaire.</p> : (
              <dl className="mt-2">
                {row.fields.map((field) => (
                  <div key={field.label} className="flex justify-between gap-4 py-1 text-[13px]">
                    <dt className="text-ink-500">{field.label}</dt>
                    <dd className="text-right">{field.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {row.diffs.length > 0 ? (
              <ul className="mt-2 text-[13px] text-ink-800">
                {row.diffs.map((diff) => <li key={`${diff.label}-${diff.value}`}>{diff.label} : {diff.value}</li>)}
              </ul>
            ) : (
              <p className="mt-2 text-[13px] text-ink-500">Aucune divergence entre deux valeurs renvoyées.</p>
            )}
          </article>
        ))}
      </div>
      {loaded?.ok && slice.empty ? <p className="mt-3 text-[14px] text-ink-500">Aucune correspondance pour cet hôtel.</p> : null}
      {slice.total > 0 ? (
        <div className="mt-3 flex gap-3 text-[14px]">
          {slice.page > 1 ? <Link href={href(slice.page - 1)}>Précédent</Link> : <span className="text-ink-400">Précédent</span>}
          {slice.page < slice.pages ? <Link href={href(slice.page + 1)}>Suivant</Link> : <span className="text-ink-400">Suivant</span>}
        </div>
      ) : null}
    </div>
  );
}
