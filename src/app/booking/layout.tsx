import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    default: "AlyaTrip — hotels & flights",
    template: "%s · AlyaTrip",
  },
  description:
    "Book hotels and flights with live availability, secure payment and instant confirmation.",
};

export default function BookingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
