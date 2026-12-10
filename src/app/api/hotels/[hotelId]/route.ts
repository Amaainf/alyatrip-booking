import { NextResponse } from "next/server";
import { getHotel } from "@/lib/nuitee/hotels";
import { NuiteeApiError } from "@/lib/nuitee/client";
import { limitPublicRequest, serverCheckoutEnvironment } from "@/lib/http/public-guard";

export const runtime = "nodejs";

/**
 * GET /api/hotels/[hotelId] — full content for one property.
 *
 * Serves the detail page: photos, video, description, rating, address,
 * amenities, check-in/check-out times and policy attributes. Everything the
 * page shows comes from this payload — nothing is hardcoded.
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
    const result = await getHotel(hotelId, {}, { environment: server.environment });
    const h = result.data;

    return NextResponse.json({
      hotel: {
        id: h.id,
        name: h.name,
        rating: h.rating,
        reviewCount: h.reviewCount,
        stars: h.stars ?? h.starRating,
        main_photo: h.main_photo,
        thumbnail: h.thumbnail,
        videoUrl: h.videoUrl,
        hotelImages: h.hotelImages,
        address: h.address,
        zip: h.zip,
        city: h.city,
        country: h.country,
        latitude: h.latitude ?? h.location?.latitude,
        longitude: h.longitude ?? h.location?.longitude,
        hotelDescription: h.hotelDescription,
        markdownDescription: h.markdownDescription,
        hotelImportantInformation: h.hotelImportantInformation,
        // `facilities` carries the ids, `hotelFacilities` the plain names
        facilities: h.facilities,
        hotelFacilities: h.hotelFacilities,
        checkinCheckoutTimes: h.checkinCheckoutTimes,
        policyAttributes: h.policyAttributes,
        rooms: h.rooms,
        chain: h.chain,
        hotelType: h.hotelType,
        phone: h.phone,
        email: h.email,
        website: h.website,
        parking: h.parking,
        petsAllowed: h.petsAllowed,
        childAllowed: h.childAllowed,
        poi: h.poi,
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
