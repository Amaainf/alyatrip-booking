import { Prisma } from "@/generated/prisma/client";

/** Scale 3 matches ISO 4217 currencies with 0, 2 or 3 minor units. */
export const MONEY_SCALE = 3;

export type MoneyInput = Prisma.Decimal | number | string | null | undefined;

/** Decimal string for JSON. Null stays null. A float is accepted only at this boundary. */
export function moneyJson(value: MoneyInput): string | null {
  if (value == null || value === "") return null;
  try {
    const decimal = new Prisma.Decimal(typeof value === "number" ? value.toString() : value);
    if (!decimal.isFinite()) return null;
    return decimal.toString();
  } catch {
    return null;
  }
}

/** True when both values are money and equal. Null when either value is not money. */
export function moneyEquals(left: MoneyInput, right: unknown): boolean | null {
  const a = moneyJson(left);
  const b = moneyJson(right as MoneyInput);
  if (a == null || b == null) return null;
  return new Prisma.Decimal(a).equals(b);
}

/** Adds values that share one currency. The result is a decimal string. */
export function addMoney(values: MoneyInput[]): string {
  return values.reduce<Prisma.Decimal>((sum, value) => {
    const next = moneyJson(value);
    return next == null ? sum : sum.plus(next);
  }, new Prisma.Decimal(0)).toString();
}
