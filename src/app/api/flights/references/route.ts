import { NextResponse } from "next/server";
import { z } from "zod";
import { searchAirports, listAirlines } from "@/lib/nuitee/flights";
import { NuiteeApiError } from "@/lib/nuitee/client";

export const runtime = "nodejs";

const QuerySchema = z.object({
  /** airport search term, e.g. "MRS" or "Marseille" */
  q: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  environment: z.enum(["sandbox", "production"]).default("sandbox"),
});

/**
 * GET /api/flights/references — airports and airlines.
 *
 * Powers the airport picker and the airline directory. Both come straight
 * from the Flights API reference data.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const parsed = QuerySchema.safeParse(
    Object.fromEntries(url.searchParams.entries()),
  );

  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid_query", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const q = parsed.data;

  try {
    const [airports, airlines] = await Promise.all([
      searchAirports({ q: q.q, limit: q.limit }, { environment: q.environment }),
      listAirlines({ limit: q.limit }, { environment: q.environment }),
    ]);

    return NextResponse.json({
      airports: airports.airports,
      airlines: airlines.airlines,
    });
  } catch (error) {
    const status = error instanceof NuiteeApiError ? error.status : 500;
    return NextResponse.json(
      {
        error: "references_failed",
        message:
          error instanceof Error ? error.message : "Could not load the references",
      },
      { status },
    );
  }
}
