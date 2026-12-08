import { NextResponse } from "next/server";
import { z } from "zod";
import { searchFlightRates } from "@/lib/nuitee/flights";
import { NuiteeApiError } from "@/lib/nuitee/client";

export const runtime = "nodejs";

const LegSchema = z.object({
  origin: z.string().min(2),
  destination: z.string().min(2),
  date: z.string().min(8),
});

const BodySchema = z.object({
  legs: z.array(LegSchema).min(1),
  adults: z.coerce.number().int().min(1).default(1),
  children: z.coerce.number().int().min(0).optional(),
  infants: z.coerce.number().int().min(0).optional(),
  childrenAges: z.array(z.coerce.number().int()).optional(),
  infantAges: z.array(z.coerce.number().int()).optional(),
  cabinClass: z
    .enum(["ECONOMY", "PREMIUM_ECONOMY", "BUSINESS", "FIRST"])
    .optional(),
  country: z.string().optional(),
  currency: z.string().default("EUR"),
  environment: z.enum(["sandbox", "production"]).default("sandbox"),
});

/**
 * POST /api/search/flights — search flights.
 *
 * The API is legs-based: one leg per itinerary segment, so a round trip
 * sends two legs.
 */
export async function POST(req: Request) {
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid_request", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const b = parsed.data;

  try {
    const result = await searchFlightRates(
      {
        legs: b.legs,
        adults: b.adults,
        children: b.children,
        infants: b.infants,
        childrenAges: b.childrenAges,
        infantAges: b.infantAges,
        cabinClass: b.cabinClass,
        country: b.country,
        currency: b.currency,
      },
      { environment: b.environment },
    );

    // The API nests the itineraries: data[].journeys[]
    const journeys = (result.data ?? []).flatMap((d) => d.journeys ?? []);

    return NextResponse.json({ journeys, flights: journeys });
  } catch (error) {
    const status = error instanceof NuiteeApiError ? error.status : 500;
    return NextResponse.json(
      {
        error: "search_failed",
        message: error instanceof Error ? error.message : "Flight search failed",
        noAvailability:
          error instanceof NuiteeApiError && error.isNoAvailability,
      },
      { status },
    );
  }
}
