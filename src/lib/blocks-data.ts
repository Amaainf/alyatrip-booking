import index from "@/data/blocks/_index.json";

export interface DocBlockData {
  index: number;
  html: string;
  video: string | null;
  image: string | null;
  hasSvg: boolean;
}

interface BlockIndexEntry {
  slug: string;
  file: string;
  count: number;
}

const blockIndex = index as BlockIndexEntry[];
const CACHE = new Map<string, DocBlockData[]>();

export async function loadBlocks(slug: string): Promise<DocBlockData[]> {
  if (CACHE.has(slug)) return CACHE.get(slug)!;

  const entry = blockIndex.find((b) => b.slug === slug);
  if (!entry) return [];

  const mod = await import(`@/data/blocks/${entry.file}`);
  const blocks = (mod.default ?? mod) as DocBlockData[];
  CACHE.set(slug, blocks);
  return blocks;
}

export const BLOCK_PAGES = blockIndex.length;
export const TOTAL_BLOCKS = blockIndex.reduce((a, b) => a + b.count, 0);
