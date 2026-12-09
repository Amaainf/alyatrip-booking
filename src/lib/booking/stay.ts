/** French labels for Nuitee board codes (RO, BI/BB, HB, FB, AI). */
export function boardLabel(boardType?: string | null, boardName?: string | null): string {
  const code = (boardType ?? "").toUpperCase();
  const name = (boardName ?? "").toLowerCase();

  if (code === "RO" || /room only|sans petit|chambre seule/.test(name)) {
    return "Chambre seule";
  }
  if (code === "BI" || code === "BB" || /breakfast|petit[- ]?d[eé]j/.test(name)) {
    return "Petit-déjeuner";
  }
  if (code === "HB" || /half board|demi[- ]?pension/.test(name)) {
    return "Demi-pension";
  }
  if (code === "FB" || /full board|pension compl[eè]te/.test(name)) {
    return "Pension complète";
  }
  if (code === "AI" || /all inclusive|tout compris/.test(name)) {
    return "Tout compris";
  }
  if (boardName) return boardName;
  return "Chambre seule";
}

export function boardMatches(
  filter: string | null,
  boardType?: string | null,
  boardName?: string | null,
): boolean {
  if (!filter) return true;
  const label = boardLabel(boardType, boardName);
  if (filter === "RO") return label === "Chambre seule";
  if (filter === "BI") return label === "Petit-déjeuner";
  if (filter === "HB") return label === "Demi-pension";
  if (filter === "FB") return label === "Pension complète";
  if (filter === "AI") return label === "Tout compris";
  return true;
}

export function nightsBetween(checkin: string, checkout: string): number {
  const a = new Date(checkin).getTime();
  const b = new Date(checkout).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.max(0, Math.round((b - a) / 86400000));
}

export function formatMoney(amount?: number | null, currency?: string | null): string {
  if (amount == null || Number.isNaN(amount)) return "—";
  try {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: currency || "EUR",
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency ?? ""}`.trim();
  }
}
