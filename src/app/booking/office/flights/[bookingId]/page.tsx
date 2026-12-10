import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/actions/ActionButton";
import { IssueDocument } from "@/components/booking/office/IssueDocument";
import { loadFlight, loadFlightPassengers, loadFlightQuote } from "@/lib/booking/office";
import { explainOfficeError } from "@/lib/booking/office-errors";
import { ticketPhase } from "@/lib/booking/tickets";
import { getNuiteeEnvironment } from "@/lib/nuitee/environment";

export const dynamic = "force-dynamic";

export default async function OfficeFlight({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const { bookingId } = await params;
  const flight = await loadFlight(bookingId).catch(() => null);
  if (!flight) notFound();
  const [quote, passengers] = await Promise.all([
    loadFlightQuote(bookingId),
    loadFlightPassengers(bookingId).catch(() => [] as string[]),
  ]);
  const env = getNuiteeEnvironment();
  const phase = ticketPhase({
    status: flight.status,
    payment: flight.payment,
    ticketNumbers: flight.tickets.map((ticket) => ticket.number),
    evidence: flight.ticketEvidence,
  });
  const verdict = phase.label;
  const lines = [
    ["Booking ID fournisseur", flight.id],
    ["Client ID", "Non disponible"],
    ["Nom", flight.lastName || "Non disponible"],
    ["Prénom", flight.firstName || "Non disponible"],
    ["Réservation", flight.id],
    ["Référence client", flight.reference],
    ["Client", flight.guest],
    ["E-mail", flight.email],
    ["Trajet", flight.route],
    ["Départ", flight.when],
    ["PNR", flight.pnr],
    ["PNR compagnie", flight.airlinePnrs],
    ["Dossier", flight.orderId],
    ["Statut", flight.status],
    ["Paiement", flight.payment],
    ["Base", flight.base],
    ["Taxes", flight.taxes],
    ["Total", flight.price],
    ["Annulation", flight.refundable],
  ];

  return (
    <div>
      <Link href="/booking/office/flights" className="text-[13px] text-ink-500">Vols</Link>
      <h1 className="mt-2 text-[26px] font-bold text-ink-950">{flight.route || flight.id}</h1>
      <p className="mt-3 rounded-lg border border-ink-200 bg-white px-4 py-3 text-[14px] font-medium text-ink-950">
        {verdict}
      </p>
      <dl className="mt-4 rounded-xl border border-ink-200 bg-white">
        {lines.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 border-b border-ink-50 px-4 py-2 text-[14px]">
            <dt className="text-ink-500">{label}</dt>
            <dd className="text-right text-ink-950">{value || "—"}</dd>
          </div>
        ))}
      </dl>
      <h2 className="mt-6 text-[16px] font-semibold text-ink-950">Billetterie</h2>
      <p className="mt-2 text-[14px] text-ink-700">{phase.label}</p>
      {flight.tickets.length === 0 ? (
        <p className="mt-2 text-[14px] text-ink-500">Aucun numéro de billet renvoyé. La réservation n&apos;est pas présentée comme un billet émis.</p>
      ) : (
        <ul className="mt-2 overflow-hidden rounded-xl border border-ink-200 bg-white">
          {flight.tickets.map((ticket) => (
            <li key={ticket.number} className="border-b border-ink-50 px-4 py-2 text-[14px]">
              {ticket.number} · {ticket.passenger || "Passager non renvoyé"} · {ticket.carrier || flight.carrier || "Compagnie non renvoyée"} · {ticket.status || "Statut billet non renvoyé"} · {ticket.issued || "Date d'émission non renvoyée"}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-[13px]">
        <Link href={`/booking/office/invoices/flights/${encodeURIComponent(flight.id)}`}>Document du dossier</Link>
      </p>
      <IssueDocument bookingId={flight.id} product="flight" />
      <h2 className="mt-6 text-[16px] font-semibold text-ink-950">Passagers</h2>
      {passengers.length > 0 ? (
        <ul className="mt-2 text-[14px] text-ink-700">
          {passengers.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-[14px] text-ink-500">Aucun passager renvoyé.</p>
      )}
      <p className="mt-2 text-[13px] text-ink-500">
        La modification du nom d&apos;un passager aérien n&apos;est pas disponible : aucun endpoint vérifié ne l&apos;autorise.
      </p>
      <h2 className="mt-6 text-[16px] font-semibold text-ink-950">Devis d’annulation</h2>
      <p className="mt-1 text-[12px] text-ink-500">GET /flights/bookings/{flight.id}/cancellations</p>
      {quote.error ? (
        <p className="mt-2 text-[14px] text-ink-700">{explainOfficeError(quote.error)}</p>
      ) : (
        <p className="mt-2 text-[14px] text-ink-700">
          Remboursement {quote.refund}. Frais {quote.penalty}. {quote.confidence}. Expire {quote.expires}. PNR {quote.pnr}.
        </p>
      )}
      <p className="mt-4 text-[12px] text-ink-500">
        <Link href={`/ops/audit?targetType=FLIGHT&targetId=${encodeURIComponent(flight.id)}`}>Journal d&apos;audit</Link>
      </p>
      {flight.status === "CONFIRMED" ? (
        <ActionButton
          endpoint={`/api/ops/flights/${encodeURIComponent(flight.id)}/cancel`}
          label={flight.tickets.length ? "Annuler le billet" : "Annuler la réservation"}
          confirmLabel="Confirmer l'annulation"
          consequences={flight.tickets.length ? "Le billet est demandé en annulation. Les frais affichés viennent du devis. En simulation, AlyaTrip ne reçoit rien." : "La réservation est demandée en annulation. Aucun numéro de billet n'est affiché. En simulation, AlyaTrip ne reçoit rien."}
          targetLabel={flight.route || flight.id}
          targetId={flight.id}
          production={env.name === "PRODUCTION"}
          requireCheckbox
          checkboxLabel="Je confirme l'annulation de ce billet"
          details={[
            { label: "Trajet", value: flight.route },
            { label: "Passagers", value: passengers.join(", ") || "—" },
            { label: "Statut", value: flight.status },
            { label: "Remboursement", value: quote.refund || "—" },
            { label: "Frais", value: quote.penalty || "—" },
          ]}
        />
      ) : null}
    </div>
  );
}
