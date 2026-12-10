/**
 * Occupancy sent to Nuitée.
 *
 * Hotels — POST /hotels/rates `occupancies[]`: one object per room.
 * `adults` is required. `children` is an array of ages. There is no baby
 * field: ages 0 and 1 are babies inside that array, ages 2–17 are children.
 *
 * Flights — POST /flights/rates: `adults` (12+), `children` (2–11),
 * `infants` (under 2). Age arrays are optional, and when present their
 * length must equal the matching count.
 *
 * Prebook passengers use the integer this app already accepts:
 * 0 adult, 1 child, 2 infant. The list length must equal the three counts.
 *
 * Nothing here computes a fare.
 */

export const HOTEL_CHILD_AGE = { min: 2, max: 17 } as const;
export const HOTEL_BABY_AGE = { min: 0, max: 1 } as const;
export const FLIGHT_CHILD_AGE = { min: 2, max: 11 } as const;
export const FLIGHT_INFANT_AGE = { min: 0, max: 1 } as const;
export const FLIGHT_ADULT_MIN_AGE = 12;

export const FLIGHT_PASSENGER_TYPE = {
  adult: 0,
  child: 1,
  infant: 2,
} as const;

export type FlightPassengerType =
  (typeof FLIGHT_PASSENGER_TYPE)[keyof typeof FLIGHT_PASSENGER_TYPE];

export interface HotelRoomDraft {
  adults: number;
  childAges: number[];
  babyAges: number[];
}

export interface HotelOccupancy {
  adults: number;
  children?: number[];
}

export interface FlightParty {
  adults: number;
  children: number;
  infants: number;
  childrenAges: number[];
  infantAges: number[];
  departure: string;
}

export interface FlightRatesBody {
  adults: number;
  children?: number;
  infants?: number;
  childrenAges?: number[];
  infantAges?: number[];
}

const PARTY_KEY = "alya-flight-party";
const EMPTY_FLIGHT_PARTY: FlightParty = {
  adults: 1,
  children: 0,
  infants: 0,
  childrenAges: [],
  infantAges: [],
  departure: "",
};
let partyRaw: string | null | undefined;
let partyValue: FlightParty = EMPTY_FLIGHT_PARTY;

