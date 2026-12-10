"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Bus, FileText, Hotel, MapPin, Plane, Ticket } from "lucide-react";
import { formatDzd } from "@/lib/travel/pricing";

export type CardOffer = {
  slug: string;
  title: string;
  destination: string;
  country: string;
  transport: "FLIGHT" | "BUS";
  carrierName: string | null;
  hotelName?: string | null;
  hotelDistanceMeters?: number | null;
  priceAdult: number;
  coverImage: string | null;
  images?: string[];
  summary: string;
  service: "ORGANIZED" | "OMRA";
};

export function TravelOfferCard({
  offer,
  emphasis = false,
}: {
  offer: CardOffer;
  emphasis?: boolean;
}) {
  const href = offer.service === "OMRA" ? `/booking/omra/${offer.slug}` : `/booking/packages/${offer.slug}`;
  const gallery = [offer.coverImage, ...(offer.images ?? [])].filter(
    (src, index, all): src is string => Boolean(src) && all.indexOf(src) === index,
  );
  const [index, setIndex] = useState(0);
  const galleryKey = gallery.join("|");

  useEffect(() => {
    if (gallery.length < 2) return;
    const timer = window.setInterval(() => setIndex((value) => (value + 1) % gallery.length), 4200);
    return () => window.clearInterval(timer);
  }, [galleryKey, gallery.length]);

  const photo = gallery[index] || gallery[0];

  return (
    <article className={`travel-card group ${emphasis ? "is-emphasis" : ""}`}>
      <div className="travel-card-media">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt={offer.title} className="travel-card-img" loading="lazy" />
        ) : (
          <div className="flex h-full items-center justify-center bg-ink-100 text-ink-400">
            <MapPin size={28} />
          </div>
        )}
        <div className="travel-card-overlay" />
        <div className="absolute top-3 left-3 flex flex-wrap gap-2">
          <span className="travel-chip">
            {offer.transport === "FLIGHT" ? <Plane size={12} /> : <Bus size={12} />}
            {offer.transport === "FLIGHT" ? "Vol" : "Bus"}
          </span>
          <span className="travel-chip travel-chip-gold">{offer.destination}</span>
        </div>
        {gallery.length > 1 ? (
          <div className="absolute bottom-3 left-3 flex gap-1">
            {gallery.slice(0, 5).map((src, i) => (
              <span key={src} className={`h-1.5 w-1.5 rounded-full ${i === index ? "bg-white" : "bg-white/45"}`} />
            ))}
          </div>
        ) : null}
        <p className="absolute right-3 bottom-3 rounded-lg bg-ink-950/85 px-2.5 py-1 text-[12px] font-semibold text-white">
          Dès {formatDzd(offer.priceAdult)}
        </p>
      </div>

      <div className="travel-card-body">
        <p className="text-[11px] font-semibold tracking-[0.14em] text-gold-600 uppercase">
          {offer.service === "OMRA" ? "Omra" : "Voyage organisé"} · {offer.country}
        </p>
        <h3 className="mt-1 text-[17px] font-semibold text-ink-900 transition group-hover:text-[#176b5b]">
          {offer.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-[13.5px] leading-relaxed text-ink-500">{offer.summary}</p>
        <div className="mt-3 space-y-1 text-[12.5px] text-ink-600">
          {offer.carrierName ? (
            <p className="inline-flex items-center gap-1.5">
              {offer.transport === "FLIGHT" ? <Plane size={13} /> : <Bus size={13} />}
              {offer.carrierName}
            </p>
          ) : null}
          {offer.hotelName ? (
            <p className="inline-flex items-center gap-1.5">
              <Hotel size={13} />
              {offer.hotelName}
              {offer.hotelDistanceMeters != null ? ` · ${offer.hotelDistanceMeters} m` : ""}
            </p>
          ) : null}
        </div>

        <div className="travel-card-actions">
          <Link href={href} className="travel-btn-primary">
            <Ticket size={14} />
            Voir / réserver
          </Link>
          <Link href={`${href}#travel-book`} className="travel-btn-secondary">
            <FileText size={14} />
            Devis
          </Link>
          <Link href={href} className="travel-card-more">
            Détail
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
