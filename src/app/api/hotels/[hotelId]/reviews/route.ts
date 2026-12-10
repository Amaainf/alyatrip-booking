import { NextResponse } from "next/server";
import { getHotelReviews } from "@/lib/nuitee/hotels";
import { NuiteeApiError } from "@/lib/nuitee/client";
import { limitPublicRequest, serverCheckoutEnvironment } from "@/lib/http/public-guard";

export const runtime = "nodejs";

interface RawReview {
  reviewId?: number;
  averageScore?: number;
  country?: string;
  type?: string;
  name?: string;
  date?: string;
  headline?: string;
  pros?: string;
  cons?: string;
}

interface RawSentiment {
  categories?: { name?: string; rating?: number; description?: string }[];
  pros?: string[];
  cons?: string[];
}

/**
 * GET /api/hotels/[hotelId]/reviews — guest reviews plus the AI summary.
 * French translation is requested; the API then returns at most 10 reviews.
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ hotelId: string }> },
) {
  const limited = limitPublicRequest(req, "search");
  if (limited) return limited;
  const server = serverCheckoutEnvironment();
  if (!server.ok) return server.response;
  const { hotelId } = await params;

  try {
    const result = await getHotelReviews(
      hotelId,
      {
        limit: 10,
        getSentiment: true,
        language: "fr",
      },
      { environment: server.environment },
    );
    const body = result as {
      data?: RawReview[];
      total?: number;
      sentimentAnalysis?: RawSentiment;
    };
    const sentiment = body.sentimentAnalysis;

    return NextResponse.json({
      total: body.total ?? body.data?.length ?? 0,
      reviews: (body.data ?? []).map((r) => ({
        id: r.reviewId,
        score: r.averageScore,
        country: r.country,
        type: r.type,
        name: r.name,
        date: r.date,
        headline: r.headline,
        pros: r.pros,
        cons: r.cons,
      })),
      sentiment: sentiment
        ? {
            categories: (sentiment.categories ?? [])
              .filter((c) => c.name && c.rating != null)
              .map((c) => ({
                name: c.name,
                rating: c.rating,
                description: c.description ?? "",
              })),
            pros: sentiment.pros ?? [],
            cons: sentiment.cons ?? [],
          }
        : null,
    });
  } catch (error) {
    const status = error instanceof NuiteeApiError ? error.status : 500;
    return NextResponse.json(
      {
        error: "reviews_failed",
        message: error instanceof Error ? error.message : "Failed to load reviews",
      },
      { status },
    );
  }
}
