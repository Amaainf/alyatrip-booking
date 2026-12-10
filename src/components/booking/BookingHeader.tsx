"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Phone, Mail } from "lucide-react";
import { useState } from "react";

const NAV = [
  { href: "/booking", label: "Accueil" },
  { href: "/booking/hotels", label: "Hôtels" },
  { href: "/booking/flights", label: "Vols" },
  { href: "/booking/packages", label: "Voyages" },
  { href: "/booking/omra", label: "Omra" },
  { href: "/booking/about", label: "À propos" },
  { href: "/booking/faq", label: "FAQ" },
  { href: "/booking/contact", label: "Contact" },
];

export default function BookingHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="alya-site-header sticky top-0 z-50">
      <div className="bk-topbar hidden text-[12.5px] md:block">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between px-6 py-2.5">
          <div className="flex items-center gap-6">
            <a href="tel:+213550108856" className="flex items-center gap-1.5 transition">
              <Phone className="h-3.5 w-3.5" />
              +213 550 10 88 56
            </a>
            <a href="mailto:contact@alyatrip.com" className="flex items-center gap-1.5 transition">
              <Mail className="h-3.5 w-3.5" />
              contact@alyatrip.com
            </a>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/booking/manage" className="transition">
              Gérer ma réservation
            </Link>
            <Link href="/booking/office" className="transition">
              Back-office
            </Link>
            <a href="https://docs.alyatrip.com/doc" className="transition">
              Docs API
            </a>
          </div>
        </div>
      </div>

      <div className="bk-nav">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/booking" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gold-500 text-[15px] font-bold text-ink-950 transition group-hover:scale-105">
              A
            </span>
            <span className="text-[21px] font-semibold tracking-tight text-white">
              AlyaTrip
            </span>
          </Link>

          <nav className="hidden items-center gap-7 lg:flex">
            {NAV.map((item) => {
              const active =
                item.href === "/booking"
                  ? pathname === "/booking"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  data-active={active}
                  className="bk-nav-link"
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            <Link href="/booking/hotels" className="bk-cta hidden lg:inline-flex">
              Réserver un séjour
            </Link>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-label="Ouvrir le menu"
              aria-expanded={open}
              className="rounded-lg p-2 text-white transition hover:bg-white/10 lg:hidden"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {open ? (
          <div className="border-t border-white/10 lg:hidden">
            <nav className="mx-auto flex max-w-[1200px] flex-col px-4 py-3 sm:px-6">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-2 py-2.5 text-[15px] text-ink-200 transition hover:bg-white/5 hover:text-white"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                href="/booking/hotels"
                onClick={() => setOpen(false)}
                className="bk-cta mt-2 justify-center"
              >
                Réserver un séjour
              </Link>
            </nav>
          </div>
        ) : null}
      </div>
    </header>
  );
}
