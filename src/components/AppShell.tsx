"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Header from "./Header";
import SearchDialog from "./SearchDialog";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [searchOpen, setSearchOpen] = useState(false);

  const openSearch = useCallback(() => setSearchOpen(true), []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <Suspense fallback={<HeaderFallback />}>
        <Header onOpenSearch={openSearch} />
      </Suspense>
      <main className="flex-1">{children}</main>
      <SearchDialog open={searchOpen} onClose={closeSearch} />
    </>
  );
}

function HeaderFallback() {
  return (
    <header className="sticky top-0 z-40 h-16 border-b border-ink-200 bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-4 px-4 sm:px-6">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-nc-900 text-sm font-bold text-white">
          N
        </span>
        <span className="hidden text-[15px] font-semibold tracking-tight text-ink-900 sm:block">
          Nuitee Connect
        </span>
      </div>
    </header>
  );
}
