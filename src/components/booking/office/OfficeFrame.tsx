"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BarChart3,
  BedDouble,
  CreditCard,
  FileText,
  GitMerge,
  Heart,
  LayoutDashboard,
  ExternalLink,
  PanelLeft,
  Plane,
  RotateCcw,
  ScrollText,
  Settings,
  Shield,
  Tags,
  Ticket,
  Users,
  MapPinned,
  MoonStar,
  type LucideIcon,
} from "lucide-react";

const LINKS: { href: string; label: string; icon: LucideIcon; exact?: boolean; admin?: boolean }[] = [
  { href: "/booking/office", label: "Tableau de bord", icon: LayoutDashboard, exact: true },
  { href: "/booking/office/stays", label: "Séjours", icon: BedDouble },
  { href: "/booking/office/flights", label: "Vols", icon: Plane },
  { href: "/booking/office/packages", label: "Voyages", icon: MapPinned },
  { href: "/booking/office/omra", label: "Omra", icon: MoonStar },
  { href: "/booking/office/clients", label: "Clients", icon: Users },
  { href: "/booking/office/invoices", label: "Documents", icon: FileText },
  { href: "/booking/office/vouchers", label: "Bons", icon: Ticket },
  { href: "/booking/office/payments", label: "Paiements", icon: CreditCard },
  { href: "/booking/office/refunds", label: "Remboursements", icon: RotateCcw },
  { href: "/booking/office/map/analytics", label: "Analytique", icon: BarChart3 },
  { href: "/booking/office/map/loyalty", label: "Fidélité", icon: Heart },
  { href: "/booking/office/matching", label: "Matching", icon: GitMerge },
  { href: "/booking/office/pricing", label: "Prix", icon: Tags },
  { href: "/booking/office/users", label: "Utilisateurs", icon: Shield, admin: true },
  { href: "/booking/office/settings", label: "Réglages", icon: Settings },
  { href: "/ops/audit", label: "Journal", icon: ScrollText },
];

const CRUMB: Record<string, string> = {
  office: "Bureau",
  stays: "Séjours",
  flights: "Vols",
  packages: "Voyages",
  omra: "Omra",
  clients: "Clients",
  invoices: "Documents",
  vouchers: "Bons",
  payments: "Paiements",
  refunds: "Remboursements",
  users: "Utilisateurs",
  settings: "Réglages",
  matching: "Matching",
  pricing: "Prix",
  map: "Carte",
  analytics: "Analytique",
  loyalty: "Fidélité",
  history: "Historique",
};

function crumbs(path: string) {
  const parts = path.split("/").filter(Boolean);
  const items: { href: string; label: string }[] = [];
  let href = "";
  for (const part of parts) {
    href += `/${part}`;
    if (part === "booking") continue;
    items.push({ href, label: CRUMB[part] ?? "Dossier" });
  }
  return items;
}

