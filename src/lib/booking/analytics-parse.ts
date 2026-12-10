export interface HotelStat {
  name: string;
  city: string;
  country: string;
  bookings: string;
  sales: string;
  currency: string;
}

export type HotelsParse =
  | { kind: "rows"; rows: HotelStat[] }
  | { kind: "empty" }
  | { kind: "blocked" }
  | { kind: "unparsed"; keys: string[] };

const NAME_KEYS = ["name", "hotelName", "hotel_name", "Hotel_name"];
const CITY_KEYS = ["city", "cityName", "city_name"];
const COUNTRY_KEYS = ["country", "countryCode", "country_code"];
const COUNT_KEYS = ["total", "bookings", "bookingCount", "totalBookings", "count", "reservations", "numberOfBookings"];
const SALES_KEYS = ["sales", "revenue", "amount", "totalSales", "turnover", "totalAmount"];
const CURRENCY_KEYS = ["currency", "currencyCode"];

function rec(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function str(value: unknown): string {
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}

function pick(row: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = str(row[key]);
    if (value) return value;
  }
  return "";
}

function listsOf(value: unknown, depth: number): unknown[][] {
  if (depth > 4 || value == null) return [];
  if (Array.isArray(value)) {
    return [value, ...value.flatMap((item) => listsOf(item, depth + 1))];
  }
  if (typeof value === "object") {
    return Object.values(value as Record<string, unknown>).flatMap((item) => listsOf(item, depth + 1));
  }
  return [];
}

function stat(value: unknown): HotelStat | null {
  const row = rec(value);
  const name = pick(row, NAME_KEYS);
  const bookings = pick(row, COUNT_KEYS);
  const sales = pick(row, SALES_KEYS);
  if (!name && !bookings && !sales) return null;
  return {
    name,
    city: pick(row, CITY_KEYS),
    country: pick(row, COUNTRY_KEYS),
    bookings,
    sales,
    currency: pick(row, CURRENCY_KEYS),
  };
}

export function parseHotelsAnalytics(payload: unknown): HotelsParse {
  const root = rec(payload);
  if (root.dryRun === true && root.simulated === true) return { kind: "blocked" };
  const found = listsOf(payload, 0);
  let best: HotelStat[] = [];
  let emptyList = false;
  let foreignList = false;
  for (const list of found) {
    if (list.length === 0) {
      emptyList = true;
      continue;
    }
    const rows = list.map(stat).filter((row): row is HotelStat => row !== null);
    if (rows.length > best.length) best = rows;
    else if (rows.length === 0) foreignList = true;
  }
  if (best.length > 0) return { kind: "rows", rows: best };
  const single = stat(payload);
  if (single) return { kind: "rows", rows: [single] };
  if (foreignList) return { kind: "unparsed", keys: Object.keys(rec(payload)).slice(0, 12) };
  if (emptyList) return { kind: "empty" };
  return { kind: "unparsed", keys: Object.keys(rec(payload)).slice(0, 12) };
}
