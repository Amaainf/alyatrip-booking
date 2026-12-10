import { describe, expect, it } from "vitest";
import { hasPermission } from "@/lib/actions/permissions";
import { live } from "@/lib/booking/office-tools";
import { officeAmount } from "@/lib/booking/stay";
import {
  cityPriceQuery,
  currencySet,
  hotelPriceQuery,
  priceRows,
  publicPriceQuery,
  sortPrices,
} from "@/lib/booking/pricing";
import { voucherHistoryFor } from "@/lib/booking/step1";
import {
  filterVouchers,
  historyLine,
  nextVoucherStatus,
  voucherCreateCheck,
  voucherPageQuery,
  voucherRows,
} from "@/lib/booking/vouchers";
import { NuiteeApiError } from "@/lib/nuitee/client";

const draft = {
  voucher_code: "WELCOME10",
  discount_type: "percentage",
  discount_value: 10,
  minimum_spend: 100,
  maximum_discount_amount: 50,
  usages_limit: 1,
  currency: "eur",
  validity_start: "2026-12-01",
  validity_end: "2026-12-31",
};

describe("pricing", () => {
  it("accepts a city lookup and rejects a bad country", () => {
    expect(cityPriceQuery({ country: "fr", city: "Paris", from: "", to: "" })).toMatchObject({
      ok: true,
      country: "FR",
      city: "Paris",
    });
    expect(cityPriceQuery({ country: "FRA", city: "Paris", from: "", to: "" }).ok).toBe(false);
    expect(hotelPriceQuery({ hotelIds: "a,b", from: "2026-12-10", to: "2026-12-01" }).ok).toBe(false);
    expect(publicPriceQuery({
      hotelId: "h1",
      checkin: "2026-12-01",
      checkout: "2026-12-03",
      adults: "2",
      childrenAges: "",
      currency: "EUR",
    }).ok).toBe(false);
  });

  it("keeps an empty price payload empty", () => {
    expect(priceRows({})).toEqual([]);
  });

  it("returns the supplier error and no invented price", async () => {
    const failed = await live(() => {
      throw new NuiteeApiError(502, { code: 502, message: "price down" }, null, "/prices/city");
    });
    expect(failed).toEqual({ ok: false, error: "price down" });
    expect(priceRows({})).toEqual([]);
  });

  it("shows a returned currency and does not fill a missing one", () => {
    const [priced, bare] = priceRows({
      hotels: [
        { hotelId: "a", name: "Ada", price: 120, currency: "EUR", checkin: "2026-12-01" },
        { hotelId: "b", name: "Bea", price: 80 },
      ],
    });
    expect(priced.currency).toBe("EUR");
    expect(priced.amount).toBe("120");
    expect(priced.origin).toBe("fournisseur");
    expect(bare.currency).toBe("");
  });

  it("does not invent EUR when the office currency is missing", () => {
    expect(officeAmount(120, "")).toBe("120");
    expect(officeAmount(120, "USD")).not.toMatch(/EUR/);
    expect(officeAmount("nope", "EUR")).toBe("—");
  });

  it("does not sort or total mixed currencies", () => {
    const rows = priceRows({
      hotels: [
        { hotelId: "a", price: 10, currency: "EUR" },
        { hotelId: "b", price: 30, currency: "USD" },
      ],
    });
    expect(currencySet(rows).mixed).toBe(true);
    const sorted = sortPrices(rows, "amount");
    expect(sorted.rows.map((row) => row.amount)).toEqual(["10", "30"]);
    expect(sorted.note).toMatch(/Devises différentes/);
    expect(sorted).not.toHaveProperty("total");
    expect(sorted).not.toHaveProperty("average");
  });
});

describe("vouchers", () => {
  it("lists returned voucher fields and an empty payload", () => {
    expect(voucherRows({})).toEqual([]);
    expect(voucherRows({
      vouchers: [{ id: "1", voucher_code: "WELCOME", status: "inactive", discount_value: 10, currency: "EUR" }],
    })).toMatchObject([{ id: "1", code: "WELCOME", value: "10", currency: "EUR" }]);
  });

  it("keeps history on the exact voucher", () => {
    const history = voucherHistoryFor(
      [{ id: "other", action: "use" }, { voucherId: "1", action: "create", createdAt: "2026-12-01", status: "inactive" }],
      "1",
    );
    expect(history.matched).toHaveLength(1);
    expect(historyLine(history.matched[0])).toMatchObject({ id: "1", action: "create", date: "2026-12-01" });
    expect(JSON.stringify(history.matched)).not.toContain("other");
  });

  it("rejects an invalid voucher and keeps a valid one inactive", () => {
    expect(voucherCreateCheck({ ...draft, discount_value: -1 }).ok).toBe(false);
    expect(voucherCreateCheck({ ...draft, currency: "" }).ok).toBe(false);
    expect(voucherCreateCheck({ ...draft, validity_end: "2026-11-01" }).ok).toBe(false);
    const created = voucherCreateCheck(draft);
    expect(created.ok).toBe(true);
    if (created.ok) {
      expect(created.value.currency).toBe("EUR");
      expect(created.value.status).toBe("inactive");
      expect(voucherCreateCheck(draft)).toEqual(created);
    }
  });

  it("filters one voucher without returning another", () => {
    const rows = voucherRows({
      vouchers: [
        { id: "1", voucher_code: "AAA", status: "active" },
        { id: "2", voucher_code: "BBB", status: "inactive" },
      ],
    });
    expect(filterVouchers(rows, "BBB", "").map((row) => row.id)).toEqual(["2"]);
    expect(voucherPageQuery(0, 10)).toEqual({ page: 1, limit: 10 });
  });

  it("reserves voucher writes for an admin and only toggles known statuses", () => {
    expect(hasPermission("AGENT", "voucher.write")).toBe(false);
    expect(hasPermission("SUPERVISOR", "voucher.write")).toBe(false);
    expect(hasPermission("ADMIN", "voucher.write")).toBe(true);
    expect(hasPermission("AGENT", "office.read")).toBe(true);
    expect(nextVoucherStatus("active")).toBe("inactive");
    expect(nextVoucherStatus("inactive")).toBe("active");
    expect(nextVoucherStatus("expired")).toBeNull();
  });
});
