import { NextResponse } from "next/server";
import { z } from "zod";
import { getAirline, getAirport } from "@/lib/nuitee/flights";
import { NuiteeApiError } from "@/lib/nuitee/client";
import { limitPublicRequest, serverCheckoutEnvironment } from "@/lib/http/public-guard";

export const runtime = "nodejs";

const QuerySchema = z.object({
  /** carrier codes, comma separated (e.g. "5O,AF") */
  airlines: z.string().optional(),
  /** airport codes, comma separated (e.g. "CDG,ALG") */
  airports: z.string().optional(),
});

function splitCodes(value?: string): string[] {
  if (!value) return [];
  return [
    ...new Set(
      value
        .split(",")
        .map((c) => c.trim().toUpperCase())
        .filter(Boolean),
    ),
  ];
}

/**
 * GET /api/flights/lookup — resolve airline and airport reference data.
 *
 * The search results only carry the IATA codes; the logos and the full
 * airport names come from the Flights reference endpoints. Codes that the
 * API does not know are simply omitted — a missing logo must not break
 * the results list.
 */
export async function GET(req: Request) {
  const limited = limitPublicRequest(req, "search");
  if (limited) return limited;
  const server = serverCheckoutEnvironment();
  if (!server.ok) return server.response;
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
  const airlineCodes = splitCodes(q.airlines);
  const airportCodes = splitCodes(q.airports);

  if (airlineCodes.length === 0 && airportCodes.length === 0) {
    return NextResponse.json({ airlines: [], airports: [] });
  }

  try {
    const [airlines, airports] = await Promise.all([
      Promise.all(
        airlineCodes.map(async (code) => {
          try {
            return await getAirline(code, { environment: server.environment });
          } catch {
            return null;
          }
        }),
      ),
      Promise.all(
        airportCodes.map(async (code) => {
          try {
            return await getAirport(code, { environment: server.environment });
          } catch {
            return null;
          }
        }),
      ),
    ]);

    return NextResponse.json({
      airlines: airlines.filter(Boolean),
      airports: airports.filter(Boolean),
    });
  } catch (error) {
    const status = error instanceof NuiteeApiError ? error.status : 500;
    return NextResponse.json(
      {
        error: "lookup_failed",
        message:
          error instanceof Error ? error.message : "Could not load the references",
      },
      { status },
    );
  }
}
