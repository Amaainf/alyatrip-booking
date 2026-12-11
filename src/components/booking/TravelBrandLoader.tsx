"use client";

import { useEffect, useState } from "react";

/** OTAs / métas — recherche hôtels */
const HOTEL_PARTNERS = [
  { name: "Booking.com", tone: "booking", mark: "B" },
  { name: "Agoda", tone: "agoda", mark: "A" },
  { name: "Expedia", tone: "expedia", mark: "E" },
  { name: "Hotels.com", tone: "hotels", mark: "H" },
  { name: "Tripadvisor", tone: "trip", mark: "T" },
  { name: "Trivago", tone: "trivago", mark: "Tv" },
  { name: "Kayak", tone: "kayak", mark: "K" },
  { name: "HotelsCombined", tone: "hc", mark: "HC" },
  { name: "Google Hotels", tone: "google", mark: "G" },
  { name: "Momondo", tone: "momondo", mark: "M" },
  { name: "AlyaTrip", tone: "alya", mark: "AT" },
  { name: "HotelDZ Tech", tone: "hoteldz", mark: "DZ" },
] as const;

/** Chaînes hôtelières — recherche hôtels */
const HOTEL_CHAINS = [
  { name: "Marriott", tone: "marriott", mark: "MT" },
  { name: "Hilton", tone: "hilton", mark: "HI" },
  { name: "Accor", tone: "accor", mark: "AC" },
  { name: "IHG", tone: "ihg", mark: "IHG" },
  { name: "Hyatt", tone: "hyatt", mark: "HY" },
  { name: "Radisson", tone: "radisson", mark: "RD" },
  { name: "Sofitel", tone: "sofitel", mark: "SF" },
  { name: "Mövenpick", tone: "movenpick", mark: "MP" },
  { name: "Novotel", tone: "novotel", mark: "NV" },
  { name: "Mercure", tone: "mercure", mark: "MC" },
  { name: "Sheraton", tone: "sheraton", mark: "SH" },
  { name: "Four Seasons", tone: "fourseasons", mark: "FS" },
] as const;

/** GDS / agrégateurs — recherche vols */
const FLIGHT_GDS = [
  { name: "Amadeus", tone: "amadeus", mark: "1A" },
  { name: "Sabre", tone: "sabre", mark: "1S" },
  { name: "Travelport", tone: "travelport", mark: "1G" },
  { name: "AlyaTrip Flights", tone: "alya", mark: "AT" },
] as const;

/** Compagnies aériennes — recherche vols */
const AIRLINES = [
  { name: "Air Algérie", code: "AH" },
  { name: "Turkish Airlines", code: "TK" },
  { name: "Qatar Airways", code: "QR" },
  { name: "Emirates", code: "EK" },
  { name: "Saudia", code: "SV" },
  { name: "Air France", code: "AF" },
  { name: "British Airways", code: "BA" },
  { name: "Lufthansa", code: "LH" },
  { name: "Etihad", code: "EY" },
  { name: "EgyptAir", code: "MS" },
  { name: "Royal Air Maroc", code: "AT" },
  { name: "Transavia", code: "TO" },
  { name: "Pegasus", code: "PC" },
  { name: "Wizz Air", code: "W6" },
  { name: "Royal Jordanian", code: "RJ" },
  { name: "Gulf Air", code: "GF" },
  { name: "Oman Air", code: "WY" },
  { name: "Kuwait Airways", code: "KU" },
  { name: "flydubai", code: "FZ" },
  { name: "Tunisair", code: "TU" },
] as const;

const STAGES_MIXED = [
  "Ouverture des connexions partenaires…",
  "Interrogation Booking · Agoda · Expedia…",
  "Scan Amadeus · Sabre · compagnies…",
  "Agrégation des tarifs Alya Dev Trip Connector…",
  "Contrôle disponibilité & règles tarifaires…",
  "Finalisation de l’offre…",
] as const;

const STAGES_HOTELS = [
  "Connexion Booking · Agoda · Expedia…",
  "Lecture chaînes Marriott · Hilton · Accor…",
  "Scan Sofitel · Radisson · IHG · Hyatt…",
  "Filtrage disponibilité & pension…",
  "Agrégation des tarifs hôtels…",
  "Finalisation des résultats…",
] as const;

const STAGES_FLIGHTS = [
  "Connexion Amadeus GDS…",
  "Connexion Sabre GDS…",
  "Scan compagnies AH · TK · QR · EK…",
  "Lecture horaires & cabines…",
  "Comparaison bagages & règles…",
  "Finalisation des offres vols…",
] as const;

function airlineLogoUrl(code: string) {
  return `https://images.kiwi.com/airlines/64/${code}.png`;
}

type BrandChip = { name: string; tone: string; mark: string };

function BrandStrip({
  items,
  label,
  countLabel,
}: {
  items: readonly BrandChip[];
  label: string;
  countLabel: string;
}) {
  return (
    <div className="tbl-section">
      <div className="tbl-section-head">
        <span>{label}</span>
        <strong>{countLabel}</strong>
      </div>
      <div className="tbl-logo-strip" aria-hidden>
        {items.map((item) => (
          <span key={item.name} className={`tbl-brand-chip is-${item.tone}`} title={item.name}>
            <strong>{item.mark}</strong>
            <em>{item.name}</em>
          </span>
        ))}
      </div>
    </div>
  );
}

