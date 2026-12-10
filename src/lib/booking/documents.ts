export interface LegalIdentity {
  name: string;
  address: string;
  taxId: string;
}

export interface DocumentInput {
  id: string;
  guest: string;
  email: string;
  title: string;
  when: string;
  amount: number | null;
  currency: string;
  price: string;
  status: string;
  payment: string;
  reference: string;
}

export interface DocumentDraft {
  heading: "Facture" | "Confirmation de réservation";
  fiscalNote: string;
  canPrint: boolean;
  canInvoice: boolean;
  receipt: boolean;
  missing: string[];
  legalMissing: string[];
  legal: LegalIdentity;
}

export function readLegalIdentity(env: NodeJS.ProcessEnv = process.env): LegalIdentity {
  return {
    name: env.AGENCY_LEGAL_NAME?.trim() ?? "",
    address: env.AGENCY_ADDRESS?.trim() ?? "",
    taxId: env.AGENCY_TAX_ID?.trim() ?? "",
  };
}

function paid(payment: string) {
  return /paid|succeed|captured|completed|success/i.test(payment);
}

/** A fiscal invoice needs configured legal identity and a priced booking. */
export function documentDraft(input: DocumentInput, legal = readLegalIdentity()): DocumentDraft {
  const missing: string[] = [];
  if (!input.id) missing.push("Référence de réservation");
  if (!input.guest && !input.email) missing.push("Client");
  if (!input.title) missing.push("Désignation");
  if (input.amount == null) missing.push("Montant");
  if (!input.currency) missing.push("Devise");
  const legalMissing = [
    legal.name ? "" : "Raison sociale (AGENCY_LEGAL_NAME)",
    legal.address ? "" : "Adresse de l'émetteur (AGENCY_ADDRESS)",
    legal.taxId ? "" : "Identifiant fiscal (AGENCY_TAX_ID)",
  ].filter(Boolean);
  const canInvoice = missing.length === 0 && legalMissing.length === 0;
  const canPrint = Boolean(input.id && (input.guest || input.email) && input.title);
  return {
    heading: canInvoice ? "Facture" : "Confirmation de réservation",
    fiscalNote: canInvoice
      ? "Mentions lues dans la configuration. Le numéro est attribué à l'émission. Ce n'est pas une facture certifiée par un tiers."
      : "",
    canPrint,
    canInvoice,
    receipt: paid(input.payment) && input.amount != null && Boolean(input.currency),
    missing,
    legalMissing,
    legal,
  };
}
