import Link from "next/link";
import { listOps } from "@/lib/ops/store";

export const dynamic = "force-dynamic";

function one(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function OpsHome({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const filters = {
    agentId: one(query.agentId),
    productType: one(query.productType),
    status: one(query.status),
  };
  let rows: Awaited<ReturnType<typeof listOps>> = [];
  let error = "";
  try {
    rows = await listOps(filters);
  } catch (err) {
    error = err instanceof Error ? err.message.slice(0, 180) : "Base indisponible";
  }

  return (
    <div>
      <h1 className="text-[26px] font-bold text-ink-950">OPS</h1>
      <p className="mt-2 text-[14px] text-ink-500">Prebook, paiement, book. Le secret Stripe n’est pas stocké.</p>
      <form action="/ops" className="mt-4 flex flex-wrap gap-2">
        <input className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="agentId" defaultValue={filters.agentId} placeholder="Agent" />
        <select className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="productType" defaultValue={filters.productType}>
          <option value="">Hôtel et vol</option>
          <option value="HOTEL">Hôtel</option>
          <option value="FLIGHT">Vol</option>
        </select>
        <select className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="status" defaultValue={filters.status}>
          <option value="">Tous les statuts</option>
          <option>PREBOOKED</option>
          <option>PAYMENT_PENDING</option>
          <option>PAID</option>
          <option>BOOKED</option>
          <option>FAILED</option>
        </select>
        <button className="rounded-lg bg-ink-950 px-4 py-2 text-[14px] text-white" type="submit">Filtrer</button>
      </form>
      {error ? <p className="mt-4 text-[14px] text-ink-700">{error}</p> : null}
      <div className="mt-4 overflow-x-auto rounded-xl border border-ink-200 bg-white">
        <table className="w-full text-left text-[13px]">
          <thead className="border-b border-ink-100 text-ink-400">
            <tr>
              <th className="px-3 py-2 font-medium">Dossier</th>
              <th className="px-3 py-2 font-medium">Agent</th>
              <th className="px-3 py-2 font-medium">Produit</th>
              <th className="px-3 py-2 font-medium">Statut</th>
              <th className="px-3 py-2 font-medium">Booking</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-ink-50">
                <td className="px-3 py-2">
                  <Link href={`/ops/${row.id}`} className="font-medium text-ink-950">{row.clientReference || row.prebookId}</Link>
                </td>
                <td className="px-3 py-2">{row.agent.email || row.agentId}</td>
                <td className="px-3 py-2">{row.productType}</td>
                <td className="px-3 py-2">{row.status}</td>
                <td className="px-3 py-2">{row.bookingId || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
