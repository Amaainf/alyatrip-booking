const DATE = /^\d{4}-\d{2}-\d{2}$/;

function rec(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function str(value: unknown) {
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}

function listOf(payload: unknown) {
  if (Array.isArray(payload)) return payload;
  const row = rec(payload);
  if (Array.isArray(row.vouchers)) return row.vouchers as unknown[];
  if (Array.isArray(row.data)) return row.data as unknown[];
  const inner = rec(row.data);
  if (Array.isArray(inner.vouchers)) return inner.vouchers as unknown[];
  return [];
}

function first(row: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    if (key in row && str(row[key])) return str(row[key]);
  }
  return "";
}

export interface VoucherListRow {
  id: string;
  code: string;
  status: string;
  value: string;
  currency: string;
  created: string;
  expires: string;
  kind: string;
}

export function voucherRows(payload: unknown): VoucherListRow[] {
  return listOf(payload).map((item) => {
    const row = rec(item);
    const id = first(row, ["id", "voucherID", "voucherId"]);
    const code = first(row, ["voucher_code", "code", "voucherCode"]);
    return {
      id,
      code,
      status: first(row, ["status"]),
      value: first(row, ["discount_value", "discountValue", "amount", "value"]),
      currency: first(row, ["currency"]),
      created: first(row, ["created_at", "createdAt"]),
      expires: first(row, ["validity_end", "expiresAt"]),
      kind: first(row, ["discount_type", "discountType"]),
    };
  }).filter((row) => row.id || row.code);
}

export function filterVouchers(rows: VoucherListRow[], query: string, status: string) {
  const needle = query.trim().toLowerCase();
  const wanted = status.trim().toLowerCase();
  return rows.filter((row) => {
    if (wanted && row.status.toLowerCase() !== wanted) return false;
    if (!needle) return true;
    return `${row.id} ${row.code} ${row.kind} ${row.value} ${row.currency}`.toLowerCase().includes(needle);
  });
}

export function voucherPageQuery(page: number, limit: number) {
  const size = limit === 10 || limit === 50 ? limit : 20;
  const current = Number.isFinite(page) && page >= 1 ? Math.floor(page) : 1;
  return { page: current, limit: size };
}

/** Only the two statuses the status endpoint accepts. */
export function nextVoucherStatus(status: string): "active" | "inactive" | null {
  if (status === "active") return "inactive";
  if (status === "inactive") return "active";
  return null;
}

export interface HistoryLine {
  id: string;
  date: string;
  action: string;
  status: string;
}

export function historyLine(item: unknown): HistoryLine {
  const row = rec(rec(item).data ?? item);
  const nested = rec(row.voucher);
  return {
    id: first(row, ["voucherId", "voucherID", "voucher_id", "id"]) || first(nested, ["id", "voucherID"]),
    date: first(row, ["createdAt", "created_at", "date", "usedAt", "used_at", "updatedAt"]),
    action: first(row, ["action", "event", "type", "operation"]),
    status: first(row, ["status"]) || first(nested, ["status"]),
  };
}

function amount(value: number, label: string) {
  if (!Number.isFinite(value)) return `${label} invalide.`;
  if (value < 0) return `${label} ne peut pas être négatif.`;
  return null;
}

export function voucherCreateCheck(input: {
  voucher_code: string;
  discount_type: string;
  discount_value: number;
  minimum_spend: number;
  maximum_discount_amount: number;
  usages_limit: number;
  currency: string;
  validity_start: string;
  validity_end: string;
  description?: string;
}) {
  const voucher_code = input.voucher_code.trim();
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/.test(voucher_code)) {
    return { ok: false as const, message: "Code invalide." };
  }
  const discount_type = input.discount_type.trim();
  if (!discount_type || discount_type.length > 40) return { ok: false as const, message: "Type de remise invalide." };
  for (const [value, label] of [
    [input.discount_value, "Valeur"],
    [input.minimum_spend, "Minimum"],
    [input.maximum_discount_amount, "Plafond"],
  ] as const) {
    const reason = amount(value, label);
    if (reason) return { ok: false as const, message: reason };
  }
  if (!Number.isInteger(input.usages_limit) || input.usages_limit < 0) {
    return { ok: false as const, message: "Limite d'usage invalide." };
  }
  const currency = input.currency.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) return { ok: false as const, message: "Devise requise, sur trois lettres." };
  const validity_start = input.validity_start.trim();
  const validity_end = input.validity_end.trim();
  if (!DATE.test(validity_start) || !DATE.test(validity_end) || validity_end < validity_start) {
    return { ok: false as const, message: "Dates de validité incohérentes." };
  }
  const description = input.description?.trim();
  return {
    ok: true as const,
    value: {
      voucher_code,
      discount_type,
      discount_value: input.discount_value,
      minimum_spend: input.minimum_spend,
      maximum_discount_amount: input.maximum_discount_amount,
      usages_limit: input.usages_limit,
      currency,
      validity_start,
      validity_end,
      status: "inactive" as const,
      ...(description ? { description: description.slice(0, 500) } : {}),
    },
  };
}
