import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePermission } from "@/lib/auth/guard";
import { issueDocument, listStoredDocuments, type DocumentKind } from "@/lib/booking/doc-store";
import { documentDraft, type DocumentInput } from "@/lib/booking/documents";
import { refundView } from "@/lib/booking/money-state";
import { loadFlight, loadStayDetail } from "@/lib/booking/office";
import { voucherFields } from "@/lib/booking/step1";
import { getVoucher } from "@/lib/liteapi";

export const runtime = "nodejs";

const Schema = z.object({
  bookingId: z.string().trim().min(1).max(120),
  product: z.enum(["stay", "flight", "voucher"]),
  kind: z.enum(["confirmation", "receipt", "invoice", "voucher", "refund"]),
  locale: z.enum(["fr", "en"]),
});

function field(fields: { label: string; value: string }[], label: string) {
  return fields.find((item) => item.label === label)?.value ?? "";
}

function moneyAmount(value: string): number | null {
  if (!value) return null;
  const amount = Number(value.replace(",", "."));
  return Number.isFinite(amount) ? amount : null;
}

export async function GET() {
  const auth = await requirePermission("office.read");
  if (!auth.ok) return NextResponse.json({ ok: false }, { status: auth.httpStatus });
  const rows = await listStoredDocuments();
  return NextResponse.json({
    ok: true,
    documents: rows.map((row) => ({
      docId: row.docId,
      bookingId: row.bookingId,
      kind: row.kind,
      product: row.product,
      number: row.number,
      createdAt: row.createdAt,
      status: row.kind === "invoice" ? "émise" : "généré",
    })),
  });
}

export async function POST(req: Request) {
  const auth = await requirePermission("office.read");
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: { message: "Permission refusée." } }, { status: auth.httpStatus });
  }
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: { message: "Document invalide." } }, { status: 400 });
  const { bookingId, product, kind, locale } = parsed.data;
  if (product === "voucher" && kind !== "voucher") {
    return NextResponse.json({ ok: false, error: { message: "Un bon ne produit que le document bon." } }, { status: 400 });
  }
  if (product !== "voucher" && kind === "voucher") {
    return NextResponse.json({ ok: false, error: { message: "Le document bon exige un bon." } }, { status: 400 });
  }
  let draftInput: DocumentInput;
  if (product === "stay") {
    const stay = await loadStayDetail(bookingId);
    if (!stay) return NextResponse.json({ ok: false, error: { message: "Réservation introuvable." } }, { status: 404 });
    draftInput = {
      id: bookingId,
      guest: stay.guest,
      email: stay.email,
      title: stay.hotel,
      when: `${stay.checkin} → ${stay.checkout}`,
      status: stay.status,
      payment: stay.payment,
      price: stay.amount == null ? "" : String(stay.amount),
      amount: stay.amount,
      currency: stay.currency,
      reference: stay.reference,
    };
  } else if (product === "flight") {
    const flight = await loadFlight(bookingId);
    if (!flight) return NextResponse.json({ ok: false, error: { message: "Réservation introuvable." } }, { status: 404 });
    draftInput = {
      id: bookingId,
      guest: flight.guest,
      email: flight.email,
      title: flight.route || "Vol",
      when: flight.when,
      status: flight.status,
      payment: flight.payment,
      price: flight.amount == null ? "" : String(flight.amount),
      amount: flight.amount,
      currency: flight.currency,
      reference: flight.reference || flight.pnr,
    };
  } else {
    const found = await getVoucher(bookingId);
    if (!found.ok) return NextResponse.json({ ok: false, error: { message: "Bon introuvable. Aucun document créé." } }, { status: 404 });
    const fields = voucherFields(found.data);
    const code = field(fields, "Code");
    if (!code) return NextResponse.json({ ok: false, error: { message: "Bon incomplet. Aucun document créé." } }, { status: 409 });
    const price = field(fields, "Valeur") || field(fields, "Montant");
    draftInput = {
      id: bookingId,
      guest: "",
      email: "",
      title: code,
      when: `${field(fields, "Début") || "—"} → ${field(fields, "Expiration") || "—"}`,
      status: field(fields, "Statut"),
      payment: "",
      price,
      amount: moneyAmount(price),
      currency: field(fields, "Devise"),
      reference: code,
    };
  }
  if (kind === "refund") {
    const view = refundView({ status: draftInput.status, payment: draftInput.payment, refundAmount: null });
    if (view.state !== "confirmed" && view.state !== "partial") {
      return NextResponse.json({ ok: false, error: { message: "Remboursement non confirmé par le fournisseur. Document non créé." } }, { status: 409 });
    }
  }
  const issued = await issueDocument({
    kind: kind as DocumentKind,
    product,
    bookingId,
    locale,
    draftInput,
    note: kind === "refund" ? refundView({ status: draftInput.status, payment: draftInput.payment, refundAmount: null }).label : undefined,
  });
  if (!issued.ok) {
    return NextResponse.json({ ok: false, error: { message: issued.message, missing: issued.missing } }, { status: 409 });
  }
  const preview = documentDraft(issued.doc.body);
  return NextResponse.json({
    ok: true,
    doc: { docId: issued.doc.docId, number: issued.doc.number, kind: issued.doc.kind, heading: preview.heading },
  });
}
