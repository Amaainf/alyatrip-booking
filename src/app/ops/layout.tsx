import Link from "next/link";

export default function OpsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-[1100px] px-4 py-8">
      <nav className="mb-6 flex flex-wrap gap-3 text-[14px]">
        <Link href="/ops" className="font-medium text-ink-950">Dossiers</Link>
        <Link href="/ops/vouchers" className="text-ink-700">Bons</Link>
        <Link href="/ops/vouchers/history" className="text-ink-700">Historique bons</Link>
        <Link href="/booking/office" className="text-ink-500">Backoffice</Link>
      </nav>
      {children}
    </div>
  );
}
