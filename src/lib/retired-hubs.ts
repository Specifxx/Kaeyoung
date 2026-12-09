// Hub pages that no longer exist (ported from ScentCompare's cull review, 2026-12-09; URL freeze: "an old URL never 404s"). A
// brand page needs BRAND_PAGE_MIN listed products, an ingredient or skin-concern page its products, and a category has only as
// many /page/<n> as its products fill; when the catalogue moves those URLs vanish and, with dynamicParams = false, 404.
// scripts/hub-pages.ts keeps data/public/retired-hubs.json: `live` is what the last import published, `retired` every hub URL ever
// published that is not live now. next.config.js turns `retired` into a few permanent redirects to each index
// (retired-hub-redirects.js: at the edge, never a function). One that comes back leaves `retired` and is a page again. PURE.

export interface HubSet {
  brands: string[];
  ingredients: string[];
  concerns: string[];
  /** Per category key, the highest /<cat>/page/<n> published. */
  catPages: Record<string, number>;
}
export interface RetiredHubsFile {
  live: HubSet;
  retired: HubSet;
}

type ListKey = "brands" | "ingredients" | "concerns";
const LISTS: ListKey[] = ["brands", "ingredients", "concerns"];

/** `retired` after an import: everything retired or live before that is not live now; a category keeps its highest page ever. */
export function retireHubs(prev: RetiredHubsFile | null, now: HubSet): RetiredHubsFile {
  const gone = (k: ListKey) => {
    const live = new Set(now[k]);
    return [...new Set([...(prev?.retired[k] ?? []), ...(prev?.live[k] ?? [])])].filter((s) => !live.has(s)).sort();
  };
  const catPages: Record<string, number> = {};
  for (const src of [prev?.retired.catPages ?? {}, prev?.live.catPages ?? {}, now.catPages]) {
    for (const [c, n] of Object.entries(src)) catPages[c] = Math.max(catPages[c] ?? 1, n);
  }
  const live = Object.fromEntries(LISTS.map((k) => [k, [...now[k]].sort()])) as Record<ListKey, string[]>;
  const retired = Object.fromEntries(LISTS.map((k) => [k, gone(k)])) as Record<ListKey, string[]>;
  return { live: { ...live, catPages: now.catPages }, retired: { ...retired, catPages } };
}
