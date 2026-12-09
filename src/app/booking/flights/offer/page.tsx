import type { Metadata } from "next";
import FlightOffer from "@/components/booking/FlightOffer";

export const metadata: Metadata = {
  title: "Flight",
  description: "Itinerary, fares, baggage and extras for this flight.",
};

export default function FlightOfferPage() {
  return <FlightOffer />;
}
