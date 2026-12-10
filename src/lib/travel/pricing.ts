/** Child = 2–11 years. Infant = 0–23 months. */

export const CHILD_AGE_LABEL = "2–11 ans";
export const INFANT_AGE_LABEL = "0–23 mois";

export function travelAmount(input: {
  adults: number;
  children: number;
  infants: number;
  priceAdult: number;
  priceChild: number;
  priceInfant: number;
}) {
  const adults = Math.max(0, Math.floor(input.adults));
  const children = Math.max(0, Math.floor(input.children));
  const infants = Math.max(0, Math.floor(input.infants));
  if (adults + children + infants < 1) {
    throw new Error("Au moins un voyageur est requis.");
  }
  return adults * input.priceAdult + children * input.priceChild + infants * input.priceInfant;
}

export function formatDzd(amount: number) {
  return new Intl.NumberFormat("fr-DZ", {
    style: "currency",
    currency: "DZD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function parseImages(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string" && item.length > 0);
  } catch {
    return [];
  }
}

export function serializeImages(images: string[]) {
  return JSON.stringify(images.filter(Boolean));
}

export function slugify(input: string) {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

export function newTravelReference(service: "ORGANIZED" | "OMRA") {
  const prefix = service === "OMRA" ? "OMR" : "VOY";
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}-${stamp}-${rand}`;
}

/** Prénom = premier mot, Nom = reste (aligné affichage office séjours/vols). */
export function splitPersonName(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: "", lastName: "" };
  if (parts.length === 1) return { firstName: parts[0], lastName: "" };
  return { firstName: parts[0], lastName: parts.slice(1).join(" ") };
}

export function joinPersonName(firstName: string, lastName: string) {
  return [firstName.trim(), lastName.trim()].filter(Boolean).join(" ");
}
