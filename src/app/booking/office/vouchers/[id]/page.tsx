import Link from "next/link";
import { IssueDocument } from "@/components/booking/office/IssueDocument";
import { voucherFields, voucherHistoryFor } from "@/lib/booking/step1";
import { explainOfficeError } from "@/lib/booking/office-errors";
import { historyLine } from "@/lib/booking/vouchers";
import { getVoucher, listVoucherHistory } from "@/lib/liteapi";

export const dynamic = "force-dynamic";

function supplierMessage(body: unknown) {
  if (body && typeof body === "object" && "message" in body && typeof (body as { message?: unknown }).message === "string") {
    return explainOfficeError((body as { message: string }).message);
  }
  return "Ce bon n'a pas pu être chargé.";
}

export default async function VoucherDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [voucher, history] = await Promise.all([getVoucher(id), listVoucherHistory()]);
  const fields = voucher.ok ? voucherFields(voucher.data) : [];
  const past = history.ok ? voucherHistoryFor(history.data, id) : null;

  return (
    <div>
      <Link href="/booking/office/vouchers" className="text-[13px] text-ink-500">Bons</Link>
      <h1 className="mt-2 text-[26px] font-bold text-ink-950">Bon</h1>
      {!voucher.ok ? (
        <p className="mt-3 text-[14px] text-rose-700">{supplierMessage(voucher.errorBody)}</p>
      ) : fields.length === 0 ? (
        <p className="mt-3 text-[14px] text-ink-500">Aucun champ connu n&apos;est renvoyé pour ce bon.</p>
      ) : (
        <dl className="mt-4 rounded-xl border border-ink-200 bg-white">
          {fields.map((field) => (
            <div key={field.label} className="flex justify-between gap-4 border-b border-ink-50 px-4 py-2 text-[14px]">
              <dt className="text-ink-500">{field.label}</dt>
              <dd className="text-right text-ink-950">{field.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {voucher.ok ? <IssueDocument bookingId={id} product="voucher" /> : null}
      <h2 className="mt-6 text-[16px] font-semibold text-ink-950">Historique</h2>
      {!history.ok ? (
        <p className="mt-2 text-[14px] text-ink-700">L&apos;historique n&apos;a pas pu être chargé.</p>
      ) : past && past.matched.length > 0 ? (
        <ul className="mt-2 overflow-hidden rounded-xl border border-ink-200 bg-white">
          {past.matched.slice(0, 20).map((item, index) => {
            const line = historyLine(item);
            return (
              <li key={index} className="border-b border-ink-50 px-4 py-2 text-[13px] text-ink-700">
                {line.date || "Date non renvoyée"} · {line.action || "Action non renvoyée"} · {line.status || "Statut non renvoyé"}
                {line.id ? ` · ${line.id}` : ""}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-2 text-[14px] text-ink-500">
          {past && past.total > 0
            ? "L'historique renvoyé ne contient pas cet identifiant."
            : "Aucun historique renvoyé."}
        </p>
      )}
      <p className="mt-4 text-[12px] text-ink-500">
        <Link href={`/ops/audit?targetType=VOUCHER&targetId=${encodeURIComponent(id)}`}>Journal d&apos;audit</Link>
      </p>
    </div>
  );
}
