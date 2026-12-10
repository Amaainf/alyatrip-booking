const SECRET_KEY =
  /password|passwd|secret|token|authorization|cookie|api[_-]?key|secretkey|x-api-key/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[0-9][0-9\s().-]{7,}$/;

function maskEmail(value: string) {
  const [name, domain] = value.split("@");
  if (!domain) return "[redacted]";
  return `${name.slice(0, 1)}***@${domain}`;
}

function scrubString(value: string) {
  return value
    .replace(/Bearer\s+\S+/gi, "Bearer [redacted]")
    .replace(/\b(?:sand|prod)_[A-Za-z0-9-]{8,}\b/g, "[redacted]")
    .replace(/\b(?:sk|pk)_(?:live|test)_[A-Za-z0-9]+\b/g, "[redacted]")
    .replace(/\bpi_[A-Za-z0-9]+_secret_[A-Za-z0-9]+\b/g, "[redacted]");
}

function walk(value: unknown, seen: WeakSet<object>): unknown {
  if (typeof value === "string") {
    if (EMAIL.test(value)) return maskEmail(value);
    const digits = value.replace(/\D/g, "");
    if (PHONE.test(value) && digits.length >= 8 && digits.length <= 15) return "[phone]";
    return scrubString(value);
  }
  if (!value || typeof value !== "object") return value;
  if (seen.has(value)) return "[circular]";
  seen.add(value);
  if (Array.isArray(value)) return value.map((item) => walk(item, seen));
  const out: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    out[key] = SECRET_KEY.test(key) ? "[redacted]" : walk(item, seen);
  }
  return out;
}

/** Recursive redaction for audit snapshots and error text. */
export function maskSnapshot(value: unknown): unknown {
  return walk(value, new WeakSet());
}

export function maskText(value: string) {
  return walk(value, new WeakSet()) as string;
}
