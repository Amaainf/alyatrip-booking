"use client";

export function PrintButton() {
  return (
    <button type="button" className="no-print rounded-lg bg-ink-950 px-4 py-2 text-[14px] text-white" onClick={() => window.print()}>
      Imprimer
    </button>
  );
}
