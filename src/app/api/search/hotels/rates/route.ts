import { NextResponse } from "next/server";
import { z } from "zod";
import { isSimulatedNuiteeBody } from "@/lib/booking/step1";
import { searchHotelRates } from "@/lib/nuitee/hotels";
import { NuiteeApiError } from "@/lib/nuitee/client";
import { limitPublicRequest, serverCheckoutEnvironment } from "@/lib/http/public-guard";

export const runtime = "nodejs";

const BodySchema = z.object({
  hotelIds: z.array(z.string().min(1)).min(1),
  checkin: z.string().min(8),
  checkout: z.string().min(8),
  occupancies: z
    .array(
      z.object({
        adults: z.number().int().min(1),
        children: z.array(z.number().int().min(0).max(17)).optional(),
      }),
    )
    .min(1),
  currency: z.string().default("EUR"),
  guestNationality: z.string().default("IT"),
  timeout: z.number().optional(),
  boardType: z.string().optional(),
  refundableRatesOnly: z.boolean().optional(),
  maxRatesPerHotel: z.number().int().optional(),
  roomAmenities: z.array(z.number().int()).optional(),
  bedTypes: z.array(z.string()).optional(),
});

/**
 * POST /api/search/hotels/rates — live availability and pricing.
 *
 * Returns the room types with their rates. Note that the `offerId` lives on
 * the room type, not on the rate itself.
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
    const result = await searchHotelRates(
      {
        hotelIds: b.hotelIds,
        checkin: b.checkin,
        checkout: b.checkout,
        occupancies: b.occupancies,
        currency: b.currency,
        guestNationality: b.guestNationality,
        timeout: b.timeout,
        boardType: b.boardType,
        refundableRatesOnly: b.refundableRatesOnly,
        maxRatesPerHotel: b.maxRatesPerHotel,
        roomAmenities: b.roomAmenities,
        bedTypes: b.bedTypes,
      },
      { environment: server.environment },
    );

    if (isSimulatedNuiteeBody(result) || !Array.isArray(result.data)) {
      return NextResponse.json(
        {
          error: "rates_unavailable",
          message:
            "Les chambres ne sont pas chargées. La recherche de tarifs est simulée, donc Nuitée n’a renvoyé aucune chambre à filtrer.",
          hotels: [],
          roomTypes: [],
        },
        { status: 503 },
      );
    }

    const hotels = result.data.map((h) => ({
      hotelId: h.hotelId,
      roomTypes: (h.roomTypes ?? []).map((rt) => ({
        offerId: rt.offerId,
        roomTypeId: rt.roomTypeId,
        supplier: rt.supplier,
        priceType: rt.priceType,
        rateType: rt.rateType,
        paymentTypes: rt.paymentTypes,
        offerRetailRate: rt.offerRetailRate,
        suggestedSellingPrice: rt.suggestedSellingPrice,
        rates: (rt.rates ?? []).map((r) => ({
          rateId: r.rateId,
          name: r.name,
          boardName: r.boardName,
          boardType: r.boardType,
          maxOccupancy: r.maxOccupancy,
          adultCount: r.adultCount,
          childCount: r.childCount,
          occupancyNumber: r.occupancyNumber,
          remarks: r.remarks,
          retailRate: r.retailRate,
          cancellationPolicies: r.cancellationPolicies,
          paymentTypes: r.paymentTypes,
          perks: r.perks,
        })),
      })),
    }));

    return NextResponse.json({
      hotels,
      roomTypes: hotels[0]?.roomTypes ?? [],
    });
  } catch (error) {
    const status = error instanceof NuiteeApiError ? error.status : 500;
    return NextResponse.json(
      {
        error: "rates_failed",
        message: error instanceof Error ? error.message : "Rates lookup failed",
        noAvailability:
          error instanceof NuiteeApiError && error.isNoAvailability,
      },
      { status },
    );
  }
}
