import type { ReactNode } from "react";

export function StatusText({ value }: { value: string }) {
  const text = value.trim() || "Non disponible";
  const tone = /refund|cancel|fail|bloqu|erreur/i.test(text)
    ? "text-rose-700"
    : /confirm|succeed|paid|dispon|émis|actif/i.test(text)
      ? "text-emerald-800"
      : "text-ink-700";
  return <span className={`font-medium ${tone}`}>{text}</span>;
}

export function OfficeTable({
  caption,
  columns,
  rows,
  empty,
}: {
  caption: string;
  columns: { key: string; label: string; wide?: boolean }[];
  rows: { id: string; cells: Record<string, ReactNode> }[];
  empty: string;
}) {
  return (
    <div className="mt-4 max-w-full overflow-x-auto rounded-xl border border-ink-200 bg-white">
      <table className="w-full border-collapse text-left text-[12px]">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-ink-100 bg-ink-50 text-ink-500">
          <tr>
            {columns.map((column) => (
              <th key={column.key} className={`whitespace-nowrap px-2 py-2 font-medium ${column.wide ? "hidden lg:table-cell" : ""}`}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-ink-50">
              {columns.map((column) => (
                <td key={column.key} className={`px-2 py-2 align-top ${column.wide ? "hidden lg:table-cell" : ""}`}>
                  {row.cells[column.key] ?? "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 ? (
        <div className="flex items-center gap-3 px-4 py-6 text-[14px] text-[#71817d]">
          <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden className="text-[#176b5b]">
            <rect x="5" y="8" width="30" height="22" rx="5" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path d="M10 16h20M10 22h12" stroke="#d5ad70" strokeWidth="1.6" />
          </svg>
          <p>{empty}</p>
        </div>
      ) : null}
    </div>
  );
}

export function PageLinks({ page, pages, href }: { page: number; pages: number; href: (page: number) => string }) {
  return (
    <div className="mt-3 flex gap-3 text-[14px]">
      {page > 1 ? <a href={href(page - 1)}>Précédent</a> : <span className="text-ink-400">Précédent</span>}
      <span className="text-ink-500">{page} / {pages}</span>
      {page < pages ? <a href={href(page + 1)}>Suivant</a> : <span className="text-ink-400">Suivant</span>}
    </div>
  );
}
