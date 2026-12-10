import Link from "next/link";
import { OfficeTable, StatusText } from "@/components/booking/office/OfficeTable";
import { searchFlights } from "@/lib/booking/office";
import { ticketPhase } from "@/lib/booking/tickets";
import { explainOfficeError } from "@/lib/booking/office-errors";

export const dynamic = "force-dynamic";

function one(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function OfficeFlights({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const airlinePnr = one(query.airlinePnr);
  const lastName = one(query.lastName);
  let flights: Awaited<ReturnType<typeof searchFlights>> = { ok: true, message: "", rows: [], lookedUp: false };
  let failed = "";
  try {
    flights = await searchFlights(airlinePnr, lastName);
  } catch (err) {
    failed = explainOfficeError(err instanceof Error ? err.message : "La recherche a échoué.");
  }

  return (
    <div>
      <h1 className="text-[26px] font-bold text-ink-950">Vols</h1>
      <p className="mt-2 text-[14px] text-ink-500">
        {flights.lookedUp ? "Recherche fournisseur par PNR et nom." : "Liste fournisseur, sans filtre local."}
      </p>
      <form action="/booking/office/flights" className="mt-4 flex flex-wrap gap-2">
        <input
          className="min-w-[160px] rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px] text-ink-950"
          name="airlinePnr"
          defaultValue={airlinePnr}
          placeholder="PNR compagnie"
          autoComplete="off"
        />
        <input
          className="min-w-[160px] rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px] text-ink-950"
          name="lastName"
          defaultValue={lastName}
          placeholder="Nom"
          autoComplete="off"
        />
        <button className="rounded-lg bg-ink-950 px-4 py-2 text-[14px] font-medium text-white" type="submit">
          Chercher
        </button>
      </form>
      {failed ? <p className="mt-3 text-[14px] text-rose-700">{failed}</p> : null}
      {!flights.ok ? <p className="mt-3 text-[14px] text-rose-700">{explainOfficeError(flights.message)}</p> : null}
      {flights.ok && flights.lookedUp && flights.rows.length === 0 ? (
        <p className="mt-3 text-[14px] text-ink-500">Aucune réservation pour ce PNR et ce nom.</p>
      ) : null}
      <OfficeTable
        caption="Réservations aériennes"
        empty="Aucune réservation aérienne."
        columns={[
          { key: "client", label: "Client ID", wide: true },
          { key: "name", label: "Nom" },
          { key: "first", label: "Prénom", wide: true },
          { key: "ref", label: "Référence", wide: true },
          { key: "id", label: "Booking ID" },
          { key: "carrier", label: "Compagnie", wide: true },
          { key: "route", label: "Trajet" },
          { key: "when", label: "Date" },
          { key: "people", label: "Passagers", wide: true },
          { key: "amount", label: "Montant", wide: true },
          { key: "currency", label: "Devise", wide: true },
          { key: "pay", label: "Paiement" },
          { key: "book", label: "Réservation" },
          { key: "ticket", label: "Émission" },
          { key: "number", label: "N° billet", wide: true },
          { key: "doc", label: "Document" },
        ]}
        rows={flights.rows.map((flight) => {
          const phase = ticketPhase({
            status: flight.status,
            payment: flight.payment,
            ticketNumbers: flight.tickets.map((ticket) => ticket.number),
            evidence: flight.ticketEvidence,
          });
          return {
            id: flight.id,
            cells: {
              client: "Non disponible",
              name: <span data-pii>{flight.lastName || "Non disponible"}</span>,
              first: <span data-pii>{flight.firstName || "Non disponible"}</span>,
              ref: flight.reference || flight.pnr || "Non disponible",
              id: <Link href={`/booking/office/flights/${encodeURIComponent(flight.id)}`}>{flight.id.slice(0, 8)}</Link>,
              carrier: flight.carrier || "Non disponible",
              route: flight.route || "Non disponible",
              when: flight.when || "—",
              people: flight.passengers ? String(flight.passengers) : "Non disponible",
              amount: flight.amount == null ? "Non disponible" : String(flight.amount),
              currency: flight.currency || "Non disponible",
              pay: <StatusText value={flight.payment || "Non disponible"} />,
              book: <StatusText value={flight.status || "Non disponible"} />,
              ticket: phase.label,
              number: flight.tickets[0]?.number || "Non disponible",
              doc: <Link href={`/booking/office/invoices/flights/${encodeURIComponent(flight.id)}`}>Ouvrir</Link>,
            },
          };
        })}
      />
      <p className="mt-2 text-[12px] text-ink-500">Client ID : non renvoyé. Un numéro de billet n&apos;apparaît que s&apos;il est dans la réponse fournisseur.</p>
    </div>
  );
}
