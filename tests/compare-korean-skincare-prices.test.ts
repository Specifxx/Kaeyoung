// Compare Korean skincare prices landing page (SEO, 2026-12-02): the head page
// lists real counts from the site's own data, cheapest-first proof lists, and a FAQ.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { allSitemapUrls } from "../src/lib/sitemap";
import { TITLE_MAX, fitTitle } from "../src/lib/seo";
import { SITE } from "../src/site";
import { activeStores, bestIn, catCounts, dealsIn, getBrands, getProducts, orderableIn, productsOfCat } from "../src/lib/data";
import { popularNow } from "../src/lib/ratings";

const read = (p: string) => readFileSync(p, "utf8");
const PAGE = "src/app/compare-korean-skincare-prices/page.tsx";

test("compare Korean skincare prices: in the sitemap, title and description fit", () => {
  const urls = allSitemapUrls().map((x) => x.url);
  assert.ok(urls.includes(`${SITE.url}/compare-korean-skincare-prices`), "head page is in the sitemap");
  assert.equal(new Set(urls).size, urls.length, "no URL twice");
  assert.ok(urls.length < 600, `${urls.length} URLs`);
  const src = read(PAGE);
  const title = src.match(/title: "([^"]+)"/)![1];
  assert.equal(fitTitle(title), title, "title fits with the site suffix");
  assert.ok(`${title} | ${SITE.name}`.length <= TITLE_MAX, title);
  assert.match(title, /^Compare Korean skincare prices/);
  const desc = src.match(/description:\s*\n?\s*"([^"]+)"/)![1];
  assert.ok(desc.length <= 160, `${desc.length}: ${desc}`);
  assert.ok(src.includes('alternates: { canonical: "/compare-korean-skincare-prices" }'), "canonical is the page itself");
  assert.ok(src.includes("<Crumbs"), "breadcrumbs on the page");
  assert.ok(src.includes("faqLd(FAQ)"), "FAQPage JSON-LD for the printed FAQ");
});

test("compare Korean skincare prices: counts come from the site's own data", () => {
  const all = getProducts();
  assert.ok(all.length >= 4000, `products with offers: ${all.length}`);
  const brands = getBrands();
  assert.ok(brands.length >= 100, `brands: ${brands.length}`);
  assert.ok(Object.keys(activeStores()).length >= 50, `stores: ${Object.keys(activeStores()).length}`);
  const counts = catCounts();
  assert.equal(Object.values(counts).reduce((n, c) => n + c, 0), all.length, "step counts add up to the catalogue");
  assert.ok(counts.serums >= 500, `serums: ${counts.serums}`);
  // The by-brand section lists only brands with real depth.
  assert.ok(brands.slice(0, 12).every((b) => b.products.length >= 50), "top 12 brands each have 50+ products");
  assert.ok(productsOfCat("serums").length === counts.serums, "serums step matches its count");
});

test("compare Korean skincare prices: proof lists are cheapest first, dearest first, or most popular first", () => {
  for (const region of ["US", "UK", "CA", "AU", "NZ", "EU"] as const) {
    const inStock = orderableIn(region);
    assert.ok(inStock.length >= 1000, `${region} in stock: ${inStock.length}`);
    const pop = popularNow(region, 8);
    assert.equal(pop.length, 8, `${region} popular`);
    assert.ok(pop.every((f) => inStock.includes(f)), `${region} popular is in stock`);
    const deals = dealsIn(region, 8);
    assert.ok(deals.length >= 4, `${region} deals: ${deals.length}`);
    const spreads = deals.map((d) => d.spread);
    assert.deepEqual([...spreads].sort((a, b) => b - a), spreads, `${region} biggest savings first`);
    const pricey = inStock
      .map((f) => ({ f, b: bestIn(f, region) }))
      .filter((x) => x.b)
      .sort((a, b) => b.b!.offer.p - a.b!.offer.p)
      .slice(0, 8);
    const prices = pricey.map((x) => x.b!.offer.p);
    assert.deepEqual([...prices].sort((a, b) => b - a), prices, `${region} highest-priced first`);
    assert.ok(pricey[0].b!.offer.p >= 10000, `${region} priciest is a real dear product: ${pricey[0].b!.offer.p}`);
  }
});

test("compare Korean skincare prices: serum and K-beauty are sections, not second pages", () => {
  const src = read(PAGE);
  assert.ok(src.includes("Compare Korean serum prices"), "serum category is a section");
  assert.ok(src.includes('href="/serums"'), "serum section links to /serums");
  assert.ok(src.includes("Compare K-beauty prices"), "K-beauty is a section, not a duplicate page");
  assert.ok(!src.includes("compare-korean-serum-prices"), "no second serum page");
  assert.ok(!src.includes("compare-k-beauty-prices"), "no second K-beauty page");
  assert.ok(src.includes('href={`/brands/${b.slug}`}'), "by-brand section links to brand pages");
  for (const q of ["Where is the cheapest place to buy popular skincare and beauty products?", "Are the products genuine?", "Do the prices include shipping?", "Which countries do you compare?"]) {
    assert.ok(src.includes(q), q);
  }
});
