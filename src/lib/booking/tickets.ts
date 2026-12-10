export type TicketPhase = "created" | "confirmed" | "paid" | "issued" | "cancelled" | "refunded";

export function ticketPhase(input: {
  status: string;
  payment: string;
  ticketNumbers: string[];
  evidence?: "numbers" | "empty" | "absent";
}): {
  phase: TicketPhase;
  label: string;
} {
  const status = input.status.trim();
  const payment = input.payment.trim();
  const numbers = input.ticketNumbers.map((item) => item.trim()).filter(Boolean);
  const cancelled = /cancel/i.test(status);
  const refunded = /refund/i.test(status) || /refund/i.test(payment);
  const confirmed = /^confirmed$/i.test(status) || (/confirm/i.test(status) && !cancelled);
  const paid = /paid|succeed|captured|completed|success/i.test(payment);

  if (numbers.length > 0 && refunded) {
    return { phase: "refunded", label: "Billet remboursé. Le numéro vient du fournisseur." };
  }
  if (numbers.length > 0 && cancelled) {
    return { phase: "cancelled", label: "Billet annulé. Le numéro vient du fournisseur." };
  }
  if (numbers.length > 0) {
    return { phase: "issued", label: "Billet émis." };
  }
  if (input.evidence === "absent") {
    return {
      phase: cancelled ? "cancelled" : confirmed ? "confirmed" : "created",
      label: "Émission du billet non vérifiable avec les données disponibles.",
    };
  }
  if (cancelled || refunded) {
    return {
      phase: refunded ? "refunded" : "cancelled",
      label: "Réservation annulée. Aucun numéro de billet n'a été renvoyé.",
    };
  }
  if (paid && confirmed) {
    return { phase: "paid", label: "Paiement effectué. Billet non émis : aucun numéro fournisseur." };
  }
  if (paid) {
    return { phase: "paid", label: "Paiement effectué. Réservation non confirmée. Billet non émis." };
  }
  if (confirmed) {
    return { phase: "confirmed", label: "Réservation confirmée. Billet non émis." };
  }
  return { phase: "created", label: status ? `Réservation créée (${status}). Billet non émis.` : "Réservation créée. Billet non émis." };
}
