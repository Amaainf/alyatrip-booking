import { loadVouchers } from "@/lib/booking/office";

export const dynamic = "force-dynamic";

export default async function OfficeVouchers() {
  const vouchers = await loadVouchers();
  return (
    <div>
      <h1 className="text-[26px] font-bold text-ink-950">Bons</h1>
      <p className="mt-2 text-[14px] text-ink-500">
        {vouchers.length === 0 ? "Aucun bon sur ce compte." : `${vouchers.length} bons`}
      </p>
      {vouchers.length > 0 ? (
        <div className="mt-4 overflow-x-auto rounded-xl border border-ink-200 bg-white">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-ink-100 text-ink-400">
              <tr>
                <th className="px-3 py-2 font-medium">Code</th>
                <th className="px-3 py-2 font-medium">Statut</th>
                <th className="px-3 py-2 font-medium">Montant</th>
              </tr>
            </thead>
            <tbody>
              {vouchers.map((voucher) => (
                <tr key={voucher.id || voucher.code} className="border-b border-ink-50">
                  <td className="px-3 py-2">{voucher.code || voucher.id}</td>
                  <td className="px-3 py-2">{voucher.status || "—"}</td>
                  <td className="px-3 py-2">{voucher.amount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}