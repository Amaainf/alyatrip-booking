"use client";

import { useEffect } from "react";

/**
 * Delegates click handling for server-rendered copy buttons.
 * The full code string is kept in a data attribute so no client
 * bundle needs to carry every snippet.
 */
export default function CopyScript() {
  useEffect(() => {
    async function onClick(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      const btn = target?.closest<HTMLElement>(".nc-copy-btn");
      if (!btn) return;

      const code = btn.getAttribute("data-code") ?? "";
      const label = btn.querySelector<HTMLElement>(".nc-copy-label");
      try {
        await navigator.clipboard.writeText(code);
        if (label) {
          const original = label.textContent;
          label.textContent = "Copied";
          setTimeout(() => {
            label.textContent = original;
          }, 1800);
        }
      } catch {
        if (label) label.textContent = "Failed";
      }
    }

    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return null;
}
