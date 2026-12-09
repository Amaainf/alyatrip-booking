import { listVoucherHistory } from "@/lib/liteapi";

export const dynamic = "force-dynamic";

function rec(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

export default async function VoucherHistory() {
  const result = await listVoucherHistory();
  const payload = result.ok ? result.data : null;
  const root = rec(payload);
  const list = Array.isArray(payload) ? payload : Array.isArray(root.data) ? root.data : Array.isArray(root.history) ? root.history : [];

  return (
    <div>
      <h1 className="text-[26px] font-bold text-ink-950">Historique des bons</h1>
      {result.ok ? null : <p className="mt-2 text-[14px] text-ink-700">{JSON.stringify(result.errorBody).slice(0, 240)}</p>}
      <ul className="mt-4 overflow-hidden rounded-xl border border-ink-200 bg-white">
        {list.slice(0, 40).map((item, index) => (
          <li key={index} className="border-b border-ink-50 px-4 py-2 text-[13px] text-ink-700">
            {JSON.stringify(item).slice(0, 220)}
          </li>
        ))}
      </ul>
      {result.ok && list.length === 0 ? <p className="mt-3 text-[14px] text-ink-500">Aucun usage.</p> : null}
    </div>
  );
}
