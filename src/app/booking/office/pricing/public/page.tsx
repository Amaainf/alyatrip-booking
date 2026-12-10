import { PriceNav } from "@/components/booking/office/PriceNav";
import { PriceTable } from "@/components/booking/office/PriceTable";
import { filterPrices, pricePage, priceRows, publicPriceQuery, sortPrices } from "@/lib/booking/pricing";
import { loadPublicPrice } from "@/lib/booking/office-tools";

export const dynamic = "force-dynamic";

function one(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function PublicPricePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const hotelId = one(query.hotelId);
  const checkin = one(query.checkin);
  const checkout = one(query.checkout);
  const adults = one(query.adults);
  const childrenAges = one(query.childrenAges);
  const currency = one(query.currency);
  const asked = hotelId || checkin || checkout || adults;
  const parsed = asked ? publicPriceQuery({ hotelId, checkin, checkout, adults, childrenAges, currency }) : null;
  const loaded = parsed?.ok
    ? await loadPublicPrice({
        hotelId: parsed.hotelId,
        checkin: parsed.checkin,
        checkout: parsed.checkout,
        adults: parsed.adults,
        childrenAges: parsed.childrenAges || undefined,
        currency: parsed.currency || undefined,
      })
    : null;
  const sorted = sortPrices(loaded?.ok ? filterPrices(priceRows(loaded.data), "", "") : [], "");
  const slice = pricePage(sorted.rows, 1);

  return (
    <div>
      <h1 className="text-[26px] font-bold text-ink-950">Prix public en cache</h1>
      <p className="mt-2 text-[14px] text-ink-500">GET /prices/public. La devise, si elle est envoyée, doit être USD.</p>
      <PriceNav current="/booking/office/pricing/public" />
      <form action="/booking/office/pricing/public" className="mt-4 flex flex-wrap gap-2">
        <input className="min-w-[140px] rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="hotelId" defaultValue={hotelId} placeholder="Id hôtel" />
        <input className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="checkin" type="date" defaultValue={checkin} />
        <input className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="checkout" type="date" defaultValue={checkout} />
        <input className="w-24 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="adults" defaultValue={adults} placeholder="Adultes" />
        <input className="w-28 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="childrenAges" defaultValue={childrenAges} placeholder="Âges" />
        <input className="w-24 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="currency" defaultValue={currency} placeholder="USD" />
        <button className="rounded-lg bg-ink-950 px-4 py-2 text-[14px] font-medium text-white" type="submit">Voir</button>
      </form>
      {!asked ? <p className="mt-3 text-[14px] text-ink-500">Hôtel, dates et adultes sont requis.</p> : null}
      {parsed && !parsed.ok ? <p className="mt-3 text-[14px] text-rose-700">{parsed.message}</p> : null}
      {loaded && !loaded.ok ? <p className="mt-3 text-[14px] text-rose-700">{loaded.error}</p> : null}
      {loaded?.ok ? (
        <PriceTable rows={slice.rows} page={slice.page} pages={slice.pages} total={slice.total} note="Cache fournisseur. Pas de prix estimé." href={() => "/booking/office/pricing/public"} empty={slice.empty} />
      ) : null}
    </div>
  );
}
