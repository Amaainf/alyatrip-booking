import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { createReservation, updateReservationStatus } from "@/lib/travel/store";

/**
 * Capacity tests against an isolated local database.
 * The suite is skipped when no database is reachable, so it never touches a
 * remote environment.
 */

const url = process.env.DATABASE_URL ?? "";
const hasDb = url.startsWith("postgresql://") || url.startsWith("mysql://") || url.startsWith("file:");

async function seedOffer(seats: number) {
  const stamp = Date.now();
  const offer = await prisma.travelOffer.create({
    data: {
      service: "ORGANIZED",
      title: `Test concurrence ${stamp}`,
      slug: `test-concurrence-${stamp}`,
      destination: "Test",
      country: "Test",
      transport: "BUS",
      priceAdult: 1000,
      priceChild: 800,
      priceInfant: 200,
      summary: "Offre de test pour la concurrence des places.",
      description: "Offre de test pour la concurrence des places, description suffisante.",
      itinerary: "J1 Depart\nJ2 Retour",
      included: "Transport",
      excluded: "Repas",
      conditions: "Conditions de test",
      published: true,
      departures: {
        create: {
          departAt: new Date(Date.now() + 30 * 86400000),
          returnAt: new Date(Date.now() + 37 * 86400000),
          seatsTotal: seats,
          seatsLeft: seats,
          label: "Test",
        },
      },
    },
    include: { departures: true },
  });
  return offer;
}

function reservation(offerId: string, departureId: string, adults: number) {
  return {
    offerId,
    departureId,
    fullName: "Test Voyageur",
    phone: "+21300000000",
    email: "voyageur@example.test",
    adults,
    children: 0,
    infants: 0,
  };
}

describe.skipIf(!hasDb)("travel reservation capacity", () => {
  const created: string[] = [];

  beforeEach(() => {
    created.length = 0;
  });

  afterEach(async () => {
    for (const id of created) {
      await prisma.travelReservation.deleteMany({ where: { offerId: id } });
      await prisma.travelOffer.deleteMany({ where: { id } });
    }
  });

  it("decrements the seats by exactly the passenger count", async () => {
    const offer = await seedOffer(10);
    created.push(offer.id);
    const departure = offer.departures[0];

    await createReservation(reservation(offer.id, departure.id, 3));

    const after = await prisma.travelDeparture.findUnique({ where: { id: departure.id } });
    expect(after?.seatsLeft).toBe(7);
  });

  it("does not oversell when concurrent bookings compete for the same seats", async () => {
    const offer = await seedOffer(10);
    created.push(offer.id);
    const departure = offer.departures[0];

    // Ten concurrent bookings of one seat against ten seats.
    const results = await Promise.allSettled(
      Array.from({ length: 10 }, () => createReservation(reservation(offer.id, departure.id, 1))),
    );

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    // Exactly ten seats were available: ten must succeed, none more.
    expect(fulfilled).toHaveLength(10);
    expect(rejected).toHaveLength(0);

    const after = await prisma.travelDeparture.findUnique({ where: { id: departure.id } });
    expect(after?.seatsLeft).toBe(0);

    const count = await prisma.travelReservation.count({ where: { departureId: departure.id } });
    expect(count).toBe(10);
  });

  it("rejects the booking that exceeds the remaining seats and creates nothing", async () => {
    const offer = await seedOffer(10);
    created.push(offer.id);
    const departure = offer.departures[0];

    // Ten concurrent bookings of two seats against ten seats: only five fit.
    const results = await Promise.allSettled(
      Array.from({ length: 10 }, () => createReservation(reservation(offer.id, departure.id, 2))),
    );

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    expect(fulfilled).toHaveLength(5);
    expect(rejected).toHaveLength(5);
    for (const result of rejected) {
      const reason = (result as PromiseRejectedResult).reason as Error;
      expect(reason.message).toMatch(/Places insuffisantes/);
    }

    const after = await prisma.travelDeparture.findUnique({ where: { id: departure.id } });
    expect(after?.seatsLeft).toBe(0);

    // No reservation may exist for a departure that was full.
    const count = await prisma.travelReservation.count({ where: { departureId: departure.id } });
    expect(count).toBe(5);
  });

  it("keeps the seat counter consistent when many bookings of one seat race", async () => {
    const offer = await seedOffer(4);
    created.push(offer.id);
    const departure = offer.departures[0];

    await Promise.allSettled(
      Array.from({ length: 12 }, () => createReservation(reservation(offer.id, departure.id, 1))),
    );

    const after = await prisma.travelDeparture.findUnique({ where: { id: departure.id } });
    const count = await prisma.travelReservation.count({ where: { departureId: departure.id } });

    // The counter must equal the seats actually sold. No silent oversell.
    expect(after?.seatsLeft).toBe(4 - count);
    expect(after!.seatsLeft).toBeGreaterThanOrEqual(0);
    expect(count).toBeLessThanOrEqual(4);
  });

  it("restores the seats when a reservation is cancelled", async () => {
    const offer = await seedOffer(10);
    created.push(offer.id);
    const departure = offer.departures[0];

    const created2 = await createReservation(reservation(offer.id, departure.id, 4));
    const row = await prisma.travelReservation.findUnique({ where: { id: created2.id } });
    expect(row).toBeTruthy();

    await updateReservationStatus(created2.id, "CANCELLED");
    const after = await prisma.travelDeparture.findUnique({ where: { id: departure.id } });
    expect(after?.seatsLeft).toBe(10);
  });

  it("does not restore the seats twice when the same reservation is cancelled twice", async () => {
    const offer = await seedOffer(10);
    created.push(offer.id);
    const departure = offer.departures[0];

    const row = await createReservation(reservation(offer.id, departure.id, 4));
    await updateReservationStatus(row.id, "CANCELLED");
    await updateReservationStatus(row.id, "CANCELLED");

    const after = await prisma.travelDeparture.findUnique({ where: { id: departure.id } });
    expect(after?.seatsLeft).toBe(10);
  });

  it("does not restore the seats twice when two cancellations race", async () => {
    const offer = await seedOffer(10);
    created.push(offer.id);
    const departure = offer.departures[0];

    const row = await createReservation(reservation(offer.id, departure.id, 4));
    await Promise.all([
      updateReservationStatus(row.id, "CANCELLED"),
      updateReservationStatus(row.id, "CANCELLED"),
    ]);

    const after = await prisma.travelDeparture.findUnique({ where: { id: departure.id } });
    expect(after?.seatsLeft).toBe(10);
  });

  it("never lets the seat counter go below zero or above the total", async () => {
    const offer = await seedOffer(6);
    created.push(offer.id);
    const departure = offer.departures[0];

    await Promise.allSettled(
      Array.from({ length: 20 }, () => createReservation(reservation(offer.id, departure.id, 2))),
    );
    const rows = await prisma.travelReservation.findMany({ where: { departureId: departure.id } });
    await Promise.all(rows.map((row) => updateReservationStatus(row.id, "CANCELLED")));

    const after = await prisma.travelDeparture.findUnique({ where: { id: departure.id } });
    expect(after!.seatsLeft).toBeGreaterThanOrEqual(0);
    expect(after!.seatsLeft).toBeLessThanOrEqual(after!.seatsTotal);
  });
});
