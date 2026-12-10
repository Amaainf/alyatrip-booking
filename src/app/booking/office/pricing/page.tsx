import { PriceNav } from "@/components/booking/office/PriceNav";
import { PriceTable } from "@/components/booking/office/PriceTable";
import { cityPriceQuery, filterPrices, pricePage, priceRows, sortPrices } from "@/lib/booking/pricing";
import { loadCityPrices } from "@/lib/booking/office-tools";

export const dynamic = "force-dynamic";

function one(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function CityPricesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const country = one(query.country);
  const city = one(query.city);
  const from = one(query.from);
  const to = one(query.to);
  const q = one(query.q).trim();
  const currency = one(query.currency).trim();
  const sort = one(query.sort);
  const page = Number(one(query.page)) || 1;
  const asked = country.trim() || city.trim() || from.trim() || to.trim();
  const parsed = asked ? cityPriceQuery({ country, city, from, to }) : null;
  const loaded = parsed?.ok ? await loadCityPrices(parsed.country, parsed.city, parsed.from, parsed.to) : null;
  const filtered = loaded?.ok ? filterPrices(priceRows(loaded.data), q, currency) : [];
  const sorted = sortPrices(filtered, sort);
  const slice = pricePage(sorted.rows, page);
  const href = (next: number) => {
    const params = new URLSearchParams();
    if (country) params.set("country", country);
    if (city) params.set("city", city);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (q) params.set("q", q);
    if (currency) params.set("currency", currency);
    if (sort) params.set("sort", sort);
    params.set("page", String(next));
    return `/booking/office/pricing?${params.toString()}`;
  };

  return (
    <div>
      <h1 className="text-[26px] font-bold text-ink-950">Prix par ville</h1>
      <p className="mt-2 text-[14px] text-ink-500">GET /prices/city. Lecture seule. Aucun tarif n&apos;est calculé ici.</p>
      <PriceNav current="/booking/office/pricing" />
      <form action="/booking/office/pricing" className="mt-4 flex flex-wrap gap-2">
        <input className="w-24 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="country" defaultValue={country} placeholder="FR" aria-label="Code pays" />
        <input className="min-w-[140px] rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="city" defaultValue={city} placeholder="Ville" aria-label="Ville" />
        <input className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="from" type="date" defaultValue={from} />
        <input className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="to" type="date" defaultValue={to} />
        <input className="min-w-[120px] rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="q" defaultValue={q} placeholder="Filtre" />
        <input className="w-24 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="currency" defaultValue={currency} placeholder="Devise" />
        <select className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="sort" defaultValue={sort}>
          <option value="">Sans tri</option>
          <option value="amount">Montant</option>
        </select>
        <button className="rounded-lg bg-ink-950 px-4 py-2 text-[14px] font-medium text-white" type="submit">Voir</button>
      </form>
      {!asked ? <p className="mt-3 text-[14px] text-ink-500">Indiquez un pays et une ville.</p> : null}
      {parsed && !parsed.ok ? <p className="mt-3 text-[14px] text-rose-700">{parsed.message}</p> : null}
      {loaded && !loaded.ok ? <p className="mt-3 text-[14px] text-rose-700">{loaded.error}</p> : null}
      {loaded?.ok ? (
        <PriceTable rows={slice.rows} page={slice.page} pages={slice.pages} total={slice.total} note={sorted.note} href={href} empty={slice.empty} />
      ) : null}
    </div>
  );
}
