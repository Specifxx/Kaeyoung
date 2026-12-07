// What the homepage shows in each region, in one place (owner, 2026-11-19: "all the items on the homepage … are the
// priority items and they must get eBay quota and they must have eBay prices and Amazon prices first"). The page
// (src/app/page.tsx), the eBay plan (scripts/ebay-import.ts) and the Amazon ASIN search and price fetch
// (scripts/amazon-asins.ts, scripts/fetch-amazon-prices.ts) all read it, so the products a visitor sees on the
// homepage are exactly the ones searched first. Pure over the product list; never used to order prices.
import type { RegionCode } from "@/site";
import { dealsIn, newestIn } from "./data";
import { homeFeaturedIn } from "./featured";
import { heroPicks } from "./hero-picks";
import { rankProducts } from "./home-demand";
import { popularNow } from "./ratings";
import { hotFirst, hotNow } from "./hype";
import type { Product } from "./types";

export interface HomeShelves {
  /** Hot right now (owner, 2026-12-07; lib/hype-score.ts): no price floor, what is hot is what gets the click. */
  hot: Product[];
  pop: Product[];
  deals: Product[];
  fresh: Product[];
}

/** The homepage's three shelves in a region: Popular, Biggest savings, New arrivals (eight each). */
export function homeShelves(region: RegionCode, all: Product[]): HomeShelves {
  // Only products of about US$75 or more are featured here (owner, 2026-11-12, lib/featured.ts).
  const feat = homeFeaturedIn(region, all);
  // Most likely to earn first (owner, 2026-11-18; lib/home-rank.ts): three times as many ranked, eight shown. New stays newest first.
  const hot = hotNow(region, 8, all);
  const shown = new Set(hot.map((f) => f.ean));
  return {
    hot,
    // Not the same eight twice: the Popular shelf carries on where the hot shelf stops.
    pop: rankProducts(popularNow(region, 32, feat).filter((f) => !shown.has(f.ean)).slice(0, 24), region).slice(0, 8),
    // Hot products with a price gap first: a saving on something people want now.
    deals: hotFirst(rankProducts(dealsIn(region, 24, feat).map((d) => d.f), region), (f) => f).slice(0, 8),
    fresh: newestIn(region, 8, feat),
  };
}

/** Every product the homepage shows in a region (the hero's pair and the three shelves), by barcode. */
export function homeEans(region: RegionCode, all: Product[]): Set<string> {
  const s = homeShelves(region, all);
  return new Set([...heroPicks(region, all).map((p) => p.f), ...s.hot, ...s.pop, ...s.deals, ...s.fresh].map((f) => f.ean));
}
