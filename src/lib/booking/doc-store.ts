import { randomUUID } from "node:crypto";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { documentDraft, type DocumentInput, type LegalIdentity } from "@/lib/booking/documents";
import { databaseEngine, invoiceNumber, type Engine } from "@/lib/db/dialect";

export type DocumentKind = "confirmation" | "receipt" | "invoice" | "voucher" | "refund";

export interface StoredDocument {
  docId: string;
  bookingId: string;
  kind: DocumentKind;
  product: "stay" | "flight" | "voucher" | "travel" | "omra";
  number: string;
  createdAt: string;
  locale: "fr" | "en";
  body: DocumentInput;
  legal: LegalIdentity;
  note: string;
}

function filesOnly() {
  return Boolean(process.env.OFFICE_DATA_DIR?.trim());
}

function dir() {
  const root = process.env.OFFICE_DATA_DIR?.trim() || path.join(process.cwd(), "storage", "office");
  return path.join(root, "documents");
}

function safeId(id: string) {
  return id.replace(/[^\w-]/g, "").slice(0, 80);
}

async function listFiles(): Promise<StoredDocument[]> {
  let names: string[] = [];
  try {
    names = await readdir(dir());
  } catch {
    return [];
  }
  const rows: StoredDocument[] = [];
  for (const name of names) {
    if (!name.endsWith(".json") || name === "sequence.json") continue;
    try {
      const parsed = JSON.parse(await readFile(path.join(dir(), name), "utf8")) as StoredDocument;
      if (parsed?.docId && parsed.kind && parsed.bookingId) rows.push(parsed);
    } catch {
      // A broken file stays out of the list.
    }
  }
  return rows.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

function fromDb(row: {
  id: string;
  bookingId: string;
  kind: string;
  product: string;
  number: string;
  locale: string;
  body: unknown;
  legal: unknown;
  note: string;
  createdAt: Date;
}): StoredDocument {
  return {
    docId: row.id,
    bookingId: row.bookingId,
    kind: row.kind as DocumentKind,
    product: row.product as StoredDocument["product"],
    number: row.number,
    createdAt: row.createdAt.toISOString(),
    locale: row.locale === "en" ? "en" : "fr",
    body: row.body as DocumentInput,
    legal: row.legal as LegalIdentity,
    note: row.note,
  };
}

export async function listStoredDocuments(): Promise<StoredDocument[]> {
  if (filesOnly()) return listFiles();
  const { prisma } = await import("@/lib/prisma");
  const [db, files] = await Promise.all([
    prisma.officeDocument.findMany({ orderBy: { createdAt: "desc" }, take: 200 }),
    listFiles(),
  ]);
  const seen = new Set<string>();
  const rows: StoredDocument[] = [];
  for (const row of [...db.map(fromDb), ...files]) {
    if (seen.has(row.docId)) continue;
    seen.add(row.docId);
    rows.push(row);
  }
  return rows;
}

async function nextInvoiceNumber(now: Date) {
  const file = path.join(dir(), "sequence.json");
  const year = now.getUTCFullYear();
  let current = { year, n: 0 };
  try {
    const parsed = JSON.parse(await readFile(file, "utf8")) as { year?: number; n?: number };
    if (parsed.year === year && typeof parsed.n === "number") current = { year, n: parsed.n };
  } catch {
    current = { year, n: 0 };
  }
  // File counter is the OFFICE_DATA_DIR test path only. PostgreSQL allocates invoice numbers in issueInDatabase.
  current.n += 1;
  await mkdir(dir(), { recursive: true });
  await writeFile(file, JSON.stringify(current));
  return `AT-${year}-${String(current.n).padStart(4, "0")}`;
}

export async function issueDocument(input: {
  kind: DocumentKind;
  product: StoredDocument["product"];
  bookingId: string;
  locale: "fr" | "en";
  draftInput: DocumentInput;
  note?: string;
  now?: Date;
}, db?: OfficeHandle): Promise<{ ok: true; doc: StoredDocument } | { ok: false; message: string; missing: string[] }> {
  const legalDraft = documentDraft(input.draftInput);
  if (input.kind === "invoice" && !legalDraft.canInvoice) {
    return { ok: false, message: "Facture bloquée.", missing: [...legalDraft.legalMissing, ...legalDraft.missing] };
  }
  if (input.kind === "receipt" && !legalDraft.receipt) {
    return { ok: false, message: "Reçu bloqué : paiement non réussi ou montant incomplet.", missing: legalDraft.missing };
  }
  if (input.kind === "voucher" && (!input.draftInput.id || !input.draftInput.title)) {
    return { ok: false, message: "Bon incomplet.", missing: ["Code"] };
  }
  if (input.kind === "confirmation" && !legalDraft.canPrint) {
    return { ok: false, message: "Document bloqué : informations incomplètes.", missing: legalDraft.missing };
  }
  if (input.kind === "refund" && (input.draftInput.amount == null || !input.draftInput.currency)) {
    return { ok: false, message: "Document de remboursement bloqué : montant ou devise absent.", missing: ["Montant", "Devise"] };
  }
  const now = input.now ?? new Date();
  const note = input.note ?? (input.kind === "invoice" ? legalDraft.fiscalNote : "");
  if (!filesOnly()) return issueInDatabase(input, legalDraft.legal, note, now, db);
  const existing = (await listFiles()).find(
    (row) => row.kind === input.kind && row.product === input.product && row.bookingId === input.bookingId,
  );
  if (existing) return { ok: true, doc: existing };
  const docId = safeId(randomUUID());
  const number = input.kind === "invoice" ? await nextInvoiceNumber(now) : `DOC-${docId}`;
  const doc: StoredDocument = {
    docId,
    bookingId: input.bookingId,
    kind: input.kind,
    product: input.product,
    number,
    createdAt: now.toISOString(),
    locale: input.locale,
    body: input.draftInput,
    legal: legalDraft.legal,
    note,
  };
  await mkdir(dir(), { recursive: true });
  await writeFile(path.join(dir(), `${docId}.json`), JSON.stringify(doc));
  return { ok: true, doc };
}

type OfficeHandle = {
  client: unknown;
  engine: Engine;
};

type OfficeClient = {
  $transaction: <T>(fn: (tx: OfficeTx) => Promise<T>) => Promise<T>;
  officeDocument: { findUnique: (args: unknown) => Promise<StoredRow | null> };
};

type OfficeTx = {
  officeDocument: {
    findUnique: (args: unknown) => Promise<StoredRow | null>;
    create: (args: unknown) => Promise<StoredRow>;
  };
  $executeRaw: (query: TemplateStringsArray, ...values: unknown[]) => Promise<unknown>;
  $queryRaw: <T>(query: TemplateStringsArray, ...values: unknown[]) => Promise<T>;
};

type StoredRow = {
  id: string;
  bookingId: string;
  kind: string;
  product: string;
  number: string;
  locale: string;
  body: unknown;
  legal: unknown;
  note: string;
  createdAt: Date;
};

async function issueInDatabase(
  input: {
    kind: DocumentKind;
    product: StoredDocument["product"];
    bookingId: string;
    locale: "fr" | "en";
    draftInput: DocumentInput;
  },
  legal: LegalIdentity,
  note: string,
  now: Date,
  db?: OfficeHandle,
): Promise<{ ok: true; doc: StoredDocument } | { ok: false; message: string; missing: string[] }> {
  const { prisma } = await import("@/lib/prisma");
  const client = (db ? db.client : prisma) as unknown as OfficeClient;
  const engine = db?.engine ?? databaseEngine();
  for (let attempt = 0; attempt < 3; attempt += 1) {
  try {
    const saved = await client.$transaction(async (tx) => {
      const current = await tx.officeDocument.findUnique({
        where: { kind_product_bookingId: { kind: input.kind, product: input.product, bookingId: input.bookingId } },
      });
      if (current) return current;
      const docId = safeId(randomUUID());
      let number = `DOC-${docId}`;
      if (input.kind === "invoice") {
        const key = `invoice-${now.getUTCFullYear()}`;
        const year = now.getUTCFullYear();
        if (engine === "mysql") {
          await tx.$executeRaw`
            INSERT INTO OfficeCounter (id, value) VALUES (${key}, 1)
            ON DUPLICATE KEY UPDATE value = value + 1
          `;
          const rows = await tx.$queryRaw<{ value: number }[]>`
            SELECT value FROM OfficeCounter WHERE id = ${key}
          `;
          number = invoiceNumber(year, Number(rows[0]?.value ?? 0));
        } else {
          const rows = await tx.$queryRaw<{ value: number }[]>`
            INSERT INTO "OfficeCounter" ("id", "value") VALUES (${key}, 1)
            ON CONFLICT ("id") DO UPDATE SET "value" = "OfficeCounter"."value" + 1
            RETURNING "value"
          `;
          number = invoiceNumber(year, Number(rows[0]?.value ?? 0));
        }
      }
      return tx.officeDocument.create({
        data: {
          id: docId,
          bookingId: input.bookingId,
          kind: input.kind,
          product: input.product,
          number,
          locale: input.locale,
          body: JSON.parse(JSON.stringify(input.draftInput)),
          legal: JSON.parse(JSON.stringify(legal)),
          note,
          createdAt: now,
        },
      });
    });
    return { ok: true, doc: fromDb(saved) };
  } catch (err) {
    const code = err && typeof err === "object" && "code" in err ? String((err as { code: unknown }).code) : "";
    if (code === "P2002") {
      const current = await client.officeDocument.findUnique({
        where: { kind_product_bookingId: { kind: input.kind, product: input.product, bookingId: input.bookingId } },
      });
      if (current) return { ok: true, doc: fromDb(current) };
    }
  }
  }
  return { ok: false, message: "Le document n'a pas pu être enregistré.", missing: [] };
}

export async function readStoredDocument(id: string): Promise<StoredDocument | null> {
  const safe = safeId(id);
  if (!safe) return null;
  if (!filesOnly()) {
    const { prisma } = await import("@/lib/prisma");
    const row = await prisma.officeDocument.findUnique({ where: { id: safe } });
    if (row) return fromDb(row);
  }
  try {
    return JSON.parse(await readFile(path.join(dir(), `${safe}.json`), "utf8")) as StoredDocument;
  } catch {
    return null;
  }
}
