import { createHash, randomBytes } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { AdminRoleName } from "@/lib/actions/permissions";

export interface InviteRecord {
  id: string;
  email: string;
  role: AdminRoleName;
  tokenHash: string;
  expiresAt: string;
  usedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
  delivery: "email_not_configured" | "stored";
}

function filesOnly() {
  return Boolean(process.env.OFFICE_DATA_DIR?.trim());
}

function dir() {
  const root = process.env.OFFICE_DATA_DIR?.trim() || path.join(process.cwd(), "storage", "office");
  return path.join(root, "invites");
}

export function hashInviteToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function emailDeliveryConfigured(env: NodeJS.ProcessEnv = process.env) {
  return Boolean(env.SMTP_HOST?.trim());
}

type InviteDb = {
  officeInvite: {
    create: (args: { data: Record<string, unknown> }) => Promise<unknown>;
    findUnique: (args: { where: { id: string } }) => Promise<DbInvite | null>;
    findFirst: (args: { where: { tokenHash: string } }) => Promise<DbInvite | null>;
    update: (args: { where: { id: string }; data: { revokedAt: Date } }) => Promise<DbInvite>;
    updateMany: (args: { where: { id: string; usedAt: null; revokedAt: null }; data: { usedAt: Date } }) => Promise<{ count: number }>;
  };
};

type DbInvite = {
  id: string;
  email: string;
  role: string;
  tokenHash: string;
  expiresAt: Date;
  usedAt: Date | null;
  revokedAt: Date | null;
  createdAt: Date;
  delivery: string;
};

async function inviteDb(client?: InviteDb): Promise<InviteDb> {
  if (client) return client;
  const { prisma } = await import("@/lib/prisma");
  return prisma as unknown as InviteDb;
}

export function inviteTtlHours(env: NodeJS.ProcessEnv = process.env) {
  const value = Number(env.INVITE_TTL_HOURS);
  if (!Number.isInteger(value) || value < 1 || value > 168) return 48;
  return value;
}

async function readAll(): Promise<InviteRecord[]> {
  let names: string[] = [];
  try {
    names = await readdir(dir());
  } catch {
    return [];
  }
  const rows: InviteRecord[] = [];
  for (const name of names) {
    if (!name.endsWith(".json")) continue;
    try {
      rows.push(JSON.parse(await readFile(path.join(dir(), name), "utf8")) as InviteRecord);
    } catch {
      // skip
    }
  }
  return rows;
}

async function write(row: InviteRecord) {
  await mkdir(dir(), { recursive: true });
  await writeFile(path.join(dir(), `${row.id}.json`), JSON.stringify(row));
}

function fromDb(row: {
  id: string;
  email: string;
  role: string;
  tokenHash: string;
  expiresAt: Date;
  usedAt: Date | null;
  revokedAt: Date | null;
  createdAt: Date;
  delivery: string;
}): InviteRecord {
  return {
    id: row.id,
    email: row.email,
    role: row.role as AdminRoleName,
    tokenHash: row.tokenHash,
    expiresAt: row.expiresAt.toISOString(),
    usedAt: row.usedAt ? row.usedAt.toISOString() : null,
    revokedAt: row.revokedAt ? row.revokedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    delivery: row.delivery === "stored" ? "stored" : "email_not_configured",
  };
}

export async function listInvites() {
  const files = (await readAll()).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  if (filesOnly()) return files;
  const { prisma } = await import("@/lib/prisma");
  const db = (await prisma.officeInvite.findMany({ orderBy: { createdAt: "desc" }, take: 100 })).map(fromDb);
  const seen = new Set(db.map((row) => row.id));
  return [...db, ...files.filter((row) => !seen.has(row.id))];
}

