import { describe, expect, it } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { addMoney, moneyEquals, moneyJson } from "@/lib/booking/money";
import { moneyLines } from "@/lib/booking/dashboard";
import { prisma } from "@/lib/prisma";

describe("money decimal", () => {
  it("keeps three tenths as 0.30 without binary addition", () => {
    expect(addMoney([0.1, 0.1, 0.1])).toBe("0.3");
    expect(addMoney(["19.99", "19.99", "19.99"])).toBe("59.97");
  });

  it("serializes a Prisma decimal and rejects a non-finite value", () => {
    expect(moneyJson(new Prisma.Decimal("1.250"))).toBe("1.25");
    expect(moneyJson(null)).toBeNull();
    expect(moneyJson(Number.NaN)).toBeNull();
  });

  it("compares 120 and 120.000 as the same amount", () => {
    expect(moneyEquals(120, "120.000")).toBe(true);
    expect(moneyEquals(120, 130)).toBe(false);
    expect(moneyEquals(null, 10)).toBeNull();
  });

  it("multiplies a supplier unit price without a binary product", () => {
    expect(new Prisma.Decimal("19.99").times(3).toString()).toBe("59.97");
    expect(new Prisma.Decimal("0.001").times(3).toString()).toBe("0.003");
  });

  it("stores and reads a three-decimal amount on PostgreSQL", async () => {
    const clientReference = `money_${Date.now()}`;
    const row = await prisma.prebookSession.create({
      data: {
        product: "HOTEL",
        clientReference,
        price: "10.125",
        currency: "KWD",
        environment: "sandbox",
      },
    });
    try {
      const read = await prisma.prebookSession.findUnique({ where: { id: row.id } });
      expect(moneyJson(read?.price)).toBe("10.125");
      expect(JSON.stringify({ price: moneyJson(read?.price) })).toBe('{"price":"10.125"}');
    } finally {
      await prisma.prebookSession.delete({ where: { id: row.id } });
    }
  });

  it("never adds two currencies together", () => {
    expect(moneyLines([
      { amount: "10.500", currency: "KWD" },
      { amount: 1, currency: "JPY" },
    ])).toEqual([
      { currency: "JPY", total: "1", count: 1 },
      { currency: "KWD", total: "10.5", count: 1 },
    ]);
  });
});
