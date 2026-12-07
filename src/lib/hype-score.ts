// HYPE (owner, 2026-12-07: "we only really want to care about the ones that are the hottest right now … an unknown product from
// ten years ago is not going to get any clicks"; DECISIONS.md "Lead with what is hot now"). Pure: no file, no network.
//
// Two signals say a product is hot NOW, and neither is our own traffic (too small to tell):
//   1. The shops' own best-seller lists. The daily import reads each store's best-seller / trending collection (the same public
//      products.json the import already reads, in the shop's own order) and keeps the top HYPE_TOP products per store, by barcode,
//      in data/public/hype.json. A list older than HYPE_LIST_DAYS is ignored, so a product that stops selling falls off by itself.
//   2. A short dated seed (src/content/hype-seed.ts): products named by best-seller and viral lists we read by hand. A seed
//      counts for HYPE_SEED_DAYS after the day it was seen, then lapses.
// What it does: orders LISTS OF PRODUCTS (the home shelf, /popular, /deals, which pages are prebuilt and in the sitemap, which
// products eBay and Amazon are asked about first). It is never used to match a listing, to order prices or to claim a price.

/** How many products of a store's best-seller list count. */
export const HYPE_TOP = 60;
/** A store's list is used for this many days after it was read. */
export const HYPE_LIST_DAYS = 7;
/** A seed counts for this many days after it was seen. */
export const HYPE_SEED_DAYS = 60;
/** What a live seed adds (about one and a half shops' number one). */
export const HYPE_SEED_POINTS = 1.5;

export interface HypeList {
  /** The day the store's list was read, YYYY-MM-DD. */
  at: string;
  /** The collection handles it came from. */
  from: string[];
  /** The store's products in its own order, best first: each entry is one product's barcodes (its sizes and shades). */
  eans: string[][];
}

export interface HypeFile {
  at: string;
  lists: Record<string, HypeList>;
}

export interface HypeSeed {
  /** Matches `${brand} ${name}` of a product. A ranking aid only: never a price match. */
  match: RegExp;
  /** Sizes and kinds that are not the product people mean (minis, refills). */
  not?: RegExp;
  /** Where it was named, and the day we read it (YYYY-MM-DD). */
  source: string;
  seen: string;
}

const DAY = 86_400_000;
const age = (from: string, today: string) => (Date.parse(today) - Date.parse(from)) / DAY;

/** What a place on one store's list is worth: 1 for its number one, down to 0.3 for number HYPE_TOP. */
export const placePoints = (rank: number) => (rank < 0 || rank >= HYPE_TOP ? 0 : 1 - 0.7 * (rank / (HYPE_TOP - 1)));

export interface HypeScore {
  /** Stores whose best-seller list carries it. */
  stores: number;
  /** Sum of its place on each store's list, plus a live seed. */
  points: number;
  seed: boolean;
}

/** Barcode → how many stores' fresh best-seller lists carry it, and its points. */
export function listScores(file: HypeFile | null | undefined, today: string): Map<string, HypeScore> {
  const out = new Map<string, HypeScore>();
  for (const list of Object.values(file?.lists ?? {})) {
    const days = age(list.at, today);
    if (!(days >= -1 && days <= HYPE_LIST_DAYS)) continue;
    const best = new Map<string, number>();
    list.eans.slice(0, HYPE_TOP).forEach((eans, rank) => {
      for (const ean of eans) if (!best.has(ean)) best.set(ean, placePoints(rank));
    });
    for (const [ean, p] of best) {
      const s = out.get(ean) ?? { stores: 0, points: 0, seed: false };
      s.stores++;
      s.points += p;
      out.set(ean, s);
    }
  }
  return out;
}

/** Is a seed still live on this day? */
export const seedLive = (s: Pick<HypeSeed, "seen">, today: string) => {
  const d = age(s.seen, today);
  return d >= 0 && d <= HYPE_SEED_DAYS;
};

/** Does a live seed name this product? */
export function seeded(f: { brand: string; name: string }, seeds: readonly HypeSeed[], today: string): boolean {
  const hay = `${f.brand} ${f.name}`;
  return seeds.some((s) => seedLive(s, today) && s.match.test(hay) && !(s.not && s.not.test(hay)));
}

