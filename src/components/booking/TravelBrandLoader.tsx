"use client";

import { useEffect, useState } from "react";

const PARTNERS = [
  { name: "Booking.com", tone: "booking" },
  { name: "Agoda", tone: "agoda" },
  { name: "Tripadvisor", tone: "trip" },
  { name: "Expedia", tone: "expedia" },
  { name: "Hotels.com", tone: "hotels" },
  { name: "Kayak", tone: "kayak" },
  { name: "Skyscanner", tone: "sky" },
  { name: "Trivago", tone: "trivago" },
  { name: "Momondo", tone: "momondo" },
  { name: "Google Hotels", tone: "google" },
  { name: "HotelsCombined", tone: "hc" },
  { name: "AlyaTrip", tone: "alya" },
  { name: "HotelDZ Tech", tone: "hoteldz" },
] as const;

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

const STAGES = [
  "Ouverture des connexions partenaires…",
  "Interrogation Booking · Agoda · Expedia…",
  "Scan inventaire aérien AH · TK · QR · EK…",
  "Agrégation des tarifs Alya Dev Trip Connector…",
  "Contrôle disponibilité & règles tarifaires…",
  "Finalisation de l’offre…",
] as const;

function MarqueeRow({
  items,
  reverse,
  kind,
}: {
  items: readonly { name: string; tone?: string; code?: string }[];
  reverse?: boolean;
  kind: "partner" | "airline";
}) {
  const loop = [...items, ...items];
  return (
    <div className={`tbl-marquee ${reverse ? "is-reverse" : ""}`} aria-hidden>
      <div className="tbl-marquee-track">
        {loop.map((item, index) =>
          kind === "partner" ? (
            <span key={`${item.name}-${index}`} className={`tbl-pill is-${item.tone}`}>
              {item.name}
            </span>
          ) : (
            <span key={`${item.code}-${index}`} className="tbl-airline">
              <strong>{item.code}</strong>
              <em>{item.name}</em>
            </span>
          ),
        )}
      </div>
    </div>
  );
}

export function TravelBrandLoader({
  title = "Préparation de votre séjour",
  subtitle = "Comparaison multi-fournisseurs · OTAs · compagnies aériennes",
}: {
  title?: string;
  subtitle?: string;
}) {
  const [stage, setStage] = useState(0);
  const [progress, setProgress] = useState(8);

  useEffect(() => {
    const stageTimer = window.setInterval(() => {
      setStage((current) => (current + 1) % STAGES.length);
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
  }, []);

  return (
    <div className="tbl-shell" aria-busy="true" aria-live="polite">
      <div className="tbl-card">
        <div className="tbl-radar" aria-hidden>
          <span className="tbl-radar-ring is-a" />
          <span className="tbl-radar-ring is-b" />
          <span className="tbl-radar-ring is-c" />
          <span className="tbl-radar-beam" />
          <span className="tbl-radar-core">A</span>
        </div>

        <p className="tbl-kicker">AlyaTrip · Live inventory mesh</p>
        <h2>{title}</h2>
        <p className="tbl-subtitle">{subtitle}</p>

        <div className="tbl-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
          <div className="tbl-progress-bar" style={{ width: `${progress}%` }} />
        </div>
        <p className="tbl-stage">
          <span className="tbl-stage-dot" />
          {STAGES[stage]}
        </p>

        <div className="tbl-section">
          <div className="tbl-section-head">
            <span>Distributeurs & métas</span>
            <strong>{PARTNERS.length} sources</strong>
          </div>
          <MarqueeRow items={PARTNERS} kind="partner" />
          <MarqueeRow items={[...PARTNERS].reverse()} kind="partner" reverse />
        </div>

        <div className="tbl-section">
          <div className="tbl-section-head">
            <span>Compagnies aériennes</span>
            <strong>{AIRLINES.length} carriers</strong>
          </div>
          <MarqueeRow items={AIRLINES} kind="airline" />
          <MarqueeRow items={[...AIRLINES].reverse()} kind="airline" reverse />
        </div>

        <div className="tbl-tech">
          <span>TLS 1.3</span>
          <span>AlyaTrip SDK</span>
          <span>Stripe PCI</span>
          <span>Edge cache</span>
          <span>Rate mesh</span>
        </div>
      </div>
    </div>
  );
}
