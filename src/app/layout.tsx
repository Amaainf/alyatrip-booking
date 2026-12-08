import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "AlyaTrip — Hotels, flights, experiences & eSIM",
    template: "%s · AlyaTrip",
  },
  description:
    "Book hotels, flights, tours and eSIM data plans with live availability, secure payment and instant confirmation.",
  openGraph: {
    title: "AlyaTrip — Hotels, flights, experiences & eSIM",
    description:
      "Live availability, secure payment and instant confirmation, powered by Nuitee Connect.",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
