import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export interface OpsEvent {
  at: string;
  step: string;
  clientReference: string;
  status?: number;
  code?: number;
  message: string;
}

/** Writes the confirmed booking next to the app. Postgres can be down. */
export async function saveBookingRecord(
  id: string,
  product: "hotel" | "flight",
  body: unknown,
) {
  const safe = id.replace(/[^\w-]/g, "");
  if (!safe) return;
  const dir = path.join(process.cwd(), "storage", "bookings");
  await mkdir(dir, { recursive: true });
  await writeFile(
    path.join(dir, `${product}-${safe}.json`),
    JSON.stringify({ product, savedAt: new Date().toISOString(), booking: body }, null, 2),
  );
}

function opsDir() {
  return path.join(process.cwd(), "storage", "ops");
}

/** Keeps prebook and book failures when Postgres is down. */
export async function appendOpsEvent(event: OpsEvent) {
  const ref = event.clientReference.replace(/[^\w-]/g, "").slice(0, 80);
  if (!ref) return;
  const dir = opsDir();
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, `${ref}.json`);
  let prev: OpsEvent[] = [];
  try {
    const parsed = JSON.parse(await readFile(file, "utf8"));
    if (Array.isArray(parsed)) prev = parsed;
  } catch {
    prev = [];
  }
  prev.push(event);
  await writeFile(file, JSON.stringify(prev.slice(-20), null, 2));
}

export async function listOpsEvents(): Promise<OpsEvent[]> {
  let names: string[] = [];
  try {
    names = await readdir(opsDir());
  } catch {
    return [];
  }
  const events: OpsEvent[] = [];
  for (const name of names) {
    if (!name.endsWith(".json")) continue;
    try {
      const parsed = JSON.parse(await readFile(path.join(opsDir(), name), "utf8"));
      if (Array.isArray(parsed)) events.push(...parsed);
    } catch {
      // A broken file stays out of the list.
    }
  }
  return events.sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 20);
}
