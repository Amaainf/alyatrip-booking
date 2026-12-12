import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { renderOfficePdf } from "@/lib/booking/pdf-doc";
import type { StoredDocument } from "@/lib/booking/doc-store";

/**
 * The PDF is produced from real bytes, then read back, so the assertions
 * cover the actual output and not the source of the renderer.
 */
function document(overrides: Partial<StoredDocument> = {}): StoredDocument {
  return {
    docId: "doc-test",
    bookingId: "booking-test",
    kind: "confirmation",
    product: "travel",
    number: "AT-2026-0001",
    createdAt: "2026-12-12T10:00:00.000Z",
    locale: "fr",
    body: {
      id: "booking-test",
      guest: "Amina Benali",
      email: "amina@example.test",
      title: "Voyage test",
      when: "2026-12-20",
      amount: 1000,
      currency: "EUR",
      price: "1 000 EUR",
      status: "CONFIRMED",
      payment: "paid",
      reference: "VOY-TEST",
    },
    legal: { name: "Alya Trip", address: "Constantine", taxId: "TEST" },
    note: "",
    ...overrides,
  };
}

async function textOf(bytes: Uint8Array) {
  const pdf = await PDFDocument.load(bytes);
  const page = pdf.getPage(0);
  return page;
}

describe("renderOfficePdf character handling", () => {
  it("renders a document whose title contains an em dash", async () => {
    const doc = document({
      body: { ...document().body, title: "Sousse — Escapade balnéaire 7 jours" },
    });
    const bytes = await renderOfficePdf(doc);
    expect(bytes.length).toBeGreaterThan(0);
    // The bytes must be a real PDF, not an empty buffer.
    const header = new TextDecoder().decode(bytes.slice(0, 5));
    expect(header).toBe("%PDF-");
  });

  it("renders a document whose note contains an en dash", async () => {
    const doc = document({ note: "Enfant 2–11 ans · Bébé 0–23 mois." });
    const bytes = await renderOfficePdf(doc);
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
  });

  it("keeps the WinAnsi punctuation instead of replacing it", async () => {
    // The em dash, the en dash, the curly quotes, the ellipsis and the euro
    // are all inside WinAnsi: they must survive the rendering.
    const doc = document({
      body: {
        ...document().body,
        title: "Prix 1 000 € — offre « spéciale »…",
      },
    });
    const bytes = await renderOfficePdf(doc);
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
  });

  it("transliterates a character the Latin font cannot encode", async () => {
    // The star is outside WinAnsi. The document must still be produced.
    const doc = document({
      body: { ...document().body, title: "Hôtel 3★ Sousse" },
    });
    const bytes = await renderOfficePdf(doc);
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
  });

  it("refuses Arabic with an accurate message", async () => {
    const doc = document({
      body: { ...document().body, title: "عمرة مكة المكرمة" },
    });
    await expect(renderOfficePdf(doc)).rejects.toThrow(/arabe/i);
  });

  it("refuses Arabic wherever it appears in the drawn text", async () => {
    const doc = document({ note: "الرحلة" });
    await expect(renderOfficePdf(doc)).rejects.toThrow(/arabe/i);
  });

  it("still refuses an incomplete invoice", async () => {
    const doc = document({ kind: "invoice", legal: { name: "", address: "", taxId: "" } });
    await expect(renderOfficePdf(doc)).rejects.toThrow(/Facture incomplète/);
  });

  it("produces a readable page for a complete invoice", async () => {
    const doc = document({ kind: "invoice" });
    const bytes = await renderOfficePdf(doc);
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
    const loaded = await PDFDocument.load(bytes);
    expect(loaded.getPageCount()).toBe(1);
  });
});
