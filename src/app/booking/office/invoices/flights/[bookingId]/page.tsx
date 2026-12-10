import Link from "next/link";
import { notFound } from "next/navigation";
import { DocumentSheet } from "@/components/booking/office/DocumentSheet";
import { documentDraft } from "@/lib/booking/documents";
import { loadFlight } from "@/lib/booking/office";
import { ticketPhase } from "@/lib/booking/tickets";

export const dynamic = "force-dynamic";

export default async function FlightDocument({ params }: { params: Promise<{ bookingId: string }> }) {
  const { bookingId } = await params;
  const flight = await loadFlight(bookingId).catch(() => null);
  if (!flight) notFound();
  const phase = ticketPhase({
    status: flight.status,
    payment: flight.payment,
    ticketNumbers: flight.tickets.map((ticket) => ticket.number),
    evidence: flight.ticketEvidence,
  });
  const input = {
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
  };
  return (
    <div>
      <Link href="/booking/office/invoices" className="no-print text-[13px] text-ink-500">Documents</Link>
      <div className="mt-4">
        <DocumentSheet
          draft={documentDraft(input)}
          input={input}
          lines={[
            ["Dossier", flight.id],
            ["Client", flight.guest],
            ["E-mail", flight.email],
            ["Trajet", flight.route],
            ["Départ", flight.when],
            ["PNR", flight.pnr],
            ["Montant", flight.price],
            ["Devise", flight.currency],
            ["Billetterie", phase.label],
            ["Numéros de billet", flight.tickets.map((ticket) => ticket.number).join(", ")],
          ]}
        />
      </div>
      <p className="mx-auto mt-3 max-w-3xl text-[13px] text-ink-500">
        {flight.tickets.length
          ? "Les numéros ci-dessus sont ceux renvoyés par le fournisseur. Aucun fichier de billet n'est joint à cette réponse."
          : "Aucun document de billet électronique : le fournisseur n'a pas renvoyé de numéro."}
      </p>
    </div>
  );
}
