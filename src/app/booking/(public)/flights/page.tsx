import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Plane } from "lucide-react";
import FlightsDirectory from "@/components/booking/FlightsDirectory";

export const metadata: Metadata = {
  title: "Vols — tarifs live et confirmation immédiate",
  description:
    "Recherchez des vols GDS, NDC et low-cost avec tarifs live et e-billet immédiat.",
};

export default function FlightsPage() {
  return (
    <div className="bk-section">
      <div className="max-w-3xl">
        <p className="bk-eyebrow">Vols</p>
        <h1 className="bk-heading mt-3">Voyagez avec AlyaTrip</h1>
        <p className="bk-lede">
          Alya Dev Trip Connector agrège l’inventaire vols GDS, NDC et low-cost
          en une seule recherche — confirmation et e-billets immédiats.
        </p>
      </div>

      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[
          {
            title: "Chaque segment, chaque compagnie",
            body: "Une recherche compare des centaines de transporteurs sur tout l’itinéraire.",
          },
          {
            title: "Tarifs live",
            body: "Prix issus des compagnies, bagages et options sièges inclus.",
          },
          {
            title: "Confirmation immédiate",
            body: "PNR et e-billet dès que le paiement est validé.",
          },
          {
            title: "Siège et bagages",
            body: "Choisissez sièges et bagages avant de payer.",
          },
          {
            title: "Dates flexibles",
            body: "La matrice montre les jours les moins chers du mois.",
          },
          {
            title: "Un seul paiement",
            body: "Ajoutez un hôtel à votre vol et confirmez le tout ensemble.",
          },
        ].map((item) => (
          <div key={item.title} className="alya-lift rounded-xl border border-ink-200 bg-white p-5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-ink-950 text-gold-400">
              <Plane className="h-4 w-4" />
            </div>
            <h3 className="mt-3 text-[15px] font-semibold text-ink-900">{item.title}</h3>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-500">{item.body}</p>
          </div>
        ))}
      </div>

      <div className="mt-12">
        <FlightsDirectory />
      </div>

      <div className="mt-10">
        <Link
          href="/booking"
          className="inline-flex items-center gap-2 text-[14px] font-semibold text-gold-600"
        >
          Lancer une recherche
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
