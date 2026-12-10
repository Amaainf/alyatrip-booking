import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { acceptInvite, createInvite, hashInviteToken } from "@/lib/auth/invites";
import { issueDocument } from "@/lib/booking/doc-store";
import { payState, refundView } from "@/lib/booking/money-state";
import { renderOfficePdf } from "@/lib/booking/pdf-doc";
import { ticketPhase } from "@/lib/booking/tickets";
import type { StoredDocument } from "@/lib/booking/doc-store";

const previous = process.env.OFFICE_DATA_DIR;
const smtp = process.env.SMTP_HOST;
let dir = "";

afterEach(async () => {
  process.env.OFFICE_DATA_DIR = previous;
  process.env.SMTP_HOST = smtp;
  if (dir) await rm(dir, { recursive: true, force: true });
  dir = "";
});

async function temp() {
  dir = await mkdtemp(path.join(os.tmpdir(), "alya-office-"));
  process.env.OFFICE_DATA_DIR = dir;
}

const body = {
  id: "BK1",
  guest: "Amina Bensaid",
  email: "a@example.com",
  title: "Hotel",
  when: "2026-01-01",
  amount: 100,
  currency: "EUR",
  price: "100 EUR",
  status: "CONFIRMED",
  payment: "paid",
  reference: "REF",
};

describe("step 8 commercial rules", () => {
  it("does not treat an unknown payment as paid", () => {
    expect(payState("")).toBe("unknown");
    expect(payState("mystery")).toBe("unknown");
    expect(payState("paid")).toBe("succeeded");
    expect(payState("requires_action")).toBe("processing");
  });

  it("does not call a cancellation a confirmed refund", () => {
    expect(refundView({ status: "CANCELLED", payment: "", refundAmount: null }).state).toBe("unknown");
    expect(refundView({ status: "REFUNDED", payment: "", refundAmount: null }).label).toContain("non renvoyé");
  });

  it("blocks a fiscal invoice without legal identity", async () => {
    await temp();
    delete process.env.AGENCY_LEGAL_NAME;
    delete process.env.AGENCY_ADDRESS;
    delete process.env.AGENCY_TAX_ID;
    const issued = await issueDocument({
      kind: "invoice",
      product: "stay",
      bookingId: "BK1",
      locale: "fr",
      draftInput: body,
    });
    expect(issued.ok).toBe(false);
  });

  it("writes a real PDF header and refuses Arabic text", async () => {
    const doc: StoredDocument = {
      docId: "d1",
      bookingId: "BK1",
      kind: "confirmation",
      product: "stay",
      number: "DOC-1",
      createdAt: "2026-12-10T00:00:00.000Z",
      locale: "fr",
      body,
      legal: { name: "", address: "", taxId: "" },
      note: "",
    };
    const bytes = await renderOfficePdf(doc);
    expect(Buffer.from(bytes.subarray(0, 5)).toString()).toBe("%PDF-");
    await expect(renderOfficePdf({ ...doc, body: { ...body, guest: "أمين" } })).rejects.toThrow(/arabe/i);
  });

  it("stores no invite token when mail is not configured", async () => {
    await temp();
    delete process.env.SMTP_HOST;
    const created = await createInvite({ email: "agent@example.com", role: "AGENT" });
    expect(created.token).toBeNull();
    expect(created.invite.tokenHash).toBe("");
    expect(created.invite.delivery).toBe("email_not_configured");
  });

  it("hashes an invite token and rejects reuse and expiry", async () => {
    await temp();
    process.env.SMTP_HOST = "smtp.example.test";
    const created = await createInvite({ email: "agent@example.com", role: "AGENT", now: new Date("2026-01-01T00:00:00.000Z") });
    expect(created.token).toBeTruthy();
    expect(created.invite.tokenHash).toBe(hashInviteToken(created.token || ""));
    expect(created.invite.tokenHash).not.toBe(created.token);
    const expired = await acceptInvite(created.token || "", new Date("2026-01-10T00:00:00.000Z"));
    expect(expired.ok).toBe(false);
    const fresh = await createInvite({ email: "two@example.com", role: "AGENT" });
    const first = await acceptInvite(fresh.token || "");
    expect(first.ok).toBe(true);
    const second = await acceptInvite(fresh.token || "");
    expect(second.ok).toBe(false);
  });

  it("says ticket issue cannot be verified when the payload has no ticket fields", () => {
    expect(ticketPhase({ status: "CONFIRMED", payment: "paid", ticketNumbers: [], evidence: "absent" }).label).toBe(
      "Émission du billet non vérifiable avec les données disponibles.",
    );
  });
});
