// Owner, 2026-11-18: withdrawing "eBay and Amazon are never the best price". A priced eBay or Amazon row strictly under the cheapest
// in-stock store's delivered total (and not more than 25% under it) carries the highlight and the big BEST PRICE tag, and leads the
// list; the row order is cheapest first, paid rows in a Sponsored section below (mobile fixes, 2026-12-02, BUG-02/05). Source guard.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../src/components/PriceTable.tsx", import.meta.url), "utf8");

test("a priced eBay or Amazon row under the cheapest store's delivered total takes the highlight and the BEST PRICE tag, never one far under it", () => {
  assert.match(src, /const BEST_MAX_UNDER_STORES = 0\.75;/);
  assert.match(src, /\(p\.brand === "ebay" \|\| p\.brand === "amazon"\) && p\.status === "in"/);
  assert.match(src, /p\.cart!\.priceCents < bestTotal! && p\.cart!\.priceCents >= bestTotal! \* BEST_MAX_UNDER_STORES/);
  assert.match(src, /winner\.bestTag = true;/);
  assert.match(src, /highlight: o === best && !winner && !plainBest,/, "only one row is highlighted");
});

test("the rows still go through orderRows; PriceRows draws cheapest first, paid rows blended in at the top (no Sponsored box)", () => {
  assert.match(src, /\.\.\.orderRows\(pinned, stores\)/);
  const rows = readFileSync(new URL("../src/components/PriceRows.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(rows, /aria-label="Sponsored"/);
  assert.match(rows, /Sorted by total incl\. shipping/);
});
