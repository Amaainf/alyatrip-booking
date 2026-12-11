import type { Metadata } from "next";
import BookingHeader from "@/components/booking/BookingHeader";
import BookingFooter from "@/components/booking/BookingFooter";
import SiteInteractions from "@/components/booking/SiteInteractions";

export const metadata: Metadata = {
  title: "Connexion",
  description:
    "Accès back-office AlyaTrip — Constantine. Hôtels, vols, voyages & Omra.",
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="login-page flex min-h-screen flex-col bg-sand-50">
      <SiteInteractions />
      <BookingHeader />
      <main className="flex-1">{children}</main>
      <BookingFooter />
    </div>
  );
}
