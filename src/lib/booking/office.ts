import { listAllBookings, getBooking, listBookings } from "@/lib/nuitee/hotels";
import { getFlightBooking, getFlightCancellationQuote, listFlightBookings } from "@/lib/nuitee/flights";
import { nuiteeGet, nuiteePost } from "@/lib/nuitee/client";
import { officeAmount } from "@/lib/booking/stay";
import { flightLookup, passengerNames } from "@/lib/booking/step1";

export interface StayRow {
  id: string;
  hotel: string;
  city: string;
  guest: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  checkin: string;
  checkout: string;
  created: string;
  rooms: string;
  status: string;
  payment: string;
  price: string;
  amount: number | null;
  currency: string;
  confirmation: string;
  reference: string;
}

export interface FlightTicket {
  number: string;
  passenger: string;
  carrier: string;
  status: string;
  issued: string;
}

export interface FlightRow {
  id: string;
  route: string;
  origin: string;
  destination: string;
  carrier: string;
  guest: string;
  firstName: string;
  lastName: string;
  email: string;
  when: string;
  passengers: number;
  status: string;
  price: string;
  amount: number | null;
  currency: string;
  pnr: string;
  airlinePnrs: string;
  payment: string;
  base: string;
  taxes: string;
  orderId: string;
  reference: string;
  refundable: string;
  tickets: FlightTicket[];
  ticketEvidence: "numbers" | "empty" | "absent";
  created: string;
}

export interface ClientRow {
  name: string;
  email: string;
  phone: string;
  stays: number;
  flights: number;
  last: string;
}

export interface VoucherRow {
  id: string;
  code: string;
  status: string;
  amount: string;
}

function rec(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function str(value: unknown): string {
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}

function money(amount: unknown, currency: unknown): string {
  return officeAmount(amount, currency);
}

function num(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) return Number(value);
  return null;
}

function stayRow(value: unknown): StayRow {
  const row = rec(value);
  const hotel = rec(row.hotel);
  const holder = rec(row.holder);
  const booked = row.bookedRooms ?? row.rooms;
  const amount = num(row.retail_rate ?? row.price ?? row.sellingPrice);
  const currency = str(row.currency).trim().toUpperCase();
  return {
    id: str(row.booking_Id) || str(row.bookingId) || str(row.id),
    hotel: str(row.Hotel_name) || str(row.hotelName) || str(hotel.name) || str(row.hotelId),
    city: str(row.city) || str(hotel.city) || str(row.cityName),
    firstName: str(row.firstName) || str(holder.firstName),
    lastName: str(row.lastName) || str(holder.lastName),
    guest: [str(row.firstName) || str(holder.firstName), str(row.lastName) || str(holder.lastName)].filter(Boolean).join(" "),
    email: str(row.email) || str(holder.email),
    phone: str(row.phone) || str(holder.phone),
    checkin: str(row.checkin).slice(0, 10),
    checkout: str(row.checkout).slice(0, 10),
    created: str(row.created_at || row.createdAt || row.bookingDate).slice(0, 10),
    rooms: Array.isArray(booked) ? String(booked.length) : str(booked),
    status: str(row.status),
    payment: str(row.payment_status) || str(row.paymentStatus),
    price: money(amount, currency),
    amount,
    currency,
    confirmation: str(row.hotel_confirmation_code) || str(row.hotelConfirmationCode),
    reference: str(row.client_reference) || str(row.clientReference),
  };
}

export async function loadStays(): Promise<StayRow[]> {
  const result = await listAllBookings({
    bookingStartDate: "2024-01-01",
    bookingEndDate: "2027-12-31",
  });
  const rows = Array.isArray(result.data) ? result.data : [];
  return rows.map(stayRow).filter((row) => row.id);
}

export async function loadStay(id: string): Promise<StayRow | null> {
  const result = await getBooking(id);
  const data = rec(rec(result).data ?? result);
  const row = stayRow(data);
  return row.id ? row : null;
}

export interface PolicyLine {
  time: string;
  amount: string;
  type: string;
  timezone: string;
}

export interface StayDetail extends StayRow {
  hotelId: string;
  refundable: string;
  policies: PolicyLine[];
  lastFree: string;
  prebookId: string;
  verdict: string;
  penalty: string;
}

