import { NextResponse } from "next/server";
import { z } from "zod";
import { isSimulatedNuiteeBody } from "@/lib/booking/step1";
import { searchFlightRates } from "@/lib/nuitee/flights";
import { NuiteeApiError } from "@/lib/nuitee/client";
import { limitPublicRequest, serverCheckoutEnvironment } from "@/lib/http/public-guard";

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
}).superRefine((body, ctx) => {
  const children = body.children ?? 0;
  const infants = body.infants ?? 0;
  if (body.childrenAges && body.childrenAges.length !== children) {
    ctx.addIssue({
      code: "custom",
      path: ["childrenAges"],
      message: "childrenAges length must equal children",
    });
  }
  if (body.infantAges && body.infantAges.length !== infants) {
    ctx.addIssue({
      code: "custom",
      path: ["infantAges"],
      message: "infantAges length must equal infants",
    });
  }
  if (body.childrenAges?.some((age) => age < 2 || age > 11)) {
    ctx.addIssue({
      code: "custom",
      path: ["childrenAges"],
      message: "child age must be from 2 to 11",
    });
  }
  if (body.infantAges?.some((age) => age < 0 || age > 1)) {
    ctx.addIssue({
      code: "custom",
      path: ["infantAges"],
      message: "infant age must be under 2",
    });
  }
});

/**
 * POST /api/search/flights — search flights.
 *
 * The API is legs-based: one leg per itinerary segment, so a round trip
 * sends two legs.
 */
export async function POST(req: Request) {
  const limited = limitPublicRequest(req, "search");
  if (limited) return limited;
  const server = serverCheckoutEnvironment();
  if (!server.ok) return server.response;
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
      { environment: server.environment },
    );

    if (isSimulatedNuiteeBody(result) || !Array.isArray(result.data)) {
      return NextResponse.json(
        {
          error: "search_unavailable",
          message:
            "La recherche de vols est simulée. Aucun tarif n’a été demandé à Nuitée.",
        },
        { status: 503 },
      );
    }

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
