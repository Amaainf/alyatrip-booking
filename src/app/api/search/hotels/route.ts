import { NextResponse } from "next/server";
import { z } from "zod";
import { searchHotels } from "@/lib/nuitee/hotels";
import { NuiteeApiError } from "@/lib/nuitee/client";
import { limitPublicRequest, serverCheckoutEnvironment } from "@/lib/http/public-guard";

export const runtime = "nodejs";

const QuerySchema = z.object({
  countryCode: z.string().optional(),
  cityName: z.string().optional(),
  hotelName: z.string().optional(),
  hotelIds: z.string().optional(),
  placeId: z.string().optional(),
  zip: z.string().optional(),
  latitude: z.coerce.number().optional(),
  longitude: z.coerce.number().optional(),
  radius: z.coerce.number().int().min(1).optional(),
  aiSearch: z.string().optional(),
  minRating: z.coerce.number().optional(),
  minReviewsCount: z.coerce.number().int().optional(),
  facilityIds: z.string().optional(),
  hotelTypeIds: z.string().optional(),
  chainIds: z.string().optional(),
  starRating: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(20),
  offset: z.coerce.number().int().min(0).optional(),
  language: z.string().optional(),
});

/**
 * GET /api/search/hotels — search the hotel catalogue.
 *
 * The API key never leaves the server: the browser calls this route.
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
    const result = await searchHotels(
      {
        countryCode: q.countryCode,
        cityName: q.cityName,
        hotelName: q.hotelName,
        hotelIds: q.hotelIds,
        placeId: q.placeId,
        zip: q.zip,
        latitude: q.latitude,
        longitude: q.longitude,
        radius: q.radius,
        aiSearch: q.aiSearch,
        minRating: q.minRating,
        minReviewsCount: q.minReviewsCount,
        facilityIds: q.facilityIds,
        hotelTypeIds: q.hotelTypeIds,
        chainIds: q.chainIds,
        starRating: q.starRating,
        limit: q.limit,
        offset: q.offset,
        language: q.language,
      },
      { environment: server.environment },
    );

    return NextResponse.json({
      hotels: result.data.map((h) => ({
        id: h.id,
        name: h.name,
        rating: h.rating,
        reviewCount: h.reviewCount,
        stars: h.stars,
        mainPhoto: h.main_photo,
        thumbnail: h.thumbnail,
        videoUrl: h.videoUrl,
        address: h.address,
        city: h.city,
        country: h.country,
        latitude: h.latitude,
        longitude: h.longitude,
        description: h.hotelDescription,
      })),
      total: result.total ?? result.data.length,
    });
  } catch (error) {
    const status = error instanceof NuiteeApiError ? error.status : 500;
    return NextResponse.json(
      {
        error: "search_failed",
        message: error instanceof Error ? error.message : "Search failed",
      },
      { status },
    );
  }
}
