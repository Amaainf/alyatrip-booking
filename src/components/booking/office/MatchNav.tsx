import Link from "next/link";

const LINKS = [
  ["/booking/office/matching", "Partenaires"],
  ["/booking/office/matching/matches", "Correspondances"],
  ["/booking/office/matching/scoring", "Scoring"],
  ["/booking/office/matching/jobs", "Jobs"],
];

export function MatchNav({ current }: { current: string }) {
  return (
    <nav className="mt-4 flex flex-wrap gap-2">
      {LINKS.map(([href, label]) => (
        <Link
          key={href}
          href={href}
          className={`rounded-lg px-3 py-2 text-[14px] ${current === href ? "bg-ink-950 text-white" : "border border-ink-200 bg-white text-ink-800"}`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