function policyLines(value: unknown): PolicyLine[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => {
    const row = rec(item);
    return {
      time: str(row.cancelTime),
      amount: money(row.amount, row.currency),
      type: str(row.type),
      timezone: str(row.timezone) || "GMT",
    };
  });
}

function verdict(status: string, payment: string) {
  const confirmed = status === "CONFIRMED";
  const paid = /succeed|paid|captured|completed/i.test(payment);
  if (confirmed && paid) return "Payé et confirmé";
  if (paid) return "Paiement reçu. Réservation pas confirmée.";
  if (confirmed) return "Confirmé. Paiement non marqué réussi.";
  return status || "Sans statut";
}

export async function loadStayDetail(id: string): Promise<StayDetail | null> {
  const result = await getBooking(id);
  const data = rec(rec(result).data ?? result);
  const row = stayRow(data);
  if (!row.id) return null;
  const policies = rec(data.cancellationPolicies);
  const lines = policyLines(policies.cancelPolicyInfos);
  const tag = str(policies.refundableTag);
  const refundable = tag === "RFN" ? "Remboursable" : tag === "NRFN" ? "Non remboursable" : tag;
  const penalty = lines.length
    ? lines.map((line) => `${line.time} · ${line.amount} · ${line.type} · ${line.timezone || "GMT"}`).join(" · ")
    : tag
      ? `${tag}. Fenêtres de frais non renvoyées.`
      : "refundableTag non renvoyé.";
  return {
    ...row,
    hotelId: str(rec(data.hotel).hotelId) || str(data.hotelId),
    refundable,
    policies: lines,
    lastFree: str(data.lastFreeCancellationDate).replace("T", " ").slice(0, 16),
    prebookId: str(data.prebookId),
    verdict: verdict(row.status, row.payment),
    penalty,
  };
}

function searchHit(value: unknown): StayRow {
  const row = rec(value);
  return stayRow({
    bookingId: str(row.booking_id) || str(row.bookingId) || str(row.id),
    Hotel_name: str(row.hotel_name) || str(row.hotelName),
    firstName: str(row.first_name) || str(row.firstName),
    lastName: str(row.last_name) || str(row.lastName),
    email: str(row.email),
    checkin: str(row.created_at) || str(row.checkin),
    status: str(row.status),
    paymentStatus: str(row.payment_status) || str(row.paymentStatus),
    clientReference: str(row.client_reference) || str(row.clientReference),
  });
}

/** bookingId, clientReference, nom ou e-mail. */
export async function searchStays(q: string): Promise<StayRow[]> {
  const query = q.trim();
  if (!query) return loadStays();
  const [text, byRef, direct] = await Promise.all([
    nuiteePost<unknown>("/bookings/search", { query, rowsPerPage: 20 }, { host: "analytics" }).catch(() => null),
    listBookings({ clientReference: query }).catch(() => null),
    getBooking(query).catch(() => null),
  ]);
  const rows = [
    ...asRows(text).map(searchHit),
    ...asRows(byRef).map(stayRow),
    ...(direct ? [stayRow(rec(direct).data ?? direct)] : []),
  ];
  const map = new Map<string, StayRow>();
  for (const row of rows) {
    if (!row.id) continue;
    const prev = map.get(row.id);
    const keep = (next: string, previous: string) => (next && next !== "—" ? next : previous);
    map.set(
      row.id,
      prev
        ? {
            ...prev,
            hotel: keep(row.hotel, prev.hotel),
            city: keep(row.city, prev.city),
            guest: keep(row.guest, prev.guest),
            firstName: keep(row.firstName, prev.firstName),
            lastName: keep(row.lastName, prev.lastName),
            email: keep(row.email, prev.email),
            phone: keep(row.phone, prev.phone),
            checkin: keep(row.checkin, prev.checkin),
            checkout: keep(row.checkout, prev.checkout),
            created: keep(row.created, prev.created),
            rooms: keep(row.rooms, prev.rooms),
            status: keep(row.status, prev.status),
            payment: keep(row.payment, prev.payment),
            price: keep(row.price, prev.price),
            amount: row.amount ?? prev.amount,
            currency: keep(row.currency, prev.currency),
            confirmation: keep(row.confirmation, prev.confirmation),
            reference: keep(row.reference, prev.reference),
          }
        : row,
    );
  }
  return [...map.values()];
}

function asRows(payload: unknown): unknown[] {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  const row = rec(payload);
  for (const key of ["data", "bookings", "results"]) {
    if (Array.isArray(row[key])) return row[key] as unknown[];
  }
  return [];
}

