import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Plane, ShieldCheck, Sparkles, MapPinned, MoonStar } from "lucide-react";
import BookingHomeHero from "@/components/booking/BookingHomeHero";
import FeaturedHotels from "@/components/booking/FeaturedHotels";
import { FeaturedTravel } from "@/components/booking/FeaturedTravel";

export const metadata: Metadata = {
  title: "Hôtels & vols",
  description:
    "Réservez hôtels et vols avec disponibilité live, paiement sécurisé et confirmation immédiate.",
};

// This page reads the travel catalogue. Rendering it dynamically keeps the
// build independent from a live database: prerendering would query the
// catalogue at build time and fail when no database is reachable.
export const dynamic = "force-dynamic";

const STATS = [
  { value: "2M+", label: "Établissements", desc: "Hôtels dans le monde, contenus et photos live." },
  { value: "24/7", label: "Toujours disponible", desc: "Une équipe pour un séjour fluide, jour et nuit." },
  { value: "4.9", label: "Note voyageurs", desc: "Moyenne des avis sur nos partenaires." },
  { value: "85+", label: "Pays", desc: "Produits voyage dans 85+ destinations." },
];

const PRODUCTS = [
  {
    href: "/booking/hotels",
    icon: Sparkles,
    title: "Hôtels",
    desc: "Du boutique au palace 5★ — tarifs live et annulation gratuite sur la plupart des séjours.",
  },
  {
    href: "/booking/flights",
    icon: Plane,
    title: "Vols",
    desc: "Comparez des centaines de compagnies, confirmation et e-billets immédiats.",
  },
  {
    href: "/booking/packages",
    icon: MapPinned,
    title: "Voyages organisés",
    desc: "Sousse, Hammamet, Égypte, Istanbul… bus ou vol, prix DZD tout compris, devis ou réservation.",
  },
  {
    href: "/booking/omra",
    icon: MoonStar,
    title: "Omra",
    desc: "Formules Eco à Premium — hôtel, distance Haram, compagnie aérienne, paiement agence ou virement.",
  },
];

export default function BookingHomePage() {
  return (
    <>
      <BookingHomeHero />

      <section className="alya-site" style={{ background: "var(--alya-soft, #faf8f4)", padding: "3rem 1.25rem" }}>
        <div className="alya-home-imprint" style={{ width: "min(1120px, 100%)", margin: "0 auto" }}>
          <div className="alya-home-imprint-media">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="tall"
              src="https://static.cupid.travel/hotels/228248916.jpg"
              alt="Séjour AlyaTrip"
              loading="lazy"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://static.cupid.travel/hotels/145518475.jpg"
              alt="Destination AlyaTrip"
              loading="lazy"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://static.cupid.travel/hotels/454429048.jpg"
              alt="Hôtel AlyaTrip"
              loading="lazy"
            />
          </div>

          <div className="alya-home-imprint-copy">
            <p className="alya-kicker">AlyaTrip · Constantine 2024</p>
            <h2>Empreinte professionnelle Alya Trip</h2>
            <p className="lede">
              L’excellence technologique au service du tourisme algérien.
            </p>
            <p>
              Auto-entreprise basée à Constantine. Plateformes de réservation
              hôtels & vols, voyages organisés et Omra — disponibilité live,
              tarifs honnêtes, confirmation dès le paiement.
            </p>
            <p>
              Siège : UV 20 Cité 400 Logts Local 11 · 0550 10 88 56 ·
              contact@alyatrip.com
            </p>
            <div className="alya-chip-row">
              <span className="alya-chip">Alya Dev Trip</span>
              <span className="alya-chip">HotelDZ Tech</span>
              <span className="alya-chip">Stripe PCI</span>
              <span className="alya-chip">SATIM / CIB</span>
              <span className="alya-chip">85+ destinations</span>
            </div>
            <div className="alya-cta-row">
              <Link href="/booking/about" className="alya-btn alya-btn-primary">
                À propos
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/booking/documentation" className="alya-btn alya-btn-outline">
                Documentation
              </Link>
              <Link href="/booking/contact" className="alya-btn alya-btn-outline">
                Contact
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-ink-200 bg-sand-100">
        <div className="bk-section">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {STATS.map((s) => (
              <div key={s.label} className="alya-lift">
                <p className="bk-stat-label">{s.label}</p>
                <p className="bk-stat-value mt-2">{s.value}</p>
                <p className="mt-2.5 text-[13.5px] leading-relaxed text-ink-500">
                  {s.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bk-section">
        <p className="bk-eyebrow">Nos offres</p>
        <h2 className="bk-heading mt-3">Un voyage, tous les besoins</h2>
        <p className="bk-lede">
          Hôtels et vols — planifiés ensemble, réservés au même endroit.
        </p>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PRODUCTS.map((p) => (
            <Link key={p.href} href={p.href} className="bk-card alya-lift group p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink-950 text-gold-400 transition group-hover:scale-105">
                <p.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-[16px] font-semibold text-ink-900">{p.title}</h3>
              <p className="mt-2 text-[13.5px] leading-relaxed text-ink-500">{p.desc}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-gold-600 transition group-hover:gap-2.5">
                Découvrir
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <FeaturedTravel service="ORGANIZED" />
      <FeaturedTravel service="OMRA" />

      <section className="border-t border-ink-200 bg-white">
        <div className="bk-section">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="bk-eyebrow">Notre sélection</p>
              <h2 className="bk-heading mt-3">Hôtels Algérie, Tunisie & Istanbul</h2>
            </div>
            <Link
              href="/booking/hotels"
              className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-ink-700 transition hover:text-gold-600"
            >
              Voir tous les hôtels
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <FeaturedHotels />
        </div>
      </section>

      <section className="bk-section">
        <div className="rounded-2xl bg-ink-950 p-10 text-center sm:p-14">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-gold-500/15 text-gold-400">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <h2 className="mt-5 text-[26px] leading-tight font-bold tracking-tight text-white sm:text-[32px]">
            Ajoutez un transfert
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-[15.5px] leading-relaxed text-ink-300">
            Transferts aéroport et navettes peuvent accompagner tout séjour —
            un paiement, une confirmation.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/booking/hotels" className="bk-cta">
              Trouver un hôtel
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/booking/flights"
              className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-5 py-2.5 text-[14px] font-semibold text-white transition hover:bg-white/10"
            >
              Chercher un vol
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
