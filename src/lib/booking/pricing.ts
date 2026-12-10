import { pageSlice } from "@/lib/booking/step1";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const PRIMARY = ["price", "amount", "value", "minPrice", "index", "min", "average", "avg", "maxPrice", "max"];
const AMOUNT_KEYS = new Set(PRIMARY);

function rec(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function str(value: unknown) {
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}

function listOf(payload: unknown, keys: string[]) {
  if (Array.isArray(payload)) return payload;
  const row = rec(payload);
  for (const key of keys) if (Array.isArray(row[key])) return row[key] as unknown[];
  const inner = rec(row.data);
  for (const key of keys) if (Array.isArray(inner[key])) return inner[key] as unknown[];
  if (Array.isArray(row.data)) return row.data as unknown[];
  return [];
}

function datesOk(from: string, to: string) {
  if (from && !DATE.test(from)) return "Date de début invalide.";
  if (to && !DATE.test(to)) return "Date de fin invalide.";
  if (from && to && from > to) return "La fin précède le début.";
  return null;
}

export function cityPriceQuery(input: { country: string; city: string; from: string; to: string }) {
  const country = input.country.trim().toUpperCase();
  const city = input.city.trim();
  if (!/^[A-Z]{2}$/.test(country)) return { ok: false as const, message: "Code pays ISO-2 requis." };
  if (!city || city.length > 80) return { ok: false as const, message: "Nom de ville requis." };
  const from = input.from.trim();
  const to = input.to.trim();
  const dates = datesOk(from, to);
  if (dates) return { ok: false as const, message: dates };
  return { ok: true as const, country, city, from, to };
}

export function hotelPriceQuery(input: { hotelIds: string; from: string; to: string }) {
  const ids = input.hotelIds.split(/[\s,]+/).map((item) => item.trim()).filter(Boolean);
  if (ids.length === 0) return { ok: false as const, message: "Au moins un identifiant hôtel." };
  if (ids.length > 50) return { ok: false as const, message: "50 identifiants maximum." };
  const from = input.from.trim();
  const to = input.to.trim();
  const dates = datesOk(from, to);
  if (dates) return { ok: false as const, message: dates };
  return { ok: true as const, hotelIds: ids.join(","), from, to };
}

export function publicPriceQuery(input: {
  hotelId: string;
  checkin: string;
  checkout: string;
  adults: string;
  childrenAges: string;
  currency: string;
}) {
  const hotelId = input.hotelId.trim();
  if (!hotelId || hotelId.length > 64) return { ok: false as const, message: "Identifiant hôtel requis." };
  const checkin = input.checkin.trim();
  const checkout = input.checkout.trim();
  if (!DATE.test(checkin) || !DATE.test(checkout) || checkout <= checkin) {
    return { ok: false as const, message: "Check-in et check-out invalides." };
  }
  const adults = Number(input.adults);
  if (!Number.isInteger(adults) || adults < 1) return { ok: false as const, message: "Nombre d'adultes invalide." };
  const childrenAges = input.childrenAges.trim();
  if (childrenAges && !/^\d{1,2}(,\d{1,2})*$/.test(childrenAges)) {
    return { ok: false as const, message: "Âges enfants invalides." };
  }
  const currency = input.currency.trim().toUpperCase();
  if (currency && currency !== "USD") {
    return { ok: false as const, message: "Le contrat n'accepte que USD, ou aucune devise." };
  }
  return { ok: true as const, hotelId, checkin, checkout, adults, childrenAges, currency };
}

export interface PriceField {
  label: string;
  value: string;
}

export interface PriceRow {
  key: string;
  label: string;
  amountKey: string;
  amount: string;
  currency: string;
  period: string;
  category: string;
  fetchedAt: string;
  origin: "fournisseur";
  fields: PriceField[];
}

function first(row: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = str(row[key]);
    if (value) return value;
  }
  return "";
}

function toRow(item: unknown, index: number): PriceRow {
  const row = rec(item);
  const amountKey = PRIMARY.find((key) => key in row && str(row[key])) ?? "";
  const amount = amountKey ? str(row[amountKey]) : "";
  const currency = first(row, ["currency", "currencyCode"]);
  const period = ["checkin", "checkout", "fromDate", "toDate", "date", "from", "to"]
    .filter((key) => str(row[key]))
    .map((key) => `${key} ${str(row[key])}`)
    .join(" · ");
  const category = first(row, ["category", "type", "roomType", "boardType", "board"]);
  const fetchedAt = first(row, ["fetchedAt", "retrievedAt", "asOf"]);
  const label = first(row, ["name", "hotelName", "cityName", "city", "hotelId", "id"]) || `Ligne ${index + 1}`;
  const fields = Object.entries(row)
    .filter(([key, value]) => !AMOUNT_KEYS.has(key) && str(value) && key !== "currency" && key !== "currencyCode")
    .slice(0, 8)
    .map(([key, value]) => ({ label: key, value: str(value) }));
  for (const key of PRIMARY) {
    if (key !== amountKey && key in row && str(row[key])) fields.push({ label: key, value: str(row[key]) });
  }
  return {
    key: first(row, ["hotelId", "id", "name"]) || String(index),
    label,
    amountKey,
    amount,
    currency,
    period,
    category,
    fetchedAt,
    origin: "fournisseur",
    fields,
  };
}

export function priceRows(payload: unknown): PriceRow[] {
  const list = listOf(payload, ["prices", "hotels", "results", "items", "data"]);
  if (list.length > 0) return list.map(toRow);
  const row = rec(rec(payload).data ?? payload);
  if (PRIMARY.some((key) => key in row && str(row[key])) || first(row, ["name", "hotelName", "cityName"])) {
    return [toRow(row, 0)];
  }
  return [];
}

export function filterPrices(rows: PriceRow[], query: string, currency: string) {
  const needle = query.trim().toLowerCase();
  const wanted = currency.trim().toUpperCase();
  return rows.filter((row) => {
    if (wanted && row.currency.toUpperCase() !== wanted) return false;
    if (!needle) return true;
    const text = `${row.label} ${row.amount} ${row.currency} ${row.period} ${row.category}`.toLowerCase();
    return text.includes(needle);
  });
}

export function currencySet(rows: PriceRow[]) {
  const values = [...new Set(rows.map((row) => row.currency).filter(Boolean))];
  return { values, mixed: values.length > 1, missing: rows.some((row) => !row.currency) };
}

/** Sort only when every amount exists and currencies are not mixed. Never averages. */
export function sortPrices(rows: PriceRow[], mode: string) {
  if (mode !== "amount") return { rows, note: "" };
  const { values, mixed, missing } = currencySet(rows);
  if (mixed) return { rows, note: "Devises différentes. Tri, total et moyenne sont désactivés." };
  if (missing && values.length > 0) return { rows, note: "Une devise manque. Les montants ne sont pas comparés." };
  if (rows.some((row) => row.amount === "" || !Number.isFinite(Number(row.amount)))) {
    return { rows, note: "Un montant manque. Pas de tri." };
  }
  const sorted = [...rows].sort((a, b) => Number(a.amount) - Number(b.amount));
  const note = values[0] ? `Tri par montant ${values[0]}. Aucune moyenne calculée.` : "Tri par nombre. Devise non renvoyée. Aucune moyenne calculée.";
  return { rows: sorted, note };
}

export function pricePage(rows: PriceRow[], page: number) {
  const slice = pageSlice(rows, page, 20);
  return { ...slice, native: false as const };
}