function ticketEvidence(row: Record<string, unknown>, tickets: FlightTicket[]): "numbers" | "empty" | "absent" {
  if (tickets.length > 0) return "numbers";
  const ticketing = rec(row.ticketing);
  const present = ["tickets", "eTickets", "etickets", "ticketNumber", "eTicketNumber"].some((key) => key in row) || "tickets" in ticketing;
  return present ? "empty" : "absent";
}

function flightTickets(row: Record<string, unknown>, carrier: string): FlightTicket[] {
  const bags = [row.tickets, row.eTickets, row.etickets, rec(row.ticketing).tickets];
  const found: FlightTicket[] = [];
  for (const bag of bags) {
    if (!Array.isArray(bag)) continue;
    for (const item of bag) {
      if (typeof item === "string" && item.trim()) {
        found.push({ number: item.trim(), passenger: "", carrier, status: "", issued: "" });
        continue;
      }
      const ticket = rec(item);
      const number = str(ticket.number) || str(ticket.ticketNumber) || str(ticket.eTicketNumber);
      if (!number) continue;
      const person = rec(ticket.passenger);
      found.push({
        number,
        passenger: [str(ticket.passengerName) || str(person.firstName), str(person.lastName)].filter(Boolean).join(" "),
        carrier: str(ticket.airline) || str(ticket.carrier) || carrier,
        status: str(ticket.status),
        issued: str(ticket.issuedAt) || str(ticket.issueDate),
      });
    }
  }
  const single = str(row.ticketNumber) || str(row.eTicketNumber);
  if (single) found.push({ number: single, passenger: "", carrier, status: "", issued: "" });
  const seen = new Set<string>();
  return found.filter((ticket) => {
    if (seen.has(ticket.number)) return false;
    seen.add(ticket.number);
    return true;
  });
}

function flightRows(payload: unknown): FlightRow[] {
  const root = rec(payload);
  const data = root.data ?? payload;
  const blocks = Array.isArray(data) ? data : [data];
  const bookings = blocks.flatMap((block) => {
    const row = rec(block);
    if (Array.isArray(row.bookings)) return row.bookings;
    const nested = rec(row.booking);
    if (nested.bookingId) return [nested];
    return row.bookingId ? [row] : [];
  });
  return bookings.map((item) => {
    const row = rec(item);
    const journey = rec(row.journey);
    const segments = Array.isArray(journey.segments) ? journey.segments : [];
    const first = rec(segments[0]);
    const last = rec(segments[segments.length - 1]);
    const passenger = rec(Array.isArray(row.passengers) ? row.passengers[0] : undefined);
    const contact = rec(row.contact);
    const pricing = rec(row.pricing);
    const order = rec(row.order);
    const fare = rec(order.price);
    const terms = rec(journey.terms);
    const locs = Array.isArray(row.airlineLocators) ? row.airlineLocators : [];
    const pnr = str(rec(locs[0]).airlinePnr);
    const carrierPnrs = Array.isArray(rec(order.reference).airlineBookings)
      ? (rec(order.reference).airlineBookings as unknown[])
          .map((item) => {
            const booking = rec(item);
            return [str(booking.airlineCode), str(booking.airlinePnr)].filter(Boolean).join(" ");
          })
          .filter(Boolean)
          .join(", ")
      : "";
    const currency = str(fare.currency) || str(pricing.currency);
    const amount = num(pricing.totalAmount ?? fare.total ?? rec(rec(journey.pricing).display).total);
    const origin = str(first.originCode);
    const destination = str(last.destinationCode);
    const carrier = str(first.airlineCode) || str(first.marketingAirline);
    const people = Array.isArray(row.passengers) ? row.passengers.length : 0;
    const tickets = flightTickets(row, carrier);
    return {
      id: str(row.bookingId),
      route: [origin, destination].filter(Boolean).join(" → "),
      origin,
      destination,
      carrier,
      firstName: str(passenger.firstName),
      lastName: str(passenger.lastName),
      guest: [str(passenger.firstName), str(passenger.lastName)].filter(Boolean).join(" "),
      email: str(contact.email),
      when: str(first.departureTime).replace("T", " ").slice(0, 16),
      passengers: people,
      status: str(row.status),
      price: money(amount, currency),
      amount,
      currency,
      pnr,
      airlinePnrs: carrierPnrs,
      payment: str(row.paymentStatus) || str(row.payment_status),
      base: money(fare.base, currency),
      taxes: money(fare.taxes, currency),
      orderId: str(rec(order.reference).orderId),
      reference: str(row.clientReference),
      refundable: terms.refundable === true ? "Remboursable" : terms.refundable === false ? "Non remboursable" : "",
      tickets,
      ticketEvidence: ticketEvidence(row, tickets),
      created: str(row.createdAt || row.created_at || row.bookingDate).slice(0, 10),
    };
  }).filter((row) => row.id);
}

