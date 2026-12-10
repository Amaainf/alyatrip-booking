import { moneyJson } from "@/lib/booking/money";
import { prisma } from "@/lib/prisma";

export interface FinanceRow {
  id: string;
  status: string;
  amount: string | null;
  currency: string;
  method: string;
  reference: string;
  bookingId: string;
  supplierId: string;
  product: string;
  label: string;
  createdAt: string;
  refundAmount: string | null;
  refundCurrency: string;
}

export async function loadFinance(): Promise<{ ok: true; rows: FinanceRow[] } | { ok: false; error: string }> {
  try {
    const rows = await prisma.payment.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        status: true,
        amount: true,
        currency: true,
        method: true,
        transactionId: true,
        bookingId: true,
        createdAt: true,
        refundAmount: true,
        refundCurrency: true,
        booking: { select: { product: true, clientReference: true, hotelName: true, supplierBookingId: true } },
      },
    });
    return {
      ok: true,
      rows: rows.map((row) => ({
        id: row.id,
        status: row.status,
        amount: moneyJson(row.amount),
        currency: row.currency ?? "",
        method: row.method,
        reference: row.transactionId && !/secret/i.test(row.transactionId) ? row.transactionId : "",
        bookingId: row.bookingId ?? "",
        supplierId: row.booking?.supplierBookingId ?? "",
        product: row.booking?.product ?? "",
        label: row.booking?.hotelName || row.booking?.clientReference || "",
        createdAt: row.createdAt.toISOString().slice(0, 10),
        refundAmount: moneyJson(row.refundAmount),
        refundCurrency: row.refundCurrency ?? "",
      })),
    };
  } catch {
    return { ok: false, error: "Données indisponibles. La base des paiements n'a pas répondu." };
  }
}
