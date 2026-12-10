import { describe, expect, it } from "vitest";
import {
  FLIGHT_PASSENGER_TYPE,
  birthdayMatchesBand,
  encodeHotelParty,
  flightPassengerSlots,
  flightRatesBody,
  hotelOccupancies,
  readFlightParty,
  readHotelParty,
} from "./party";

describe("hotel occupancy", () => {
  it("sends adults only when there is no child or baby", () => {
    expect(hotelOccupancies([{ adults: 2, childAges: [], babyAges: [] }])).toEqual([
      { adults: 2 },
    ]);
  });

  it("puts babies and children in occupancies.children as ages", () => {
    const rooms = [{ adults: 2, childAges: [5], babyAges: [0] }];
    expect(hotelOccupancies(rooms)).toEqual([{ adults: 2, children: [0, 5] }]);
    expect(encodeHotelParty(rooms)).toBe("2:0,5");
    expect(JSON.stringify(hotelOccupancies(rooms))).not.toMatch(/price|amount|infant/i);
  });

  it("keeps one occupancy object per room", () => {
    const rooms = readHotelParty({
      get: (name) => (name === "occupancy" ? "2:7|1:1" : null),
    });
    expect(hotelOccupancies(rooms)).toEqual([
      { adults: 2, children: [7] },
      { adults: 1, children: [1] },
    ]);
  });

  it("rejects a hotel age outside 0–17", () => {
    expect(
      readHotelParty({
        get: (name) => (name === "occupancy" ? "2:18" : name === "adults" ? "2" : null),
      }),
    ).toEqual([{ adults: 2, childAges: [], babyAges: [] }]);
  });
});

describe("flight party", () => {
  it("sends adults only when there is no child or infant", () => {
    const party = readFlightParty({ get: (name) => (name === "adults" ? "1" : null) });
    const body = flightRatesBody(party);
    expect(body).toEqual({ ok: true, body: { adults: 1 } });
  });

  it("sends the official counts and matching ages", () => {
    const party = readFlightParty({
      get: (name) =>
        ({
          adults: "2",
          children: "1",
          infants: "1",
          childrenAges: "7",
          infantAges: "0",
          checkin: "2027-01-08",
        })[name] ?? null,
    });
    expect(flightRatesBody(party)).toEqual({
      ok: true,
      body: {
        adults: 2,
        children: 1,
        infants: 1,
        childrenAges: [7],
        infantAges: [0],
      },
    });
    const slots = flightPassengerSlots(party);
    expect(slots.map((slot) => slot.passengerType)).toEqual([
      FLIGHT_PASSENGER_TYPE.adult,
      FLIGHT_PASSENGER_TYPE.adult,
      FLIGHT_PASSENGER_TYPE.child,
      FLIGHT_PASSENGER_TYPE.infant,
    ]);
  });

  it("rejects a child age that belongs to an infant", () => {
    const result = flightRatesBody({
      adults: 1,
      children: 1,
      infants: 0,
      childrenAges: [1],
      infantAges: [],
      departure: "2027-01-08",
    });
    expect(result.ok).toBe(false);
  });

  it("rejects an age list whose length does not match the count", () => {
    const result = flightRatesBody({
      adults: 1,
      children: 2,
      infants: 0,
      childrenAges: [7],
      infantAges: [],
      departure: "2027-01-08",
    });
    expect(result.ok).toBe(false);
  });

  it("checks the birthday against the official age band", () => {
    expect(birthdayMatchesBand("2019-06-01", "2027-01-08", "child")).toBeNull();
    expect(birthdayMatchesBand("2026-06-01", "2027-01-08", "infant")).toBeNull();
    expect(birthdayMatchesBand("1990-01-01", "2027-01-08", "adult")).toBeNull();
    expect(birthdayMatchesBand("2026-06-01", "2027-01-08", "adult")).toMatch(/moins de 2 ans|12 ans/);
  });
});