export async function loadFlights(): Promise<FlightRow[]> {
  const result = await listFlightBookings();
  return flightRows(result);
}

/** Server lookup. airlinePnr and lastName are sent together to GET /flights/bookings. */
export async function searchFlights(airlinePnr: string, lastName: string) {
  const lookup = flightLookup(airlinePnr, lastName);
  if (!lookup.ok) return { ok: false as const, message: lookup.message, rows: [] as FlightRow[], lookedUp: false };
  if (lookup.mode === "list") {
    return { ok: true as const, message: "", rows: await loadFlights(), lookedUp: false };
  }
  const result = await listFlightBookings({
    airlinePnr: lookup.airlinePnr,
    lastName: lookup.lastName,
  });
  return { ok: true as const, message: "", rows: flightRows(result), lookedUp: true };
}

export async function loadFlightPassengers(id: string) {
  const result = await getFlightBooking(id);
  return passengerNames(result);
}

export async function loadFlight(id: string): Promise<FlightRow | null> {
  const result = await getFlightBooking(id);
  return flightRows(result)[0] ?? null;
}

export async function loadFlightQuote(id: string) {
  try {
    const result = await getFlightCancellationQuote(id);
    const data = rec(result).data;
    const row = rec(Array.isArray(data) ? data[0] : data);
    const refund = rec(rec(row.refund).display);
    const penalty = rec(rec(row.penalty).display);
    return {
      error: "",
      refund: money(refund.amount, refund.currency),
      penalty: money(penalty.amount, penalty.currency),
      confidence: str(row.confidence),
      expires: str(row.expiresAt).replace("T", " ").slice(0, 16),
      pnr: str(row.pnr),
    };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Devis indisponible",
      refund: "",
      penalty: "",
      confidence: "",
      expires: "",
      pnr: "",
    };
  }
}

function later(current: string, next: string) {
  if (!next) return current;
  return !current || next > current ? next : current;
}

export async function loadClients(stays: StayRow[], flights: FlightRow[]): Promise<ClientRow[]> {
  const map = new Map<string, ClientRow>();
  for (const stay of stays) {
    const key = stay.email.toLowerCase() || stay.guest;
    if (!key) continue;
    const current = map.get(key) ?? { name: stay.guest, email: stay.email, phone: stay.phone, stays: 0, flights: 0, last: "" };
    current.stays += 1;
    if (!current.name) current.name = stay.guest;
    if (!current.phone) current.phone = stay.phone;
    current.last = later(current.last, stay.checkin || stay.created);
    map.set(key, current);
  }
  for (const flight of flights) {
    const key = flight.email.toLowerCase() || flight.guest;
    if (!key) continue;
    const current = map.get(key) ?? { name: flight.guest, email: flight.email, phone: "", stays: 0, flights: 0, last: "" };
    current.flights += 1;
    if (!current.name) current.name = flight.guest;
    current.last = later(current.last, flight.when.slice(0, 10));
    map.set(key, current);
  }
  return [...map.values()].sort((a, b) => b.stays + b.flights - (a.stays + a.flights));
}

export async function loadVouchers(): Promise<VoucherRow[]> {
  const result = await nuiteeGet<{ vouchers?: unknown[]; data?: unknown[] }>(
    "/vouchers",
    undefined,
    { host: "analytics" },
  );
  const rows = result.vouchers ?? result.data ?? [];
  return rows.map((item) => {
    const row = rec(item);
    return {
      id: str(row.id) || str(row.voucherId),
      code: str(row.code) || str(row.voucherCode) || str(row.name),
      status: str(row.status),
      amount: [str(row.discount_value) || str(row.discountValue) || str(row.amount), str(row.currency)]
        .filter(Boolean)
        .join(" "),
    };
  });
}
