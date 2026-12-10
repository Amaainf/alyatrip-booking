import type { Metadata } from "next";
import Link from "next/link";
import {
  Building2,
  CreditCard,
  FileText,
  Hotel,
  MessageCircle,
  ShieldCheck,
  Smartphone,
  Workflow,
} from "lucide-react";
import { AlyaSiteFrame } from "@/components/booking/AlyaSiteFrame";

export const metadata: Metadata = {
  title: "HotelDZ Tech · Partenaire AlyaTrip",
  description:
    "HotelDZ Tech — plateforme de réservation pour l’hôtellerie algérienne. Partenaire technologique Alya Dev Trip.",
};

const SOLUTIONS = [
  {
    Icon: Hotel,
    title: "Moteur de réservation",
    body: "Disponibilités temps réel, tarifs dynamiques, calendrier interactif.",
  },
  {
    Icon: Building2,
    title: "Gestion hôtelière (PMS)",
    body: "Chambres, catégories, saisons, promotions et offres spéciales.",
  },
  {
    Icon: FileText,
    title: "Contrats numériques",
    body: "Signature électronique et archivage sécurisé.",
  },
  {
    Icon: FileText,
    title: "Facturation & vouchers PDF",
    body: "Factures, bons et reçus générés automatiquement.",
  },
  {
    Icon: Smartphone,
    title: "Notifications WhatsApp & email",
    body: "Confirmations, rappels et annulations automatiques.",
  },
  {
    Icon: CreditCard,
    title: "Paiement CIB / Dahabia",
    body: "Passerelles locales + support 24/7 Constantine.",
  },
];

export default function HotelDzPage() {
  return (
    <AlyaSiteFrame
      kicker="Partenaire technologique · hoteldz.tech"
      title="HotelDZ Tech"
      lede="La plateforme de réservation en ligne pour les hôtels algériens — développée avec Alya Dev Trip à Constantine."
      plainHero
    >
      <section className="alya-panel">
        <h2 className="alya-section-title">
          <Building2 size={22} />
          Qui <span>est HotelDZ</span>
        </h2>
        <p>
          Systèmes hôteliers sur mesure : moteur de réservation, gestion des
          chambres, contrats, facturation et notifications — pour hôtels et
          agences en Algérie. Studio Alya Trip · Ali Mendjeli, Constantine.
        </p>
        <div className="alya-chip-row">
          <span className="alya-chip">Sécurisé & fiable</span>
          <span className="alya-chip">Mise en place rapide</span>
          <span className="alya-chip">Support local DZ</span>
          <span className="alya-chip">Livraison 1 mois</span>
        </div>
        <p className="alya-map-note">
          contact@hoteldz.tech · 0550 10 88 56 · GPS 36.229811, 6.578912
        </p>
      </section>

      <section style={{ marginTop: "1.5rem" }}>
        <h2 className="alya-section-title">
          <ShieldCheck size={22} />
          Solutions <span>technologiques</span>
        </h2>
        <div className="alya-grid-3">
          {SOLUTIONS.map((item) => (
            <article key={item.title} className="alya-card">
              <span className="alya-card-icon">
                <item.Icon size={18} />
              </span>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section style={{ marginTop: "1.5rem" }}>
        <h2 className="alya-section-title">
          <Workflow size={22} />
          Processus <span>livraison</span>
        </h2>
        <div className="alya-timeline">
          {[
            ["1", "Choisir un prototype (Luxury, Classic, Eco, Adventure, Royal, Urban)"],
            ["2", "Commander sur WhatsApp — message auto avec le thème"],
            ["3", "Développement 1 mois · couleurs, logo, contenu"],
            ["4", "Formation + mise en ligne + support 24/7"],
          ].map(([step, label]) => (
            <div key={step} className="alya-timeline-item">
              <span className="alya-timeline-step">{step}</span>
              <div>
                <h3 style={{ margin: 0, fontSize: "0.98rem" }}>{label}</h3>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="alya-panel" style={{ marginTop: "1.5rem" }}>
        <h2 className="alya-section-title">
          <Hotel size={22} />
          Prototypes <span>démo</span>
        </h2>
        <div className="alya-chip-row">
          {[
            "Luxury — glassmorphism premium",
            "Classic — 3–4 étoiles",
            "Eco — riads & lodges",
            "Adventure — Sahara / Hoggar",
            "Royal — palaces 5★",
            "Urban — auberges & coliving",
          ].map((theme) => (
            <span key={theme} className="alya-chip">
              {theme}
            </span>
          ))}
        </div>
        <div className="alya-cta-row">
          <a href="https://hoteldz.tech/" target="_blank" rel="noreferrer" className="alya-btn alya-btn-primary">
            Visiter hoteldz.tech
          </a>
          <a href="https://wa.me/213550108856" target="_blank" rel="noreferrer" className="alya-btn alya-btn-outline">
            <MessageCircle size={16} />
            WhatsApp commercial
          </a>
          <Link href="/booking/about" className="alya-btn alya-btn-outline">
            Alya Dev Trip
          </Link>
        </div>
      </section>
    </AlyaSiteFrame>
  );
}
