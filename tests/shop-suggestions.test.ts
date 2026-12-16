import test from "node:test";
import assert from "node:assert/strict";
import type { Product } from "../src/lib/types";
import { availableVariant, shopSuggestions } from "../src/lib/shop-suggestions";

const item = (slug: string, market = "US", st = "in") => ({
  slug, name: slug, offers: { [market]: [{ s: "shop", st }] } as Product["offers"],
});

test("prefer available products in shared markets, varied families and recent shopping activity", () => {
  const rows = [item("rare"), item("a1"), item("a2"), item("b"), item("c", "UK"), item("gone", "US", "out")];
  const picks = shopSuggestions(rows, ["US"], p => p.slug !== "rare", p => p.slug[0], { a2: [5, 2], gone: [200, 200] });
  assert.deepEqual(picks.map(p => p.slug), ["a2", "b", "rare", "c", "a1"]);
  assert.equal(rows[0].slug, "rare");
});

test("offer another variant only if this one has no local price", () => {
  const p = item("original");
  const options = [p, item("larger"), item("smaller"), item("sold")];
  assert.equal(availableVariant(p, options, () => 500), null);
  assert.equal(availableVariant(p, options, () => undefined), null);
  assert.deepEqual(availableVariant(p, options, x => ({ larger: 800, smaller: 400, sold: 0 } as Record<string, number>)[x.slug]),
    { slug: "smaller", name: "smaller", cents: 400 });
});

test("do not advertise an indistinguishable barcode as a different variant", () => {
  const p = item("small");
  const duplicate = { ...item("barcode"), name: " Small " };
  assert.equal(availableVariant(p, [duplicate], x => x === p ? undefined : 300), null);
});
