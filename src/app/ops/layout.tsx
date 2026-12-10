import Link from "next/link";
import { EnvironmentBanner } from "@/components/EnvironmentBanner";
import { requirePageUser } from "@/lib/auth/guard";

export default async function OpsLayout({ children }: { children: React.ReactNode }) {
  await requirePageUser();
  return (
    <div className="mx-auto max-w-[1100px] px-4 py-8">
      <EnvironmentBanner />
      <nav className="mb-6 flex flex-wrap gap-3 text-[14px]">
        <Link href="/ops" className="font-medium text-ink-950">Dossiers</Link>
        <Link href="/booking/office/vouchers" className="text-ink-700">Bons</Link>
        <Link href="/booking/office/vouchers/history" className="text-ink-700">Historique bons</Link>
        <Link href="/ops/audit" className="text-ink-700">Audit</Link>
        <Link href="/booking/office" className="text-ink-500">Backoffice</Link>
        <form action="/api/auth/logout" method="post">
          <button type="submit" className="text-ink-500">Déconnexion</button>
        </form>
      </nav>
      {children}
    </div>
  );
}
