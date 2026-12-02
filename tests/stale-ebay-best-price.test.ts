// Owner, 2026-12-02: eBay prices stay when a search finds nothing, with their last-checked time; and the cheapest-price
// header shows the cheapest priced row, eBay or Amazon included when one genuinely beats the cheapest store.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import React, { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { isEbayStale, shortDate } from "../src/lib/ebay";
import { PriceRows, type RowData } from "../src/components/PriceRows";

// tsx compiles the components with the classic JSX transform (tsconfig "preserve"): give them React.
(globalThis as unknown as { React: typeof React }).React = React;

test("an eBay price is stale only when its verified date is before today", () => {
  assert.equal(isEbayStale("2026-12-01", "2026-12-02"), true);
  assert.equal(isEbayStale("2026-12-02", "2026-12-02"), false, "verified today: fresh");
  assert.equal(isEbayStale(undefined, "2026-12-02"), false, "no date kept: says nothing, never stale");
  assert.equal(isEbayStale("2026-11-30", "2026-12-02"), true);
  assert.equal(shortDate("2026-11-30"), "30 Nov");
});

test("the import keeps the last eBay price when a search finds nothing, and stamps a fresh pick with today", () => {
  const src = fs.readFileSync("scripts/ebay-import.ts", "utf8");
  assert.match(src, /if \(pick\) entry\[region\] = \{ \.\.\.pick, at: today \};/);
  assert.doesNotMatch(src, /else delete entry\[region\];/, "a missed search must not delete the last price");
  const types = fs.readFileSync("src/lib/types.ts", "utf8");
  assert.match(types, /at\?: string;/, "EbayPick carries the verified date");
});

test("a stale eBay row says when it was last checked, a fresh one says nothing", () => {
  const row = (over: Partial<RowData> = {}): RowData => ({
    name: "eBay",
    sub: "New, free postage · last checked 30 Nov",
    price: "$178.88",
    status: "in",
    href: "https://www.ebay.com/itm/1",
    paid: true,
    brand: "ebay",
    event: { source: "ebay", region: "us", placement: "table_pinned" },
    ...over,
  });
  const out = renderToStaticMarkup(createElement(PriceRows, { pinned: [row()], stores: [] }));
  assert.match(out, /last checked 30 Nov/);
  assert.match(out, /\$178\.88/, "the last price is still shown");
  const fresh = renderToStaticMarkup(createElement(PriceRows, { pinned: [row({ sub: "New, free postage" })], stores: [] }));
  assert.doesNotMatch(fresh, /last checked/);
  const table = fs.readFileSync("src/components/PriceTable.tsx", "utf8");
  assert.match(table, /isEbayStale\(ebay\.at, today\)/);
});

test("priceRows returns the cheapest priced row, and the product page header shows it", () => {
  const table = fs.readFileSync("src/components/PriceTable.tsx", "utf8");
  assert.match(table, /cheapest: winner \?\? bestStoreRow/);
  // No store in stock: the cheapest priced eBay or Amazon row is still the cheapest price there is.
  assert.match(table, /: priced\.sort\(\(a, b\) => a\.cart!\.priceCents - b\.cart!\.priceCents\)\[0\] \?\? null;/);
  const page = fs.readFileSync("src/app/product/[slug]/page.tsx", "utf8");
  assert.match(page, /const rows = priceRows\(f, r\.code, ebay\[r\.code\]\);/);
  assert.match(page, /const pinWin = cheapest && rows\.pinned\.includes\(cheapest\) \? cheapest : null;/);
  assert.match(page, /\{pinWin \? "Lowest price" : "Lowest store price"\}/, "the hero names the cheapest row, not the cheapest store");
  assert.match(page, /Shop at \{pinWin\.name\}/, "the hero's button goes to the cheapest row");
});

test("quick view draws the pinned eBay and Amazon rows larger, best price still most prominent", () => {
  // Owner, 2026-12-02: the quick view ads were a bit small. The pinned rows get a bigger price, a bigger Shop button and
  // more room, on phones and desktops alike; the store rows are untouched.
  const rows = fs.readFileSync("src/components/PriceRows.tsx", "utf8");
  assert.match(rows, /large = false \}: RowsData & \{ large\?: boolean \}/);
  assert.match(rows, /className=\{large \? "space-y-2 qv-pins" : "space-y-2"\}/);
  assert.match(rows, /<Row key=\{r\.name\} \{\.\.\.r\} large=\{large\} \/>/);
  assert.match(rows, /<AmazonPrice[^>]*large=\{large\} \/>/);
  const css = fs.readFileSync("src/app/globals.css", "utf8");
  assert.match(css, /\.qv-pins \.pr \{\n    @apply px-4 py-4;/);
  assert.match(css, /\.qv-pins \.pr-p \{\n    @apply text-xl;/);
  assert.match(css, /\.qv-pins \.pr-b \{\n    @apply min-h-12 px-5 py-2\.5 text-base;/);
  assert.match(fs.readFileSync("src/components/QuickView.tsx", "utf8"), /<PriceRows \{\.\.\.rows\} large \/>/);
  assert.match(fs.readFileSync("src/components/AmazonPrice.tsx", "utf8"), /large \? "text-xl" : "text-lg"/);
  // The best-price row stays the most prominent: its green ground and Best price tag are untouched by the large treatment.
  assert.match(rows, /highlight && !check \? "border-save\/50 bg-save\/5" : "border-line bg-card"/);
  assert.match(rows, /plainBest && <BestTag hint=\{bestHint\} \/>/);
});
