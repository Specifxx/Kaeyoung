// What is hot now (lib/hype-score.ts; owner, 2026-12-07). Pure rules, and the seed's own promises.
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { HYPE_SEEDS } from "../src/content/hype-seed";
import { handleOf, hotCollections, hypeScores, isHotScore, listFromHandles, listScores, mergeHype, placePoints, seeded, HYPE_TOP, type HypeFile } from "../src/lib/hype-score";

const today = "2026-12-07";

test("a shop's best-seller and trending collections are picked, a brand's or a sale's never", () => {
  const picked = hotCollections([
    { handle: "cosrx-best-sellers", products_count: 40 },
    { handle: "best-sellers", products_count: 97 },
    { handle: "40-off-saturday-skin-best-sellers", products_count: 30 },
    { handle: "soko-glam-best-of-beauty-awards", products_count: 134 },
    { handle: "trending-now", products_count: 30 },
    { handle: "tiktok-viral", products_count: 20 },
    { handle: "new-makeup", products_count: 12 },
    { handle: "bestsellers", products_count: 3 },
  ]);
  assert.deepEqual(picked, ["best-sellers", "tiktok-viral"]);
  assert.deepEqual(hotCollections([{ handle: "skincare" }, { handle: "sale" }]), []);
});

test("a list is the shop's own order, through the barcodes the import matched", () => {
  const by = new Map([["snail-essence", ["8809416470009"]], ["relief-sun", ["8809968130017", "8809968130024"]]]);
  assert.deepEqual(listFromHandles(["relief-sun", "unknown", "Snail-Essence", "relief-sun"], by), [["8809968130017", "8809968130024"], ["8809416470009"]]);
  assert.equal(handleOf("https://shop.example/products/Relief-Sun?variant=1"), "relief-sun");
  assert.equal(handleOf("https://shop.example/pages/about"), null);
});

test("points fall with the place, lists age out, and two shops beat one", () => {
  assert.equal(placePoints(0), 1);
  assert.ok(Math.abs(placePoints(HYPE_TOP - 1) - 0.3) < 1e-9);
  assert.equal(placePoints(HYPE_TOP), 0);
  const file: HypeFile = {
    at: today,
    lists: {
      a: { at: today, from: ["best-sellers"], eans: [["1"], ["2"]] },
      b: { at: "2026-12-05", from: ["best-sellers"], eans: [["2"], ["3"]] },
      old: { at: "2026-11-20", from: ["best-sellers"], eans: [["9"]] },
    },
  };
  const s = listScores(file, today);
  assert.equal(s.get("2")!.stores, 2);
  assert.ok(s.get("2")!.points > s.get("1")!.points);
  assert.equal(s.has("9"), false, "a list over a week old is not used");
  assert.equal(isHotScore(s.get("1")), true, "one shop's number one is hot");
  assert.equal(isHotScore({ stores: 1, points: placePoints(30), seed: false }), false, "thirtieth at one shop is not");
  assert.equal(isHotScore(undefined), false);
});

test("a seed names the product, not its mini, and lapses after 60 days", () => {
  const f = { ean: "1", brand: "COSRX", name: "COSRX Advanced Snail 96 Mucin Power Essence 100ml" };
  const mini = { ean: "2", brand: "COSRX", name: "COSRX Advanced Snail 96 Mucin Power Essence Mini 30ml" };
  assert.equal(seeded(f, HYPE_SEEDS, today), true);
  assert.equal(seeded(mini, HYPE_SEEDS, today), false);
  assert.equal(seeded({ brand: "Beauty of Joseon", name: "Beauty of Joseon Relief Sun: Rice + Probiotics 50ml" }, HYPE_SEEDS, today), true, "a 50 ml full size is not a mini");
  assert.equal(seeded({ brand: "Anua", name: "Anua Heartleaf Pore Control Cleansing Oil (20ml)" }, HYPE_SEEDS, today), false);
  assert.equal(seeded(f, HYPE_SEEDS, "2027-03-01"), false);
  const scores = hypeScores([f, mini], null, HYPE_SEEDS, today);
  assert.equal(isHotScore(scores.get("1")), true);
  assert.equal(scores.has("2"), false);
  for (const s of HYPE_SEEDS) {
    assert.match(s.seen, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(s.source.length > 5, "every seed says where it came from");
  }
});

test("a store not read today keeps its list for a week, then loses it", () => {
  const prev: HypeFile = { at: "2026-12-06", lists: { a: { at: "2026-12-06", from: ["x"], eans: [["1"]] }, gone: { at: "2026-11-25", from: ["x"], eans: [["2"]] } } };
  const m = mergeHype(prev, { b: { at: today, from: ["best-sellers"], eans: [["3"]] }, empty: { at: today, from: ["x"], eans: [] } }, today);
  assert.deepEqual(Object.keys(m.lists), ["a", "b"]);
});

test("hype orders lists of products only: no price code reads it", () => {
  for (const f of ["src/lib/affiliate.ts", "src/lib/alert-feed.ts", "src/lib/merge.ts", "src/lib/import/shopify.ts"]) {
    assert.doesNotMatch(fs.readFileSync(f, "utf8"), /hype/i, `${f} must not read hype`);
  }
  const page = fs.readFileSync("src/app/page.tsx", "utf8");
  assert.ok(page.indexOf("Hot right now") < page.indexOf("Popular ${r.phrase}"), "the hot shelf leads the home page");
});
