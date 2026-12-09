// The low-traction cull (lib/focus.ts, owner 2026-11-07): which products are listed, and where a culled URL goes.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import { retireHubs } from "../src/lib/retired-hubs";
import { demandSlugs, focusCatalog, widelyStocked } from "../src/lib/focus";
import type { Offer, Product } from "../src/lib/types";

const o = (s: string, st: Offer["st"] = "in"): Offer => ({ s, p: 1000, st, u: "https://x" });
const P = (slug: string, offers: Product["offers"]) => ({ ean: slug, slug, name: slug, brand: "B", b: "b", cat: "serums", size: null, img: null, first: "2026-11-01", offers }) as unknown as Product;

test("widely stocked: three stores selling today in one region, or two in two regions", () => {
  assert.equal(widelyStocked({ offers: { US: [o("a"), o("b"), o("c")] } }), true);
  assert.equal(widelyStocked({ offers: { US: [o("a"), o("b")], UK: [o("c"), o("d")] } }), true);
  assert.equal(widelyStocked({ offers: { US: [o("a"), o("b")], UK: [o("c")] } }), false);
  assert.equal(widelyStocked({ offers: { US: [o("a"), o("b"), o("c", "out")] } }), false, "a sold-out store does not count");
});

test("search demand keeps a page; the rest is culled to its category", () => {
  const { listed, culled } = focusCatalog([P("wide", { US: [o("a"), o("b"), o("c")] }), P("thin", { US: [o("a"), o("b")] }), P("searched", { US: [o("a")] })], new Set(["searched"]));
  assert.deepEqual(listed.map((p) => p.slug), ["wide", "searched"]);
  assert.deepEqual(culled, { thin: "serums" });
  assert.deepEqual([...demandSlugs({ "/product/a": [1, 1, 3], "/product/b": [0, 10, 5], "/product/c": [0, 9, 5], "/serums": [9, 99, 1] })].sort(), ["a", "b"]);
});

test("the import applies it, the half-size guard reads the merged count, and a culled page 301s", () => {
  const imp = fs.readFileSync("scripts/import.ts", "utf8");
  assert.match(imp, /const demand = readDemand\(\);/);
  assert.match(imp, /focusCatalog\(merged, demand\)/);
  assert.match(imp, /prevMeta\?\.merged \?\? prevProducts\.length/);
  assert.match(imp, /\}\), merged, today\);/);
  assert.match(fs.readFileSync("src/app/product/[slug]/page.tsx", "utf8"), /culledTarget\(params\.slug\)/);
});

