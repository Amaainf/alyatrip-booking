"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import {
  BookOpen,
  Building2,
  CircleHelp,
  FileCode2,
  Heart,
  Hotel,
  Mail,
  Plane,
  Sparkles,
} from "lucide-react";

const LINKS = [
  { href: "/booking/about", label: "À propos", Icon: Sparkles },
  { href: "/booking/contact", label: "Contact", Icon: Mail },
  { href: "/booking/faq", label: "FAQ", Icon: CircleHelp },
  { href: "/booking/wishlist", label: "Wishlist", Icon: Heart },
  { href: "/booking/documentation", label: "Documentation", Icon: BookOpen },
  { href: "/booking/documentation/technique", label: "Doc technique 2026", Icon: FileCode2 },
  { href: "/booking/hoteldz", label: "HotelDZ Tech", Icon: Building2 },
];

function AlyaReveal({
  children,
  delay = 0,
}: {
  children: React.ReactNode;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const show = () => node.classList.add("is-in");
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          show();
          observer.disconnect();
        }
      },
      { threshold: 0.08 },
    );
    observer.observe(node);
    const fallback = window.setTimeout(show, 180);
    return () => {
      observer.disconnect();
      window.clearTimeout(fallback);
    };
  }, []);
  return (
    <div ref={ref} className="alya-reveal" style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

export function AlyaSiteFrame({
  kicker,
  title,
  lede,
  children,
  plainHero = false,
}: {
  kicker: string;
  title: string;
  lede: string;
  children: React.ReactNode;
  plainHero?: boolean;
}) {
  const pathname = usePathname();

  return (
    <div className="alya-site">
      <header className={`alya-hero ${plainHero ? "is-plain" : ""}`}>
        <div className="alya-hero-inner">
          <p className="alya-kicker">
            <Sparkles size={12} />
            {kicker}
          </p>
          <h1>{title}</h1>
          <p className="alya-hero-lede">{lede}</p>
          <div className="alya-cta-row">
            <Link href="/booking/hotels" className="alya-btn alya-btn-primary">
              <Hotel size={16} />
              Réserver un hôtel
            </Link>
            <Link href="/booking/flights" className="alya-btn alya-btn-ghost">
              <Plane size={16} />
              Chercher un vol
            </Link>
          </div>
        </div>
      </header>

      <div className="alya-wrap">
        <nav className="alya-nav-rail" aria-label="Pages AlyaTrip">
          {LINKS.map(({ href, label, Icon }) => {
            const active =
              pathname === href ||
              (href !== "/booking/documentation" && pathname.startsWith(`${href}/`)) ||
              (href === "/booking/documentation" &&
                pathname === "/booking/documentation");
            return (
            <Link
              key={href}
              href={href}
              className={active ? "is-active" : undefined}
            >
              <Icon size={14} />
              {label}
            </Link>
            );
          })}
          <a href="https://alyatrip.com/" target="_blank" rel="noreferrer">
            <Sparkles size={14} />
            alyatrip.com
          </a>
        </nav>

        <AlyaReveal>{children}</AlyaReveal>
      </div>
    </div>
  );
}

export { AlyaReveal };