/** When SMTP is absent the invite is stored as not sent and no token is kept. */
export async function createInvite(input: { email: string; role: AdminRoleName; now?: Date; client?: InviteDb }) {
  const now = input.now ?? new Date();
  const id = randomBytes(8).toString("hex");
  if (!emailDeliveryConfigured()) {
    const row: InviteRecord = {
      id,
      email: input.email.trim().toLowerCase(),
      role: input.role,
      tokenHash: "",
      expiresAt: now.toISOString(),
      usedAt: null,
      revokedAt: null,
      createdAt: now.toISOString(),
      delivery: "email_not_configured",
    };
    await persist(row, input.client);
    return { ok: true as const, invite: row, token: null as string | null };
  }
  const token = randomBytes(32).toString("hex");
  const expires = new Date(now.getTime() + inviteTtlHours() * 3600_000);
  const row: InviteRecord = {
    id,
    email: input.email.trim().toLowerCase(),
    role: input.role,
    tokenHash: hashInviteToken(token),
    expiresAt: expires.toISOString(),
    usedAt: null,
    revokedAt: null,
    createdAt: now.toISOString(),
    delivery: "stored",
  };
  await persist(row, input.client);
  return { ok: true as const, invite: row, token };
}

async function persist(row: InviteRecord, client?: InviteDb) {
  if (filesOnly()) {
    await write(row);
    return;
  }
  const prisma = await inviteDb(client);
  await prisma.officeInvite.create({
    data: {
      id: row.id,
      email: row.email,
      role: row.role,
      tokenHash: row.tokenHash,
      expiresAt: new Date(row.expiresAt),
      delivery: row.delivery,
      createdAt: new Date(row.createdAt),
    },
  });
}

export async function revokeInvite(id: string, now = new Date(), client?: InviteDb) {
  if (!filesOnly()) {
    const prisma = await inviteDb(client);
    const row = await prisma.officeInvite.findUnique({ where: { id } });
    if (!row) return { ok: false as const, message: "Invitation introuvable." };
    const saved = await prisma.officeInvite.update({ where: { id }, data: { revokedAt: now } });
    return { ok: true as const, invite: fromDb(saved) };
  }
  const row = (await readAll()).find((item) => item.id === id);
  if (!row) return { ok: false as const, message: "Invitation introuvable." };
  row.revokedAt = now.toISOString();
  await write(row);
  return { ok: true as const, invite: row };
}

function rejectInvite(row: InviteRecord, now: Date) {
  if (row.delivery === "email_not_configured") return "Invitation non envoyée.";
  if (row.revokedAt) return "Invitation révoquée.";
  if (row.usedAt) return "Invitation déjà utilisée.";
  if (row.expiresAt < now.toISOString()) return "Invitation expirée.";
  return "";
}

/** Checks the token without consuming it. */
export async function previewInvite(token: string, now = new Date(), client?: InviteDb) {
  const hash = hashInviteToken(token);
  const row = await findByHash(hash, client);
  if (!row) return { ok: false as const, message: "Invitation invalide." };
  const message = rejectInvite(row, now);
  if (message) return { ok: false as const, message };
  return { ok: true as const, invite: row };
}

async function findByHash(hash: string, client?: InviteDb) {
  if (!filesOnly()) {
    const prisma = await inviteDb(client);
    const row = await prisma.officeInvite.findFirst({ where: { tokenHash: hash } });
    if (row) return fromDb(row);
  }
  return (await readAll()).find((item) => item.tokenHash && item.tokenHash === hash) ?? null;
}

export async function acceptInvite(token: string, now = new Date(), client?: InviteDb) {
  const hash = hashInviteToken(token);
  const row = await findByHash(hash, client);
  if (!row) return { ok: false as const, message: "Invitation invalide." };
  const message = rejectInvite(row, now);
  if (message) return { ok: false as const, message };
  if (!filesOnly()) {
    const prisma = await inviteDb(client);
    const saved = await prisma.officeInvite.updateMany({
      where: { id: row.id, usedAt: null, revokedAt: null },
      data: { usedAt: now },
    });
    if (saved.count !== 1) return { ok: false as const, message: "Invitation déjà utilisée." };
    row.usedAt = now.toISOString();
    return { ok: true as const, invite: row };
  }
  row.usedAt = now.toISOString();
  await write(row);
  return { ok: true as const, invite: row };
}