test("the 301 map is sticky: a product that leaves the merge keeps a target, a relisted one leaves the map", async () => {
  const { stickyCulled } = await import("../src/lib/focus");
  const map = stickyCulled({ today: "men" }, new Set(["back"]), { old: "women", back: "women" }, [{ slug: "gone", cat: "unisex" as never }], ["ever-eau-de-parfum", "back"], () => "guess");
  assert.deepEqual(map, { "ever-eau-de-parfum": "guess", gone: "unisex", old: "women", today: "men" });
  const imp = fs.readFileSync("scripts/import.ts", "utf8");
  assert.match(imp, /stickyCulled\(culled, listedSlugs, read<Record<string, string>>\("public\/culled\.json", \{\}\), prevProducts, Object\.values\(state\.slugs\)/);
});

test("a culled product URL is redirected by the layout, which is what sets the status (the page streams)", () => {
  const layout = fs.readFileSync("src/app/product/[slug]/layout.tsx", "utf8");
  assert.ok(layout.indexOf("permanentRedirect(to)") > 0 && layout.indexOf("permanentRedirect(to)") < layout.indexOf("notFound();"), "redirect before the 404");
});

test("hub pages that vanish keep a redirect: retired = ever published and not live now; one that returns leaves", () => {
  const h = (brands: string[], n = 3) => ({ brands, ingredients: ["niacinamide"], concerns: ["acne"], catPages: { serums: n } });
  const d1 = retireHubs(null, h(["cosrx", "anua", "tonymoly"], 30));
  assert.deepEqual(d1.retired.brands, []);
  const d2 = retireHubs(d1, { ...h(["anua"], 18), ingredients: [], concerns: [] });
  assert.deepEqual(d2.retired.brands, ["cosrx", "tonymoly"]);
  assert.deepEqual(d2.retired.ingredients, ["niacinamide"]);
  assert.deepEqual(d2.retired.concerns, ["acne"]);
  assert.equal(d2.retired.catPages.serums, 30, "the highest page ever published");
  const d3 = retireHubs(d2, h(["anua", "cosrx"], 19));
  assert.deepEqual(d3.retired.brands, ["tonymoly"], "a brand that is back is a page again; one still gone stays retired");
  // next.config.js serves them: a few rules with many slugs each, a real Location, never a rule over a live page or a slug
  // next.config.js already sends elsewhere.
  const { hubRedirects, MAX_SOURCE } = createRequire(import.meta.url)("../retired-hub-redirects.js");
  const rules = hubRedirects(d2) as { source: string; destination: string; permanent: boolean }[];
  assert.deepEqual(rules, [
    { source: "/brands/:slug(cosrx|tonymoly)", destination: "/brands", permanent: true },
    { source: "/ingredients/:slug(niacinamide)", destination: "/ingredients", permanent: true },
    { source: "/skin-concerns/:slug(acne)", destination: "/skin-concerns", permanent: true },
    { source: `/serums/page/:n(${Array.from({ length: 12 }, (_, i) => i + 19).join("|")})`, destination: "/serums", permanent: true },
  ]);
  assert.deepEqual(hubRedirects(d2, { brands: ["cosrx"] })[0].source, "/brands/:slug(tonymoly)");
  const many = hubRedirects({ live: h([]), retired: { ...h(Array.from({ length: 600 }, (_, i) => `brand-number-${i}`)), ingredients: [], concerns: [] } });
  assert.ok(many.length > 1 && many.length < 10 && many.every((r: { source: string }) => r.source.length <= MAX_SOURCE + 40), "chunked into a few rules");
  assert.deepEqual(hubRedirects(null), []);
  const { culledRedirects } = createRequire(import.meta.url)("../retired-hub-redirects.js");
  assert.deepEqual(culledRedirects({ b: "serums", a: "serums", o: "other", "Bad Slug": "serums" }), [
    { source: "/product/:slug(o)", destination: "/", permanent: true },
    { source: "/product/:slug(a|b)", destination: "/serums", permanent: true },
  ]);
  assert.deepEqual(culledRedirects(null), []);
  // Never past the cap, whatever the map grows to (Vercel refuses a deployment over 2,048 redirects), and today's real map fits.
  const { MAX_CULLED_RULES, MAX_SOURCE: maxSource } = createRequire(import.meta.url)("../retired-hub-redirects.js");
  assert.ok(MAX_CULLED_RULES <= 600);
  const huge = Object.fromEntries(Array.from({ length: 60000 }, (_, i) => [`a-very-long-culled-product-slug-that-goes-on-and-on-number-${i}`, "serums"]));
  assert.equal(culledRedirects(huge).length, MAX_CULLED_RULES);
  assert.ok(culledRedirects(huge).every((r: { source: string }) => r.source.length < maxSource + 40 && r.source.length < 4096));
  assert.match(fs.readFileSync("next.config.js", "utf8"), /\.\.\.readCulledRedirects\(\),/);
  assert.match(fs.readFileSync("next.config.js", "utf8"), /\.\.\.readHubRedirects\(\{ brands: Object\.keys\(to\) \}\)/);
  const wf = fs.readFileSync(".github/workflows/import.yml", "utf8");
  assert.ok(wf.indexOf("hub-pages.ts before") < wf.indexOf("scripts/import.ts") && wf.indexOf("scripts/import.ts") < wf.indexOf("hub-pages.ts after"));
});

test("the ops monitor fails on an old URL that is a 404 or a redirect without its Location", async () => {
  const { judgeOldUrls } = await import("../scripts/ops-monitor");
  assert.equal(judgeOldUrls([["/product/a", 308, "/serums"], ["/brands/b", 308, "/brands"], ["/product/c", 200, null]]).status, "ok");
  assert.match(judgeOldUrls([["/product/a", 404, null]]).detail, /\/product\/a: HTTP 404/);
  assert.equal(judgeOldUrls([["/product/a", 308, null]]).status, "fail");
  assert.match(judgeOldUrls([["/product/a", 308, null]]).detail, /no Location/);
});
