// The site's hype, read at BUILD time only (like lib/ratings.ts): data/public/hype.json (the shops' best-seller lists, written
// by the daily import) plus the dated seed. See lib/hype-score.ts for the rules. Never used to order prices.
import fs from "node:fs";
import path from "node:path";
import type { RegionCode } from "@/site";
import { HYPE_SEEDS } from "@/content/hype-seed";
import { getProducts, orderableIn } from "./data";
import { hypeScores, isHotScore, type HypeFile, type HypeScore } from "./hype-score";
import type { Product } from "./types";

const DIR = path.resolve(process.cwd(), process.env.KY_DATA_DIR || "data/public");
let cache: Map<string, HypeScore> | null = null;

export function getHypeFile(): HypeFile | null {
  try {
    return JSON.parse(fs.readFileSync(path.join(DIR, "hype.json"), "utf8")) as HypeFile;
  } catch {
    return null;
  }
}

function scores(): Map<string, HypeScore> {
  if (!cache) cache = hypeScores(getProducts(), getHypeFile(), HYPE_SEEDS, new Date().toISOString().slice(0, 10));
  return cache;
}

/** A product's hype points (0 when nothing says it is hot). */
export const hypeOf = (f: Pick<Product, "ean">): number => scores().get(f.ean)?.points ?? 0;

export const isHot = (f: Pick<Product, "ean">): boolean => isHotScore(scores().get(f.ean));

const inStockStores = (f: Product, region: RegionCode) => new Set((f.offers[region] ?? []).filter((o) => o.st !== "out").map((o) => o.s)).size;

/**
 * What is hot now and can be ordered in the region today, hottest first: with a photo, one entry per product name (a second
 * barcode of the same thing is skipped) and at most two per brand, so the shelf reads as the market rather than one brand.
 */
export function hotNow(region: RegionCode, limit = 8, list: Product[] = getProducts()): Product[] {
  const ranked = orderableIn(region, list)
    .filter((f) => f.img && isHot(f))
    .map((f) => ({ f, h: hypeOf(f), s: inStockStores(f, region) }))
    .sort((a, b) => b.h - a.h || b.s - a.s || a.f.name.localeCompare(b.f.name));
  const names = new Set<string>();
  const brands = new Map<string, number>();
  const out: Product[] = [];
  for (const { f } of ranked) {
    if (out.length === limit) break;
    const name = f.name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    if (names.has(name) || (brands.get(f.b) ?? 0) >= 2) continue;
    names.add(name);
    brands.set(f.b, (brands.get(f.b) ?? 0) + 1);
    out.push(f);
  }
  return out;
}

/** A list with its hot products first, each group in the order it came. */
export const hotFirst = <T,>(list: readonly T[], of: (t: T) => Pick<Product, "ean">): T[] => [...list.filter((t) => isHot(of(t))), ...list.filter((t) => !isHot(of(t)))];
