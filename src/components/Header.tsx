"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, Search, X } from "lucide-react";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/doc", label: "Documentation" },
  { href: "/docs", label: "API Reference" },
  { href: "/sdks", label: "SDKs" },
  { href: "/downloads", label: "Download" },
];

export default function Header({ onOpenSearch }: { onOpenSearch?: () => void }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);

  // Close the mobile menu on navigation. Adjusting state during render is
  // the React-recommended pattern for resetting state when a prop changes.
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-ink-200 bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-nc-900 text-sm font-bold text-white">
            N
          </span>
          <span className="hidden text-[15px] font-semibold tracking-tight text-ink-900 sm:block">
            Nuitee Connect
          </span>
        </Link>

        <nav className="ml-4 hidden items-center gap-1 md:flex">
          {NAV.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  active
                    ? "bg-nc-50 text-nc-800"
                    : "text-ink-600 hover:bg-ink-50 hover:text-ink-900"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenSearch}
            className="hidden items-center gap-2 rounded-lg border border-ink-200 bg-ink-50/60 py-1.5 pr-3 pl-2.5 text-sm text-ink-500 transition hover:border-ink-300 hover:bg-ink-50 sm:flex"
          >
            <Search className="h-4 w-4" />
            <span className="hidden md:inline">Search docs</span>
            <kbd className="ml-2 hidden rounded border border-ink-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-ink-400 md:inline">
              ⌘K
            </kbd>
          </button>

          <a
            href="https://docs.nuitee.com"
            target="_blank"
            rel="noreferrer"
            className="hidden rounded-lg bg-nc-900 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-nc-800 sm:block"
          >
            Dashboard
          </a>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
            className="rounded-lg border border-ink-200 p-2 text-ink-700 transition hover:bg-ink-50 md:hidden"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="border-t border-ink-200 bg-white px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-1">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg px-3 py-2 text-sm font-medium text-ink-700 transition hover:bg-ink-50"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
