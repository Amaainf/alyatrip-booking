import Link from "next/link";
import { notFound } from "next/navigation";
import { getOps } from "@/lib/ops/store";

export const dynamic = "force-dynamic";

export default async function OpsDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const row = await getOps(id).catch(() => null);
  if (!row) notFound();
  const lines = [
    ["Agent", row.agent.email || row.agentId],
    ["Produit", row.productType],
    ["Statut", row.status],
    ["clientReference", row.clientReference || ""],
    ["prebookId", row.prebookId],
    ["transactionId", row.transactionId],
    ["bookingId", row.bookingId || ""],
    ["Bon", row.voucherCode || ""],
  ];

  return (
    <div>
      <Link href="/ops" className="text-[13px] text-ink-500">Dossiers</Link>
      <h1 className="mt-2 text-[26px] font-bold text-ink-950">{row.clientReference || row.id}</h1>
      <p className="mt-3 rounded-lg border border-ink-200 bg-white px-4 py-3 text-[14px] text-ink-700">
        Payer avec le secretKey renvoyé par le prebook, dans le Payment SDK. Ce secret n’est pas stocké.
      </p>
      <dl className="mt-4 rounded-xl border border-ink-200 bg-white">
        {lines.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 border-b border-ink-50 px-4 py-2 text-[14px]">
            <dt className="text-ink-500">{label}</dt>
            <dd className="text-right text-ink-950">{value || "—"}</dd>
          </div>
        ))}
      </dl>
      <h2 className="mt-6 text-[16px] font-semibold text-ink-950">Timeline</h2>
      <ul className="mt-2 overflow-hidden rounded-xl border border-ink-200 bg-white">
        {row.events.map((event) => (
          <li key={event.id} className="border-b border-ink-50 px-4 py-3 text-[13px]">
            <p className="font-medium text-ink-950">{event.step} · HTTP {event.httpStatus}</p>
            <p className="mt-1 break-all text-ink-500">{event.responseJson.slice(0, 280)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
