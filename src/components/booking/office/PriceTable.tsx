import Link from "next/link";
import { currencySet, type PriceRow } from "@/lib/booking/pricing";

export function PriceTable({
  rows,
  page,
  pages,
  total,
  note,
  href,
  empty,
}: {
  rows: PriceRow[];
  page: number;
  pages: number;
  total: number;
  note: string;
  href: (page: number) => string;
  empty: boolean;
}) {
  const currencies = currencySet(rows);
  return (
    <div>
      <p className="mt-3 text-[13px] text-ink-500">
        {total} ligne{total > 1 ? "s" : ""} · page {page} / {pages}. Découpe serveur : l&apos;API n&apos;a pas de page. Prix fournisseur uniquement.
      </p>
      {currencies.mixed ? <p className="mt-2 text-[14px] text-ink-700">Devises différentes. Aucun total et aucune moyenne.</p> : null}
      {note ? <p className="mt-2 text-[13px] text-ink-500">{note}</p> : null}
      <div className="mt-3 overflow-x-auto rounded-xl border border-ink-200 bg-white">
        <table className="w-full text-left text-[13px]">
          <thead className="border-b border-ink-100 text-ink-400">
            <tr>
              <th className="px-3 py-2 font-medium">Libellé</th>
              <th className="px-3 py-2 font-medium">Montant</th>
              <th className="px-3 py-2 font-medium">Devise</th>
              <th className="px-3 py-2 font-medium">Période</th>
              <th className="px-3 py-2 font-medium">Catégorie</th>
              <th className="px-3 py-2 font-medium">Récupération</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key} className="border-b border-ink-50">
                <td className="px-3 py-2">
                  <p className="font-medium text-ink-950">{row.label}</p>
                  {row.amountKey ? <p className="text-ink-400">{row.amountKey} · {row.origin}</p> : <p className="text-ink-400">Montant non renvoyé</p>}
                </td>
                <td className="px-3 py-2">{row.amount || "—"}</td>
                <td className="px-3 py-2">{row.currency || "—"}</td>
                <td className="px-3 py-2">{row.period || "—"}</td>
                <td className="px-3 py-2">{row.category || "—"}</td>
                <td className="px-3 py-2">{row.fetchedAt || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {empty ? <p className="mt-3 text-[14px] text-ink-500">Aucun prix sur cette page.</p> : null}
      <div className="mt-3 flex gap-3 text-[14px]">
        {page > 1 ? <Link href={href(page - 1)}>Précédent</Link> : <span className="text-ink-400">Précédent</span>}
        {page < pages ? <Link href={href(page + 1)}>Suivant</Link> : <span className="text-ink-400">Suivant</span>}
      </div>
    </div>
  );
}
