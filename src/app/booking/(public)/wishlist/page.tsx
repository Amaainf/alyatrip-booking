import type { Metadata } from "next";
import Link from "next/link";
import { Heart, Hotel, MapPinned, MoonStar } from "lucide-react";
import { AlyaSiteFrame } from "@/components/booking/AlyaSiteFrame";

export const metadata: Metadata = {
  title: "Wishlist · AlyaTrip",
  description: "Function Wishlist — favoris hôtels et voyages AlyaTrip.",
};

export default function WishlistPage() {
  return (
    <AlyaSiteFrame
      kicker="Function · Wishlist"
      title="Wishlist AlyaTrip"
      lede="Enregistrez vos hôtels et offres préférés pour comparer plus tard — stockage local navigateur, sans compte obligatoire."
      plainHero
    >
      <section className="alya-panel">
        <h2 className="alya-section-title">
          <Heart size={22} />
          Comment <span>ça marche</span>
        </h2>
        <ul className="alya-list">
          <li>Ajoutez un hôtel ou une offre depuis les résultats / fiches.</li>
          <li>La liste reste sur cet appareil (localStorage).</li>
          <li>Comparez prix, dates et conditions avant de réserver.</li>
          <li>La wishlist ne bloque pas de tarif et n’est pas une réservation.</li>
        </ul>
        <div className="alya-cta-row">
          <Link href="/booking/hotels" className="alya-btn alya-btn-primary">
            <Hotel size={16} />
            Parcourir les hôtels
          </Link>
          <Link href="/booking/packages" className="alya-btn alya-btn-outline">
            <MapPinned size={16} />
            Voyages organisés
          </Link>
          <Link href="/booking/omra" className="alya-btn alya-btn-outline">
            <MoonStar size={16} />
            Omra
          </Link>
        </div>
      </section>

      <section className="alya-grid-2" style={{ marginTop: "1rem" }}>
        <article className="alya-card">
          <span className="alya-card-icon">
            <Hotel size={18} />
          </span>
          <h3>Favoris hôtels</h3>
          <p>Gardez Sofitel, Legacy, AZ Kouba et d’autres pour un retour rapide.</p>
        </article>
        <article className="alya-card">
          <span className="alya-card-icon">
            <MapPinned size={18} />
          </span>
          <h3>Favoris voyages</h3>
          <p>Packages et Omra : comparez départs, sièges et prix DZD all-in.</p>
        </article>
      </section>
    </AlyaSiteFrame>
  );
}
