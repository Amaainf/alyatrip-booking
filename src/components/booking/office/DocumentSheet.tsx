import { PrintButton } from "@/components/booking/office/PrintButton";
import type { DocumentDraft, DocumentInput } from "@/lib/booking/documents";

export function DocumentSheet({
  draft,
  input,
  lines,
}: {
  draft: DocumentDraft;
  input: DocumentInput;
  lines: [string, string][];
}) {
  return (
    <article className="print-sheet mx-auto max-w-3xl rounded-xl border border-ink-200 bg-white p-6">
      <p className="text-[12px] font-semibold uppercase tracking-wide text-ink-400">{draft.heading}</p>
      <h1 className="mt-1 text-[24px] font-bold">{input.title || input.id}</h1>
      {draft.fiscalNote ? <p className="mt-3 text-[13px] text-ink-700">{draft.fiscalNote}</p> : null}
      {draft.legalMissing.length > 0 ? (
        <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] text-amber-950">
          <p>Facture non générée. Champs manquants :</p>
          <ul className="mt-1 list-disc pl-4">
            {draft.legalMissing.map((item) => <li key={item}>{item}</li>)}
            {draft.missing.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </div>
      ) : null}
      <dl className="mt-4">
        {draft.legal.name ? (
          <div className="flex justify-between gap-4 border-b border-ink-50 py-2 text-[14px]">
            <dt className="text-ink-500">Émetteur</dt>
            <dd className="text-right">{draft.legal.name}{draft.legal.address ? ` · ${draft.legal.address}` : ""}{draft.legal.taxId ? ` · ${draft.legal.taxId}` : ""}</dd>
          </div>
        ) : null}
        {lines.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 border-b border-ink-50 py-2 text-[14px]">
            <dt className="text-ink-500">{label}</dt>
            <dd className="text-right" data-pii={/client|e-mail|téléphone/i.test(label) ? true : undefined}>{value || "—"}</dd>
          </div>
        ))}
      </dl>
      {draft.receipt ? (
        <section className="mt-4 rounded-lg border border-ink-200 px-4 py-3">
          <h2 className="text-[15px] font-semibold">Reçu de paiement</h2>
          <p className="mt-1 text-[14px]">Statut fournisseur : {input.payment}. Montant : {input.price}. Ceci n&apos;est pas une facture.</p>
        </section>
      ) : (
        <p className="mt-4 text-[13px] text-ink-500">Pas de reçu : le paiement n&apos;est pas marqué réussi, ou le montant est incomplet.</p>
      )}
      <p className="mt-4 text-[12px] text-ink-500">Le téléchargement PDF n&apos;est pas disponible. L&apos;impression du navigateur sert d&apos;aperçu.</p>
      <div className="no-print mt-4">{draft.canPrint ? <PrintButton /> : <p className="text-[14px] text-ink-500">Aperçu bloqué : la réservation n&apos;a pas les champs minimum.</p>}</div>
    </article>
  );
}
