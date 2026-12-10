import { PriceNav } from "@/components/booking/office/PriceNav";
import { PriceTable } from "@/components/booking/office/PriceTable";
import { filterPrices, hotelPriceQuery, pricePage, priceRows, sortPrices } from "@/lib/booking/pricing";
import { loadHotelPrices } from "@/lib/booking/office-tools";

export const dynamic = "force-dynamic";

function one(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function HotelPricesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const hotelIds = one(query.hotelIds);
  const from = one(query.from);
  const to = one(query.to);
  const q = one(query.q).trim();
  const currency = one(query.currency).trim();
  const sort = one(query.sort);
  const page = Number(one(query.page)) || 1;
  const parsed = hotelIds.trim() ? hotelPriceQuery({ hotelIds, from, to }) : null;
  const loaded = parsed?.ok ? await loadHotelPrices(parsed.hotelIds, parsed.from, parsed.to) : null;
  const filtered = loaded?.ok ? filterPrices(priceRows(loaded.data), q, currency) : [];
  const sorted = sortPrices(filtered, sort);
  const slice = pricePage(sorted.rows, page);
  const href = (next: number) => {
    const params = new URLSearchParams({ hotelIds, page: String(next) });
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (q) params.set("q", q);
    if (currency) params.set("currency", currency);
    if (sort) params.set("sort", sort);
    return `/booking/office/pricing/hotels?${params.toString()}`;
  };

  return (
    <div>
      <h1 className="text-[26px] font-bold text-ink-950">Indice hôtels</h1>
      <p className="mt-2 text-[14px] text-ink-500">GET /prices/hotels. 50 identifiants maximum. Lecture seule.</p>
      <PriceNav current="/booking/office/pricing/hotels" />
      <form action="/booking/office/pricing/hotels" className="mt-4 flex flex-wrap gap-2">
        <input className="min-w-[220px] rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="hotelIds" defaultValue={hotelIds} placeholder="Ids séparés par des virgules" />
        <input className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="from" type="date" defaultValue={from} />
        <input className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="to" type="date" defaultValue={to} />
        <input className="w-28 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="q" defaultValue={q} placeholder="Filtre" />
        <input className="w-24 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="currency" defaultValue={currency} placeholder="Devise" />
        <select className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="sort" defaultValue={sort}>
          <option value="">Sans tri</option>
          <option value="amount">Montant</option>
        </select>
        <button className="rounded-lg bg-ink-950 px-4 py-2 text-[14px] font-medium text-white" type="submit">Voir</button>
      </form>
      {!hotelIds.trim() ? <p className="mt-3 text-[14px] text-ink-500">Indiquez au moins un identifiant.</p> : null}
      {parsed && !parsed.ok ? <p className="mt-3 text-[14px] text-rose-700">{parsed.message}</p> : null}
      {loaded && !loaded.ok ? <p className="mt-3 text-[14px] text-rose-700">{loaded.error}</p> : null}
      {loaded?.ok ? (
        <PriceTable rows={slice.rows} page={slice.page} pages={slice.pages} total={slice.total} note={sorted.note} href={href} empty={slice.empty} />
      ) : null}
    </div>
  );
}
