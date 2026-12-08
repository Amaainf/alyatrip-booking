import { highlight } from "@/lib/highlight";

interface Props {
  code: string;
  lang?: string;
  label?: string;
  filename?: string;
  copyable?: boolean;
}

/**
 * Server component: highlights code with Shiki at build/request time.
 */
export default async function HighlightedCode({
  code,
  lang = "bash",
  label,
  filename,
  copyable = true,
}: Props) {
  const html = await highlight(code, lang);

  return (
    <div className="group relative overflow-hidden rounded-xl border border-ink-800 bg-ink-950">
      <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-4 py-2">
        <div className="flex min-w-0 items-center gap-3">
          {label ? (
            <span className="font-mono text-[11px] font-medium tracking-wide text-ink-300 uppercase">
              {label}
            </span>
          ) : null}
          {filename ? (
            <span className="truncate font-mono text-[11px] text-ink-400">{filename}</span>
          ) : null}
        </div>
        {copyable ? <CopyButton code={code} /> : null}
      </div>
      <div
        className="nc-scroll-thin overflow-x-auto px-4 py-4 text-[13px] leading-relaxed [&_pre]:!bg-transparent [&_pre]:!p-0"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}

function CopyButton({ code }: { code: string }) {
  return (
    <button
      type="button"
      data-code={code}
      className="nc-copy-btn inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium text-ink-400 transition hover:bg-white/10 hover:text-white"
    >
      <span className="nc-copy-label">Copy</span>
    </button>
  );
}
