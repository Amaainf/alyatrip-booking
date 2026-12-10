import BookingHeader from "@/components/booking/BookingHeader";
import BookingFooter from "@/components/booking/BookingFooter";

export default function PublicBookingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-sand-50">
      <BookingHeader />
      <main className="flex-1">{children}</main>
      <BookingFooter />
    </div>
  );
}
