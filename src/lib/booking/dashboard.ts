import { addMoney } from "@/lib/booking/money";

export type StatusBucket = "confirmed" | "pending" | "cancelled" | "other";

export function statusBucket(status: string): StatusBucket {
  const value = status.trim().toLowerCase();
  if (!value) return "other";
  if (/cancel|void/.test(value)) return "cancelled";
  if (/confirm|ticketed|issued/.test(value)) return "confirmed";
  if (/pending|created|hold|prebook|on_request|requested/.test(value)) return "pending";
  return "other";
}

export interface MoneyLine {
  currency: string;
  total: string;
  count: number;
}

/** Shows a decimal string. It does not round to two digits. */
export function moneyLabel(total: string | number) {
  return typeof total === "number" ? addMoney([total]) : total;
}

export function moneyLines(rows: { amount: number | string | null; currency: string }[]): MoneyLine[] {
  const map = new Map<string, { currency: string; amounts: (number | string)[]; count: number }>();
  for (const row of rows) {
    if (row.amount == null || row.amount === "") continue;
    const currency = row.currency.trim().toUpperCase() || "devise absente";
    const current = map.get(currency) ?? { currency, amounts: [], count: 0 };
    current.amounts.push(row.amount);
    current.count += 1;
    map.set(currency, current);
  }
  return [...map.values()]
    .sort((a, b) => a.currency.localeCompare(b.currency))
    .map((line) => ({ currency: line.currency, total: addMoney(line.amounts), count: line.count }));
}

export function paymentBucket(value: string): "paid" | "pending" | "unknown" {
  const text = value.trim();
  if (!text) return "unknown";
  if (/refund/i.test(text)) return "unknown";
  if (/paid|succeed|captured|completed|success/i.test(text)) return "paid";
  if (/pending|created|requires|unpaid|failed|hold/i.test(text)) return "pending";
  return "unknown";
}

export function countBuckets(statuses: string[]) {
  const counts: Record<StatusBucket, number> = { confirmed: 0, pending: 0, cancelled: 0, other: 0 };
  for (const status of statuses) counts[statusBucket(status)] += 1;
  return counts;
}

export function hotelRollup(rows: { hotel: string; amount: number | null; currency: string }[]) {
  const map = new Map<string, { hotel: string; count: number; lines: { amount: number | null; currency: string }[] }>();
  for (const row of rows) {
    const hotel = row.hotel || "Hôtel non renvoyé";
    const current = map.get(hotel) ?? { hotel, count: 0, lines: [] };
    current.count += 1;
    current.lines.push({ amount: row.amount, currency: row.currency });
    map.set(hotel, current);
  }
  return [...map.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 20)
    .map((item) => ({ hotel: item.hotel, count: item.count, money: moneyLines(item.lines) }));
}

export function periodRange(
  period: string,
  from = "",
  to = "",
  now = new Date(),
): { from: string; to: string } | null {
  const iso = (date: Date) => date.toISOString().slice(0, 10);
  const end = iso(now);
  if (period === "today") return { from: end, to: end };
  if (period === "7d" || period === "30d") {
    const start = new Date(now);
    start.setUTCDate(start.getUTCDate() - (period === "7d" ? 6 : 29));
    return { from: iso(start), to: end };
  }
  if (period === "month") return { from: `${end.slice(0, 8)}01`, to: end };
  if (period === "year") return { from: `${end.slice(0, 4)}-01-01`, to: end };
  if (period === "custom" && /^\d{4}-\d{2}-\d{2}$/.test(from) && /^\d{4}-\d{2}-\d{2}$/.test(to) && from <= to) {
    return { from, to };
  }
  return null;
}

export function inPeriod(date: string, range: { from: string; to: string } | null) {
  if (!range) return true;
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= range.from && date <= range.to;
}

export function dayCounts(dates: string[]) {
  const map = new Map<string, number>();
  for (const date of dates) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    map.set(date, (map.get(date) ?? 0) + 1);
  }
  return [...map.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .slice(-14)
    .map(([day, count]) => ({ day, count }));
}
