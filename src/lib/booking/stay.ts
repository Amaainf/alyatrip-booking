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

function asMoney(amount: unknown): string | null {
  if (typeof amount === "number") return Number.isFinite(amount) ? amount.toString() : null;
  const text = typeof amount === "string" ? amount.trim() : amount != null && typeof amount === "object" ? String(amount).trim() : "";
  return /^-?\d+(\.\d+)?$/.test(text) ? text : null;
}

function decimal(amount: string) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return amount;
  return new Intl.NumberFormat("fr-FR", {
    maximumFractionDigits: 3,
  }).format(value);
}

export function formatMoney(amount?: number | string | null, currency?: string | null): string {
  const text = asMoney(amount);
  if (text == null) return "—";
  const code = currency?.trim().toUpperCase() ?? "";
  if (!code) return decimal(text);
  if (!/^[A-Z]{3}$/.test(code)) return `${decimal(text)} ${code}`;
  const value = Number(text);
  if (!Number.isFinite(value)) return "—";
  try {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: code,
    }).format(value);
  } catch {
    return `${decimal(text)} ${code}`;
  }
}

/** Office display. A missing currency stays missing. */
export function officeAmount(amount: unknown, currency: unknown): string {
  const text = asMoney(amount);
  const code = typeof currency === "string" || typeof currency === "number" ? String(currency).trim() : "";
  if (text == null) return "—";
  if (!code) return text;
  return formatMoney(text, code);
}
