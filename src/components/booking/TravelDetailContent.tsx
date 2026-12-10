"use client";

import {
  BedDouble,
  CalendarDays,
  CheckCircle2,
  CircleX,
  ClipboardList,
  Coffee,
  Info,
  ShieldCheck,
  UserRound,
  Users,
  Utensils,
} from "lucide-react";
import { CHILD_AGE_LABEL, INFANT_AGE_LABEL, formatDzd } from "@/lib/travel/pricing";
import { TravelReveal } from "@/components/booking/TravelReveal";

function lines(text: string) {
  return text
    .split(/\r?\n|·|;/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function dayItems(itinerary: string) {
  const raw = itinerary
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
  return raw.map((line, index) => {
    const match = line.match(/^(J(?:our)?\s*\d+(?:\s*[-–]\s*J(?:our)?\s*\d+)?)\s*[·:.\-]?\s*(.*)$/i);
    if (match) return { day: match[1].replace(/\s+/g, " "), text: match[2] || match[1] };
    return { day: `Étape ${index + 1}`, text: line };
  });
}

export function TravelDetailContent({
  offer,
}: {
  offer: {
    description: string;
    itinerary: string;
    included: string;
    excluded: string;
    meals: string | null;
    guide: string | null;
    lodgingNote: string | null;
    conditions: string;
    priceAdult: number;
    priceChild: number;
    priceInfant: number;
    departures: {
      id: string;
      label: string | null;
      departAt: string;
      returnAt: string | null;
      seatsLeft: number;
      seatsTotal: number;
      open: boolean;
    }[];
  };
}) {
  const included = lines(offer.included);
  const excluded = lines(offer.excluded);
  const days = dayItems(offer.itinerary);
  const conditions = lines(offer.conditions);

  return (
    <div className="travel-detail-stack">
      <TravelReveal>
        <div className="travel-price-band">
          <div className="travel-price-band-grid">
            <div>
              <span>Adulte</span>
              <strong>{formatDzd(offer.priceAdult)}</strong>
            </div>
            <div>
              <span>Enfant ({CHILD_AGE_LABEL})</span>
              <strong>{formatDzd(offer.priceChild)}</strong>
            </div>
            <div>
              <span>Bébé ({INFANT_AGE_LABEL})</span>
              <strong>{formatDzd(offer.priceInfant)}</strong>
            </div>
          </div>
          <p>
            <ShieldCheck size={15} /> Montants DZD tout compris — transport inclus. Paiement virement / agence.
          </p>
          <div className="travel-inline-actions">
            <a href="#travel-book" className="travel-btn-primary">
              Réserver / devis
            </a>
            <a href="#travel-programme" className="travel-btn-secondary">
              Voir le programme
            </a>
          </div>
        </div>
      </TravelReveal>

      <TravelReveal delay={40}>
        <section className="travel-panel">
          <div className="travel-panel-head">
            <Info size={18} />
            <h2>Description</h2>
          </div>
          <p className="travel-prose">{offer.description}</p>
        </section>
      </TravelReveal>

      <TravelReveal delay={60}>
        <section id="travel-programme" className="travel-panel">
          <div className="travel-panel-head">
            <ClipboardList size={18} />
            <h2>Programme jour par jour</h2>
          </div>
          <ol className="travel-timeline">
            {days.map((item, index) => (
              <li key={`${item.day}-${index}`}>
                <span className="travel-timeline-dot" />
                <div>
                  <p className="travel-timeline-day">{item.day}</p>
                  <p>{item.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </TravelReveal>

      <div className="grid gap-4 sm:grid-cols-2">
        <TravelReveal delay={80}>
          <section className="travel-panel travel-panel-ok">
            <div className="travel-panel-head">
              <CheckCircle2 size={18} />
              <h2>Inclus</h2>
            </div>
            <ul className="travel-list">
              {included.map((item) => (
                <li key={item}>
                  <CheckCircle2 size={15} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        </TravelReveal>
        <TravelReveal delay={100}>
          <section className="travel-panel travel-panel-no">
            <div className="travel-panel-head">
              <CircleX size={18} />
              <h2>Non inclus</h2>
            </div>
            <ul className="travel-list">
              {excluded.map((item) => (
                <li key={item}>
                  <CircleX size={15} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        </TravelReveal>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {offer.meals ? (
          <TravelReveal delay={40}>
            <article className="travel-mini-card">
              <Utensils size={18} />
              <h3>Repas</h3>
              <p>{offer.meals}</p>
            </article>
          </TravelReveal>
        ) : null}
        {offer.guide ? (
          <TravelReveal delay={70}>
            <article className="travel-mini-card">
              <UserRound size={18} />
              <h3>Encadrement</h3>
              <p>{offer.guide}</p>
            </article>
          </TravelReveal>
        ) : null}
        {offer.lodgingNote ? (
          <TravelReveal delay={100}>
            <article className="travel-mini-card">
              <BedDouble size={18} />
              <h3>Hébergement</h3>
              <p>{offer.lodgingNote}</p>
            </article>
          </TravelReveal>
        ) : null}
      </div>

      <TravelReveal>
        <section className="travel-panel">
          <div className="travel-panel-head">
            <Coffee size={18} />
            <h2>Conditions</h2>
          </div>
          <ul className="travel-list">
            {conditions.map((item) => (
              <li key={item}>
                <Info size={15} />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </TravelReveal>

      <TravelReveal>
        <section className="travel-panel">
          <div className="travel-panel-head">
            <CalendarDays size={18} />
            <h2>Départs disponibles</h2>
          </div>
          <ul className="travel-depart-list">
            {offer.departures.map((d) => (
              <li key={d.id} className={d.open ? "is-open" : "is-closed"}>
                <div>
                  <p className="travel-depart-label">{d.label || "Départ"}</p>
                  <p>
                    {d.departAt.slice(0, 10)}
                    {d.returnAt ? ` → ${d.returnAt.slice(0, 10)}` : ""}
                  </p>
                </div>
                <div className="travel-depart-meta">
                  <Users size={14} />
                  <span>
                    {d.seatsLeft}/{d.seatsTotal} places
                  </span>
                  <span className="travel-depart-badge">{d.open ? "Ouvert" : "Complet"}</span>
                </div>
                {d.open ? (
                  <a href="#travel-book" className="travel-depart-cta">
                    Choisir
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      </TravelReveal>
    </div>
  );
}
