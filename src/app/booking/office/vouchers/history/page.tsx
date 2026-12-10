import Link from "next/link";
import { explainOfficeError } from "@/lib/booking/office-errors";
import { historyLine } from "@/lib/booking/vouchers";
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
  const message = result.ok
    ? ""
    : explainOfficeError(
        rec(result.errorBody).message && typeof rec(result.errorBody).message === "string"
          ? String(rec(result.errorBody).message)
          : "L'historique n'a pas pu être chargé.",
      );

  return (
    <div>
      <Link href="/booking/office/vouchers" className="text-[13px] text-ink-500">Bons</Link>
      <h1 className="mt-2 text-[26px] font-bold text-ink-950">Historique des bons</h1>
      <p className="mt-2 text-[14px] text-ink-500">GET /vouchers/history. L&apos;API ne filtre pas par bon.</p>
      {message ? <p className="mt-2 text-[14px] text-rose-700">{message}</p> : null}
      <ul className="mt-4 overflow-hidden rounded-xl border border-ink-200 bg-white">
        {list.slice(0, 40).map((item, index) => {
          const line = historyLine(item);
          return (
            <li key={index} className="border-b border-ink-50 px-4 py-2 text-[13px] text-ink-700">
              {line.id ? <Link href={`/booking/office/vouchers/${encodeURIComponent(line.id)}`}>{line.id}</Link> : "Identifiant absent"}
              {" · "}
              {line.date || "Date non renvoyée"} · {line.action || "Action non renvoyée"} · {line.status || "Statut non renvoyé"}
            </li>
          );
        })}
      </ul>
      {result.ok && list.length === 0 ? <p className="mt-3 text-[14px] text-ink-500">Aucun usage.</p> : null}
    </div>
  );
}