function clampCount(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isInteger(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function agesInRange(ages: number[], min: number, max: number): boolean {
  return ages.every((age) => Number.isInteger(age) && age >= min && age <= max);
}

export function defaultHotelRooms(): HotelRoomDraft[] {
  return [{ adults: 2, childAges: [], babyAges: [] }];
}

export function defaultFlightParty(): FlightParty {
  return EMPTY_FLIGHT_PARTY;
}

/** Ages Nuitée receives in `occupancies[].children`, babies first then children. */
export function hotelChildrenAges(room: HotelRoomDraft): number[] {
  return [...room.babyAges, ...room.childAges];
}

export function hotelOccupancies(rooms: HotelRoomDraft[]): HotelOccupancy[] {
  return rooms.map((room) => {
    const children = hotelChildrenAges(room);
    return children.length > 0
      ? { adults: room.adults, children }
      : { adults: room.adults };
  });
}

export function encodeHotelParty(rooms: HotelRoomDraft[]): string {
  return rooms
    .map((room) => {
      const ages = hotelChildrenAges(room);
      return ages.length > 0 ? `${room.adults}:${ages.join(",")}` : String(room.adults);
    })
    .join("|");
}

function splitHotelAges(ages: number[]): { childAges: number[]; babyAges: number[] } | null {
  if (!agesInRange(ages, HOTEL_BABY_AGE.min, HOTEL_CHILD_AGE.max)) return null;
  return {
    babyAges: ages.filter((age) => age <= HOTEL_BABY_AGE.max),
    childAges: ages.filter((age) => age >= HOTEL_CHILD_AGE.min),
  };
}

export function decodeHotelParty(value: string | null | undefined): HotelRoomDraft[] | null {
  const raw = (value ?? "").trim();
  if (!raw) return null;
  const rooms: HotelRoomDraft[] = [];
  for (const part of raw.split("|")) {
    const [adultsRaw, agesRaw] = part.split(":");
    const adults = Number(adultsRaw);
    if (!Number.isInteger(adults) || adults < 1 || adults > 9) return null;
    if (!agesRaw) {
      rooms.push({ adults, childAges: [], babyAges: [] });
      continue;
    }
    const ages = agesRaw.split(",").filter(Boolean).map(Number);
    const split = splitHotelAges(ages);
    if (!split || ages.length > 8) return null;
    rooms.push({ adults, ...split });
  }
  return rooms.length > 0 && rooms.length <= 4 ? rooms : null;
}

export function readHotelParty(params: { get(name: string): string | null }): HotelRoomDraft[] {
  const decoded = decodeHotelParty(params.get("occupancy"));
  if (decoded) return decoded;
  const adults = clampCount(Number(params.get("adults")), 1, 9, 2);
  return [{ adults, childAges: [], babyAges: [] }];
}

export function hotelPartyLabel(rooms: HotelRoomDraft[]): string {
  const adults = rooms.reduce((sum, room) => sum + room.adults, 0);
  const children = rooms.reduce((sum, room) => sum + room.childAges.length, 0);
  const babies = rooms.reduce((sum, room) => sum + room.babyAges.length, 0);
  const roomWord = rooms.length > 1 ? "chambres" : "chambre";
  const adultWord = adults > 1 ? "adultes" : "adulte";
  const childWord = children > 1 ? "enfants" : "enfant";
  const babyWord = babies > 1 ? "bébés" : "bébé";
  return `${rooms.length} ${roomWord} · ${adults} ${adultWord} · ${children} ${childWord} · ${babies} ${babyWord}`;
}

function parseCount(raw: string | null, fallback: number, max: number): number {
  if (raw == null || raw.trim() === "") return fallback;
  return clampCount(Number(raw), 0, max, fallback);
}

function parseOptionalAges(
  raw: string | null,
  min: number,
  max: number,
): number[] | null {
  if (raw == null || raw.trim() === "") return [];
  const ages = raw.split(",").map((part) => part.trim()).filter(Boolean).map(Number);
  if (!agesInRange(ages, min, max)) return null;
  return ages;
}

export function readFlightParty(params: { get(name: string): string | null }): FlightParty {
  const childrenAges = parseOptionalAges(params.get("childrenAges"), FLIGHT_CHILD_AGE.min, FLIGHT_CHILD_AGE.max);
  const infantAges = parseOptionalAges(params.get("infantAges"), FLIGHT_INFANT_AGE.min, FLIGHT_INFANT_AGE.max);
  const safeChildren = childrenAges ?? [];
  const safeInfants = infantAges ?? [];
  const children = safeChildren.length > 0
    ? safeChildren.length
    : parseCount(params.get("children"), 0, 8);
  const infants = safeInfants.length > 0
    ? safeInfants.length
    : parseCount(params.get("infants"), 0, 4);
  return {
    adults: clampCount(Number(params.get("adults")), 1, 9, 1),
    children,
    infants,
    childrenAges: safeChildren,
    infantAges: safeInfants,
    departure: params.get("checkin") ?? "",
  };
}

export function flightRatesBody(party: FlightParty): { ok: true; body: FlightRatesBody } | { ok: false; error: string } {
  if (!Number.isInteger(party.adults) || party.adults < 1) {
    return { ok: false, error: "Au moins un adulte (12 ans et plus)." };
  }
  if (party.childrenAges.length > 0 && party.childrenAges.length !== party.children) {
    return { ok: false, error: "childrenAges doit avoir autant d’âges que children." };
  }
  if (party.infantAges.length > 0 && party.infantAges.length !== party.infants) {
    return { ok: false, error: "infantAges doit avoir autant d’âges que infants." };
  }
  if (!agesInRange(party.childrenAges, FLIGHT_CHILD_AGE.min, FLIGHT_CHILD_AGE.max)) {
    return { ok: false, error: "Un enfant a entre 2 et 11 ans." };
  }
  if (!agesInRange(party.infantAges, FLIGHT_INFANT_AGE.min, FLIGHT_INFANT_AGE.max)) {
    return { ok: false, error: "Un bébé a moins de 2 ans." };
  }
  const body: FlightRatesBody = { adults: party.adults };
  if (party.children > 0) body.children = party.children;
  if (party.infants > 0) body.infants = party.infants;
  if (party.childrenAges.length > 0) body.childrenAges = party.childrenAges;
  if (party.infantAges.length > 0) body.infantAges = party.infantAges;
  return { ok: true, body };
}

export function flightPartyLabel(party: FlightParty): string {
  const adultWord = party.adults > 1 ? "adultes" : "adulte";
  const childWord = party.children > 1 ? "enfants" : "enfant";
  const babyWord = party.infants > 1 ? "bébés" : "bébé";
  return `${party.adults} ${adultWord} · ${party.children} ${childWord} · ${party.infants} ${babyWord}`;
}

export function flightSearchParams(party: FlightParty): Record<string, string> {
  const params: Record<string, string> = { adults: String(party.adults) };
  if (party.children > 0) params.children = String(party.children);
  if (party.infants > 0) params.infants = String(party.infants);
  if (party.childrenAges.length > 0) params.childrenAges = party.childrenAges.join(",");
  if (party.infantAges.length > 0) params.infantAges = party.infantAges.join(",");
  return params;
}

export interface FlightPassengerSlot {
  passengerType: FlightPassengerType;
  band: "adult" | "child" | "infant";
  label: string;
}

export function flightPassengerSlots(party: FlightParty): FlightPassengerSlot[] {
  const slots: FlightPassengerSlot[] = [];
  for (let i = 0; i < party.adults; i += 1) {
    slots.push({
      passengerType: FLIGHT_PASSENGER_TYPE.adult,
      band: "adult",
      label: `Adulte ${i + 1} · 12 ans et plus`,
    });
  }
  const childCount = Math.max(party.children, party.childrenAges.length);
  for (let i = 0; i < childCount; i += 1) {
    const age = party.childrenAges[i];
    slots.push({
      passengerType: FLIGHT_PASSENGER_TYPE.child,
      band: "child",
      label: age == null ? `Enfant ${i + 1} · 2–11 ans` : `Enfant ${i + 1} · ${age} ans`,
    });
  }
  const infantCount = Math.max(party.infants, party.infantAges.length);
  for (let i = 0; i < infantCount; i += 1) {
    const age = party.infantAges[i];
    slots.push({
      passengerType: FLIGHT_PASSENGER_TYPE.infant,
      band: "infant",
      label: age == null ? `Bébé ${i + 1} · moins de 2 ans` : `Bébé ${i + 1} · ${age} an${age > 1 ? "s" : ""}`,
    });
  }
  return slots;
}

export function ageOn(birthday: string, onDate: string): number | null {
  const birth = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthday);
  const on = /^(\d{4})-(\d{2})-(\d{2})$/.exec(onDate);
  if (!birth || !on) return null;
  const by = Number(birth[1]);
  const bm = Number(birth[2]);
  const bd = Number(birth[3]);
  const oy = Number(on[1]);
  const om = Number(on[2]);
  const od = Number(on[3]);
  if (bm < 1 || bm > 12 || bd < 1 || bd > 31 || om < 1 || om > 12 || od < 1 || od > 31) return null;
  let age = oy - by;
  if (om < bm || (om === bm && od < bd)) age -= 1;
  return age;
}

export function bandForAge(age: number): "adult" | "child" | "infant" | null {
  if (!Number.isInteger(age) || age < 0) return null;
  if (age >= FLIGHT_ADULT_MIN_AGE) return "adult";
  if (age >= FLIGHT_CHILD_AGE.min) return "child";
  return "infant";
}

export function birthdayMatchesBand(
  birthday: string,
  onDate: string,
  band: "adult" | "child" | "infant",
): string | null {
  const age = ageOn(birthday, onDate);
  if (age == null) return "Date de naissance illisible.";
  const actual = bandForAge(age);
  if (actual === band) return null;
  const expected =
    band === "adult" ? "12 ans et plus" : band === "child" ? "2 à 11 ans" : "moins de 2 ans";
  return `Cette date donne ${age} ans au ${onDate}. Il faut ${expected}.`;
}

export function saveFlightParty(party: FlightParty) {
  if (typeof window === "undefined") return;
  const raw = JSON.stringify(party);
  sessionStorage.setItem(PARTY_KEY, raw);
  partyRaw = raw;
  partyValue = party;
}

export function loadFlightParty(): FlightParty {
  if (typeof window === "undefined") return EMPTY_FLIGHT_PARTY;
  const raw = sessionStorage.getItem(PARTY_KEY);
  if (partyRaw === raw) return partyValue;
  partyRaw = raw;
  if (!raw) {
    partyValue = EMPTY_FLIGHT_PARTY;
    return partyValue;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<FlightParty>;
    const party: FlightParty = {
      adults: clampCount(Number(parsed.adults), 1, 9, 1),
      children: clampCount(Number(parsed.children), 0, 8, 0),
      infants: clampCount(Number(parsed.infants), 0, 4, 0),
      childrenAges: Array.isArray(parsed.childrenAges) ? parsed.childrenAges.filter((age) => Number.isInteger(age)) : [],
      infantAges: Array.isArray(parsed.infantAges) ? parsed.infantAges.filter((age) => Number.isInteger(age)) : [],
      departure: typeof parsed.departure === "string" ? parsed.departure : "",
    };
    partyValue = flightRatesBody(party).ok ? party : EMPTY_FLIGHT_PARTY;
  } catch {
    partyValue = EMPTY_FLIGHT_PARTY;
  }
  return partyValue;
}
