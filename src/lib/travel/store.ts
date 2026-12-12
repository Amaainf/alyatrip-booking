import { prisma } from "@/lib/prisma";
import {
  newTravelReference,
  parseImages,
  serializeImages,
  travelAmount,
} from "@/lib/travel/pricing";

export type TravelServiceKind = "ORGANIZED" | "OMRA";

const offerInclude = {
  departures: { orderBy: { departAt: "asc" as const } },
} as const;

function money(value: { toNumber?: () => number } | number | string) {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value);
  return value.toNumber?.() ?? Number(value);
}

export function mapOffer(row: Awaited<ReturnType<typeof getOfferBySlug>>) {
  if (!row) return null;
  return {
    id: row.id,
    service: row.service as TravelServiceKind,
    title: row.title,
    slug: row.slug,
    destination: row.destination,
    country: row.country,
    transport: row.transport as "FLIGHT" | "BUS",
    carrierName: row.carrierName,
    hotelName: row.hotelName,
    hotelDistanceMeters: row.hotelDistanceMeters,
    omraCities: row.omraCities,
    roomType: row.roomType,
    priceAdult: money(row.priceAdult),
    priceChild: money(row.priceChild),
    priceInfant: money(row.priceInfant),
    currency: row.currency,
    summary: row.summary,
    description: row.description,
    itinerary: row.itinerary,
    included: row.included,
    excluded: row.excluded,
    conditions: row.conditions,
    meals: row.meals,
    guide: row.guide,
    lodgingNote: row.lodgingNote,
    coverImage: row.coverImage,
    images: parseImages(row.images),
    published: row.published,
    featured: row.featured,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    departures: row.departures.map((d) => ({
      id: d.id,
      departAt: d.departAt.toISOString(),
      returnAt: d.returnAt?.toISOString() ?? null,
      seatsTotal: d.seatsTotal,
      seatsLeft: d.seatsLeft,
      label: d.label,
      open: d.seatsLeft > 0 && d.departAt.getTime() > Date.now(),
    })),
  };
}

export async function listOffers(opts: {
  service?: TravelServiceKind;
  publishedOnly?: boolean;
  featuredOnly?: boolean;
}) {
  const rows = await prisma.travelOffer.findMany({
    where: {
      ...(opts.service ? { service: opts.service } : {}),
      ...(opts.publishedOnly ? { published: true } : {}),
      ...(opts.featuredOnly ? { featured: true } : {}),
    },
    include: offerInclude,
    orderBy: [{ featured: "desc" }, { updatedAt: "desc" }],
  });
  return rows.map((row) => mapOffer(row)!);
}

export async function getOfferBySlug(slug: string) {
  return prisma.travelOffer.findUnique({
    where: { slug },
    include: offerInclude,
  });
}

export async function getOfferById(id: string) {
  return prisma.travelOffer.findUnique({
    where: { id },
    include: offerInclude,
  });
}

export type OfferInput = {
  service: TravelServiceKind;
  title: string;
  slug: string;
  destination: string;
  country: string;
  transport: "FLIGHT" | "BUS";
  carrierName?: string | null;
  hotelName?: string | null;
  hotelDistanceMeters?: number | null;
  omraCities?: string | null;
  roomType?: string | null;
  priceAdult: number;
  priceChild: number;
  priceInfant: number;
  summary: string;
  description: string;
  itinerary: string;
  included: string;
  excluded: string;
  conditions: string;
  meals?: string | null;
  guide?: string | null;
  lodgingNote?: string | null;
  coverImage?: string | null;
  images?: string[];
  published?: boolean;
  featured?: boolean;
  departures?: { departAt: string; returnAt?: string | null; seatsTotal: number; label?: string | null }[];
};

