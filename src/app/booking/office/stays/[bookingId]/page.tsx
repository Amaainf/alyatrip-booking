import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { cancelBooking } from "@/lib/nuitee/hotels";
import { loadStayDetail } from "@/lib/booking/office";

export const dynamic = "force-dynamic";

export default async function OfficeStay({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const { bookingId } = await params;
  const stay = await loadStayDetail(bookingId).catch(() => null);
  if (!stay) notFound();

  async function cancel() {
    "use server";
    await cancelBooking(bookingId);
    redirect(`/booking/office/stays/${encodeURIComponent(bookingId)}`);
  }

  const lines = [
    ["Réservation", stay.id],
    ["Référence client", stay.reference],
    ["Prebook", stay.prebookId],
    ["Client", stay.guest],
    ["E-mail", stay.email],
    ["Hôtel", stay.hotel],
    ["Id hôtel", stay.hotelId],
    ["Dates", `${stay.checkin} → ${stay.checkout}`],
    ["Statut book", stay.status],
    ["Paiement", stay.payment],
    ["Prix", stay.price],
    ["Annulation", stay.refundable],
    ["Dernière annulation gratuite", stay.lastFree],
    ["Confirmation hôtel", stay.confirmation],
  ];

  return (
    <div>
      <Link href="/booking/office/stays" className="text-[13px] text-ink-500">Séjours</Link>
      <h1 className="mt-2 text-[26px] font-bold text-ink-950">{stay.hotel || stay.id}</h1>
      <p className="mt-3 rounded-lg border border-ink-200 bg-white px-4 py-3 text-[14px] font-medium text-ink-950">
        {stay.verdict}
      </p>
      <dl className="mt-4 rounded-xl border border-ink-200 bg-white">
        {lines.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 border-b border-ink-50 px-4 py-2 text-[14px]">
            <dt className="text-ink-500">{label}</dt>
            <dd className="text-right text-ink-950">{value || "—"}</dd>
          </div>
        ))}
      </dl>
      <h2 className="mt-6 text-[16px] font-semibold text-ink-950">Politique d’annulation</h2>
      <p className="mt-2 text-[14px] text-ink-700">{stay.refundable}. {stay.penalty}</p>
      {stay.policies.length > 0 ? (
        <ul className="mt-2 text-[13px] text-ink-700">
          {stay.policies.map((line) => (
            <li key={`${line.time}-${line.amount}`}>{line.time} · {line.amount} · {line.type} · {line.timezone}</li>
          ))}
        </ul>
      ) : null}
      {stay.status === "CONFIRMED" ? (
        <form action={cancel} className="mt-4">
          <button type="submit" className="rounded-lg border border-rose-300 px-4 py-2 text-[14px] text-rose-700">
            Annuler la réservation
          </button>
          <p className="mt-2 text-[12px] text-ink-500">PUT /bookings/{stay.id}. Affiché seulement si le statut est CONFIRMED.</p>
        </form>
      ) : null}
    </div>
  );
}
