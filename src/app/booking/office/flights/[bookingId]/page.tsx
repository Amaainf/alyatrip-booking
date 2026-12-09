import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { cancelFlightBooking } from "@/lib/nuitee/flights";
import { loadFlight, loadFlightQuote } from "@/lib/booking/office";

export const dynamic = "force-dynamic";

export default async function OfficeFlight({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const { bookingId } = await params;
  const flight = await loadFlight(bookingId).catch(() => null);
  if (!flight) notFound();
  const quote = await loadFlightQuote(bookingId);

  async function cancel(form: FormData) {
    "use server";
    if (form.get("confirm") !== "yes") return;
    await cancelFlightBooking(bookingId);
    redirect(`/booking/office/flights/${encodeURIComponent(bookingId)}`);
  }
  const paid = /succeed|paid|captured|completed/i.test(flight.payment);
  const confirmed = flight.status === "CONFIRMED";
  const verdict = confirmed && paid
    ? "Payé et confirmé"
    : paid
      ? "Paiement reçu. Billet pas confirmé."
      : confirmed
        ? "Confirmé. Paiement non marqué réussi."
        : flight.status;
  const lines = [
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
      <h2 className="mt-6 text-[16px] font-semibold text-ink-950">Devis d’annulation</h2>
      <p className="mt-1 text-[12px] text-ink-500">GET /flights/bookings/{flight.id}/cancellations</p>
      {quote.error ? (
        <p className="mt-2 text-[14px] text-ink-700">{quote.error}</p>
      ) : (
        <p className="mt-2 text-[14px] text-ink-700">
          Remboursement {quote.refund}. Frais {quote.penalty}. {quote.confidence}. Expire {quote.expires}. PNR {quote.pnr}.
        </p>
      )}
      {flight.status === "CONFIRMED" ? (
        <form action={cancel} className="mt-4">
          <label className="flex items-center gap-2 text-[14px] text-ink-700">
            <input type="checkbox" name="confirm" value="yes" />
            Je confirme l’annulation de ce billet
          </label>
          <button type="submit" className="mt-2 rounded-lg border border-rose-300 px-4 py-2 text-[14px] text-rose-700">
            Annuler le billet
          </button>
        </form>
      ) : null}
    </div>
  );
}
