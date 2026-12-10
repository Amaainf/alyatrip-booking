import { NextResponse } from "next/server";
import { z } from "zod";
import { nuiteeGet, NuiteeApiError } from "@/lib/nuitee/client";
import { limitPublicRequest, serverCheckoutEnvironment } from "@/lib/http/public-guard";

export const runtime = "nodejs";

const QuerySchema = z.object({
  /** ISO2 country code used to scope the facilities list */
  countryCode: z.string().optional(),
  language: z.string().default("en"),
});

/**
 * GET /api/search/hotels/filters — the search facets.
 *
 * Returns the hotel facility catalogue with their names, so the search page
 * can render real amenity filters instead of hardcoded ones.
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

  try {
    const result = await nuiteeGet<{ data: unknown[] }>(
      "/data/facilities",
      { language: q.language },
      { environment: server.environment },
    );

    // The API returns the flat catalogue:
    //   { facility_id, facility, sort, translation: [{ lang, facility }] }
    const facilities = (result.data ?? []).map((raw) => {
      const f = raw as Record<string, unknown>;
      return {
        id: (f.facility_id as number) ?? null,
        name: (f.facility as string) ?? null,
        group: (f.group as string) ?? null,
        icon: (f.icon as string) ?? null,
      };
    });

    return NextResponse.json({
      facilities: facilities.filter((f) => f.id != null),
      groups: [...new Set(facilities.map((f) => f.group).filter(Boolean))],
    });
  } catch (error) {
    const status = error instanceof NuiteeApiError ? error.status : 500;
    return NextResponse.json(
      {
        error: "filters_failed",
        message:
          error instanceof Error ? error.message : "Could not load the filters",
      },
      { status },
    );
  }
}
