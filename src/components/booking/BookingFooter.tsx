"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const COLUMNS = [
  {
    title: "AlyaTrip",
    links: [
      { label: "À propos", href: "/booking/about" },
      { label: "Documentation", href: "/booking/documentation" },
      { label: "Doc technique 2026", href: "/booking/documentation/technique" },
      { label: "Wishlist", href: "/booking/wishlist" },
      { label: "HotelDZ Tech", href: "/booking/hoteldz" },
    ],
  },
  {
    title: "Voyages",
    links: [
      { label: "Hôtels", href: "/booking/hotels" },
      { label: "Vols", href: "/booking/flights" },
      { label: "Voyages organisés", href: "/booking/packages" },
      { label: "Omra", href: "/booking/omra" },
      { label: "Gérer ma réservation", href: "/booking/manage" },
    ],
  },
  {
    title: "Assistance",
    links: [
      { label: "Contact", href: "/booking/contact" },
      { label: "FAQ", href: "/booking/faq" },
      { label: "Documentation API", href: "https://docs.alyatrip.com/doc" },
      { label: "alyatrip.com", href: "https://alyatrip.com/" },
    ],
  },
];

const PARTNERS = [
  {
    label: "HotelDZ Tech",
    href: "https://hoteldz.tech/",
    blurb: "Partenaire technologique — réservation hôtelière DZ",
  },
  {
    label: "Alya Dev Trip",
    href: "https://alyatrip.com/",
    blurb: "Studio & connecteur — Constantine",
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
              Alya Trip · Constantine. Hôtels, vols, voyages & Omra — Alya Dev
              Trip Connector · Stripe · SATIM/CIB.
            </p>
            <p className="mt-3 text-[13px] text-ink-500">
              UV 20 Cité 400 Logts Local 11 ·{" "}
              <a href="tel:+213550108856" className="hover:text-gold-400">
                0550 10 88 56
              </a>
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

        <div className="mt-10 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <p className="text-[11px] font-semibold tracking-[0.12em] text-ink-500 uppercase">
            Partenaires technologiques
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {PARTNERS.map((partner) => (
              <a
                key={partner.href}
                href={partner.href}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl border border-white/10 bg-ink-900/40 px-4 py-3 transition hover:border-gold-500/40 hover:bg-ink-900"
              >
                <span className="block text-[15px] font-semibold text-white">{partner.label}</span>
                <span className="mt-1 block text-[12.5px] text-ink-400">{partner.blurb}</span>
                <span className="mt-2 block text-[12px] font-medium text-gold-400">
                  {partner.href.replace("https://", "")}
                </span>
              </a>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-white/10 pt-6 text-[12.5px] text-ink-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} AlyaTrip. Tous droits réservés.</p>
          <p>
            Propulsé par{" "}
            <a
              href="https://alyatrip.com"
              target="_blank"
              rel="noreferrer"
              className="text-ink-400 transition hover:text-gold-400"
            >
              Alya Dev Trip
            </a>{" "}
            &{" "}
            <a
              href="https://hoteldz.tech"
              target="_blank"
              rel="noreferrer"
              className="text-ink-400 transition hover:text-gold-400"
            >
              HotelDZ Tech
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