function AirlineStrip({ items }: { items: readonly { name: string; code: string }[] }) {
  return (
    <div className="tbl-section">
      <div className="tbl-section-head">
        <span>Compagnies aériennes</span>
        <strong>{AIRLINES.length} carriers</strong>
      </div>
      <div className="tbl-logo-strip" aria-hidden>
        {items.map((airline) => (
          <span key={airline.code} className="tbl-logo-chip" title={airline.name}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={airlineLogoUrl(airline.code)}
              alt={airline.name}
              width={36}
              height={36}
              loading="lazy"
              decoding="async"
              onError={(event) => {
                const parent = event.currentTarget.parentElement;
                if (parent) parent.dataset.fallback = airline.code;
                event.currentTarget.remove();
              }}
            />
            <em>{airline.code}</em>
          </span>
        ))}
      </div>
      <div className="tbl-marquee" aria-hidden>
        <div className="tbl-marquee-track">
          {[...AIRLINES, ...AIRLINES].map((item, index) => (
            <span key={`${item.code}-${index}`} className="tbl-airline">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={airlineLogoUrl(item.code)}
                alt=""
                width={28}
                height={28}
                className="tbl-airline-logo"
                loading="lazy"
                decoding="async"
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
              <strong>{item.code}</strong>
              <em>{item.name}</em>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function PartnerMarquee({ items }: { items: readonly BrandChip[] }) {
  const loop = [...items, ...items];
  return (
    <div className="tbl-marquee" aria-hidden>
      <div className="tbl-marquee-track">
        {loop.map((item, index) => (
          <span key={`${item.name}-${index}`} className={`tbl-pill is-${item.tone}`}>
            {item.name}
          </span>
        ))}
      </div>
    </div>
  );
}

export function TravelBrandLoader({
  title = "Préparation de votre séjour",
  subtitle = "Comparaison multi-fournisseurs · OTAs · compagnies aériennes",
  variant = "compact",
  mode = "mixed",
}: {
  title?: string;
  subtitle?: string;
  variant?: "compact" | "full";
  mode?: "mixed" | "hotels" | "flights";
}) {
  const stages =
    mode === "flights" ? STAGES_FLIGHTS : mode === "hotels" ? STAGES_HOTELS : STAGES_MIXED;
  const [stage, setStage] = useState(0);
  const [progress, setProgress] = useState(8);

  useEffect(() => {
    const stageTimer = window.setInterval(() => {
      setStage((current) => (current + 1) % stages.length);
    }, 1400);
    const progressTimer = window.setInterval(() => {
      setProgress((current) => {
        if (current >= 94) return 18 + Math.floor(Math.random() * 12);
        return Math.min(94, current + 3 + Math.floor(Math.random() * 6));
      });
    }, 420);
    return () => {
      window.clearInterval(stageTimer);
      window.clearInterval(progressTimer);
    };
  }, [stages.length]);

  const airlineStrip = AIRLINES.slice(0, variant === "compact" ? 12 : AIRLINES.length);

  return (
    <div
      className={`tbl-shell ${variant === "compact" ? "is-compact" : "is-full"} is-mode-${mode}`}
      aria-busy="true"
      aria-live="polite"
    >
      <div className="tbl-card">
        <div className="tbl-radar" aria-hidden>
          <span className="tbl-radar-ring is-a" />
          <span className="tbl-radar-ring is-b" />
          <span className="tbl-radar-ring is-c" />
          <span className="tbl-radar-beam" />
          <span className="tbl-radar-core">A</span>
        </div>

        <p className="tbl-kicker">
          {mode === "flights"
            ? "AlyaTrip · Mesh aérien Amadeus · Sabre"
            : mode === "hotels"
              ? "AlyaTrip · OTAs & chaînes hôtelières"
              : "AlyaTrip · Live inventory mesh"}
        </p>
        <h2>{title}</h2>
        <p className="tbl-subtitle">{subtitle}</p>

        <div className="tbl-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
          <div className="tbl-progress-bar" style={{ width: `${progress}%` }} />
        </div>
        <p className="tbl-stage">
          <span className="tbl-stage-dot" />
          {stages[stage]}
        </p>

        {/* HÔTELS : partenaires OTA + chaînes */}
        {mode === "hotels" || mode === "mixed" ? (
          <>
            <BrandStrip
              items={HOTEL_PARTNERS}
              label="Partenaires hôtels"
              countLabel={`${HOTEL_PARTNERS.length} OTAs`}
            />
            <PartnerMarquee items={HOTEL_PARTNERS} />
            <BrandStrip
              items={HOTEL_CHAINS}
              label="Chaînes hôtelières"
              countLabel={`${HOTEL_CHAINS.length} chaînes`}
            />
          </>
        ) : null}

        {/* VOLS : Amadeus / Sabre + logos compagnies */}
        {mode === "flights" || mode === "mixed" ? (
          <>
            <BrandStrip
              items={FLIGHT_GDS}
              label="GDS & distributeurs vols"
              countLabel={`${FLIGHT_GDS.length} sources`}
            />
            <AirlineStrip items={airlineStrip} />
          </>
        ) : null}

        <div className="tbl-tech">
          {mode === "flights" ? (
            <>
              <span>Amadeus</span>
              <span>Sabre</span>
              <span>IATA</span>
              <span>AlyaTrip SDK</span>
              <span>TLS 1.3</span>
            </>
          ) : mode === "hotels" ? (
            <>
              <span>Booking</span>
              <span>Agoda</span>
              <span>Expedia</span>
              <span>Chaînes</span>
              <span>AlyaTrip SDK</span>
            </>
          ) : (
            <>
              <span>TLS 1.3</span>
              <span>AlyaTrip SDK</span>
              <span>Stripe PCI</span>
              <span>Edge cache</span>
              <span>Rate mesh</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
