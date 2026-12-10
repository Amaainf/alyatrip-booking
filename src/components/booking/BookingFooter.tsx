"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const COLUMNS = [
  {
    title: "Company",
    links: [
      { label: "About us", href: "/booking/about" },
      { label: "Our story", href: "/booking/about" },
      { label: "Testimonials", href: "/booking/about" },
      { label: "Facilities", href: "/booking/about" },
    ],
  },
  {
    title: "Travel",
    links: [
      { label: "Hotels", href: "/booking/hotels" },
      { label: "Flights", href: "/booking/flights" },
      { label: "Manage booking", href: "/booking/manage" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Contact", href: "/booking/contact" },
      { label: "Manage booking", href: "/booking/manage" },
      { label: "FAQ", href: "/booking/faq" },
      { label: "API documentation", href: "https://docs.alyatrip.com/doc" },
    ],
  },
];

export default function BookingFooter() {
  const path = usePathname();
  if (path === "/booking/checkout" || path === "/booking/flights/checkout") return null;

  return (
    <footer className="mt-auto bg-ink-950 text-ink-300">
      <div className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gold-500 text-[15px] font-bold text-ink-950">
                A
              </span>
              <span className="text-[21px] font-semibold tracking-tight text-white">
                AlyaTrip
              </span>
            </div>
            <p className="mt-4 max-w-xs text-[14px] leading-relaxed text-ink-400">
              Hotels and flights — live availability and instant confirmation,
              powered by Nuitee Connect.
            </p>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h3 className="text-[13px] font-semibold tracking-[0.1em] text-white uppercase">
                {col.title}
              </h3>
              <ul className="mt-4 flex flex-col gap-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    {l.href.startsWith("http") ? (
                      <a
                        href={l.href}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[14px] text-ink-400 transition hover:text-gold-400"
                      >
                        {l.label}
                      </a>
                    ) : (
                      <Link
                        href={l.href}
                        className="text-[14px] text-ink-400 transition hover:text-gold-400"
                      >
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-white/10 pt-6 text-[12.5px] text-ink-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} AlyaTrip. All rights reserved.</p>
          <p>
            Built on{" "}
            <a
              href="https://www.nuitee.com"
              target="_blank"
              rel="noreferrer"
              className="text-ink-400 transition hover:text-gold-400"
            >
              Nuitee Connect
            </a>{" "}
            — live availability, rates and booking.
          </p>
        </div>
      </div>
    </footer>
  );
}
