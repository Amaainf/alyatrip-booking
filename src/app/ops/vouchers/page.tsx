import { revalidatePath } from "next/cache";
import { createVoucher, listVouchers, setVoucherStatus } from "@/lib/liteapi";

export const dynamic = "force-dynamic";

function rec(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function rowsOf(payload: unknown) {
  const row = rec(payload);
  const list = Array.isArray(payload) ? payload : row.vouchers ?? row.data;
  return Array.isArray(list) ? list : [];
}

function str(value: unknown) {
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}

export default async function OpsVouchers() {
  const result = await listVouchers();
  const rows = result.ok ? rowsOf(result.data) : [];

  async function create(form: FormData) {
    "use server";
    await createVoucher({
      voucher_code: String(form.get("voucher_code") ?? ""),
      discount_type: String(form.get("discount_type") ?? "percentage"),
      discount_value: Number(form.get("discount_value") ?? 0),
      minimum_spend: Number(form.get("minimum_spend") ?? 0),
      maximum_discount_amount: Number(form.get("maximum_discount_amount") ?? 0),
      usages_limit: Number(form.get("usages_limit") ?? 1),
      currency: String(form.get("currency") ?? "EUR"),
      validity_start: String(form.get("validity_start") ?? ""),
      validity_end: String(form.get("validity_end") ?? ""),
      status: "inactive",
    });
    revalidatePath("/ops/vouchers");
  }

  async function activate(form: FormData) {
    "use server";
    const id = String(form.get("id") ?? "");
    const status = form.get("status") === "active" ? "active" : "inactive";
    if (id) await setVoucherStatus(id, status);
    revalidatePath("/ops/vouchers");
  }

  const field = "rounded-lg border border-ink-200 bg-white px-3 py-2 text-[14px]";

  return (
    <div>
      <h1 className="text-[26px] font-bold text-ink-950">Bons</h1>
      {result.ok ? null : <p className="mt-2 text-[14px] text-ink-700">{JSON.stringify(result.errorBody).slice(0, 240)}</p>}
      <form action={create} className="mt-4 grid gap-2 sm:grid-cols-2">
        <input className={field} name="voucher_code" placeholder="Code" required />
        <input className={field} name="discount_type" defaultValue="percentage" />
        <input className={field} name="discount_value" type="number" placeholder="Valeur" required />
        <input className={field} name="minimum_spend" type="number" placeholder="Minimum" required />
        <input className={field} name="maximum_discount_amount" type="number" placeholder="Plafond" required />
        <input className={field} name="usages_limit" type="number" defaultValue={1} required />
        <input className={field} name="currency" defaultValue="EUR" />
        <input className={field} name="validity_start" type="date" required />
        <input className={field} name="validity_end" type="date" required />
        <button className="rounded-lg bg-ink-950 px-4 py-2 text-[14px] text-white" type="submit">Créer inactif</button>
      </form>
      <div className="mt-4 overflow-x-auto rounded-xl border border-ink-200 bg-white">
        <table className="w-full text-left text-[13px]">
          <thead className="border-b border-ink-100 text-ink-400">
            <tr>
              <th className="px-3 py-2 font-medium">Code</th>
              <th className="px-3 py-2 font-medium">Statut</th>
              <th className="px-3 py-2 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((item) => {
              const row = rec(item);
              const id = str(row.id) || str(row.voucherID);
              const status = str(row.status);
              return (
                <tr key={id || str(row.voucher_code)} className="border-b border-ink-50">
                  <td className="px-3 py-2">{str(row.voucher_code) || str(row.code) || id}</td>
                  <td className="px-3 py-2">{status || "—"}</td>
                  <td className="px-3 py-2">
                    {id ? (
                      <form action={activate}>
                        <input type="hidden" name="id" value={id} />
                        <input type="hidden" name="status" value={status === "active" ? "inactive" : "active"} />
                        <button className="text-[13px] font-medium text-ink-950" type="submit">
                          {status === "active" ? "Désactiver" : "Activer"}
                        </button>
                      </form>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
