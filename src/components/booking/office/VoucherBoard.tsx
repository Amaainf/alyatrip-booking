import Link from "next/link";
import { StatusText } from "@/components/booking/office/OfficeTable";
import { VoucherCreateForm, VoucherStatusButton } from "@/app/ops/vouchers/voucher-actions";
import { hasPermission } from "@/lib/actions/permissions";
import { getOfficeUser } from "@/lib/auth/guard";
import { explainOfficeError } from "@/lib/booking/office-errors";
import { filterVouchers, voucherPageQuery, voucherRows } from "@/lib/booking/vouchers";
import { listVouchers } from "@/lib/liteapi";
import { isNuiteeDryRun } from "@/lib/nuitee/client";
import { getNuiteeEnvironment } from "@/lib/nuitee/environment";

function one(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function errorText(body: unknown) {
  if (body && typeof body === "object" && "message" in body) {
    const message = (body as { message?: unknown }).message;
    if (typeof message === "string" && message) return message;
  }
  return explainOfficeError("Le fournisseur n'a pas renvoyé la liste.");
}

export async function VoucherBoard({
  basePath,
  query,
}: {
  basePath: string;
  query: Record<string, string | string[] | undefined>;
}) {
  const q = one(query.q).trim();
  const status = one(query.status).trim();
  const requested = voucherPageQuery(Number(one(query.page)) || 1, Number(one(query.limit)) || 20);
  const [result, user] = await Promise.all([listVouchers(requested.page, requested.limit), getOfficeUser()]);
  const source = result.ok ? voucherRows(result.data) : [];
  const rows = filterVouchers(source, q, status);
  const canWrite = user ? hasPermission(user.role, "voucher.write") : false;
  const environment = getNuiteeEnvironment();
  const writesOpen = environment.name === "SANDBOX" && isNuiteeDryRun();
  const href = (page: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    params.set("limit", String(requested.limit));
    params.set("page", String(page));
    return `${basePath}?${params.toString()}`;
  };

  return (
    <div>
      <p className="mt-2 text-[14px] text-ink-500">
        GET /vouchers?page={requested.page}&amp;limit={requested.limit}. Le filtre s&apos;applique à cette page. L&apos;API ne renvoie pas le total.
      </p>
      {!result.ok ? <p className="mt-3 text-[14px] text-rose-700">{explainOfficeError(errorText(result.errorBody))}</p> : null}
      <form action={basePath} className="mt-4 flex flex-wrap gap-2">
        <input className="min-w-[160px] rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="q" defaultValue={q} placeholder="Code ou id" aria-label="Recherche" />
        <input className="w-32 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="status" defaultValue={status} placeholder="Statut" aria-label="Statut" />
        <select className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]" name="limit" defaultValue={String(requested.limit)}>
          <option value="10">10</option>
          <option value="20">20</option>
          <option value="50">50</option>
        </select>
        <input type="hidden" name="page" value="1" />
        <button className="rounded-lg bg-ink-950 px-4 py-2 text-[14px] font-medium text-white" type="submit">Filtrer</button>
      </form>
      {canWrite ? (
        <VoucherCreateForm production={environment.name === "PRODUCTION"} writesOpen={writesOpen} />
      ) : (
        <p className="mt-4 text-[14px] text-ink-500">La création et le changement de statut sont réservés à un administrateur.</p>
      )}
      <div className="mt-4 overflow-x-auto rounded-xl border border-ink-200 bg-white">
        <table className="w-full text-left text-[13px]">
          <thead className="border-b border-ink-100 text-ink-400">
            <tr>
              <th className="px-3 py-2 font-medium">Code</th>
              <th className="px-3 py-2 font-medium">Statut</th>
              <th className="px-3 py-2 font-medium">Valeur</th>
              <th className="px-3 py-2 font-medium">Devise</th>
              <th className="px-3 py-2 font-medium">Création</th>
              <th className="px-3 py-2 font-medium">Expiration</th>
              <th className="px-3 py-2 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id || row.code} className="border-b border-ink-50">
                <td className="px-3 py-2">
                  {row.id ? <Link href={`/booking/office/vouchers/${encodeURIComponent(row.id)}`}>{row.code || row.id}</Link> : row.code}
                </td>
                <td className="px-3 py-2"><StatusText value={row.status || "Non disponible"} /></td>
                <td className="px-3 py-2">{row.value || "—"}</td>
                <td className="px-3 py-2">{row.currency || "—"}</td>
                <td className="px-3 py-2">{row.created || "—"}</td>
                <td className="px-3 py-2">{row.expires || "—"}</td>
                <td className="px-3 py-2">
                  {canWrite && row.id ? (
                    <VoucherStatusButton id={row.id} code={row.code || row.id} status={row.status} production={environment.name === "PRODUCTION"} />
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {result.ok && rows.length === 0 ? <p className="mt-3 text-[14px] text-ink-500">Aucun bon sur cette page.</p> : null}
      <div className="mt-3 flex gap-3 text-[14px]">
        {requested.page > 1 ? <Link href={href(requested.page - 1)}>Précédent</Link> : <span className="text-ink-400">Précédent</span>}
        {source.length === requested.limit ? <Link href={href(requested.page + 1)}>Suivant</Link> : <span className="text-ink-400">Suivant</span>}
      </div>
    </div>
  );
}