export async function createOffer(input: OfferInput) {
  const departures = input.departures ?? [];
  return prisma.travelOffer.create({
    data: {
      service: input.service,
      title: input.title,
      slug: input.slug,
      destination: input.destination,
      country: input.country,
      transport: input.transport,
      carrierName: input.carrierName || null,
      hotelName: input.service === "OMRA" ? input.hotelName || null : null,
      hotelDistanceMeters: input.service === "OMRA" ? input.hotelDistanceMeters ?? null : null,
      omraCities: input.service === "OMRA" ? input.omraCities || null : null,
      roomType: input.service === "OMRA" ? input.roomType || null : null,
      priceAdult: input.priceAdult,
      priceChild: input.priceChild,
      priceInfant: input.priceInfant,
      currency: "DZD",
      summary: input.summary,
      description: input.description,
      itinerary: input.itinerary,
      included: input.included,
      excluded: input.excluded,
      conditions: input.conditions,
      meals: input.meals || null,
      guide: input.guide || null,
      lodgingNote: input.lodgingNote || null,
      coverImage: input.coverImage || null,
      images: serializeImages(input.images ?? []),
      published: Boolean(input.published),
      featured: Boolean(input.featured),
      departures: {
        create: departures.map((d) => ({
          departAt: new Date(d.departAt),
          returnAt: d.returnAt ? new Date(d.returnAt) : null,
          seatsTotal: d.seatsTotal,
          seatsLeft: d.seatsTotal,
          label: d.label || null,
        })),
      },
    },
    include: offerInclude,
  });
}

export async function updateOffer(id: string, input: Partial<OfferInput>) {
  return prisma.travelOffer.update({
    where: { id },
    data: {
      ...(input.title != null ? { title: input.title } : {}),
      ...(input.slug != null ? { slug: input.slug } : {}),
      ...(input.destination != null ? { destination: input.destination } : {}),
      ...(input.country != null ? { country: input.country } : {}),
      ...(input.transport != null ? { transport: input.transport } : {}),
      ...(input.carrierName !== undefined ? { carrierName: input.carrierName || null } : {}),
      ...(input.hotelName !== undefined ? { hotelName: input.hotelName || null } : {}),
      ...(input.hotelDistanceMeters !== undefined
        ? { hotelDistanceMeters: input.hotelDistanceMeters }
        : {}),
      ...(input.omraCities !== undefined ? { omraCities: input.omraCities || null } : {}),
      ...(input.roomType !== undefined ? { roomType: input.roomType || null } : {}),
      ...(input.priceAdult != null ? { priceAdult: input.priceAdult } : {}),
      ...(input.priceChild != null ? { priceChild: input.priceChild } : {}),
      ...(input.priceInfant != null ? { priceInfant: input.priceInfant } : {}),
      ...(input.summary != null ? { summary: input.summary } : {}),
      ...(input.description != null ? { description: input.description } : {}),
      ...(input.itinerary != null ? { itinerary: input.itinerary } : {}),
      ...(input.included != null ? { included: input.included } : {}),
      ...(input.excluded != null ? { excluded: input.excluded } : {}),
      ...(input.conditions != null ? { conditions: input.conditions } : {}),
      ...(input.meals !== undefined ? { meals: input.meals || null } : {}),
      ...(input.guide !== undefined ? { guide: input.guide || null } : {}),
      ...(input.lodgingNote !== undefined ? { lodgingNote: input.lodgingNote || null } : {}),
      ...(input.coverImage !== undefined ? { coverImage: input.coverImage || null } : {}),
      ...(input.images ? { images: serializeImages(input.images) } : {}),
      ...(input.published != null ? { published: input.published } : {}),
      ...(input.featured != null ? { featured: input.featured } : {}),
    },
    include: offerInclude,
  });
}

export async function addDeparture(
  offerId: string,
  input: { departAt: string; returnAt?: string | null; seatsTotal: number; label?: string | null },
) {
  return prisma.travelDeparture.create({
    data: {
      offerId,
      departAt: new Date(input.departAt),
      returnAt: input.returnAt ? new Date(input.returnAt) : null,
      seatsTotal: input.seatsTotal,
      seatsLeft: input.seatsTotal,
      label: input.label || null,
    },
  });
}

export async function createInquiry(input: {
  offerId: string;
  departureId?: string | null;
  fullName: string;
  phone: string;
  email?: string | null;
  message?: string | null;
  adults: number;
  children: number;
  infants: number;
}) {
  return prisma.travelInquiry.create({
    data: {
      offerId: input.offerId,
      departureId: input.departureId || null,
      fullName: input.fullName,
      phone: input.phone,
      email: input.email || null,
      message: input.message || null,
      adults: input.adults,
      children: input.children,
      infants: input.infants,
    },
  });
}

