// Mobile test fixes, 2026-12-02 (DexCompare.io Mobile Test Report, BUG-01 to BUG-08, propagated to this site).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import React, { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PriceRows, type RowData } from "../src/components/PriceRows";

// tsx compiles the components with the classic JSX transform (tsconfig "preserve"): give them React.
(globalThis as unknown as { React: typeof React }).React = React;

const row = (over: Partial<RowData>): RowData => ({
  name: "Shop",
  sub: null,
  price: "$10.00",
  status: "in",
  href: "https://example.com/p",
  paid: false,
  event: { source: "shop", region: "us", placement: "table" },
  ...over,
});
const html = (pinned: RowData[], stores: RowData[]) =>
  renderToStaticMarkup(createElement(PriceRows, { pinned, stores }));
const fiveHoursAgo = new Date(Date.now() - 5 * 3_600_000).toISOString();

test("BUG-02: the cheapest row leads, eBay and Amazon sit at the top as ordinary rows, stores come next, no Sponsored box", () => {
  const ebay = row({ name: "eBay", brand: "ebay", paid: true, sponsored: true, price: "$9.00", cart: { title: "x", image: null, priceCents: 900, currency: "USD" }, event: { source: "ebay", region: "us", placement: "table_pinned" } });
  const dear = row({ name: "Dear", price: "$12.00", total: "$14.00", totalCents: 1400, cart: { title: "x", image: null, priceCents: 1200, currency: "USD" }, event: { source: "dear", region: "us", placement: "table" } });
  const cheap = row({ name: "Cheap", price: "$10.00", total: "$11.00", totalCents: 1100, cart: { title: "x", image: null, priceCents: 1000, currency: "USD" }, event: { source: "cheap", region: "us", placement: "table" } });
  const out = html([ebay], [dear, cheap]);
  assert.doesNotMatch(out, /Sponsored/);
  assert.ok(out.indexOf("Cheap") < out.indexOf("Dear"), "stores cheapest first");
  assert.ok(out.indexOf("eBay") < out.indexOf("Cheap"), "paid rows sit at the top, above the stores");
});

test("only eBay and Amazon sit above the stores; a priced partner row ranks by price under the cheapest store; search-only partners are one line below (owner, 2026-12-08)", () => {
  const cart = (c: number) => ({ title: "x", image: null, priceCents: c, currency: "USD" });
  const ebay = row({ name: "eBay", brand: "ebay", paid: true, sponsored: true, price: "$9.00", cart: cart(900), event: { source: "ebay", region: "us", placement: "table_pinned" } });
  const amazon = row({ name: "Amazon", brand: "amazon", paid: true, sponsored: true, check: true, price: null, status: null, event: { source: "amazon", region: "us", placement: "check_amazon" } });
  const partner = row({ name: "PartnerFeed", paid: true, sponsored: true, price: "$9.50", cart: cart(950), event: { source: "stylevana", region: "us", placement: "table_pinned" } });
  const cheap = row({ name: "CheapStore", price: "$10.00", cart: cart(1000), event: { source: "cheap", region: "us", placement: "table" } });
  const dear = row({ name: "DearStore", price: "$12.00", cart: cart(1200), event: { source: "dear", region: "us", placement: "table" } });
  const search = (name: string, paid: boolean) => row({ name, paid, price: null, status: null, href: `https://example.com/${name}`, event: { source: name.toLowerCase(), region: "us", placement: "table_overseas" } });
  const out = renderToStaticMarkup(createElement(PriceRows, { pinned: [ebay, amazon, partner], stores: [dear, cheap], overseas: [search("SearchOne", false), search("SearchTwo", true)], overseasTo: "the US" }));
  const at = (t: string) => out.indexOf(t);
  assert.ok(at("eBay") < at("Amazon") && at("Amazon") < at("CheapStore"), "eBay and Amazon lead");
  assert.ok(at("CheapStore") < at("PartnerFeed") && at("PartnerFeed") < at("DearStore"), "the partner's price ranks with the stores, never above the cheapest store");
  assert.ok(at("DearStore") < at("data-also-search") && at("data-also-search") < at("SearchOne"), "search-only partners sit under every price");
  assert.equal((out.split("data-also-search")[0].match(/mo-row/g) ?? []).length, 5, "five rows: two marketplaces, two stores, one priced partner");
  assert.match(out, /href="https:\/\/example\.com\/SearchTwo"[^>]*rel="sponsored noopener"/, "a paid search link is still rel sponsored");
  assert.match(out, /SearchTwo<span[^>]*>· Paid link/, "and still labelled");
});

