export interface PolicyLine {
  time: string;
  amount: string;
  type: string;
  timezone: string;
}

/** Supplier penalty lines only. An empty list is unknown, never the booking total. */
export function penaltyText(policies: PolicyLine[]) {
  if (policies.length === 0) return "Pénalité inconnue";
  return policies
    .map((line) => `${line.time} · ${line.amount} · ${line.type} · ${line.timezone || "GMT"}`)
    .join(" · ");
}

export function pageSlice<T>(items: T[], page: number, perPage: number) {
  const size = perPage === 10 || perPage === 50 ? perPage : 20;
  const current = Number.isFinite(page) && page >= 1 ? Math.floor(page) : 1;
  const pages = Math.max(1, Math.ceil(items.length / size) || 1);
  const start = (current - 1) * size;
  const rows = start >= items.length ? [] : items.slice(start, start + size);
  return {
    page: current,
    perPage: size,
    total: items.length,
    pages,
    rows,
    empty: rows.length === 0,
    /** GET /bookings/ has no page parameter. Slicing happens on the server after that call. */
    native: false as const,
  };
}

export function flightLookup(airlinePnr: string, lastName: string) {
  const pnr = airlinePnr.trim();
  const name = lastName.trim();
  if (!pnr && !name) return { ok: true as const, mode: "list" as const };
  if (!pnr || !name) {
    return { ok: false as const, message: "Le PNR compagnie et le nom sont requis ensemble." };
  }
  if (!/^[A-Za-z0-9]{5,8}$/.test(pnr)) {
    return { ok: false as const, message: "PNR compagnie invalide." };
  }
  if (name.length < 2 || name.length > 80) {
    return { ok: false as const, message: "Nom invalide." };
  }
  return { ok: true as const, mode: "lookup" as const, airlinePnr: pnr, lastName: name };
}

export function flightConfirmAccepted(value: unknown) {
  return value === "yes";
}

export function step1WriteAllowed(dryRun: boolean, environment: string) {
  if (!dryRun) return "Écriture réelle interdite. NUITEE_DRY_RUN doit rester actif.";
  if (environment.toUpperCase() !== "SANDBOX") return "STEP 1 n'autorise que le sandbox.";
  return null;
}

export function assertStep1Write(ctx: { dryRun: boolean; environment: string }) {
  const reason = step1WriteAllowed(ctx.dryRun, ctx.environment);
  if (reason) throw new Error(reason);
}

export const SIMULATED_MESSAGE = "Simulation. Aucune écriture n'a été envoyée à Nuitée.";

/** True when the body is the local dry-run stand-in, not a supplier confirmation. */
export function isSimulatedNuiteeBody(value: unknown): boolean {
  const row = rec(value);
  if (row.simulated === true || row.dryRun === true) return true;
  const data = rec(row.data);
  const status = str(data.status) || str(row.status);
  const message = str(data.message) || str(row.message);
  return status === "SIMULATED" && message.includes("DRY_RUN");
}

function rec(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function str(value: unknown) {
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}

export function loyaltyFields(payload: unknown) {
  const row = rec(rec(payload).data ?? payload);
  const fields: { label: string; value: string }[] = [];
  if ("status" in row) fields.push({ label: "Statut", value: str(row.status) || "—" });
  if ("cashbackRate" in row) fields.push({ label: "Taux de cashback", value: str(row.cashbackRate) || "—" });
  return fields;
}

export function pointsFields(payload: unknown) {
  const row = rec(rec(payload).data ?? payload);
  const fields: { label: string; value: string }[] = [];
  for (const [key, value] of Object.entries(row)) {
    if (/point|balance/i.test(key) && str(value)) fields.push({ label: key, value: str(value) });
  }
  return fields;
}

export function supplyFlag(payload: unknown): boolean | null {
  const row = rec(rec(payload).data ?? payload);
  return typeof row.advancedAccessibility === "boolean" ? row.advancedAccessibility : null;
}

export function matchStatus(payload: unknown) {
  const row = rec(rec(payload).data ?? payload);
  const status = str(row.status);
  return {
    status: status || "Statut non renvoyé par le fournisseur",
    reported: Boolean(status),
  };
}

export function passengerNames(payload: unknown) {
  const root = rec(payload);
  const data = root.data ?? payload;
  const blocks = Array.isArray(data) ? data : [data];
  const names: string[] = [];
  for (const block of blocks) {
    const row = rec(block);
    const bookings = Array.isArray(row.bookings) ? row.bookings : [row];
    for (const booking of bookings) {
      const passengers = rec(booking).passengers;
      if (!Array.isArray(passengers)) continue;
      for (const person of passengers) {
        const item = rec(person);
        const name = [str(item.firstName), str(item.lastName)].filter(Boolean).join(" ");
        if (name) names.push(name);
      }
    }
  }
  return names;
}

export function voucherHistoryFor(payload: unknown, id: string) {
  const row = rec(payload);
  const list = Array.isArray(payload)
    ? payload
    : Array.isArray(row.data)
      ? (row.data as unknown[])
      : Array.isArray(row.history)
        ? (row.history as unknown[])
        : Array.isArray(row.vouchers)
          ? (row.vouchers as unknown[])
          : [];
  const matched = list.filter((item) => voucherIds(item).some((value) => value === id));
  return { total: list.length, matched };
}

const VOUCHER_ID_KEYS = new Set(["id", "voucherId", "voucherID", "voucher_id", "voucher_code"]);

function voucherIds(item: unknown) {
  const row = rec(item);
  const nested = rec(row.voucher);
  return [...Object.entries(row), ...Object.entries(nested)]
    .filter(([key]) => VOUCHER_ID_KEYS.has(key))
    .map(([, value]) => str(value))
    .filter(Boolean);
}

/** Email key matches that email only. A name key matches a row with no email. */
export function clientMatches(row: { email: string; guest: string }, key: string) {
  const decoded = key.trim();
  if (!decoded) return false;
  const email = row.email.trim().toLowerCase();
  if (decoded.includes("@")) return email === decoded.toLowerCase();
  if (email) return false;
  return row.guest === decoded;
}

export function maskEmailAddress(value: string) {
  const at = value.indexOf("@");
  if (at <= 0) return value;
  return `${value.slice(0, 1)}***${value.slice(at)}`;
}

export function voucherFields(payload: unknown) {
  const row = rec(rec(payload).data ?? payload);
  const known: [string, string][] = [
    ["id", "Identifiant"],
    ["voucherID", "Identifiant"],
    ["voucher_code", "Code"],
    ["code", "Code"],
    ["status", "Statut"],
    ["discount_value", "Valeur"],
    ["amount", "Montant"],
    ["currency", "Devise"],
    ["created_at", "Création"],
    ["createdAt", "Création"],
    ["validity_end", "Expiration"],
    ["validity_start", "Début"],
    ["minimum_spend", "Minimum"],
    ["description", "Conditions"],
  ];
  const seen = new Set<string>();
  const fields: { label: string; value: string }[] = [];
  for (const [key, label] of known) {
    if (!(key in row) || seen.has(label)) continue;
    const value = str(row[key]);
    if (!value) continue;
    seen.add(label);
    fields.push({ label, value });
  }
  return fields;
}