export function OfficeFrame({
  children,
  role,
  email,
  env,
  dryRun,
  alerts,
}: {
  children: React.ReactNode;
  role: string;
  email: string;
  env: string;
  dryRun: boolean;
  alerts: number;
}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  // The stored preference is read lazily in the initialiser: reading
  // sessionStorage during render is safe on the client and avoids a
  // setState inside an effect (which triggers a cascading render).
  const [narrow, setNarrow] = useState(
    () => typeof window !== "undefined" && sessionStorage.getItem("office-nav") === "narrow",
  );
  function toggleNav() {
    setNarrow((value) => {
      const next = !value;
      sessionStorage.setItem("office-nav", next ? "narrow" : "wide");
      return next;
    });
  }
  const links = LINKS.filter((link) => !link.admin || role === "ADMIN");
  const trail = crumbs(path);
  const tone =
    env === "PRODUCTION"
      ? "bg-rose-700 text-white"
      : env === "UNKNOWN"
        ? "bg-rose-100 text-rose-800"
        : "bg-amber-100 text-amber-950";

  function active(href: string, exact?: boolean) {
    return exact ? path === href : path === href || path.startsWith(`${href}/`);
  }

  return (
    <div className="office-root min-h-screen">
      <button
        type="button"
        className={`fixed inset-0 z-40 bg-[#102c2a]/40 lg:hidden ${open ? "" : "hidden"}`}
        aria-label="Fermer le menu"
        onClick={() => setOpen(false)}
      />
      <aside
        className={`office-side office-chrome office-shift fixed inset-y-0 left-0 z-50 flex-col ${narrow ? "w-64 lg:w-[76px]" : "w-64"} ${open ? "flex" : "hidden"} lg:flex`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3 py-4">
          <div className={`min-w-0 ${narrow ? "lg:sr-only" : ""}`}>
            <p className="text-[11px] tracking-[0.14em] text-[#d5ad70] uppercase">AlyaTrip</p>
            <p className="text-[16px] font-semibold">Bureau</p>
          </div>
          <button
            type="button"
            className="hidden rounded-lg p-2 text-white/80 hover:bg-white/10 lg:inline-flex"
            aria-pressed={narrow}
            aria-label={narrow ? "Étendre le menu" : "Réduire le menu"}
            onClick={toggleNav}
          >
            <PanelLeft size={16} />
          </button>
          <button type="button" className="rounded-lg px-2 py-1 text-[13px] text-white/80 lg:hidden" onClick={() => setOpen(false)}>
            Fermer
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto px-2 py-3" aria-label="Bureau">
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                title={link.label}
                aria-current={active(link.href, link.exact) ? "page" : undefined}
                onClick={() => setOpen(false)}
                className="office-nav-link text-[14px]"
              >
                <span className="office-ico">
                  <Icon size={15} strokeWidth={1.75} />
                </span>
                <span className={narrow ? "lg:sr-only" : ""}>{link.label}</span>
              </Link>
            );
          })}
          <Link href="/booking" title="Site public" className="office-nav-link text-[13px] text-white/60" onClick={() => setOpen(false)}>
            <span className="office-ico">
              <ExternalLink size={15} strokeWidth={1.75} />
            </span>
            <span className={narrow ? "lg:sr-only" : ""}>Site public</span>
          </Link>
        </nav>
      </aside>
      <div className={`office-main office-shift ${narrow ? "lg:pl-[76px]" : "lg:pl-64"}`}>
        <header className="office-chrome office-top sticky top-0 z-30 flex flex-wrap items-center gap-3 px-4 py-3">
          <button type="button" className="rounded-lg border border-[#e6e3da] px-3 py-2 text-[14px] lg:hidden" onClick={() => setOpen(true)}>
            Menu
          </button>
          <nav className="flex min-w-0 flex-1 flex-wrap items-center gap-1 text-[13px] text-[#71817d]" aria-label="Fil d'Ariane">
            {trail.map((item, index) => (
              <span key={item.href} className="flex items-center gap-1">
                {index > 0 ? <span aria-hidden>/</span> : null}
                <Link href={item.href} className="text-[#253b3a] hover:text-[#176b5b]">{item.label}</Link>
              </span>
            ))}
          </nav>
          <span className={`rounded-full px-2.5 py-1 text-[12px] font-semibold ${tone}`}>
            {env}
            {dryRun ? " · simulation" : ""}
          </span>
          <span className="text-[13px] text-[#71817d]" title="Journal local storage/ops">
            {alerts > 0 ? `${alerts} alerte${alerts > 1 ? "s" : ""} locale${alerts > 1 ? "s" : ""}` : "Aucune alerte locale"}
          </span>
          <span className="text-[13px] text-[#253b3a]" data-pii>
            {role} · {email}
          </span>
          <form action="/api/auth/logout" method="post">
            <button type="submit" className="text-[13px] text-[#71817d]">Déconnexion</button>
          </form>
        </header>
        <div className="office-stage min-w-0 px-4 py-6 sm:px-6">{children}</div>
      </div>
    </div>
  );
}