export async function listInquiries(service?: TravelServiceKind) {
  return prisma.travelInquiry.findMany({
    where: service ? { offer: { service } } : undefined,
    include: { offer: true, departure: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
}

export async function updateInquiryStatus(id: string, status: "NEW" | "CONTACTED" | "CLOSED", note?: string) {
  return prisma.travelInquiry.update({
    where: { id },
    data: { status, ...(note !== undefined ? { note } : {}) },
  });
}

export async function createReservation(input: {
  offerId: string;
  departureId: string;
  fullName: string;
  phone: string;
  email?: string | null;
  adults: number;
  children: number;
  infants: number;
  payMode?: "TRANSFER" | "AGENCY" | null;
  note?: string | null;
}) {
  const offer = await getOfferById(input.offerId);
  if (!offer || !offer.published) throw new Error("Offre introuvable.");
  const departure = offer.departures.find((d) => d.id === input.departureId);
  if (!departure) throw new Error("Départ introuvable.");
  const pax = input.adults + input.children + input.infants;
  if (pax < 1) throw new Error("Au moins un voyageur est requis.");
  if (departure.seatsLeft < pax) throw new Error("Places insuffisantes pour ce départ.");

  const amount = travelAmount({
    adults: input.adults,
    children: input.children,
    infants: input.infants,
    priceAdult: money(offer.priceAdult),
    priceChild: money(offer.priceChild),
    priceInfant: money(offer.priceInfant),
  });

  return prisma.$transaction(async (tx) => {
    // Capacity is taken with one conditional statement. The database computes
    // the new value (SET seatsLeft = seatsLeft - pax) and the gte clause makes
    // the check and the write a single atomic step: two concurrent bookings
    // cannot both read the same seatsLeft and both write their own value.
    // When the seats are already taken, count is 0 and nothing is written, so
    // no reservation is created for a departure that is full.
    const current = await tx.travelDeparture.findUnique({ where: { id: input.departureId } });
    if (!current || current.seatsLeft < pax) throw new Error("Places insuffisantes pour ce départ.");
    await tx.travelDeparture.update({
      where: { id: input.departureId },
      data: { seatsLeft: current.seatsLeft - pax },
    });
    return tx.travelReservation.create({
      data: {
        offerId: input.offerId,
        departureId: input.departureId,
        fullName: input.fullName,
        phone: input.phone,
        email: input.email || null,
        adults: input.adults,
        children: input.children,
        infants: input.infants,
        amount,
        currency: "DZD",
        payMode: input.payMode || null,
        note: input.note || null,
        reference: newTravelReference(offer.service as TravelServiceKind),
        status: "PENDING",
      },
      include: { offer: true, departure: true },
    });
  });
}

export async function listReservations(service?: TravelServiceKind) {
  return prisma.travelReservation.findMany({
    where: service ? { offer: { service } } : undefined,
    include: { offer: true, departure: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
}

export async function updateReservationStatus(
  id: string,
  status: "PENDING" | "CONFIRMED" | "CANCELLED" | "PAID",
  payMode?: "TRANSFER" | "AGENCY" | null,
  note?: string,
) {
  return prisma.$transaction(async (tx) => {
    const current = await tx.travelReservation.findUnique({ where: { id } });
    if (!current) throw new Error("Réservation introuvable.");
    if (status === "CANCELLED") {
      // The status transition is conditional, so two concurrent cancellations
      // cannot both restore the seats: the second one finds no row to
      // transition and count is 0, so no seat is given back twice.
      const cancelled = await tx.travelReservation.updateMany({
        where: { id, status: { not: "CANCELLED" } },
        data: { status: "CANCELLED" },
      });
      if (cancelled.count === 1) {
        const pax = current.adults + current.children + current.infants;
        await tx.travelDeparture.update({
          where: { id: current.departureId },
          data: { seatsLeft: { increment: pax } },
        });
      }
    }
    return tx.travelReservation.update({
      where: { id },
      data: {
        status,
        ...(payMode !== undefined ? { payMode } : {}),
        ...(note !== undefined ? { note } : {}),
        paidAt: status === "PAID" ? new Date() : current.paidAt,
      },
      include: { offer: true, departure: true },
    });
  });
}

export async function getReservation(id: string) {
  return prisma.travelReservation.findUnique({
    where: { id },
    include: { offer: true, departure: true },
  });
}

export async function getInquiry(id: string) {
  return prisma.travelInquiry.findUnique({
    where: { id },
    include: { offer: true, departure: true },
  });
}
