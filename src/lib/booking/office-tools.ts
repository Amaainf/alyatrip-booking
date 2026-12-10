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

export function loadCityPrices(countryCode: string, cityName: string, fromDate = "", toDate = "") {
  return live(() =>
    nuiteeGet<unknown>("/prices/city", {
      countryCode,
      cityName,
      ...(fromDate ? { fromDate } : {}),
      ...(toDate ? { toDate } : {}),
    }),
  );
}

export function loadHotelPrices(hotelIds: string, fromDate = "", toDate = "") {
  return live(() =>
    nuiteeGet<unknown>("/prices/hotels", {
      hotelIds,
      ...(fromDate ? { fromDate } : {}),
      ...(toDate ? { toDate } : {}),
    }),
  );
}

export function loadPublicPrice(query: {
  hotelId: string;
  checkin: string;
  checkout: string;
  adults: number;
  childrenAges?: string;
  currency?: string;
}) {
  return live(() =>
    nuiteeGet<unknown>("/prices/public", {
      hotelId: query.hotelId,
      checkin: query.checkin,
      checkout: query.checkout,
      adults: query.adults,
      ...(query.childrenAges ? { childrenAges: query.childrenAges } : {}),
      ...(query.currency ? { currency: query.currency } : {}),
    }),
  );
}

export function loadSupply() {
  return live(() => nuiteeGet<unknown>("/supply-customization"));
}

export function loadGuestPoints(guestId: string) {
  return live(() => nuiteeGet<unknown>(`/guests/${encodeURIComponent(guestId)}/loyalty-points`));
}

export function loadMatchJob(jobId: string) {
  return live(() => nuiteeGet<unknown>(`/hotels/match/async/jobs/${encodeURIComponent(jobId)}/status`));
}

export function loadHotelJobResult(jobId: string) {
  return live(() => nuiteeGet<unknown>(`/hotels/match/async/jobs/${encodeURIComponent(jobId)}`));
}

export function loadRoomJob(jobId: string) {
  return live(() => nuiteeGet<unknown>(`/rooms/match/async/jobs/${encodeURIComponent(jobId)}`));
}
