import type { Metadata } from "next";
import Link from "next/link";
import {
  Building2,
  Cloud,
  Cpu,
  Globe2,
  Lock,
  MapPin,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from "lucide-react";
import { AlyaSiteFrame } from "@/components/booking/AlyaSiteFrame";

export const metadata: Metadata = {
  title: "À propos · AlyaTrip",
  description:
    "Alya Trip — excellence technologique au service du tourisme algérien. Constantine.",
};

export default function AboutPage() {
  return (
    <AlyaSiteFrame
      kicker="Fondée 2024 · Constantine · Tech souveraine"
      title="À propos · Alya Trip"
      lede="L’excellence technologique au service du tourisme algérien. Auto-entreprise basée à Constantine : plateformes de réservation sur-mesure, performance, sécurité et design raffiné."
    >
      <section className="alya-panel">
        <h2 className="alya-section-title">
          <Users size={22} />
          Qui <span>sommes-nous</span>
        </h2>
        <p>
          Alya Trip incarne le luxe digital et la souveraineté technologique. Nous
          concevons des plateformes de réservation pour l’industrie touristique
          avec maîtrise totale de la chaîne de valeur — hôtels, vols, voyages
          organisés et Omra. ADN : performance, sécurité absolue, design raffiné.
        </p>
        <p className="alya-map-note">
          <MapPin size={14} style={{ display: "inline", verticalAlign: "-2px" }} />{" "}
          Siège : UV 20 Cité 400 Logts Local 11, 25000 Constantine, Algérie · GPS
          36.229794, 6.578915 · contact@alyatrip.com · 0550 10 88 56
        </p>
      </section>

      <section className="alya-grid-2" style={{ marginTop: "1rem" }}>
        <article className="alya-card">
          <span className="alya-card-icon">
            <Target size={18} />
          </span>
          <h3>Mission</h3>
          <p>
            Équiper l’industrie touristique algérienne d’outils numériques
            souverains, augmentant la rentabilité tout en garantissant une
            expérience utilisateur d’exception.
          </p>
        </article>
        <article className="alya-card">
          <span className="alya-card-icon">
            <Globe2 size={18} />
          </span>
          <h3>Vision</h3>
          <p>
            Devenir le leader technologique du tourisme en Afrique du Nord
            d’ici 2030, avec des milliers d’établissements connectés à notre
            écosystème.
          </p>
        </article>
      </section>

      <section style={{ marginTop: "1.5rem" }}>
        <h2 className="alya-section-title">
          <Cpu size={22} />
          Expertises <span>clé</span>
        </h2>
        <div className="alya-grid-3">
          {[
            {
              Icon: Cloud,
              title: "Backend haute performance",
              items: ["Microservices Kubernetes", "GraphQL / REST", "Go · Node.js · Python"],
            },
            {
              Icon: Sparkles,
              title: "Frontend expérientiel",
              items: ["Next.js / PWA", "WebXR & room viewer", "Offline-first"],
            },
            {
              Icon: Building2,
              title: "Tourisme",
              items: ["Channel Manager", "PMS & revenue", "SATIM / CIB / Stripe"],
            },
          ].map((block) => (
            <article key={block.title} className="alya-card">
              <span className="alya-card-icon">
                <block.Icon size={18} />
              </span>
              <h3>{block.title}</h3>
              <ul className="alya-list">
                {block.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section style={{ marginTop: "1.5rem" }}>
        <h2 className="alya-section-title">
          <Building2 size={22} />
          Solutions <span>tourisme</span>
        </h2>
        <div className="alya-grid-3">
          {[
            ["Réservation hôtelière", "Calendrier, tarifs dynamiques, confirmation instantanée."],
            ["Gestion des chambres", "Catégories, capacités, équipements et photos."],
            ["Paiement en ligne", "Stripe · SATIM · CIB · Edahabia."],
            ["Plateforme agences", "White-label, commissions, cockpit ops."],
            ["Disponibilités live", "Sync stocks et blocage dates temps réel."],
            ["Dashboard admin", "CA, occupation, rapports exportables."],
          ].map(([title, body]) => (
            <article key={title} className="alya-card">
              <h3>{title}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>
      </section>

      <section style={{ marginTop: "1.5rem" }}>
        <h2 className="alya-section-title">
          <ShieldCheck size={22} />
          Processus <span>28 jours</span>
        </h2>
        <div className="alya-timeline">
          {[
            ["J1–3", "Atelier luxe & maquettes"],
            ["J4–10", "Architecture backend"],
            ["J11–17", "Développement frontend"],
            ["J18–21", "Tests & optimisation"],
            ["J22–25", "Formation équipe client"],
            ["J26–28", "Déploiement & monitoring"],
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
          <Lock size={22} />
          Sécurité & <span>cloud</span>
        </h2>
        <div className="alya-grid-3">
          <article className="alya-card">
            <h3>Cloud souverain</h3>
            <ul className="alya-list">
              <li>OVH / cloud Europe</li>
              <li>Kubernetes auto-scaling</li>
              <li>CI/CD + Terraform</li>
            </ul>
          </article>
          <article className="alya-card">
            <h3>Sécurité</h3>
            <ul className="alya-list">
              <li>PCI-DSS / Stripe</li>
              <li>OWASP Top 10 mitigé</li>
              <li>TLS 1.3</li>
            </ul>
          </article>
          <article className="alya-card">
            <h3>Performance</h3>
            <ul className="alya-list">
              <li>SLA haute disponibilité</li>
              <li>Core Web Vitals ciblés</li>
              <li>Monitoring 24/7</li>
            </ul>
          </article>
        </div>
      </section>

      <section className="alya-panel" style={{ marginTop: "1.5rem" }}>
        <h2 className="alya-section-title">
          <Building2 size={22} />
          Partenaires & <span>écosystème</span>
        </h2>
        <div className="alya-grid-2">
          <article className="alya-card">
            <h3>Alya Dev Trip</h3>
            <p>Studio & connecteur — alyatrip.com</p>
            <div className="alya-cta-row">
              <a href="https://alyatrip.com/" target="_blank" rel="noreferrer" className="alya-btn alya-btn-outline">
                alyatrip.com
              </a>
            </div>
          </article>
          <article className="alya-card">
            <h3>HotelDZ Tech</h3>
            <p>Réservation hôtelière DZ — hoteldz.tech</p>
            <div className="alya-cta-row">
              <Link href="/booking/hoteldz" className="alya-btn alya-btn-outline">
                Voir la page partenaire
              </Link>
              <a href="https://hoteldz.tech/" target="_blank" rel="noreferrer" className="alya-btn alya-btn-primary">
                hoteldz.tech
              </a>
            </div>
          </article>
        </div>
        <div className="alya-grid-4" style={{ marginTop: "1rem" }}>
          {[
            ["85+", "Destinations"],
            ["24/7", "Support critique"],
            ["PCI", "Paiements sécurisés"],
            ["DZ", "Siège Constantine"],
          ].map(([value, label]) => (
            <div key={label} className="alya-stat">
              <strong>{value}</strong>
              <span>{label}</span>
            </div>
          ))}
        </div>
        <div className="alya-cta-row">
          <Link href="/booking/contact" className="alya-btn alya-btn-primary">
            Nous contacter
          </Link>
          <Link href="/booking/documentation" className="alya-btn alya-btn-outline">
            Documentation produit
          </Link>
        </div>
      </section>
    </AlyaSiteFrame>
  );
}
