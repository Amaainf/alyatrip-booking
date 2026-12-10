/** Turns a supplier message into a sentence an agent can act on. */
export function explainOfficeError(raw: string): string {
  const text = raw.toLowerCase();
  if (text.includes("loyalty") && (text.includes("not found") || text.includes("404"))) {
    return "Le programme de fidélité n'est pas disponible sur ce contrat fournisseur. Aucune donnée de remplacement n'est affichée.";
  }
  if (text.includes("isolated customer cache") || text.includes("customer-cache") || text.includes("customer cache")) {
    return "Les profils de scoring exigent un cache client isolé. Aucune valeur X-Customer-Cache n'est configurée, donc l'appel n'ajoute pas d'en-tête inventé.";
  }
  if (text.includes("dry_run") || text.includes("dry run")) {
    return "Simulation : aucune écriture n'a été envoyée au fournisseur.";
  }
  const cleaned = raw.replace(/Nuitee API \d+ on \S+:\s*/i, "").trim();
  return cleaned.slice(0, 280) || "Le fournisseur n'a pas répondu.";
}
