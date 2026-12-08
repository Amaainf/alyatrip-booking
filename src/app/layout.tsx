import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import AppShell from "@/components/AppShell";
import Footer from "@/components/Footer";
import CopyScript from "@/components/CopyScript";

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
    default: "Nuitee Connect API — Docs, SDKs & Integration Guides",
    template: "%s · Nuitee Connect",
  },
  description:
    "Documentation, SDKs, and integration guides for building with Nuitee Connect. Query endpoints directly from the docs, download the Postman collection and OpenAPI specifications, and ship hotel, flight and experience bookings.",
  keywords: [
    "Nuitee Connect",
    "LiteAPI",
    "hotel booking API",
    "travel API",
    "OpenAPI",
    "SDK",
  ],
  openGraph: {
    title: "Nuitee Connect API — Docs, SDKs & Integration Guides",
    description:
      "Query endpoints directly from the docs. Download the Postman collection, OpenAPI specs and official SDKs.",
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
      <body className="flex min-h-full flex-col">
        <CopyScript />
        <AppShell>{children}</AppShell>
        <Footer />
      </body>
    </html>
  );
}
