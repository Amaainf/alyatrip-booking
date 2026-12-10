import { beforeEach, describe, expect, it, vi } from "vitest";

const { listFlightBookings } = vi.hoisted(() => ({
  listFlightBookings: vi.fn(async (params?: { airlinePnr?: string; lastName?: string }) => {
    void params;
    return { data: [] };
  }),
}));

vi.mock("@/lib/nuitee/flights", () => ({
  listFlightBookings,
  getFlightBooking: vi.fn(),
  getFlightCancellationQuote: vi.fn(),
}));

import { searchFlights } from "@/lib/booking/office";

describe("flight search", () => {
  beforeEach(() => {
    listFlightBookings.mockClear();
  });

  it("sends airlinePnr and lastName to GET /flights/bookings", async () => {
    const result = await searchFlights("ABC123", "Martin");
    expect(result.ok).toBe(true);
    expect(result.lookedUp).toBe(true);
    expect(listFlightBookings).toHaveBeenCalledWith({ airlinePnr: "ABC123", lastName: "Martin" });
  });

  it("does not call the supplier when only one field is present", async () => {
    const result = await searchFlights("ABC123", "");
    expect(result.ok).toBe(false);
    expect(listFlightBookings).not.toHaveBeenCalled();
  });
});
