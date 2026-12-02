import { InlineAds } from "@/components/InlineAds";
import type { Metadata } from "next";
import Link from "next/link";
import { CATEGORIES, REGIONS, type RegionCode } from "@/site";
import { activeStores, bestIn, catCounts, dealsIn, getBrands, getProducts, orderableIn, productsOfCat, type Best } from "@/lib/data";
import { popularNow } from "@/lib/ratings";
import { TileGrid } from "@/components/ProductTile";
import { PageHead, Section } from "@/components/Section";
import { Crumbs, JsonLd, faqLd } from "@/lib/seo";
import type { Product } from "@/lib/types";

export const metadata: Metadata = {
  title: "Compare Korean skincare prices",
  description:
    "Compare Korean skincare prices across real K-beauty stores in the US, UK, Canada, Australia, New Zealand and Europe, matched by barcode, size by size.",
  alternates: { canonical: "/compare-korean-skincare-prices" },
};

const FAQ: [string, string][] = [
  [
    "Where is the cheapest place to buy popular skincare and beauty products?",
    "It depends on the product and where you live: a different store is cheapest for different products, and prices move every week. We compare every store's own price for the same barcode, size by size, every day, and show the cheapest in-stock store first for your country.",
  ],
  [
    "What counts as Korean skincare here?",
    "K-beauty is the core: Korean serums, essences, sunscreens, cleansers and moisturisers from brands like COSRX, Beauty of Joseon, SKIN1004 and Anua. The site also compares popular best-sellers alongside them, from CeraVe and The Ordinary to K-beauty, all matched by barcode.",
  ],
  [
    "Are the products genuine?",
    "We only list real beauty and skincare stores selling new, sealed product, never open marketplaces where fakes hide. A listing is matched only by the barcode on the box, so testers, samples, short-dated and damaged stock are left out.",
  ],
  [
    "Do the prices include shipping?",
    "No. They are each store's listed item price in its own currency, never converted. Shipping and free-delivery thresholds differ by store, so check the checkout before you buy.",
  ],
  [
    "Which countries do you compare?",
    "The United States, the United Kingdom, Canada, Australia, New Zealand and Europe. Each country compares only the stores that sell there in its own currency.",
  ],
  [
    "Why does the cheapest store change?",
    "Stores reprice and sell out through the week, so the cheapest in-stock store for a product changes. Prices are re-read every day, and each product keeps its price history, so you can tell a real deal from a usual price.",
  ],
];

/** Highest best price first, in-stock only: the dearest end of what is compared. */
function priciestIn(region: RegionCode, limit = 8): Product[] {
  return orderableIn(region)
    .map((f) => ({ f, b: bestIn(f, region) }))
    .filter((x): x is { f: Product; b: Best } => x.b !== null)
    .sort((a, b) => b.b.offer.p - a.b.offer.p || a.f.name.localeCompare(b.f.name))
    .slice(0, limit)
    .map((x) => x.f);
}

