import { NextResponse } from "next/server";
import { z } from "zod";
import {
  listDestinations,
  listPackagesByDestination,
  listRegions,
  listPackagesByRegion,
} from "@/lib/nuitee/esimply";
import { NuiteeApiError } from "@/lib/nuitee/client";

export const runtime = "nodejs";

const QuerySchema = z.object({
  /** country plans for this ISO2 destination code */
  destinationCode: z.string().optional(),
  /** regional plans for this region id */
  regionId: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).optional(),
  lang: z.string().optional(),
  environment: z.enum(["sandbox", "production"]).default("sandbox"),
});

/**
 * GET /api/search/esim — browse the eSIM catalogue.
 *
 * Two mutually exclusive modes:
 *   ?destinationCode=FR  → country plans
 *   ?regionId=EU         → regional plans
 *
 * Requires the `users.esimply_access` permission on the account.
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

  if (q.destinationCode && q.regionId) {
    return NextResponse.json(
      {
        error: "invalid_query",
        message:
          "Send either destinationCode or regionId, not both — the API rejects both together.",
      },
      { status: 400 },
    );
  }

  try {
    if (q.destinationCode) {
      const result = await listPackagesByDestination(
        q.destinationCode,
        { limit: q.limit, offset: q.offset, lang: q.lang },
        { environment: q.environment },
      );
      return NextResponse.json({ packages: result.data });
    }

    if (q.regionId) {
      const result = await listPackagesByRegion(
        q.regionId,
        { limit: q.limit, offset: q.offset, lang: q.lang },
        { environment: q.environment },
      );
      return NextResponse.json({ packages: result.data });
    }

    const [destinations, regions] = await Promise.all([
      listDestinations(
        { limit: q.limit, offset: q.offset, lang: q.lang },
        { environment: q.environment },
      ),
      listRegions(
        { limit: q.limit, offset: q.offset, lang: q.lang },
        { environment: q.environment },
      ),
    ]);

    return NextResponse.json({
      destinations: destinations.data,
      regions: regions.data,
    });
  } catch (error) {
    const status = error instanceof NuiteeApiError ? error.status : 500;
    return NextResponse.json(
      {
        error: "search_failed",
        message: error instanceof Error ? error.message : "eSIM search failed",
      },
      { status },
    );
  }
}
