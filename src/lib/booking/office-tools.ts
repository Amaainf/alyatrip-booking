import { NuiteeApiError, nuiteeGet, nuiteePost } from "@/lib/nuitee/client";

export type Live<T> = { ok: true; data: T } | { ok: false; error: string };

export async function live<T>(run: () => Promise<T>): Promise<Live<T>> {
  try {
    return { ok: true, data: await run() };
  } catch (err) {
    if (err instanceof NuiteeApiError) {
      const body = err.body as unknown;
      const text = typeof body === "string" ? body : err.body?.description || err.body?.message;
      return { ok: false, error: text || err.message };
    }
    return { ok: false, error: err instanceof Error ? err.message : "Erreur API" };
  }
}

export function rec(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export function str(value: unknown): string {
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}

export function asList(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;
  const row = rec(payload);
  for (const key of ["data", "partners", "guests", "countries", "currencies", "hotels"]) {
    if (Array.isArray(row[key])) return row[key] as unknown[];
  }
  return [];
}

export function loadHotelsReport(from: string, to: string) {
  return live(() =>
    nuiteePost<unknown>("/analytics/hotels", { from, to }, { host: "analytics" }),
  );
}

export function loadPartners() {
  return live(() => nuiteeGet<unknown>("/hotels/match/partners"));
}

export function loadScoreProfile() {
  return live(() => nuiteeGet<unknown>("/rooms/match/async/scoring-profile"));
}

export function loadRoomMatches(hotelId: string) {
  return live(() => nuiteeGet<unknown>(`/rooms/match/async/matches/${encodeURIComponent(hotelId)}`));
}

export function loadGuests() {
  return live(() => nuiteeGet<unknown>("/guests"));
}

export function loadLoyalty() {
  return live(() => nuiteeGet<unknown>("/loyalties"));
}

export function loadCountries() {
  return live(() => nuiteeGet<unknown>("/data/countries"));
}

export function loadCurrencies() {
  return live(() => nuiteeGet<unknown>("/data/currencies"));
}

export function loadCityPrices(countryCode: string, cityName: string) {
  return live(() =>
    nuiteeGet<unknown>("/prices/city", { countryCode, cityName }),
  );
}

export function loadSupply() {
  return live(() => nuiteeGet<unknown>("/supply-customization"));
}
