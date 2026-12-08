import type { Metadata } from "next";
import BookingHeader from "@/components/booking/BookingHeader";
import BookingFooter from "@/components/booking/BookingFooter";

export const metadata: Metadata = {
  title: {
    default: "AlyaTrip — hotels, flights, experiences & eSIM",
    template: "%s · AlyaTrip",
  },
  description:
    "Book hotels, flights, tours and eSIM data plans with live availability, secure payment and instant confirmation.",
};

export default function BookingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-sand-50">
      <BookingHeader />
      <main className="flex-1">{children}</main>
      <BookingFooter />
    </div>
  );
}
