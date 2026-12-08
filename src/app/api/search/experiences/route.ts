import { NextResponse } from "next/server";
import { z } from "zod";
import { searchTours } from "@/lib/nuitee/experiences";
import { NuiteeApiError } from "@/lib/nuitee/client";

export const runtime = "nodejs";

const QuerySchema = z.object({
  textSearch: z.string().optional(),
  lat: z.coerce.number().optional(),
  lng: z.coerce.number().optional(),
  radiusKm: z.coerce.number().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  language: z.string().optional(),
  currency: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).optional(),
  environment: z.enum(["sandbox", "production"]).default("sandbox"),
});

/**
 * GET /api/search/experiences — search tours and activities.
 *
 * The API expects bracketed parameter names (location[latitude],
 * dateRange[from]); they are flattened here for a clean URL.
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
    const result = await searchTours(
      {
        textSearch: q.textSearch,
        "location[latitude]": q.lat,
        "location[longitude]": q.lng,
        "location[radiusKm]": q.radiusKm,
        "dateRange[from]": q.from,
        "dateRange[to]": q.to,
        language: q.language,
        currency: q.currency,
        limit: q.limit,
        offset: q.offset,
      },
      { environment: q.environment },
    );

    return NextResponse.json({
      tours: result.data.map((t) => ({
        id: t.id,
        name: t.name,
        description: t.description,
        price: t.price,
        location: t.location,
        pictures: t.pictures,
        rating: t.rating,
        reviewCount: t.reviewCount,
        duration: t.duration,
      })),
      total: result.total ?? result.data.length,
    });
  } catch (error) {
    const status = error instanceof NuiteeApiError ? error.status : 500;
    return NextResponse.json(
      {
        error: "search_failed",
        message: error instanceof Error ? error.message : "Tour search failed",
      },
      { status },
    );
  }
}
