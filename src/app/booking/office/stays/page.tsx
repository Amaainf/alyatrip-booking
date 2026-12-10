import Link from "next/link";
import { OfficeTable, StatusText } from "@/components/booking/office/OfficeTable";
import { filterStays } from "@/lib/booking/lists";
import { searchStays } from "@/lib/booking/office";
import { explainOfficeError } from "@/lib/booking/office-errors";
import { listOpsEvents } from "@/lib/booking/record";
import { pageSlice } from "@/lib/booking/step1";

export const dynamic = "force-dynamic";

function one(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function OfficeStays({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const q = one(query.q).trim();
  const status = one(query.status).trim();
  const hotel = one(query.hotel).trim();
  const city = one(query.city).trim();
  const from = one(query.from).trim();
  const to = one(query.to).trim();
  const sort = one(query.sort).trim();
  const requestedPage = Number(one(query.page)) || 1;
  const requestedSize = Number(one(query.perPage)) || 20;
  let failed = "";
  let found: Awaited<ReturnType<typeof searchStays>> = [];
  try {
    found = await searchStays(q);
  } catch (err) {
    failed = explainOfficeError(err instanceof Error ? err.message : "Les séjours n'ont pas pu être chargés.");
  }
  const filtered = filterStays(found, { status, hotel, city, from, to, sort });
  const stays = pageSlice(filtered.rows, requestedPage, requestedSize);
  const events = await listOpsEvents().catch(() => []);
  const href = (page: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    if (hotel) params.set("hotel", hotel);
    if (city) params.set("city", city);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (sort) params.set("sort", sort);
    params.set("perPage", String(stays.perPage));
    params.set("page", String(page));
    return `/booking/office/stays?${params.toString()}`;
  };
  const errors = events.filter((event) =>
    q ? `${event.clientReference} ${event.message}`.toLowerCase().includes(q.toLowerCase()) : true,
  );

  return (
    <div>
      <h1 className="text-[26px] font-bold text-ink-950">Séjours</h1>
      <p className="mt-2 text-[14px] text-ink-500">
        {failed ? "Liste indisponible" : `${stays.total} réservation${stays.total > 1 ? "s" : ""} · page ${stays.page} / ${stays.pages}`}
      </p>
      <form action="/booking/office/stays" className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <input className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="q" defaultValue={q} placeholder="Référence, client, e-mail" aria-label="Recherche" />
        <input className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="hotel" defaultValue={hotel} placeholder="Hôtel" aria-label="Hôtel" />
        <input className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="city" defaultValue={city} placeholder="Destination" aria-label="Destination" />
        <input className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="status" defaultValue={status} placeholder="Statut" aria-label="Statut" />
        <input className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" type="date" name="from" defaultValue={from} aria-label="Arrivée dès" />
        <input className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" type="date" name="to" defaultValue={to} aria-label="Arrivée jusqu'au" />
        <select className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="sort" defaultValue={sort || "checkin"} aria-label="Tri">
          <option value="checkin">Arrivée</option>
          <option value="status">Statut</option>
          <option value="amount">Montant</option>
        </select>
        <select className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="perPage" defaultValue={String(stays.perPage)} aria-label="Page">
          <option value="10">10</option>
          <option value="20">20</option>
          <option value="50">50</option>
        </select>
        <input type="hidden" name="page" value="1" />
        <button className="rounded-lg bg-ink-950 px-4 py-2 text-[14px] font-medium text-white" type="submit">Filtrer</button>
      </form>
      {sort === "amount" && !filtered.amountSort ? (
        <p className="mt-2 text-[13px] text-ink-500">Tri par montant ignoré : plusieurs devises sont présentes.</p>
      ) : null}
      {failed ? <p className="mt-3 text-[14px] text-rose-700">{failed}</p> : null}
      <OfficeTable
        caption="Réservations hôtel"
        empty="Aucune réservation pour ces filtres."
        columns={[
          { key: "client", label: "Client ID", wide: true },
          { key: "name", label: "Nom" },
          { key: "first", label: "Prénom", wide: true },
          { key: "ref", label: "Référence", wide: true },
          { key: "id", label: "Booking ID" },
          { key: "hotel", label: "Hôtel" },
          { key: "city", label: "Destination", wide: true },
          { key: "in", label: "Arrivée" },
          { key: "out", label: "Départ", wide: true },
          { key: "amount", label: "Montant", wide: true },
          { key: "currency", label: "Devise", wide: true },
          { key: "pay", label: "Paiement" },
          { key: "book", label: "Réservation" },
          { key: "doc", label: "Document" },
        ]}
        rows={stays.rows.map((stay) => ({
          id: stay.id,
          cells: {
            client: "Non disponible",
            name: <span data-pii>{stay.lastName || "Non disponible"}</span>,
            first: <span data-pii>{stay.firstName || "Non disponible"}</span>,
            ref: stay.reference || "Non disponible",
            id: <Link href={`/booking/office/stays/${encodeURIComponent(stay.id)}`}>{stay.id}</Link>,
            hotel: stay.hotel || "Non disponible",
            city: stay.city || "Non disponible",
            in: stay.checkin || "—",
            out: stay.checkout || "—",
            amount: stay.amount == null ? "Non disponible" : String(stay.amount),
            currency: stay.currency || "Non disponible",
            pay: <StatusText value={stay.payment || "Non disponible"} />,
            book: <StatusText value={stay.status || "Non disponible"} />,
            doc: <Link href={`/booking/office/invoices/${encodeURIComponent(stay.id)}`}>Ouvrir</Link>,
          },
        }))}
      />
      <p className="mt-2 text-[12px] text-ink-500">Client ID fournisseur : non renvoyé par la liste. Nuits calculées seulement si les deux dates existent ({stays.rows.filter((stay) => stay.checkin && stay.checkout).length} lignes). Le tri par montant reste bloqué si plusieurs devises sont présentes.</p>
      {!failed && stays.empty ? <p className="mt-3 text-[14px] text-ink-500">Aucune réservation pour ces filtres.</p> : null}
      <div className="mt-3 flex gap-3 text-[14px]">
        {stays.page > 1 ? <Link href={href(stays.page - 1)}>Précédent</Link> : <span className="text-ink-400">Précédent</span>}
        {stays.page < stays.pages ? <Link href={href(stays.page + 1)}>Suivant</Link> : <span className="text-ink-400">Suivant</span>}
      </div>
      {errors.length > 0 ? (
        <section className="mt-6">
          <h2 className="text-[16px] font-semibold">Erreurs prebook / book</h2>
          <ul className="mt-2 overflow-hidden rounded-xl border border-ink-200 bg-white">
            {errors.slice(0, 8).map((event) => (
              <li key={`${event.at}-${event.clientReference}`} className="border-b border-ink-50 px-4 py-2 text-[13px]">
                <span className="font-medium">{event.step}</span>
                <span className="text-ink-500"> · HTTP {event.status ?? "—"}</span>
                <p data-pii>{explainOfficeError(event.message)}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
