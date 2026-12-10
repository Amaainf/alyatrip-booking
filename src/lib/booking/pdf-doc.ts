import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { StoredDocument } from "@/lib/booking/doc-store";

const TITLE: Record<StoredDocument["kind"], { fr: string; en: string }> = {
  confirmation: { fr: "Confirmation de réservation", en: "Booking confirmation" },
  receipt: { fr: "Reçu de paiement", en: "Payment receipt" },
  invoice: { fr: "Facture", en: "Invoice" },
  voucher: { fr: "Bon", en: "Voucher" },
  refund: { fr: "Document de remboursement", en: "Refund note" },
};

function line(value: string) {
  return value.replace(/[^\x09\x0A\x0D\x20-\xFF]/g, "?");
}

/** Latin PDF. Arabic is refused: the built-in font has no Arabic glyphs. */
export async function renderOfficePdf(doc: StoredDocument): Promise<Uint8Array> {
  if (doc.kind === "invoice" && (!doc.legal.name || !doc.legal.address || !doc.legal.taxId)) {
    throw new Error("Facture incomplète.");
  }
  const raw = [doc.body.guest, doc.body.title, doc.body.email, doc.note, doc.legal.name, doc.legal.address].join("\n");
  if (/[^\x09\x0A\x0D\x20-\xFF]/.test(raw)) {
    throw new Error("PDF arabe indisponible : police latine seule.");
  }
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595, 842]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const lang = doc.locale === "en" ? "en" : "fr";
  let y = 800;
  const draw = (text: string, size = 11, strong = false) => {
    page.drawText(line(text).slice(0, 110), { x: 48, y, size, font: strong ? bold : font, color: rgb(0.08, 0.08, 0.1) });
    y -= size + 8;
  };
  draw("ALYA TRIP", 16, true);
  draw(TITLE[doc.kind][lang], 14, true);
  draw(lang === "en" ? `Number ${doc.number}` : `Référence ${doc.number}`);
  draw(doc.createdAt.slice(0, 10));
  y -= 8;
  if (doc.kind === "invoice") {
    draw(doc.legal.name, 11, true);
    draw(doc.legal.address);
    draw(doc.legal.taxId);
    y -= 6;
  }
  draw(doc.body.guest || doc.body.email);
  draw(doc.body.title);
  draw(doc.body.when);
  draw(lang === "en" ? `Booking ${doc.bookingId}` : `Réservation ${doc.bookingId}`);
  draw(`${doc.body.price || "—"} ${doc.body.currency}`.trim());
  draw(lang === "en" ? `Booking status ${doc.body.status || "—"}` : `Statut réservation ${doc.body.status || "—"}`);
  draw(lang === "en" ? `Payment ${doc.body.payment || "—"}` : `Paiement ${doc.body.payment || "—"}`);
  if (doc.kind !== "invoice") {
    draw(lang === "en" ? "Tax breakdown was not supplied. No tax rate was added." : "Pas de décomposition de taxe : aucun taux n'a été ajouté.");
  } else {
    draw(lang === "en" ? "VAT was not supplied by the booking. The total is shown as charged." : "La TVA n'est pas fournie par la réservation. Le total affiché est le montant chargé.");
  }
  if (doc.note) draw(doc.note);
  draw(lang === "en" ? "This file is not a bank transfer and not a ticket number." : "Ce fichier n'est ni un virement ni un numéro de billet.");
  return pdf.save();
}