/** Every product's hype, by barcode. Products with none are left out. */
export function hypeScores(
  products: readonly { ean: string; brand: string; name: string }[],
  file: HypeFile | null | undefined,
  seeds: readonly HypeSeed[],
  today: string,
): Map<string, HypeScore> {
  const lists = listScores(file, today);
  const out = new Map<string, HypeScore>();
  for (const f of products) {
    const l = lists.get(f.ean);
    const seed = seeded(f, seeds, today);
    if (!l && !seed) continue;
    out.set(f.ean, { stores: l?.stores ?? 0, points: (l?.points ?? 0) + (seed ? HYPE_SEED_POINTS : 0), seed });
  }
  return out;
}

/** Hot: a live seed names it, two or more shops list it as a best-seller, or it is in one shop's top ten. */
export const isHotScore = (s: HypeScore | undefined): boolean => !!s && (s.seed || s.stores >= 2 || s.points >= placePoints(9));

/** The store product handle in a listing URL ("https://shop/products/<handle>?variant=1"). */
export function handleOf(url: string): string | null {
  const m = /\/products\/([^/?#]+)/.exec(url);
  return m ? decodeURIComponent(m[1]).toLowerCase() : null;
}

/** Words a "what sells now" collection handle may be made of; any other word (a brand, "sale", "men") rules the collection out. */
const HOT_WORDS = new Set("all our top the best seller sellers selling bestseller bestsellers bestselling products items now right trending viral tiktok on most popular whats hot favorites favourites picks k beauty kbeauty korean skincare skin care fragrance fragrances perfume perfumes weekly monthly this week month 1 2".split(" "));
const BEST = /^(seller|sellers|selling|bestseller|bestsellers|bestselling)$/;
const TREND = /^(trending|viral|tiktok|popular|hot)$/;

/** Which of a shop's collections are its own "what sells now" lists. At most two, best-sellers first. */
export function hotCollections(collections: readonly { handle: string; title?: string; products_count?: number }[]): string[] {
  const rank = (h: string): number => {
    const words = h.split(/[^a-z0-9]+/).filter(Boolean);
    if (!words.length || words.length > 5 || !words.every((w) => HOT_WORDS.has(w))) return 0;
    return words.some((w) => BEST.test(w)) ? 3 : words.some((w) => TREND.test(w)) ? 2 : 0;
  };
  return collections
    .filter((c) => (c.products_count ?? 99) >= 8)
    .map((c) => ({ h: c.handle.toLowerCase(), r: rank(c.handle.toLowerCase()) }))
    .filter((c) => c.r > 0)
    .sort((a, b) => b.r - a.r || a.h.length - b.h.length || a.h.localeCompare(b.h))
    .slice(0, 2)
    .map((c) => c.h);
}

/** A store's list from its collections' product handles, in order, through the barcodes the import matched for those handles. */
export function listFromHandles(handles: readonly string[], eansByHandle: ReadonlyMap<string, readonly string[]>): string[][] {
  const out: string[][] = [];
  const seen = new Set<string>();
  for (const h of handles) {
    const key = h.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const eans = eansByHandle.get(key);
    if (eans?.length) out.push([...new Set(eans)]);
    if (out.length >= HYPE_TOP) break;
  }
  return out;
}

/** Yesterday's file with today's reads laid over it: a store not read today keeps its list until it is HYPE_LIST_DAYS old. */
export function mergeHype(prev: HypeFile | null | undefined, read: Record<string, HypeList>, today: string): HypeFile {
  const lists: Record<string, HypeList> = {};
  for (const [id, l] of Object.entries(prev?.lists ?? {})) if (age(l.at, today) <= HYPE_LIST_DAYS) lists[id] = l;
  for (const [id, l] of Object.entries(read)) if (l.eans.length) lists[id] = l;
  return { at: today, lists: Object.fromEntries(Object.keys(lists).sort().map((k) => [k, lists[k]])) };
}
