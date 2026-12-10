import type { Metadata } from "next";
import Link from "next/link";
import {
  BookOpen,
  Building2,
  FileCode2,
  Hotel,
  Plane,
  ShieldCheck,
  Users,
} from "lucide-react";
import { AlyaSiteFrame } from "@/components/booking/AlyaSiteFrame";

export const metadata: Metadata = {
  title: "Documentation · AlyaTrip",
  description: "Documentation Alya Hotel System — agences, technique, manuel.",
};

const DOCS = [
  {
    Icon: Users,
    title: "1 · Commercial",
    body: "Présentation produit et portail d’intégration pour décideurs agence.",
  },
  {
    Icon: BookOpen,
    title: "2 · Catalogue",
    body: "Fonctionnalités plateforme : hôtels, vols, cockpit, marges.",
  },
  {
    Icon: FileCode2,
    title: "3 · Technique",
    body: "Dossier IT : REST, connecteur Alya Dev Trip, paiements Stripe.",
    href: "/booking/documentation/technique",
  },
  {
    Icon: Building2,
    title: "4 · Manuel agence",
    body: "Intégrer, configurer et opérer le cockpit. Parcours public clients.",
  },
];

export default function DocumentationPage() {
  return (
    <AlyaSiteFrame
      kicker="Alya Hotel System · Documentation"
      title="Documentation produit"
      lede="Livrables pour les agences qui intègrent Alya — pas un guide voyageur."
      plainHero
    >
      <section className="alya-grid-2">
        {DOCS.map((doc) => (
          <article key={doc.title} className="alya-card">
            <span className="alya-card-icon">
              <doc.Icon size={18} />
            </span>
            <h3>{doc.title}</h3>
            <p>{doc.body}</p>
            {doc.href ? (
              <div className="alya-cta-row">
                <Link href={doc.href} className="alya-btn alya-btn-outline">
                  Ouvrir
                </Link>
              </div>
            ) : null}
          </article>
        ))}
      </section>

      <section className="alya-panel" style={{ marginTop: "1.5rem" }}>
        <h2 className="alya-section-title">
          <ShieldCheck size={22} />
          Identité <span>produit</span>
        </h2>
        <ul className="alya-list">
          <li>Produit : Alya Hotel System / AlyaTrip booking</li>
          <li>Société : Alya Dev Trip · Constantine</li>
          <li>Fournisseur : Alya Dev Trip Connector</li>
          <li>Paiement voyageur : Stripe Payment SDK → TRANSACTION_ID → book</li>
          <li>Partenaire tech : HotelDZ Tech (hoteldz.tech)</li>
        </ul>
      </section>

      <section style={{ marginTop: "1.5rem" }}>
        <h2 className="alya-section-title">
          <Hotel size={22} />
          Parcours <span>vérifiés</span>
        </h2>
        <div className="alya-grid-2">
          {[
            [Hotel, "Hôtels", "Recherche → tarifs → prebook → paiement Stripe → réservation"],
            [Plane, "Vols", "Recherche → offres → passagers → extras → paiement Stripe"],
            [Users, "Public", "Favoris / comparer · Mes réservations · FAQ · compte"],
            [Building2, "Agence", "Cockpit CRM · agent book · rapports · documents · pricing"],
          ].map(([Icon, title, body]) => {
            const I = Icon as typeof Hotel;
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
          <BookOpen size={22} />
          Sources <span>officielles</span>
        </h2>
        <div className="alya-cta-row">
          <a href="https://alyatrip.com/documentation/" target="_blank" rel="noreferrer" className="alya-btn alya-btn-primary">
            Documentation alyatrip.com
          </a>
          <a
            href="https://alyatrip.com/alyta-trip-documentation-technique-fonctionnelle-2026-plateforme-saas-hoteliere/"
            target="_blank"
            rel="noreferrer"
            className="alya-btn alya-btn-outline"
          >
            Doc technique 2026
          </a>
          <a href="https://docs.alyatrip.com/doc" target="_blank" rel="noreferrer" className="alya-btn alya-btn-outline">
            API docs
          </a>
          <a href="https://hoteldz.tech/" target="_blank" rel="noreferrer" className="alya-btn alya-btn-outline">
            hoteldz.tech
          </a>
        </div>
      </section>
    </AlyaSiteFrame>
  );
}
