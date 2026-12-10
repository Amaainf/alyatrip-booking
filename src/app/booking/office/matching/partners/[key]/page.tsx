import Link from "next/link";
import { notFound } from "next/navigation";
import { MatchNav } from "@/components/booking/office/MatchNav";
import { findPartner, partnerRows } from "@/lib/booking/matching";
import { loadPartners } from "@/lib/booking/office-tools";

export const dynamic = "force-dynamic";

export default async function PartnerDetail({ params }: { params: Promise<{ key: string }> }) {
  const key = decodeURIComponent((await params).key).trim();
  if (!key || key.length > 120) notFound();
  const loaded = await loadPartners();
  if (!loaded.ok) {
    return (
      <div>
        <MatchNav current="/booking/office/matching" />
        <p className="mt-4 text-[14px] text-rose-700">{loaded.error}</p>
      </div>
    );
  }
  const partner = findPartner(partnerRows(loaded.data), key);
  if (!partner) notFound();

  return (
    <div>
      <Link href="/booking/office/matching" className="text-[13px] text-ink-500">Partenaires</Link>
      <h1 className="mt-2 text-[26px] font-bold text-ink-950">{partner.name || partner.key}</h1>
      <MatchNav current="/booking/office/matching" />
      <p className="mt-3 text-[13px] text-ink-500">Détail extrait de GET /hotels/match/partners. Il n&apos;existe pas d&apos;endpoint de fiche séparée.</p>
      {partner.fields.length === 0 ? (
        <p className="mt-3 text-[14px] text-ink-500">Aucun champ renvoyé pour ce partenaire.</p>
      ) : (
        <dl className="mt-4 rounded-xl border border-ink-200 bg-white">
          {partner.fields.map((field) => (
            <div key={field.label} className="flex justify-between gap-4 border-b border-ink-50 px-4 py-2 text-[14px]">
              <dt className="text-ink-500">{field.label}</dt>
              <dd>{field.value}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className="mt-4 text-[14px] text-ink-700">
        Les correspondances de chambres se consultent par identifiant d&apos;hôtel, pas par partenaire.
      </p>
      <Link href="/booking/office/matching/matches" className="mt-2 inline-block text-[14px] font-medium text-ink-950">Voir les correspondances</Link>
    </div>
  );
}
