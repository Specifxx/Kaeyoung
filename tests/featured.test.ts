// Featured products are about US$20 or more (owner, 2026-11-06): the homepage rows, the hero and the eBay plan.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { featureMin, featuredIn, isFeatured, isHomeFeatured, homeMin } from "../src/lib/featured";
import { planEbay } from "../src/lib/ebay";
import type { Product } from "../src/lib/types";

const prod = (ean: string, region: "US" | "AU", prices: number[], st: ("in" | "out")[] = []): Product => ({
  ean, slug: ean, name: ean, brand: "b", b: "b", cat: "serums", size: "50ml", img: null, first: "2026-10-30",
  offers: { [region]: prices.map((p, i) => ({ s: `s${i}`, p, st: st[i] ?? "in", u: "https://x" })) },
} as Product);

test("about US$20 in every currency, judged on the cheapest in-stock price", () => {
  assert.equal(featureMin("US"), 2000);
  assert.ok(featureMin("AU") > 2000);
  assert.ok(isFeatured(prod("a", "US", [2000, 2500]), "US"));
  assert.ok(!isFeatured(prod("b", "US", [1999, 2500]), "US"));
  assert.ok(isFeatured(prod("c", "US", [900, 2500], ["out", "in"]), "US"), "a sold-out cheap store does not count");
  assert.ok(!isFeatured(prod("d", "AU", [2500, 2600]), "AU"), "A$25 is under US$20");
  assert.ok(!isFeatured(prod("e", "US", [2500]), "AU"));
  assert.deepEqual(featuredIn("US", [prod("x", "US", [1000]), prod("y", "US", [5000])]).map((f) => f.ean), ["y"]);
});

test("eBay calls go only to featured products", () => {
  const list = [prod("cheap", "US", [1000, 1100]), prod("dear", "US", [5000, 5200])];
  const plan = planEbay(list, {}, ["US"], 10, undefined, "2026-11-06", undefined, isFeatured);
  assert.deepEqual(plan.map((p) => p.f.ean), ["dear"]);
  const src = fs.readFileSync("scripts/ebay-import.ts", "utf8");
  assert.match(src, /isFeatured\(f, r\)/);
});

test("the homepage rows read the featured list", () => {
  const src = fs.readFileSync("src/lib/home-shelves.ts", "utf8");
  assert.match(src, /homeFeaturedIn\(region/);
  // Popular still reads the featured list; the hot shelf above it (2026-12-07) is taken out so no product shows twice.
  assert.match(src, /rankProducts\(popularNow\(region, 32, feat\)\.filter\(\(f\) => !shown\.has\(f\.ean\)\)\.slice\(0, 24\), region\)\.slice\(0, 8\)/);
  // The page, the eBay plan and the Amazon search and fetch all read the same shelves (owner, 2026-11-19).
  assert.match(fs.readFileSync("src/app/page.tsx", "utf8"), /homeShelves\(r\.code, all\)/);
  for (const f of ["scripts/ebay-import.ts", "scripts/amazon-asins.ts", "scripts/fetch-amazon-prices.ts"]) assert.match(fs.readFileSync(f, "utf8"), /homeEans\(/, f);
});

test("the homepage floor is higher than the featured floor in every region", () => {
  for (const r of ["US", "UK", "CA", "AU", "NZ", "EU"] as const) if (homeMin(r) > 0) assert.ok(homeMin(r) >= featureMin(r), r);
  assert.ok(isHomeFeatured(prod("h", "US", [3000, 3500]), "US"));
  assert.ok(!isHomeFeatured(prod("l", "US", [2999, 3500]), "US"));
});
