import type { Metadata } from "next";
import {
  Clock3,
  Headphones,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { AlyaSiteFrame } from "@/components/booking/AlyaSiteFrame";

export const metadata: Metadata = {
  title: "Contact · AlyaTrip",
  description: "Contact Alya Trip — Constantine · +213 550 10 88 56 · contact@alyatrip.com",
};

const EMAILS = [
  ["Contact principal", "contact@alyatrip.com", "24h"],
  ["Support", "support@alyatrip.com", "4h"],
  ["Backend / API", "backend@alyatrip.com", "2h"],
  ["Frontend", "frontend@alyatrip.com", "4h"],
  ["Hôtellerie", "hotel@alyatrip.com", "12h"],
  ["Paiements", "payment@alyatrip.com", "2h"],
  ["Partenariats", "partner@alyatrip.com", "24h"],
  ["HotelDZ", "contact@hoteldz.tech", "24h"],
];

export default function ContactPage() {
  return (
    <AlyaSiteFrame
      kicker="Constantine · UV 20 Cité 400 Logts Local 11"
      title="Contact Alya Trip"
      lede="Chaque service, un expert · Support technique 24/7 · Paiements SATIM / CIB / Stripe."
      plainHero
    >
      <section className="alya-grid-3">
        <article className="alya-card">
          <span className="alya-card-icon">
            <MapPin size={18} />
          </span>
          <h3>Siège social</h3>
          <p>UV 20 Cité 400 Logts Local 11</p>
          <p>25000 Constantine, Algérie</p>
          <p className="alya-map-note">GPS 36.229794 · 6.578915</p>
        </article>
        <article className="alya-card">
          <span className="alya-card-icon">
            <Phone size={18} />
          </span>
          <h3>Numéro unique</h3>
          <p>
            <a href="tel:+213550108856">0550 10 88 56</a>
          </p>
          <p>WhatsApp Business / Appel / SMS · 9h–20h (urgences 24/7)</p>
        </article>
        <article className="alya-card">
          <span className="alya-card-icon">
            <Mail size={18} />
          </span>
          <h3>Contact principal</h3>
          <p>
            <a href="mailto:contact@alyatrip.com">contact@alyatrip.com</a>
          </p>
          <p>Réponse sous 24h</p>
        </article>
      </section>

      <section style={{ marginTop: "1.5rem" }} className="alya-panel">
        <h2 className="alya-section-title">
          <Mail size={22} />
          Emails <span>spécialisés</span>
        </h2>
        <div style={{ overflowX: "auto" }}>
          <table className="alya-table">
            <thead>
              <tr>
                <th>Service</th>
                <th>Email</th>
                <th>SLA</th>
              </tr>
            </thead>
            <tbody>
              {EMAILS.map(([service, email, sla]) => (
                <tr key={email}>
                  <td>{service}</td>
                  <td>
                    <a href={`mailto:${email}`}>{email}</a>
                  </td>
                  <td>{sla}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section style={{ marginTop: "1.5rem" }} className="alya-grid-3">
        <article className="alya-card">
          <span className="alya-card-icon">
            <Headphones size={18} />
          </span>
          <h3>Urgence technique</h3>
          <ul className="alya-list">
            <li>WhatsApp + capture d’écran</li>
            <li>Email service dédié + CC support</li>
            <li>Réponse garantie 2h</li>
          </ul>
        </article>
        <article className="alya-card">
          <span className="alya-card-icon">
            <MessageCircle size={18} />
          </span>
          <h3>Nouveau projet</h3>
          <ul className="alya-list">
            <li>Email service dédié</li>
            <li>Call stratégique</li>
            <li>Prototype Figma sous 72h</li>
          </ul>
        </article>
        <article className="alya-card">
          <span className="alya-card-icon">
            <Clock3 size={18} />
          </span>
          <h3>Horaires</h3>
          <ul className="alya-list">
            <li>Commercial : Sam–Jeu 09h–16h30</li>
            <li>Support tech : 24/7</li>
            <li>WhatsApp : +213 550 10 88 56</li>
          </ul>
        </article>
      </section>

      <section className="alya-panel" style={{ marginTop: "1.5rem" }}>
        <h2 className="alya-section-title">
          <ShieldCheck size={22} />
          Accès <span>siège</span>
        </h2>
        <div className="alya-grid-4">
          {[
            ["Tram L1", "Arrêt UV20 · 2 min"],
            ["Bus 12/45", "Devant l’immeuble"],
            ["Taxi", "~120 DZD centre-ville"],
            ["Parking", "15 places · Local 11"],
          ].map(([title, body]) => (
            <article key={title} className="alya-card">
              <h3>{title}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>
        <div className="alya-cta-row">
          <a href="https://wa.me/213550108856" target="_blank" rel="noreferrer" className="alya-btn alya-btn-primary">
            <MessageCircle size={16} />
            WhatsApp
          </a>
          <a href="mailto:contact@alyatrip.com" className="alya-btn alya-btn-outline">
            <Mail size={16} />
            Écrire
          </a>
        </div>
      </section>
    </AlyaSiteFrame>
  );
}
