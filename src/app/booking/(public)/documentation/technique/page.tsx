import type { Metadata } from "next";
import {
  Cloud,
  Cpu,
  Database,
  FileCode2,
  Lock,
  Server,
  ShieldCheck,
  Workflow,
} from "lucide-react";
import { AlyaSiteFrame } from "@/components/booking/AlyaSiteFrame";

export const metadata: Metadata = {
  title: "Documentation technique 2026 · AlyaTrip",
  description:
    "Alya Trip — Documentation Technique & Fonctionnelle 2026 · Plateforme SaaS hôtelière.",
};

export default function TechniqueDocPage() {
  return (
    <AlyaSiteFrame
      kicker="Doc technique & fonctionnelle 2026"
      title="Plateforme SaaS hôtelière"
      lede="Digitalisation · réservation · hébergement haute performance. Stack Java · Node · React · Vue · PostgreSQL · Redis · Kubernetes."
      plainHero
    >
      <section className="alya-grid-4">
        {[
          ["0%", "Commission OTA cible"],
          ["99,99%", "SLA uptime"],
          ["PCI", "DSS niveau 1"],
          ["24/7", "Support prioritaire"],
        ].map(([v, l]) => (
          <div key={l} className="alya-stat alya-card">
            <strong>{v}</strong>
            <span>{l}</span>
          </div>
        ))}
      </section>

      <section style={{ marginTop: "1.5rem" }}>
        <h2 className="alya-section-title">
          <Workflow size={22} />
          Microservices <span>scalables</span>
        </h2>
        <div className="alya-grid-3">
          {[
            [Lock, "Authentification", "JWT · OAuth2"],
            [Database, "Recherche hôtelière", "Full-text / géo"],
            [Server, "Inventaire", "Redis + PostgreSQL"],
            [FileCode2, "Réservation", "Verrou anti double-book"],
            [ShieldCheck, "Paiement", "Stripe · PCI DSS"],
            [Cloud, "Channel Manager", "Sync OTA bidirectionnelle"],
          ].map(([Icon, title, body]) => {
            const I = Icon as typeof Cloud;
            return (
              <article key={String(title)} className="alya-card">
                <span className="alya-card-icon">
                  <I size={18} />
                </span>
                <h3>{String(title)}</h3>
                <p>{String(body)}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="alya-panel" style={{ marginTop: "1.5rem" }}>
        <h2 className="alya-section-title">
          <Cpu size={22} />
          API & <span>sécurité</span>
        </h2>
        <ul className="alya-list">
          <li>REST sécurisée · JWT · rate-limiting</li>
          <li>Clés fournisseur côté serveur uniquement — jamais dans le navigateur</li>
          <li>TLS 1.3 · WAF · sauvegardes quotidiennes</li>
          <li>Conformité RGPD · hébergement souverain / cloud Europe</li>
        </ul>
        <div className="alya-chip-row">
          {["Java", "Node.js", "React", "Vue.js", "PostgreSQL", "Redis", "Docker", "K8s"].map(
            (tech) => (
              <span key={tech} className="alya-chip">
                {tech}
              </span>
            ),
          )}
        </div>
        <div className="alya-cta-row">
          <a
            href="https://alyatrip.com/alyta-trip-documentation-technique-fonctionnelle-2026-plateforme-saas-hoteliere/"
            target="_blank"
            rel="noreferrer"
            className="alya-btn alya-btn-primary"
          >
            Lire la source complète
          </a>
        </div>
      </section>
    </AlyaSiteFrame>
  );
}
