// Mobile test, 2026-12-02, BUG-02: the Amazon row takes the same button style as every other row (no amber standout with no
// price), and the quick view carries a real "See full page" button.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("no Amazon-amber button anywhere: the row uses the buy button like eBay", () => {
  const css = read("src/app/globals.css");
  assert.doesNotMatch(css, /\.btn-amazon/, "the amber class is gone");
  const rows = read("src/components/PriceRows.tsx");
  assert.doesNotMatch(rows, /btn-amazon/);
  // Owner, 2026-12-05: a paid row has the same button as a store row; only the Best price row is highlighted.
  assert.match(rows, /highlight \? "btn-buy" : "border border-line bg-card text-ink hover:border-soft"/);
  assert.doesNotMatch(rows, /brand \|\| highlight/);
});

test("the quick view's full-page link is a 48px button naming price history and details", () => {
  const qv = read("src/components/QuickView.tsx");
  const m = /<Link[^>]*data-qv-full-page[^>]*>([\s\S]*?)<\/Link>/.exec(qv);
  assert.ok(m, "the See full page button exists");
  assert.match(m[0], /min-h-12/);
  assert.match(m[1], /See full page: price history and details/);
});
