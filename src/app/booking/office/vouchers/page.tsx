import Link from "next/link";
import { VoucherBoard } from "@/components/booking/office/VoucherBoard";

export const dynamic = "force-dynamic";

export default async function OfficeVouchers({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  return (
    <div>
      <h1 className="text-[26px] font-bold text-ink-950">Bons</h1>
      <p className="mt-2 text-[14px]">
        <Link href="/booking/office/vouchers/history">Historique</Link>
      </p>
      <p className="mt-2 text-[13px] text-ink-500">Module unique. L&apos;ancien écran OPS redirige ici. Une simulation n&apos;est pas un bon créé chez le fournisseur.</p>
      <VoucherBoard basePath="/booking/office/vouchers" query={query} />
    </div>
  );
}
