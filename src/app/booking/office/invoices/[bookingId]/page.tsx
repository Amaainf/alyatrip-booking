import Link from "next/link";
import { notFound } from "next/navigation";
import { DocumentSheet } from "@/components/booking/office/DocumentSheet";
import { documentDraft } from "@/lib/booking/documents";
import { loadStayDetail } from "@/lib/booking/office";

export const dynamic = "force-dynamic";

export default async function StayDocument({ params }: { params: Promise<{ bookingId: string }> }) {
  const { bookingId } = await params;
  const stay = await loadStayDetail(bookingId).catch(() => null);
  if (!stay) notFound();
  const input = {
    id: stay.id,
    guest: stay.guest,
    email: stay.email,
    title: stay.hotel,
    when: `${stay.checkin} → ${stay.checkout}`,
    amount: stay.amount,
    currency: stay.currency,
    price: stay.price,
    status: stay.status,
    payment: stay.payment,
    reference: stay.reference,
  };
  const draft = documentDraft(input);
  return (
    <div>
      <Link href="/booking/office/invoices" className="no-print text-[13px] text-ink-500">Documents</Link>
      <div className="mt-4">
        <DocumentSheet
          draft={draft}
          input={input}
          lines={[
            ["Référence", stay.reference || stay.id],
            ["Client", stay.guest],
            ["E-mail", stay.email],
            ["Téléphone", stay.phone],
            ["Désignation", stay.hotel],
            ["Dates", input.when],
            ["Montant", stay.price],
            ["Devise", stay.currency],
            ["Statut réservation", stay.status],
            ["Statut paiement", stay.payment],
            ["Confirmation hôtel", stay.confirmation],
          ]}
        />
      </div>
    </div>
  );
}
