import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/actions/ActionButton";
import { IssueDocument } from "@/components/booking/office/IssueDocument";
import { StayAmendForm } from "@/components/booking/office/StayAmendForm";
import { loadStayDetail } from "@/lib/booking/office";
import { penaltyText } from "@/lib/booking/step1";
import { isNuiteeDryRun } from "@/lib/nuitee/client";
import { getNuiteeEnvironment } from "@/lib/nuitee/environment";

export const dynamic = "force-dynamic";

export default async function OfficeStay({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const { bookingId } = await params;
  const stay = await loadStayDetail(bookingId).catch(() => null);
  if (!stay) notFound();
  const env = getNuiteeEnvironment();
  const writesOpen = env.name === "SANDBOX" && isNuiteeDryRun();
  const penalty = penaltyText(stay.policies);

  const lines = [
    ["Booking ID fournisseur", stay.id],
    ["Client ID", "Non disponible"],
    ["Nom", stay.lastName || "Non disponible"],
    ["Prénom", stay.firstName || "Non disponible"],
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
      <p className="mt-2 flex flex-wrap gap-3 text-[13px]">
        <Link href={`/booking/office/invoices/${encodeURIComponent(stay.id)}`}>Document</Link>
        {stay.email ? <Link href={`/booking/office/clients/${encodeURIComponent(stay.email)}`}>Client</Link> : null}
      </p>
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
      <p className="mt-2 text-[14px] text-ink-700">{stay.refundable}. {penalty}</p>
      {stay.policies.length > 0 ? (
        <ul className="mt-2 text-[13px] text-ink-700">
          {stay.policies.map((line) => (
            <li key={`${line.time}-${line.amount}`}>{line.time} · {line.amount} · {line.type} · {line.timezone}</li>
          ))}
        </ul>
      ) : null}
      <p className="mt-4 text-[12px] text-ink-500">
        <Link href={`/ops/audit?targetType=STAY&targetId=${encodeURIComponent(stay.id)}`}>Journal d&apos;audit</Link>
      </p>
      {stay.status === "CONFIRMED" ? (
        <ActionButton
          endpoint={`/api/ops/stays/${encodeURIComponent(stay.id)}/cancel`}
          label="Annuler la réservation"
          confirmLabel="Confirmer l'annulation"
          consequences="Cette action demande l'annulation du séjour. En simulation, AlyaTrip ne reçoit rien."
          targetLabel={stay.hotel || stay.id}
          targetId={stay.id}
          production={env.name === "PRODUCTION"}
          details={[
            { label: "Hôtel", value: stay.hotel },
            { label: "Client", value: stay.guest },
            { label: "Dates", value: `${stay.checkin} → ${stay.checkout}` },
            { label: "Montant", value: stay.price },
            { label: "Statut", value: stay.status },
            { label: "Politique", value: stay.refundable },
            { label: "Pénalité", value: penalty },
          ]}
        />
      ) : (
        <p className="mt-4 text-[14px] text-ink-500">Cette réservation n&apos;est pas confirmée. L&apos;annulation n&apos;est pas proposée.</p>
      )}
      <IssueDocument bookingId={stay.id} product="stay" />
      <p className="mt-4 text-[13px] text-ink-500">
        Amendement disponible ici : titulaire. Les changements de dates, d&apos;occupants ou de chambre ne sont pas proposés : ils ne sont pas branchés, pour éviter un appel fournisseur.
      </p>
      <StayAmendForm
        bookingId={stay.id}
        guest={stay.guest}
        email={stay.email}
        production={env.name === "PRODUCTION"}
        writesOpen={writesOpen}
      />
    </div>
  );
}
