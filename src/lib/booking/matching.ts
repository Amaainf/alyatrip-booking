import { pageSlice } from "@/lib/booking/step1";

function rec(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function str(value: unknown) {
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}

function unwrap(payload: unknown) {
  const row = rec(payload);
  return rec(row.data ?? payload);
}

export function listOf(payload: unknown, keys: string[]) {
  if (Array.isArray(payload)) return payload;
  const row = rec(payload);
  for (const key of keys) {
    if (Array.isArray(row[key])) return row[key] as unknown[];
  }
  const data = row.data;
  if (Array.isArray(data)) return data;
  const inner = rec(data);
  for (const key of keys) {
    if (Array.isArray(inner[key])) return inner[key] as unknown[];
  }
  return [];
}

export interface Field {
  label: string;
  value: string;
}

export interface PartnerRow {
  key: string;
  name: string;
  mappings: string;
  status: string;
  fields: Field[];
}

const PARTNER_FIELDS = ["partner", "name", "id", "partnerId", "mappings", "status", "country", "code"];

export function partnerRows(payload: unknown): PartnerRow[] {
  return listOf(payload, ["partners", "data"]).map((item) => {
    const row = rec(item);
    const name = str(row.partner) || str(row.name) || str(row.id) || str(row.partnerId);
    const fields = PARTNER_FIELDS.filter((key) => key in row && str(row[key])).map((key) => ({
      label: key,
      value: str(row[key]),
    }));
    return {
      key: str(row.id) || str(row.partnerId) || name,
      name,
      mappings: str(row.mappings),
      status: str(row.status),
      fields,
    };
  }).filter((row) => row.key);
}

export function filterPartners(rows: PartnerRow[], query: string, status: string) {
  const needle = query.trim().toLowerCase();
  const wanted = status.trim().toLowerCase();
  return rows.filter((row) => {
    const text = `${row.name} ${row.key} ${row.mappings} ${row.status}`.toLowerCase();
    if (needle && !text.includes(needle)) return false;
    if (wanted && row.status.toLowerCase() !== wanted) return false;
    return true;
  });
}

export function findPartner(rows: PartnerRow[], key: string) {
  const decoded = key.trim();
  return rows.find((row) => row.key === decoded || row.name === decoded) ?? null;
}

export function partnerPage(rows: PartnerRow[], page: number, perPage: number) {
  return pageSlice(rows, page, perPage);
}

const BAND_KEYS = ["confidence", "matchType", "quality", "band", "level", "matchQuality"];

export interface MatchView {
  key: string;
  score: string;
  band: string;
  fields: Field[];
  diffs: Field[];
}

export function matchViews(payload: unknown): MatchView[] {
  return listOf(payload, ["matches", "mappings", "rooms", "data"]).map((item, index) => {
    const row = rec(item);
    const score = scoreOf(row);
    const band = bandOf(row);
    const fields = scalarFields(row).slice(0, 12);
    return {
      key: str(row.id) || str(row.roomId) || str(row.referenceRoomId) || String(index),
      score,
      band,
      fields,
      diffs: differences(row),
    };
  });
}

function scoreOf(row: Record<string, unknown>) {
  for (const key of ["score", "confidenceScore", "matchScore"]) {
    if (key in row && str(row[key])) return str(row[key]);
  }
  return "";
}

function bandOf(row: Record<string, unknown>) {
  for (const key of BAND_KEYS) {
    if (key in row && str(row[key])) return str(row[key]);
  }
  return "";
}

function scalarFields(row: Record<string, unknown>): Field[] {
  return Object.entries(row)
    .filter(([, value]) => str(value) !== "")
    .map(([key, value]) => ({ label: key, value: str(value) }));
}

const SIDE_PAIRS: [string, string][] = [
  ["reference", "supplier"],
  ["nuitee", "partner"],
  ["source", "target"],
  ["left", "right"],
  ["hotel", "mappedHotel"],
];

const NAME_PAIRS: [string, string][] = [
  ["referenceName", "supplierName"],
  ["hotelName", "partnerName"],
  ["name", "mappedName"],
];

export function differences(row: Record<string, unknown>): Field[] {
  const found: Field[] = [];
  for (const [leftKey, rightKey] of NAME_PAIRS) {
    const left = str(row[leftKey]);
    const right = str(row[rightKey]);
    if (left && right && left !== right) found.push({ label: `${leftKey} / ${rightKey}`, value: `${left} ≠ ${right}` });
  }
  for (const [leftKey, rightKey] of SIDE_PAIRS) {
    const left = rec(row[leftKey]);
    const right = rec(row[rightKey]);
    if (!Object.keys(left).length || !Object.keys(right).length) continue;
    for (const key of Object.keys(left)) {
      const a = str(left[key]);
      const b = str(right[key]);
      if (a && b && a !== b) found.push({ label: key, value: `${a} ≠ ${b}` });
    }
  }
  return found;
}

export function filterMatches(rows: MatchView[], query: string) {
  const needle = query.trim().toLowerCase();
  if (!needle) return rows;
  return rows.filter((row) =>
    [row.key, row.score, row.band, ...row.fields.map((field) => `${field.label} ${field.value}`)]
      .join(" ")
      .toLowerCase()
      .includes(needle),
  );
}

export interface ScoringView {
  weights: Field[];
  softened: string[] | null;
  autoThreshold: string;
  missing: string[];
}

export function scoringView(payload: unknown): ScoringView {
  const row = unwrap(payload);
  const weights = rec(row.weights);
  const weightFields = Object.entries(weights)
    .filter(([, value]) => str(value) !== "")
    .map(([key, value]) => ({ label: key, value: str(value) }));
  const softened = Array.isArray(row.softened) ? row.softened.map((item) => str(item)).filter(Boolean) : null;
  const autoThreshold = "autoThreshold" in row ? str(row.autoThreshold) : "";
  const missing: string[] = [];
  if (weightFields.length === 0) missing.push("Aucun poids renvoyé.");
  if (softened === null) missing.push("La liste softened est absente.");
  if (!autoThreshold) missing.push("autoThreshold est absent.");
  return { weights: weightFields, softened, autoThreshold, missing };
}

const SOFTENED = ["access", "outdoor_negated", "bed_count", "bedrooms"] as const;

export function scoringPutBody(input: {
  weights: Record<string, number>;
  softened: string[];
  autoThreshold?: number;
}) {
  const body: Record<string, unknown> = {
    weights: input.weights,
    softened: input.softened.filter((item) => (SOFTENED as readonly string[]).includes(item)),
  };
  if (input.autoThreshold != null) body.autoThreshold = input.autoThreshold;
  return body;
}

export interface JobView {
  status: string;
  reported: boolean;
  dates: Field[];
  error: string;
}

const DATE_KEYS = ["createdAt", "updatedAt", "startedAt", "finishedAt", "completedAt"];
const RUNNING = new Set(["pending", "processing", "running", "queued", "in_progress"]);
const STOPPED = new Set(["done", "success", "succeeded", "failed", "error", "completed", "cancelled", "canceled"]);

export function jobView(payload: unknown): JobView {
  const row = unwrap(payload);
  const status = str(row.status);
  const dates = DATE_KEYS.filter((key) => str(row[key])).map((key) => ({ label: key, value: str(row[key]) }));
  const error = str(row.error) || str(rec(row.error).message) || "";
  return {
    status: status || "Statut non renvoyé par le fournisseur",
    reported: Boolean(status),
    dates,
    error: error.includes("DRY_RUN") ? "" : error,
  };
}

export function shouldPoll(status: string, attempts: number) {
  if (attempts >= 6) return false;
  const key = status.trim().toLowerCase();
  if (!key || key.startsWith("statut non")) return false;
  if (STOPPED.has(key)) return false;
  return RUNNING.has(key);
}

export function pollDelay(attempts: number) {
  return Math.min(2000 * Math.max(attempts, 1), 10000);
}

export function resultText(payload: unknown) {
  if (typeof payload === "string") return payload.slice(0, 4000);
  const row = unwrap(payload);
  const fields = scalarFields(row).slice(0, 20);
  if (fields.length === 0) return "";
  return fields.map((field) => `${field.label}: ${field.value}`).join("\n");
}
