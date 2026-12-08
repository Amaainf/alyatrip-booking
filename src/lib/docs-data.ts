import index from "@/data/docs/_index.json";
import type { DocPage, DocSection } from "./docs";

interface IndexEntry {
  id: string;
  label: string;
  file: string;
  count: number;
  firstSlug: string;
}

export const docIndex = index as IndexEntry[];

const SECTION_CACHE = new Map<string, DocSection>();

async function loadSection(id: string): Promise<DocSection | null> {
  if (SECTION_CACHE.has(id)) return SECTION_CACHE.get(id)!;

  const entry = docIndex.find((s) => s.id === id);
  if (!entry) return null;

  const mod = await import(`@/data/docs/${entry.file}`);
  const section = (mod.default ?? mod) as DocSection;
  SECTION_CACHE.set(id, section);
  return section;
}

/** Loads every page of the documentation, in navigation order. */
export async function loadAllPages(): Promise<DocPage[]> {
  const sections = await Promise.all(
    docIndex.map((s) => loadSection(s.id)),
  );
  return sections
    .filter((s): s is DocSection => Boolean(s))
    .flatMap((s) => s.pages);
}

export async function findPage(
  slug: string,
): Promise<{ page: DocPage; section: DocSection } | null> {
  for (const entry of docIndex) {
    const section = await loadSection(entry.id);
    if (!section) continue;
    const page = section.pages.find((p) => p.slug === slug);
    if (page) return { page, section };
  }
  return null;
}

export async function loadSectionById(
  id: string,
): Promise<DocSection | null> {
  return loadSection(id);
}

export const TOTAL_DOC_PAGES = docIndex.reduce((a, s) => a + s.count, 0);
