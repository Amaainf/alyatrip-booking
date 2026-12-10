import { describe, expect, it } from "vitest";
import { parseHotelsAnalytics } from "@/lib/booking/analytics-parse";
import { countBuckets, moneyLines } from "@/lib/booking/dashboard";
import { documentDraft } from "@/lib/booking/documents";
import { explainOfficeError } from "@/lib/booking/office-errors";
import { ticketPhase } from "@/lib/booking/tickets";
import { assertUserChange } from "@/lib/auth/users";
import { filterStays } from "@/lib/booking/lists";
import type { StayRow } from "@/lib/booking/office";

describe("hotel analytics parser", () => {
  it("reads a nested hotel list", () => {
    const parsed = parseHotelsAnalytics({
      data: { hotels: [{ hotelName: "Riad", city: "Fes", bookings: 4, revenue: 900, currency: "EUR" }] },
    });
    expect(parsed).toEqual({
      kind: "rows",
      rows: [{ name: "Riad", city: "Fes", country: "", bookings: "4", sales: "900", currency: "EUR" }],
    });
  });

  it("treats an empty list as empty and a dry-run wrapper as blocked", () => {
    expect(parseHotelsAnalytics({ data: [] }).kind).toBe("empty");
    expect(parseHotelsAnalytics({ unexpected: 1 }).kind).toBe("unparsed");
    expect(parseHotelsAnalytics({ dryRun: true, simulated: true, data: { status: "SIMULATED" } }).kind).toBe("blocked");
  });
});

describe("money and tickets", () => {
  it("does not add different currencies", () => {
    expect(
      moneyLines([
        { amount: 10, currency: "EUR" },
        { amount: 20, currency: "USD" },
        { amount: null, currency: "EUR" },
      ]),
    ).toEqual([
      { currency: "EUR", total: "10", count: 1 },
      { currency: "USD", total: "20", count: 1 },
    ]);
  });

  it("does not call a confirmed booking a ticket", () => {
    expect(ticketPhase({ status: "CONFIRMED", payment: "paid", ticketNumbers: [] }).phase).toBe("paid");
    expect(ticketPhase({ status: "CONFIRMED", payment: "paid", ticketNumbers: ["1761234567890"] }).phase).toBe("issued");
    expect(ticketPhase({ status: "CONFIRMED", payment: "", ticketNumbers: [] }).label).toContain("non émis");
  });

  it("counts statuses without inventing a zero source", () => {
    expect(countBuckets(["CONFIRMED", "CANCELLED", ""])).toMatchObject({ confirmed: 1, cancelled: 1, other: 1 });
  });
});

describe("documents and access", () => {
  it("refuses a fiscal invoice when legal identity is missing", () => {
    const draft = documentDraft(
      {
        id: "B1",
        guest: "Amina",
        email: "a@example.com",
        title: "Hôtel",
        when: "2026-01-01",
        amount: 100,
        currency: "EUR",
        price: "100 EUR",
        status: "CONFIRMED",
        payment: "paid",
        reference: "C1",
      },
      { name: "", address: "", taxId: "" },
    );
    expect(draft.heading).toBe("Confirmation de réservation");
    expect(draft.canInvoice).toBe(false);
    expect(draft.receipt).toBe(true);
    expect(draft.legalMissing.length).toBe(3);
  });

  it("blocks removing the last admin and self-demotion", () => {
    expect(
      assertUserChange({
        actorId: "other",
        target: { id: "admin", role: "ADMIN", active: true },
        nextRole: "AGENT",
        nextActive: true,
        activeAdminCount: 1,
      }).ok,
    ).toBe(false);
    expect(
      assertUserChange({
        actorId: "admin",
        target: { id: "admin", role: "ADMIN", active: true },
        nextRole: "AGENT",
        nextActive: true,
        activeAdminCount: 2,
      }).ok,
    ).toBe(false);
  });

  it("filters a stay list and skips amount sort across currencies", () => {
    const base: StayRow = {
      id: "1",
      hotel: "Riad",
      city: "Fes",
      guest: "A",
      firstName: "A",
      lastName: "",
      email: "a@b.c",
      phone: "",
      checkin: "2026-06-01",
      checkout: "2026-06-03",
      created: "",
      rooms: "1",
      status: "CONFIRMED",
      payment: "",
      price: "",
      amount: 10,
      currency: "EUR",
      confirmation: "",
      reference: "",
    };
    const rows = [base, { ...base, id: "2", status: "CANCELLED", currency: "USD", checkin: "2026-07-01" }];
    expect(filterStays(rows, { status: "cancel" }).rows.map((row) => row.id)).toEqual(["2"]);
    expect(filterStays(rows, { sort: "amount" }).amountSort).toBe(false);
  });

  it("explains loyalty and scoring failures", () => {
    expect(explainOfficeError("Nuitee API 404 on /loyalties: loyalty not found")).toContain("pas disponible");
    expect(explainOfficeError("scoring profiles require an isolated customer cache")).toContain("X-Customer-Cache");
  });
});
