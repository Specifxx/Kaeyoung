import type { Product } from "./types";
import type { RegionCode } from "@/site";

// Rank once per candidate, without sorting a shared catalogue in place.
// No visitor-specific data in the static HTML. Prefer products stocked in
// markets that list the original. Give different families the first slots.
export function shopSuggestions<T extends Pick<Product, "slug" | "offers">>(
  items: readonly T[], markets: readonly RegionCode[], indexed: (item: T) => boolean,
  family: (item: T) => string, clicks: Record<string, [number, number]>,
): T[] {
  const ranked = items.flatMap(item => {
    const open = Object.entries(item.offers).filter(([, rows]) => rows?.some(row => row.st === "in"));
    if (!open.length) return [];
    const overlap = open.filter(([code]) => markets.some(m => m === code)).length;
    const stores = new Set(open.flatMap(([, rows]) => (rows ?? []).filter(row => row.st === "in").map(row => row.s))).size;
    return [{ item, overlap, stores, indexed: Number(indexed(item)), clicks: clicks[item.slug]?.[1] ?? 0 }];
  }).sort((a, b) => Number(b.overlap > 0) - Number(a.overlap > 0) ||
    b.indexed - a.indexed || b.clicks - a.clicks || b.overlap - a.overlap || b.stores - a.stores);
  const seen = new Set<string>();
  const picks: T[] = [], rest: T[] = [];
  for (const { item } of ranked) {
    const key = family(item);
    (seen.has(key) ? rest : picks).push(item);
    seen.add(key);
    if (picks.length === 8) break;
  }
  return [...picks, ...rest].slice(0, 8);
}

// A related size or shade is a separate product. Never use its price as the original's.
export function availableVariant<T extends { slug: string; name: string }>(
  current: T, variants: readonly T[], price: (item: T) => number | undefined,
) {
  if (price(current) != null) return null;
  let best: { slug: string; name: string; cents: number } | null = null;
  for (const item of variants) {
    // Some barcodes share an identical display name. A shopper must be able
    // to see what changed before following the link.
    if (item.slug === current.slug || item.name.trim().toLowerCase() === current.name.trim().toLowerCase()) continue;
    const cents = price(item);
    if (cents != null && cents > 0 && (!best || cents < best.cents))
      best = { slug: item.slug, name: item.name, cents };
  }
  return best;
}
