import { prisma } from "@/lib/prisma";
import { redact } from "@/lib/liteapi";
import type { OpsProduct, OpsStatus, OpsStep } from "@/generated/prisma/enums";

export interface OpsIds {
  prebookId: string;
  transactionId: string;
  secretKey: string;
  bookingId: string;
}

function rec(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function str(value: unknown) {
  return typeof value === "string" ? value : "";
}

export function readIds(payload: unknown): OpsIds {
  const root = rec(payload);
  const data = Array.isArray(root.data) ? rec(root.data[0]) : rec(root.data ?? root);
  const booking = rec(data.booking ?? (Array.isArray(data.bookings) ? data.bookings[0] : data));
  return {
    prebookId: str(data.prebookId) || str(booking.prebookId),
    transactionId: str(data.transactionId) || str(booking.transactionId),
    secretKey: str(data.secretKey),
    bookingId: str(booking.bookingId) || str(data.bookingId) || str(root.bookingId),
  };
}

async function agent(agentId: string, email?: string, name?: string) {
  return prisma.agent.upsert({
    where: { id: agentId },
    create: { id: agentId, email: email || null, name: name || null },
    update: name ? { name } : {},
  });
}

export async function recordPrebook(input: {
  productType: OpsProduct;
  step: OpsStep;
  agentId: string;
  email?: string;
  name?: string;
  clientReference?: string;
  voucherCode?: string;
  prebookId: string;
  transactionId: string;
  request: unknown;
  response: unknown;
  httpStatus: number;
  ok: boolean;
}) {
  const row = await agent(input.agentId, input.email, input.name);
  return prisma.opsTransaction.create({
    data: {
      productType: input.productType,
      agentId: row.id,
      clientReference: input.clientReference,
      prebookId: input.prebookId || "none",
      transactionId: input.transactionId || "none",
      voucherCode: input.voucherCode,
      status: input.ok ? "PREBOOKED" : "FAILED",
      events: {
        create: {
          step: input.step,
          requestJson: JSON.stringify(redact(input.request)),
          responseJson: JSON.stringify(redact(input.response)),
          httpStatus: input.httpStatus,
        },
      },
    },
  });
}

export async function recordBook(input: {
  prebookId: string;
  transactionId: string;
  step: OpsStep;
  request: unknown;
  response: unknown;
  httpStatus: number;
  ok: boolean;
  bookingId?: string;
}) {
  const current = await prisma.opsTransaction.findFirst({
    where: { prebookId: input.prebookId, transactionId: input.transactionId },
    orderBy: { createdAt: "desc" },
  });
  if (!current) return null;
  const status: OpsStatus = input.ok ? "BOOKED" : "FAILED";
  return prisma.opsTransaction.update({
    where: { id: current.id },
    data: {
      status,
      bookingId: input.bookingId || current.bookingId,
      events: {
        create: {
          step: input.step,
          requestJson: JSON.stringify(redact(input.request)),
          responseJson: JSON.stringify(redact(input.response)),
          httpStatus: input.httpStatus,
        },
      },
    },
  });
}

export async function listOps(filters: { agentId?: string; productType?: string; status?: string }) {
  return prisma.opsTransaction.findMany({
    where: {
      agentId: filters.agentId || undefined,
      productType: filters.productType === "HOTEL" || filters.productType === "FLIGHT" ? filters.productType : undefined,
      status: isStatus(filters.status) ? filters.status : undefined,
    },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { agent: true },
  });
}

export async function getOps(id: string) {
  return prisma.opsTransaction.findUnique({
    where: { id },
    include: { agent: true, events: { orderBy: { createdAt: "asc" } } },
  });
}

function isStatus(value: string | undefined): value is OpsStatus {
  return value === "PREBOOKED" || value === "PAYMENT_PENDING" || value === "PAID" || value === "BOOKED" || value === "FAILED";
}
