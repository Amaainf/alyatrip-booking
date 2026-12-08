import { Check, Copy } from "lucide-react";
import { useState } from "react";

interface Props {
  code: string;
  lang?: string;
  label?: string;
  filename?: string;
}

export default function CodeBlock({ code, lang = "bash", label, filename }: Props) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable */
    }
  }

  return (
    <div className="group relative overflow-hidden rounded-xl border border-ink-800 bg-ink-950">
      <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-4 py-2">
        <div className="flex items-center gap-3">
          {label ? (
            <span className="font-mono text-[11px] font-medium tracking-wide text-ink-300 uppercase">
              {label}
            </span>
          ) : null}
          {filename ? (
            <span className="truncate font-mono text-[11px] text-ink-400">{filename}</span>
          ) : null}
        </div>
        <button
          type="button"
          onClick={copy}
          aria-label="Copy code"
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium text-ink-400 transition hover:bg-white/10 hover:text-white"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Copy
            </>
          )}
        </button>
      </div>
      <pre className="nc-scroll-thin overflow-x-auto px-4 py-4 text-[13px] leading-relaxed">
        <code className={`language-${lang}`}>{code}</code>
      </pre>
    </div>
  );
}
