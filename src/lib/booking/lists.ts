import type { StayRow } from "@/lib/booking/office";

export function filterStays(
  rows: StayRow[],
  input: { status?: string; hotel?: string; city?: string; from?: string; to?: string; sort?: string },
) {
  const status = (input.status ?? "").trim().toLowerCase();
  const hotel = (input.hotel ?? "").trim().toLowerCase();
  const city = (input.city ?? "").trim().toLowerCase();
  const from = (input.from ?? "").trim();
  const to = (input.to ?? "").trim();
  const filtered = rows.filter((row) => {
    if (status && !row.status.toLowerCase().includes(status)) return false;
    if (hotel && !row.hotel.toLowerCase().includes(hotel)) return false;
    if (city && !`${row.city} ${row.hotel}`.toLowerCase().includes(city)) return false;
    if (from && row.checkin && row.checkin < from) return false;
    if (to && row.checkin && row.checkin > to) return false;
    return true;
  });
  const currencies = new Set(filtered.map((row) => row.currency).filter(Boolean));
  const amountSort = input.sort === "amount" && currencies.size <= 1;
  const copy = [...filtered];
  copy.sort((a, b) => {
    if (amountSort) return (a.amount ?? 0) - (b.amount ?? 0);
    if (input.sort === "status") return a.status.localeCompare(b.status);
    return a.checkin < b.checkin ? 1 : -1;
  });
  return { rows: copy, amountSort };
}
