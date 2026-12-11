"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** Global UX: sticky header state + page enter + gold focus trail. */
export default function SiteInteractions() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    const onScroll = () => {
      root.classList.toggle("is-scrolled", window.scrollY > 12);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const main = document.querySelector("main");
    if (!main) return;
    main.classList.remove("alya-page-enter");
    // force reflow for replay on route change
    void (main as HTMLElement).offsetWidth;
    main.classList.add("alya-page-enter");
    // Keep route changes at the top — loader height changes used to leave scroll mid-page.
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}
