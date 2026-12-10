export type PayState =
  | "pending"
  | "processing"
  | "succeeded"
  | "failed"
  | "cancelled"
  | "refunded"
  | "partially_refunded"
  | "unknown";

/** A blank or unrecognised status stays unknown. It is never treated as paid. */
export function payState(raw: string): PayState {
  const text = raw.trim().toLowerCase();
  if (!text) return "unknown";
  if (/partial/.test(text) && /refund/.test(text)) return "partially_refunded";
  if (/refund/.test(text)) return "refunded";
  if (/fail|declin/.test(text)) return "failed";
  if (/cancel|void/.test(text)) return "cancelled";
  if (/paid|succeed|captured|completed|success/.test(text)) return "succeeded";
  if (/process|requires|capture|pending|created|hold|unpaid/.test(text)) {
    return /requires_action|process/.test(text) ? "processing" : "pending";
  }
  return "unknown";
}

export interface RefundView {
  state: "none" | "requested" | "pending" | "confirmed" | "partial" | "refused" | "unknown";
  label: string;
}

export function refundView(input: { status: string; payment: string; refundAmount: number | null }): RefundView {
  const pay = payState(input.payment);
  const booking = payState(input.status);
  if (pay === "partially_refunded" || booking === "partially_refunded") {
    return {
      state: "partial",
      label: input.refundAmount == null
        ? "Remboursement partiel indiqué par le fournisseur. Montant non renvoyé."
        : "Remboursement partiel indiqué par le fournisseur.",
    };
  }
  if (pay === "refunded" || booking === "refunded") {
    return {
      state: "confirmed",
      label: input.refundAmount == null
        ? "Remboursement confirmé par le statut fournisseur. Montant non renvoyé."
        : "Remboursement confirmé par le statut fournisseur.",
    };
  }
  if (booking === "cancelled" || pay === "cancelled") {
    return { state: "unknown", label: "Annulation. Remboursement non confirmé par le fournisseur." };
  }
  if (pay === "failed") return { state: "refused", label: "Paiement échoué. Pas un remboursement." };
  return { state: "none", label: "" };
}

export interface SupplierMoney {
  id: string;
  product: "stay" | "flight";
  guest: string;
  email: string;
  reference: string;
  amount: number | null;
  currency: string;
  payment: string;
  status: string;
}

export interface LocalMoney {
  supplierId: string;
  status: string;
  amount: string | number | null;
  currency: string;
}

export interface ReconciledRow {
  id: string;
  product: "stay" | "flight";
  guest: string;
  reference: string;
  supplierStatus: PayState;
  localStatus: PayState | "absent";
  amount: string;
  currency: string;
  gap: string;
}

export function reconcile(supplier: SupplierMoney[], local: LocalMoney[]): ReconciledRow[] {
  const bySupplier = new Map<string, LocalMoney>();
  for (const row of local) {
    if (row.supplierId && !bySupplier.has(row.supplierId)) bySupplier.set(row.supplierId, row);
  }
  return supplier.map((row) => {
    const found = bySupplier.get(row.id);
    const supplierStatus = payState(row.payment);
    const localStatus = found ? payState(found.status) : "absent";
    let gap = "";
    if (!found) gap = "Paiement local absent.";
    else if (supplierStatus !== "unknown" && localStatus !== "unknown" && supplierStatus !== localStatus) {
      gap = "Statut local différent du statut fournisseur.";
    }
    const amount = row.amount == null ? "montant absent" : String(row.amount);
    return {
      id: row.id,
      product: row.product,
      guest: row.guest,
      reference: row.reference,
      supplierStatus,
      localStatus,
      amount,
      currency: row.currency || "devise absente",
      gap,
    };
  });
}
