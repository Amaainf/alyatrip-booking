import type { Metadata } from "next";
import FlightCheckout from "@/components/booking/FlightCheckout";

export const metadata: Metadata = {
  title: "Flight payment",
  description: "Passenger details and Stripe payment for this fare.",
};

export default function FlightCheckoutPage() {
  return <FlightCheckout />;
}
