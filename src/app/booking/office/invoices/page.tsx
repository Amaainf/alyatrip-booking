import Link from "next/link";
import { OfficeTable, StatusText } from "@/components/booking/office/OfficeTable";
import { listStoredDocuments } from "@/lib/booking/doc-store";
import { documentDraft } from "@/lib/booking/documents";
import { loadFlights, loadStays } from "@/lib/booking/office";
import { explainOfficeError } from "@/lib/booking/office-errors";

export const dynamic = "force-dynamic";

function one(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const q = one((await searchParams).q).trim().toLowerCase();
  const [staysResult, flights] = await Promise.all([
    loadStays().then(
      (rows) => ({ rows, error: "" }),
      (err: unknown) => ({ rows: [], error: explainOfficeError(err instanceof Error ? err.message : "Séjours indisponibles.") }),
    ),
    loadFlights().catch(() => []),
  ]);
  const stays = staysResult.rows;
  const failed = staysResult.error;
  const rows = [
    ...stays.map((stay) => ({
      href: `/booking/office/invoices/${encodeURIComponent(stay.id)}`,
      kind: "Séjour",
      id: stay.reference || stay.id,
      title: stay.hotel || stay.id,
      who: stay.guest || stay.email,
      price: stay.price,
      draft: documentDraft({
        id: stay.id,
        guest: stay.guest,
        email: stay.email,
        title: stay.hotel,
        when: stay.checkin,
        amount: stay.amount,
        currency: stay.currency,
        price: stay.price,
        status: stay.status,
        payment: stay.payment,
        reference: stay.reference,
      }),
    })),
    ...flights.map((flight) => ({
      href: `/booking/office/invoices/flights/${encodeURIComponent(flight.id)}`,
      kind: flight.tickets.length ? "Billet" : "Vol",
      id: flight.pnr || flight.id,
      title: flight.route || flight.id,
      who: flight.guest || flight.email,
      price: flight.price,
      draft: documentDraft({
        id: flight.id,
        guest: flight.guest,
        email: flight.email,
        title: flight.route,
        when: flight.when,
        amount: flight.amount,
        currency: flight.currency,
        price: flight.price,
        status: flight.status,
        payment: flight.payment,
        reference: flight.reference,
      }),
    })),
  ].filter((row) => !q || `${row.id} ${row.title} ${row.who} ${row.kind}`.toLowerCase().includes(q));
  const history = await listStoredDocuments().catch(() => []);

  return (
    <div>
      <h1 className="text-[26px] font-bold">Documents</h1>
      <p className="mt-2 max-w-3xl text-[14px] text-ink-500">
        Confirmation, reçu et facture sont séparés. Une facture n&apos;apparaît que si l&apos;identité légale est configurée. Aucun voucher ni billet n&apos;est fabriqué ici.
      </p>
      <form action="/booking/office/invoices" className="mt-4 flex gap-2">
        <input className="min-w-0 flex-1 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="q" defaultValue={q} placeholder="Référence, client, hôtel" aria-label="Recherche" />
        <button className="rounded-lg bg-ink-950 px-4 py-2 text-[14px] text-white" type="submit">Chercher</button>
      </form>
      {failed ? <p className="mt-3 text-[14px] text-rose-700">{failed}</p> : null}
      <OfficeTable
        caption="Dossiers documentaires"
        empty="Aucun dossier pour cette recherche."
        columns={[
          { key: "kind", label: "Type" },
          { key: "ref", label: "Référence" },
          { key: "who", label: "Client" },
          { key: "title", label: "Prestation", wide: true },
          { key: "price", label: "Montant", wide: true },
          { key: "status", label: "Facture" },
          { key: "open", label: "Actions" },
        ]}
        rows={rows.slice(0, 80).map((row) => ({
          id: row.href,
          cells: {
            kind: row.kind,
            ref: row.id,
            who: <span data-pii>{row.who || "Non disponible"}</span>,
            title: row.title,
            price: row.price || "Non disponible",
            status: <StatusText value={row.draft.canInvoice ? "Facture possible" : "Facture bloquée"} />,
            open: <Link href={row.href}>Ouvrir</Link>,
          },
        }))}
      />
      <h2 className="mt-6 text-[16px] font-semibold">Documents générés</h2>
      <OfficeTable
        caption="Documents générés"
        empty="Aucun PDF enregistré."
        columns={[
          { key: "id", label: "Document ID", wide: true },
          { key: "number", label: "Numéro" },
          { key: "kind", label: "Type" },
          { key: "date", label: "Date" },
          { key: "booking", label: "Réservation" },
          { key: "lang", label: "Langue", wide: true },
          { key: "status", label: "Statut" },
          { key: "open", label: "Actions" },
        ]}
        rows={history.map((doc) => ({
          id: doc.docId,
          cells: {
            id: doc.docId.slice(0, 8),
            number: doc.number,
            kind: doc.kind,
            date: doc.createdAt.slice(0, 10),
            booking: doc.bookingId,
            lang: doc.locale,
            status: <StatusText value="Disponible" />,
            open: <a href={`/api/office/documents/${doc.docId}/pdf`}>PDF</a>,
          },
        }))}
      />
    </div>
  );
}