export default function CompareKoreanSkincarePrices() {
  const all = getProducts();
  const total = all.length;
  const brands = getBrands();
  const stores = Object.keys(activeStores()).length;
  const counts = catCounts();
  const topBrands = brands.slice(0, 12);
  const serumCount = counts.serums;
  const serums = productsOfCat("serums");
  return (
    <div className="mx-auto max-w-6xl px-4">
      <Crumbs items={[{ name: "Compare Korean skincare prices", path: "/compare-korean-skincare-prices" }]} />
      <PageHead
        eyebrow="Compare prices"
        title="Compare Korean skincare prices"
        sub={
          <>
            We compare {total.toLocaleString("en-US")} skincare and beauty products from {brands.length.toLocaleString("en-US")} brands across{" "}
            {stores.toLocaleString("en-US")} real stores in the US, UK, Canada, Australia, New Zealand and Europe, matched by the barcode on
            the box, size by size, every day. Prices show for your region; change it at the top.
          </>
        }
      />
      {REGIONS.map((r) => {
        const inStock = orderableIn(r.code);
        const regionStores = new Set(
          inStock.flatMap((f) => (f.offers[r.code] ?? []).filter((o) => o.st !== "out").map((o) => o.s)),
        ).size;
        const pop = popularNow(r.code, 8);
        const deals = dealsIn(r.code, 8).map((d) => d.f);
        const pricey = priciestIn(r.code, 8);
        return (
          <div key={r.code} className={`rp rp-${r.code}`}>
            <Section title={`Most popular ${r.phrase}`} sub={`${inStock.length.toLocaleString("en-US")} products in stock ${r.phrase} at ${regionStores} stores.`}>
              <TileGrid products={pop} region={r.code} />
            </Section>
            {deals.length > 0 && (
              <Section title={`Biggest savings ${r.phrase}`} sub="Largest gap between the cheapest and the dearest in-stock store.">
                <TileGrid products={deals} region={r.code} />
              </Section>
            )}
            {pricey.length > 0 && (
              <Section title={`Highest-priced in stock ${r.phrase}`} sub="The dearest end of what is compared, cheapest store first on each product.">
                <TileGrid products={pricey} region={r.code} />
              </Section>
            )}
          </div>
        );
      })}
      <Section title="Compare by routine step">
        <ul className="flex flex-wrap gap-2">
          {CATEGORIES.filter((c) => counts[c.key] > 0).map((c) => (
            <li key={c.key}>
              <Link prefetch={false} href={`/${c.key}`} className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-4 py-2 text-sm font-medium transition hover:border-soft">
                {c.name} <span className="text-xs text-soft">{counts[c.key].toLocaleString("en-US")}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Compare Korean serum prices" sub={`${serumCount.toLocaleString("en-US")} serums and essences, the concentrated step of a Korean routine.`}>
        <p className="max-w-3xl text-[15px] leading-relaxed text-soft">
          Serums are the biggest step we compare, so they get their own corner:{" "}
          <Link prefetch={false} href="/serums" className="font-medium text-ink underline-offset-4 hover:underline">
            compare Korean serum prices
          </Link>{" "}
          by barcode and size, cheapest in-stock store first for your country. The serums shoppers open most in the US include{" "}
          {popularNow("US", 4, serums).map((f, i, arr) => (
            <span key={f.slug}>
              <Link prefetch={false} href={`/product/${f.slug}`} className="font-medium text-ink underline-offset-4 hover:underline">
                {f.name}
              </Link>
              {i < arr.length - 2 ? ", " : i === arr.length - 2 ? " and " : ""}
            </span>
          ))}
          .
        </p>
      </Section>
      <Section title="Compare K-beauty prices" sub="Korean beauty is what this site is built around.">
        <p className="max-w-3xl text-[15px] leading-relaxed text-soft">
          K-beauty means Korean skincare and beauty: serums, essences, sunscreens, sheet masks and cushion compacts from Korean brands, plus
          the popular best-sellers shoppers compare next to them. Every product on this page is matched by barcode and compared across the
          same stores, so a K-beauty price is always the same product in the same size, never a lookalike. Start with{" "}
          <Link prefetch={false} href="/brands" className="font-medium text-ink underline-offset-4 hover:underline">
            all brands
          </Link>{" "}
          or the routine steps above.
        </p>
      </Section>
      <Section title="Compare by brand" sub="The brands with the deepest catalogues on KaeYoung; every one has its own brand page with every product compared.">
        <ul className="flex flex-wrap gap-2">
          {topBrands.map((b) => (
            <li key={b.slug}>
              <Link prefetch={false} href={`/brands/${b.slug}`} className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-4 py-2 text-sm font-medium transition hover:border-soft">
                {b.name} <span className="text-xs text-soft">{b.products.length.toLocaleString("en-US")}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
      <section className="mt-12 max-w-3xl md:mt-16">
        <h2 data-reveal className="h-display mb-4 text-2xl sm:text-3xl">Questions</h2>
        <div data-reveal="stagger" className="space-y-5">
          {FAQ.map(([q, a]) => (
            <div key={q}>
              <h3 className="font-semibold">{q}</h3>
              <p className="mt-1 text-sm leading-relaxed text-soft">{a}</p>
            </div>
          ))}
        </div>
      </section>
      <InlineAds page="compare-korean-skincare-prices" />
      <JsonLd data={faqLd(FAQ)} />
    </div>
  );
}
