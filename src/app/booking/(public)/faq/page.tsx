import type { Metadata } from "next";
import { CircleHelp, CreditCard, Heart, Plane, ShieldQuestion } from "lucide-react";
import { AlyaSiteFrame } from "@/components/booking/AlyaSiteFrame";

export const metadata: Metadata = {
  title: "FAQ · AlyaTrip",
  description: "Questions fréquentes AlyaTrip — hôtels, vols, paiement, wishlist.",
};

const FAQS = [
  {
    Icon: CreditCard,
    q: "Le paiement Stripe confirme-t-il déjà la réservation ?",
    a: "Le widget verrouille le tarif (prebook). La réservation fournisseur est créée après un paiement réussi via Alya Dev Trip Connector / Stripe.",
  },
  {
    Icon: Plane,
    q: "Pourquoi la recherche vols affiche « Session expirée » ?",
    a: "La page a trop longtemps attendu. Rechargez /booking/flights puis relancez la recherche.",
  },
  {
    Icon: ShieldQuestion,
    q: "WooCommerce encaisse-t-il les réservations ?",
    a: "Non sur cette plateforme Next.js. Le moteur est Stripe Payment SDK / TRANSACTION_ID via Alya Dev Trip Connector.",
  },
  {
    Icon: Heart,
    q: "Comment fonctionne la Wishlist ?",
    a: "Les favoris sont enregistrés localement dans le navigateur. Ils ne créent pas de réservation et ne bloquent pas de tarif.",
  },
  {
    Icon: CreditCard,
    q: "Quels moyens de paiement sont supportés ?",
    a: "Hôtels et vols AlyaTrip : carte via Stripe. Voyages organisés / Omra : virement, BaridiMob, CIB ou paiement en agence.",
  },
  {
    Icon: CircleHelp,
    q: "Où est le siège Alya Trip ?",
    a: "UV 20 Cité 400 Logts Local 11, 25000 Constantine, Algérie. Tél. 0550 10 88 56 · contact@alyatrip.com",
  },
  {
    Icon: ShieldQuestion,
    q: "HotelDZ Tech est-il le même produit ?",
    a: "HotelDZ Tech (hoteldz.tech) est le partenaire technologique pour les plateformes hôtelières DZ. AlyaTrip est la plateforme voyageurs / agences.",
  },
];

export default function FaqPage() {
  return (
    <AlyaSiteFrame
      kicker="Support · FAQ"
      title="FAQ AlyaTrip"
      lede="Réponses tirées du produit réel — hôtels, vols, paiements, partenaires."
      plainHero
    >
      <div className="alya-faq">
        {FAQS.map((item) => (
          <details key={item.q}>
            <summary>
              <item.Icon size={16} />
              {item.q}
            </summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>
    </AlyaSiteFrame>
  );
}
