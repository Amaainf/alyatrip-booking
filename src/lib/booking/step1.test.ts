import { describe, expect, it } from "vitest";
import { hasPermission } from "@/lib/actions/permissions";
import {
  assertStep1Write,
  clientMatches,
  flightConfirmAccepted,
  flightLookup,
  isSimulatedNuiteeBody,
  loyaltyFields,
  maskEmailAddress,
  matchStatus,
  pageSlice,
  passengerNames,
  penaltyText,
  pointsFields,
  supplyFlag,
  voucherFields,
  voucherHistoryFor,
} from "@/lib/booking/step1";

describe("step 1 operations", () => {
  it("does not replace an unknown penalty with the booking total", () => {
    const text = penaltyText([]);
    expect(text).toBe("Pénalité inconnue");
    expect(text).not.toContain("999");
    expect(penaltyText([{ time: "2026-01-01", amount: "40 EUR", type: "amount", timezone: "GMT" }])).toContain("40 EUR");
  });

  it("requires the flight confirmation checkbox value", () => {
    expect(flightConfirmAccepted("yes")).toBe(true);
    expect(flightConfirmAccepted(undefined)).toBe(false);
    expect(flightConfirmAccepted("no")).toBe(false);
  });

  it("searches flights only when airline PNR and last name are both valid", () => {
    const listed = flightLookup("", "");
    expect(listed.ok && listed.mode).toBe("list");
    expect(flightLookup("ABC123", "").ok).toBe(false);
    expect(flightLookup("", "Martin").ok).toBe(false);
    const found = flightLookup("ABC123", "Martin");
    expect(found.ok && found.mode === "lookup" && found.airlinePnr === "ABC123" && found.lastName === "Martin").toBe(true);
  });

  it("pages on the server and keeps an out-of-range page empty", () => {
    const items = Array.from({ length: 25 }, (_, index) => String(index));
    const page = pageSlice(items, 2, 10);
    expect(page.native).toBe(false);
    expect(page.perPage).toBe(10);
    expect(page.rows).toEqual(items.slice(10, 20));
    expect(page.total).toBe(25);
    expect(pageSlice(items, 9, 10).empty).toBe(true);
    expect(pageSlice(items, 9, 10).rows).toEqual([]);
  });

  it("shows loyalty and points only when the payload contains them", () => {
    expect(loyaltyFields({})).toEqual([]);
    expect(loyaltyFields({ status: "enabled", cashbackRate: 0.1 })).toEqual([
      { label: "Statut", value: "enabled" },
      { label: "Taux de cashback", value: "0.1" },
    ]);
    expect(pointsFields({ guest: "Ada" })).toEqual([]);
    expect(pointsFields({ availablePoints: 12 })).toEqual([{ label: "availablePoints", value: "12" }]);
  });

  it("reads the supply flag and the match status that were returned", () => {
    expect(supplyFlag({})).toBeNull();
    expect(supplyFlag({ advancedAccessibility: true })).toBe(true);
    expect(matchStatus({ status: "processing" })).toEqual({ status: "processing", reported: true });
    expect(matchStatus({}).reported).toBe(false);
    expect(matchStatus({ status: "processing" }).status).not.toBe("success");
  });

  it("keeps voucher detail to returned fields and does not attach unrelated history", () => {
    expect(voucherFields({})).toEqual([]);
    expect(voucherFields({ id: "v1", voucher_code: "WELCOME", status: "inactive" }).map((field) => field.label)).toEqual([
      "Identifiant",
      "Code",
      "Statut",
    ]);
    const history = voucherHistoryFor(
      [{ id: "other" }, { voucherId: "v1", action: "create" }, { id: "v10", note: "contains v1" }],
      "v1",
    );
    expect(history.matched).toHaveLength(1);
    expect(JSON.stringify(history.matched)).not.toContain("other");
    expect(JSON.stringify(history.matched)).not.toContain("v10");
  });

  it("keeps a client fiche on one email and ignores a simulated confirmation", () => {
    const ada = { email: "ada@example.com", guest: "Ada" };
    const ann = { email: "ann@example.com", guest: "Ada" };
    expect(clientMatches(ada, "ada@example.com")).toBe(true);
    expect(clientMatches(ann, "ada@example.com")).toBe(false);
    expect(clientMatches(ada, "Ada")).toBe(false);
    expect(clientMatches({ email: "", guest: "Ada" }, "Ada")).toBe(true);
    expect(isSimulatedNuiteeBody({ dryRun: true, simulated: true, data: { status: "SIMULATED" } })).toBe(true);
    expect(isSimulatedNuiteeBody({ data: { status: "CONFIRMED", bookingId: "B1" } })).toBe(false);
    expect(maskEmailAddress("ada@example.com")).toBe("a***@example.com");
  });

  it("lists hotel holder changes and flight passengers from the payload", () => {
    expect(passengerNames({ data: { passengers: [{ firstName: "Ada", lastName: "Lovelace" }] } })).toEqual(["Ada Lovelace"]);
    expect(passengerNames({})).toEqual([]);
  });

  it("blocks a real or production write", () => {
    expect(assertStep1Write({ dryRun: true, environment: "sandbox" })).toBeUndefined();
    expect(() => assertStep1Write({ dryRun: false, environment: "sandbox" })).toThrow(/réelle/);
    expect(() => assertStep1Write({ dryRun: true, environment: "production" })).toThrow(/sandbox/);
  });

  it("keeps AGENT, SUPERVISOR and ADMIN permissions apart", () => {
    expect(hasPermission("AGENT", "booking.cancel")).toBe(false);
    expect(hasPermission("AGENT", "booking.amend")).toBe(false);
    expect(hasPermission("SUPERVISOR", "booking.cancel")).toBe(true);
    expect(hasPermission("SUPERVISOR", "booking.amend")).toBe(true);
    expect(hasPermission("SUPERVISOR", "loyalty.write")).toBe(false);
    expect(hasPermission("SUPERVISOR", "supply.write")).toBe(false);
    expect(hasPermission("ADMIN", "loyalty.write")).toBe(true);
    expect(hasPermission("ADMIN", "supply.write")).toBe(true);
    expect(hasPermission("AGENT", "booking.create")).toBe(false);
    expect(hasPermission("SUPERVISOR", "booking.create")).toBe(true);
    expect(hasPermission("ADMIN", "booking.create")).toBe(true);
    expect(hasPermission("ADMIN", "voucher.write")).toBe(true);
  });
});
