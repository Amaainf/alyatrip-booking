import { NextResponse } from "next/server";
import { getHotel } from "@/lib/nuitee/hotels";
import { NuiteeApiError } from "@/lib/nuitee/client";

export const runtime = "nodejs";

/**
 * GET /api/hotels/[hotelId] — full content for one property.
 *
 * Serves the detail page: photos, video, description, rating, address.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ hotelId: string }> },
) {
  const { hotelId } = await params;

  try {
    const result = await getHotel(hotelId, {});
    const h = result.data;

    return NextResponse.json({
      hotel: {
        id: h.id,
        name: h.name,
        rating: h.rating,
        reviewCount: h.reviewCount,
        stars: h.stars,
        main_photo: h.main_photo,
        thumbnail: h.thumbnail,
        videoUrl: h.videoUrl,
        hotelImages: h.hotelImages,
        address: h.address,
        city: h.city,
        country: h.country,
        hotelDescription: h.hotelDescription,
        facilities: h.facilities,
        checkinCheckoutTimes: h.checkinCheckoutTimes,
      },
    });
  } catch (error) {
    const status = error instanceof NuiteeApiError ? error.status : 500;
    return NextResponse.json(
      {
        error: "hotel_failed",
        message: error instanceof Error ? error.message : "Failed to load hotel",
      },
      { status },
    );
  }
}
