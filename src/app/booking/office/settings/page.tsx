import Link from "next/link";
import { isNuiteeDryRun } from "@/lib/nuitee/client";
import { getNuiteeEnvironment } from "@/lib/nuitee/environment";

export const dynamic = "force-dynamic";

function presence(name: string) {
  const value = process.env[name];
  if (value == null) return "absente";
  return value.trim() ? "configurée" : "vide";
}

export default function SettingsPage() {
  const env = getNuiteeEnvironment();
  const rows: [string, string][] = [
    ["Environnement déclaré", env.name],
    ["Environnement d'écriture", env.writesAllowed ? "reconnu" : "bloqué"],
    ["Simulation NUITEE_DRY_RUN", isNuiteeDryRun() ? "active" : "inactive"],
    ["Clé sandbox", presence("LITEAPI_API_KEY")],
    ["Clé production", presence("LITEAPI_PROD_API_KEY")],
    ["Secret de session", presence("AUTH_SECRET")],
    ["Stripe sandbox, clé publique", presence("NEXT_PUBLIC_LITEAPI_STRIPE_PUBLISHABLE_KEY")],
    ["Stripe live, clé publique", presence("NEXT_PUBLIC_LITEAPI_STRIPE_PUBLISHABLE_KEY_LIVE")],
    ["Raison sociale", presence("AGENCY_LEGAL_NAME")],
    ["Adresse émetteur", presence("AGENCY_ADDRESS")],
    ["Identifiant fiscal", presence("AGENCY_TAX_ID")],
    ["Langue du bureau", "français"],
    ["Devise d'affichage", "aucune devise unique : chaque montant garde la sienne"],
    ["Moteur Prisma", "PostgreSQL"],
    ["MariaDB Hostinger", "non branchée — aucune migration dans cette étape"],
  ];

  return (
    <div>
      <h1 className="text-[26px] font-bold">Réglages</h1>
      <p className="mt-2 max-w-3xl text-[14px] text-ink-500">{env.reason}</p>
      <p className="mt-2 text-[13px] text-ink-500">Une valeur absente n&apos;est pas une intégration désactivée. Les secrets ne sont pas affichés.</p>
      <dl className="mt-4 overflow-hidden rounded-xl border border-ink-200 bg-white">
        {rows.map(([label, value]) => (
          <div key={label} className="flex flex-wrap justify-between gap-3 border-b border-ink-50 px-4 py-2 text-[14px]">
            <dt className="text-ink-500">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-[14px]">
        <Link href="/booking/office/map/supply" className="font-medium">Réglages d&apos;offre fournisseur</Link>
      </p>
    </div>
  );
}
