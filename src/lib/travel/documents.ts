import { issueDocument, type DocumentKind } from "@/lib/booking/doc-store";
import { formatDzd } from "@/lib/travel/pricing";
import { getInquiry, getReservation } from "@/lib/travel/store";

function money(value: { toNumber?: () => number } | number | string) {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value);
  return value.toNumber?.() ?? Number(value);
}

export async function issueTravelDocument(input: {
  id: string;
  kind: DocumentKind;
  source: "inquiry" | "reservation";
  locale?: "fr" | "en";
}) {
  const locale = input.locale ?? "fr";
  if (input.source === "inquiry") {
    const row = await getInquiry(input.id);
    if (!row) throw new Error("Devis introuvable.");
    const pax = `${row.adults} adulte(s), ${row.children} enfant(s), ${row.infants} bébé(s)`;
    const when = row.departure
      ? new Date(row.departure.departAt).toISOString().slice(0, 10)
      : "Date à confirmer";
    const result = await issueDocument({
      bookingId: row.id,
      product: row.offer.service === "OMRA" ? "omra" : "travel",
      kind: input.kind === "invoice" || input.kind === "receipt" ? "confirmation" : input.kind,
      locale,
      draftInput: {
        id: row.id,
        guest: row.fullName,
        email: row.email ?? row.phone,
        title: `Devis — ${row.offer.title}`,
        when: `${when} · ${pax}`,
        amount: null,
        currency: "DZD",
        price: "Sur devis",
        status: row.status,
        payment: "—",
        reference: row.id,
      },
      note: row.message || `Voyageurs: ${pax}. Enfant 2–11 ans · Bébé 0–23 mois. hors connecteur.`,
    });
    if (!result.ok) throw new Error(result.message);
    return result.doc;
  }

  const row = await getReservation(input.id);
  if (!row) throw new Error("Réservation introuvable.");
  const pax = `${row.adults} adulte(s), ${row.children} enfant(s), ${row.infants} bébé(s)`;
  const amount = money(row.amount);
  const paymentLabel =
    row.status === "PAID"
      ? row.payMode === "TRANSFER"
        ? "paid transfer"
        : "paid agency"
      : row.payMode === "TRANSFER"
        ? "Virement"
        : row.payMode === "AGENCY"
          ? "Agence"
          : row.status;
  const result = await issueDocument({
    bookingId: row.id,
    product: row.offer.service === "OMRA" ? "omra" : "travel",
    kind: input.kind,
    locale,
    draftInput: {
      id: row.reference,
      guest: row.fullName,
      email: row.email ?? row.phone,
      title: row.offer.title,
      when: `${new Date(row.departure.departAt).toISOString().slice(0, 10)} · ${pax}`,
      amount,
      currency: "DZD",
      price: formatDzd(amount),
      status: row.status,
      payment: paymentLabel,
      reference: row.reference,
    },
    note: row.note || `Réf ${row.reference}. Transport inclus. Paiement hors connecteur/Stripe.`,
  });
  if (!result.ok) throw new Error(result.message);
  return result.doc;
}