test("BUG-02: a cheapest eBay row leads the list with the big BEST PRICE tag", () => {
  const ebay = row({ name: "eBay", brand: "ebay", paid: true, sponsored: true, highlight: true, bestTag: true, price: "$8.00", cart: { title: "x", image: null, priceCents: 800, currency: "USD" }, event: { source: "ebay", region: "us", placement: "table_pinned" } });
  const store = row({ name: "Cheap", price: "$10.00", totalCents: 1000, cart: { title: "x", image: null, priceCents: 1000, currency: "USD" }, event: { source: "cheap", region: "us", placement: "table" } });
  const out = html([ebay], [store]);
  assert.match(out, /Best price/);
  assert.match(out, /bg-save px-2\.5 py-1 text-sm/, "the big tag, not the small neutral chip");
  assert.ok(out.indexOf("eBay") < out.indexOf("Cheap"), "the cheapest row leads");
});

test("BUG-05: the delivered total is the main price, the item price sits under it, and the list says so", () => {
  const out = html([], [row({ price: "$10.00", total: "$12.50", totalCents: 1250, cart: { title: "x", image: null, priceCents: 1000, currency: "USD" } })]);
  assert.match(out, /Sorted by total incl\. shipping/);
  assert.match(out, /\$12\.50/);
  assert.match(out, /item \$10\.00/);
});

test("BUG-08: stock reads 'In stock as of X hours ago', never a bare 'In stock'", () => {
  const out = html([], [row({ checkedAt: fiveHoursAgo })]);
  assert.match(out, /In stock as of/);
  assert.match(out, /5 hours ago/);
  assert.doesNotMatch(out, />In stock</);
});

test("BUG-01: a checkout link, if one ever appears, is labelled 'Go to checkout'", () => {
  const out = html([], [row({ name: "Store", checkout: true })]);
  assert.match(out, /Go to checkout/);
  assert.doesNotMatch(out, />Shop </);
});

test("BUG-02: the Amazon row takes the same button style as the other rows", () => {
  const out = html([row({ name: "Amazon", brand: "amazon", paid: true, sponsored: true, check: true, price: null, status: null, event: { source: "amazon", region: "us", placement: "check_amazon" } })], [row({})]);
  assert.doesNotMatch(out, /btn-amazon/);
  // Owner, 2026-12-05: the paid row's button is the store row's button (no btn-buy on a non-highlighted row).
  assert.doesNotMatch(out, /btn-buy/);
  assert.match(out, /pr-b border border-line bg-card text-ink/);
});

test("BUG-03: the search input is 16px, so a phone never zooms in and clips the query", () => {
  const box = readFileSync(new URL("../src/components/SearchBox.tsx", import.meta.url), "utf8");
  assert.match(box, /text-base/);
  assert.doesNotMatch(box, /: "text-sm"/);
});

test("BUG-04: the filters sit behind a Filters button on phones", () => {
  const browse = readFileSync(new URL("../src/components/Browse.tsx", import.meta.url), "utf8");
  assert.match(browse, /Filters\{activeFilters/);
  assert.match(browse, /hidden sm:contents/);
});

test("BUG-05/08: the table wires totals and last-checked times into every row", () => {
  const table = readFileSync(new URL("../src/components/PriceTable.tsx", import.meta.url), "utf8");
  assert.match(table, /bestTotalIn\(f, region\)/);
  assert.match(table, /deliveredTotalOf\(o, region\)/);
  assert.match(table, /checkedAt = getMeta\(\)\?\.updatedAt/);
  assert.match(table, /checkedAt: ebay\?\.at \?\? checkedAt/);
  assert.match(table, /totalCents != null && totalCents !== o\.p \? money\(totalCents, region\) : null/);
});

test("BUG-01: no checkout permalink is built anywhere in the buy path", () => {
  const aff = readFileSync(new URL("../src/lib/affiliate.ts", import.meta.url), "utf8");
  assert.doesNotMatch(aff, /\/cart\/\$\{o\.v\}/);
  assert.match(aff, /return \{ href: storeUrl\(o\.s, o\.u\), to: "product" \}/);
});
