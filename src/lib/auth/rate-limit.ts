import { createHash } from "node:crypto";

function positiveInt(name: string, fallback: number) {
  const raw = process.env[name];
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1) return fallback;
  return value;
}

function windowMs() {
  return positiveInt("RATE_LIMIT_LOGIN_WINDOW_MS", 15 * 60 * 1000);
}

function maxFailures() {
  return positiveInt("RATE_LIMIT_LOGIN_MAX", 5);
}

const hits = new Map<string, number[]>();

function storageKey(key: string) {
  return createHash("sha256").update(`alya-login:${key}`).digest("hex");
}

function recent(key: string) {
  const now = Date.now();
  const kept = (hits.get(storageKey(key)) ?? []).filter((at) => now - at < windowMs());
  hits.set(storageKey(key), kept);
  return kept;
}

export function loginBlocked(key: string) {
  return recent(key).length >= maxFailures();
}

export function loginRetryAfter(key: string) {
  const kept = recent(key);
  if (kept.length < maxFailures()) return 0;
  return Math.max(1, Math.ceil((kept[0] + windowMs() - Date.now()) / 1000));
}

export function recordLoginFailure(key: string) {
  const kept = recent(key);
  kept.push(Date.now());
  hits.set(storageKey(key), kept);
}

export function clearLoginFailures(key: string) {
  hits.delete(storageKey(key));
}

export function resetLoginLimits() {
  hits.clear();
}
