import { InlineAds } from "@/components/InlineAds";
import type { Metadata } from "next";
import Link from "next/link";
import { CAT_BY_KEY, REGIONS, SITE, type CatKey } from "@/site";
import { activeStores, catCounts, getBrands, getMeta, getProducts, productsOfCat } from "@/lib/data";
import { ago } from "@/lib/format";
import { LiveAgo } from "@/components/LiveAgo";
import { CHRISTMAS_FESTIVE_LAYER } from "@/lib/season";
import { SearchBox } from "@/components/SearchBox";
import { CreatorsCornerBadge } from "@/components/creators/CreatorsCornerBadge";
import { RegionChips } from "@/components/RegionPicker";
import { TileGrid } from "@/components/ProductTile";
import { Section } from "@/components/Section";
import { ACTIVE_REGIONS } from "@/lib/regions";
import { CAT_TINT, CatIcon } from "@/components/Art";
import { HeroPicks } from "@/components/HeroPicks";
import { CategoryGrid } from "@/components/explore/CategoryGrid";
import { RecentlyViewed } from "@/components/explore/RecentlyViewed";
import { topPhotos } from "@/lib/explore";
import { POST_BY_SLUG } from "@/content/blog";
import { GUIDES } from "@/lib/guides";
import { JsonLd, faqLd, siteLd } from "@/lib/seo";
import { SiteReviews } from "@/components/site-reviews/SiteReviews";
import { homeShelves } from "@/lib/home-shelves";

export const metadata: Metadata = {
  // 60 characters, keyword first, brand last (SEO audit, 2026-11-03).
  title: { absolute: `Where to Buy Skincare & Beauty Cheapest | ${SITE.name}` },
  description: SITE.description,
  alternates: { canonical: "/" },
};

/**
 * The homepage's step tiles (owner, 2026-11-01: no "Toners & pads" on the homepage, so it doesn't put men off).
 * The basics anyone uses lead; "More beauty" (sets, tools, gifts) takes the toner tile's place. The /toners hub,
 * nav entry and guides stay.
 */
const HOME_STEPS: CatKey[] = ["kpop", "cleansers", "moisturisers", "sunscreen", "serums", "body-hair", "masks", "eye-care", "lip-care", "makeup", "other"];

const FAQ: [string, string][] = [
  [
    "Where is the cheapest place to buy popular skincare and beauty products?",
    "It depends on the product and where you live: a different store is cheapest for different products, and prices move every week. We compare every store's own price for the same barcode, size by size, every day, and show the cheapest in-stock store first for your country.",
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
];

export default function Home() {
  const meta = getMeta();
  const all = getProducts();
  const total = all.length;
  const stores = Object.keys(activeStores()).length;
  const counts = catCounts();
  const brands = getBrands().slice(0, 16);
  // The Holiday Edit line goes to the gift sets post once it is live (it is dated), else to today's deals.
  // The same shelves the eBay and Amazon searches put first (lib/home-shelves.ts, owner 2026-11-19).
  const shelves = REGIONS.map((r) => ({ r, ...homeShelves(r.code, all) }));
  const giftHref = POST_BY_SLUG["kbeauty-gift-sets"] ? "/blog/kbeauty-gift-sets" : "/deals";
  return (
    <>
      <section className="ky-hero wash relative overflow-hidden border-b border-line">
        {/* The motion layer (owner, 2026-11-06): a slowly drifting wash. Decoration only; globals.css "motion" block. */}
        <span className="mo-bg mo-aurora" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-6 px-4 pb-6 pt-5 md:grid-cols-[1.15fr_1fr] md:pb-10 md:pt-10">
          <div className="min-w-0">
            {/* The creators hub, above the fold (owner, 2026-11-03): top-right corner of the hero from sm, a pill above the holiday line on a phone. */}
            {/* Phone hero, 2026-11-19 (owner: too much going on on a phone): the headline, one line and the gift link. The
                header above it already has the search, the steps and the region, so the creators pill, region chips, second
                search, counts and the two hero products show from md up only. Same HTML at every width. */}
            <div className="hidden md:block"><CreatorsCornerBadge /></div>
            <p className="ky-holiday home-gift mb-3 sm:mb-4">
              {CHRISTMAS_FESTIVE_LAYER ? (
                <Link prefetch={false} href={giftHref} className="ky-holiday-pill ky-gift-banner">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="8" width="18" height="4" rx="1" /><path d="M5 12v8h14v-8M12 8v12M12 8c-2.5 0-4-1-4-2.5S9 3 10.5 4 12 8 12 8zm0 0c2.5 0 4-1 4-2.5S15 3 13.5 4 12 8 12 8z" /></svg>
                  <span className="ky-gb-text"><b>Christmas gift guide</b><span className="hidden sm:inline"> · K-beauty gift sets, cheapest store first</span></span>
                  <span className="ky-gb-go" aria-hidden="true">→</span>
                </Link>
              ) : (
                <Link prefetch={false} href={giftHref} className="ky-holiday-pill">
                  <b>The Holiday Edit</b>
                  <span className="hidden sm:inline">· K-beauty gift sets, cheapest store first →</span>
                </Link>
              )}
            </p>
            <p className="mo-enter eyebrow mb-4 text-accent-deep" style={{ ["--mo-d" as string]: 0 }}>Skincare and beauty price comparison</p>
            <h1 className="mo-enter h-display max-w-3xl [--mo-d:1] text-[2.4rem] leading-[1.05] sm:text-6xl">
              Stay young. <span className="mo-shine italic text-accent">Pay less.</span>
            </h1>
            <p className="home-sub mo-enter mt-3 max-w-xl text-base leading-relaxed text-soft sm:mt-5 sm:text-lg" style={{ ["--mo-d" as string]: 2 }}>
              Best-sellers like CeraVe, The Ordinary and COSRX: every store&apos;s price for the same product, side by side. {stores ? `${stores} stores` : "Real stores"}, matched by the barcode on the box and checked every day.
            </p>
            <RegionChips className="mo-enter mt-6 hidden [--mo-d:2] md:flex" />
            <div className="mo-enter mt-4 hidden max-w-xl md:block" style={{ ["--mo-d" as string]: 3 }}>
              <SearchBox big />
            </div>
            <div className="mo-enter mt-6 hidden flex-wrap items-center gap-2 text-sm text-soft md:flex" style={{ ["--mo-d" as string]: 4 }}>
              <span className="rounded-full bg-card/80 px-3 py-1 ring-1 ring-line"><b className="font-semibold text-ink">{total.toLocaleString("en-US")}</b> products</span>
              <span className="rounded-full bg-card/80 px-3 py-1 ring-1 ring-line"><b className="font-semibold text-ink">{stores}</b> stores</span>
              <span className="rounded-full bg-card/80 px-3 py-1 ring-1 ring-line"><b className="font-semibold text-ink">{ACTIVE_REGIONS.length}</b> countries</span>
              {meta && <span className="rounded-full bg-card/80 px-3 py-1 ring-1 ring-line">Checked <LiveAgo iso={meta.updatedAt} initial={ago(meta.updatedAt)} /></span>}
            </div>
          </div>
          {/* Two popular products with price and stores, right of the copy from md, under the search on a phone
              (owner, 2026-11-05): the site's job shown, not described. The hero art it replaces stays in Art.tsx. */}
          <div className="mo-enter relative mx-auto hidden w-full max-w-md md:block md:max-w-none" style={{ ["--mo-d" as string]: 3 }}>
            <HeroPicks />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 home-flow">
        {/* Popular first (owner, 2026-12-01: "put this higher up, so it attracts people"): right under the hero, above the step tiles. */}
        {/* Hot right now leads (owner, 2026-12-07: "we only really want to care about the ones that are the hottest right now"):
            the shops' own best-sellers and what is going round, lib/hype-score.ts. Popular follows it. */}
        {shelves.map(({ r, hot, pop }) => (
          <div key={r.code} className={`rp rp-${r.code}`}>
            {hot.length >= 4 && (
              <Section title={`Hot right now ${r.phrase}`} sub="What the shops are selling most this week and what is going round, with every store's price." href="/popular" more="All popular">
                <TileGrid products={hot} region={r.code} rail />
              </Section>
            )}
            {pop.length > 0 && (
              <Section title={`Popular ${r.phrase}`} sub="Best-sellers in skincare and beauty: stocked by the most stores and rated by shoppers." href="/popular" more="All popular">
                <TileGrid products={pop} region={r.code} rail />
              </Section>
            )}
          </div>
        ))}

        {/* Category first (2026-11-10, PriceRunner-style): every step as a photo tile of its own most popular products. */}
        <section className="mt-6 md:mt-8">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <h2 data-reveal className="h-display text-2xl">Shop by step</h2>
            <Link prefetch={false} href="/skin-concerns" className="text-sm font-semibold text-accent-deep underline-offset-4 hover:underline">Shop by skin concern →</Link>
          </div>
          <CategoryGrid
            rail
            cards={HOME_STEPS.map((k) => CAT_BY_KEY[k])
              .filter((c) => counts[c.key] > 0)
              .map((c) => ({
                href: `/${c.key}`,
                name: c.name,
                count: counts[c.key],
                imgs: topPhotos(productsOfCat(c.key)),
                icon: <CatIcon cat={c.key} size={56} />,
                tint: CAT_TINT[c.key],
              }))}
          />
        </section>

        {/* The visitor's own last product pages (their browser only): a return visit starts where the last one ended. */}
        <RecentlyViewed prefix="ky" />

        {shelves.map(({ r, pop, deals, fresh }) => (
          <div key={r.code} className={`rp rp-${r.code}`}>
            {deals.length > 0 && (
              <Section title={`Biggest savings ${r.phrase}`} sub="Same barcode, same size, at least 10% cheaper at one store." href="/deals" more="All deals">
                <TileGrid products={deals} region={r.code} rail />
              </Section>
            )}
            {/* New arrivals from md up: a phone gets two shelves, popular and savings (2026-11-19). */}
            {fresh.length > 0 && (
              <div className="hidden md:block">
                <Section title="New arrivals" href="/new" more="Everything new">
                  <TileGrid products={fresh} region={r.code} />
                </Section>
              </div>
            )}
            {!deals.length && !pop.length && (
              <p className="card mt-10 p-6 text-center text-soft">No store {r.phrase} has products in stock right now. Try another region.</p>
            )}
          </div>
        ))}

        {/* The one ad block (owner, 2026-11-13): between sections, below the hero and the product grids. */}
        <InlineAds page="home" />

        {brands.length > 0 && (
          <Section title="Popular brands" href="/brands" more="All brands">
            <ul data-reveal="stagger" className="scroller -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
              {brands.map((b) => (
                <li key={b.slug}>
                  <Link prefetch={false} href={`/brands/${b.slug}`} className="tile-hover inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-line bg-card px-4 py-2 text-sm font-medium transition hover:border-soft">
                    {b.name} <span className="text-xs text-soft">{b.products.length}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {/* "How it works" and the guide list from md up (2026-11-19): on a phone the menu and footer reach the same
            pages without two more screens of text. */}
        <section className="mt-16 hidden md:block">
          <h2 data-reveal className="h-display mb-6 text-2xl sm:text-3xl">How KaeYoung works</h2>
          <ol data-reveal="stagger" className="grid gap-4 sm:grid-cols-3">
            {[
              ["Matched by barcode", "Every listing is matched on the barcode printed on the box, size by size. No barcode, no match: we never guess from a title."],
              ["Real beauty stores", "Skincare and K-beauty shops selling new, sealed product. No open marketplaces, where fakes hide. Paid links are labelled."],
              ["Checked every day", "Prices and stock are re-read daily, and each product keeps its price history, so you can tell a real deal from a usual price."],
            ].map(([t, d], i) => (
              <li key={t} className={`rounded-2xl p-5 ${["tint-rose", "tint-lavender", "tint-mint"][i]}`}>
                <span className="text-sm font-semibold tabular-nums text-accent-deep">0{i + 1}</span>
                <h3 className="h-display mt-1 text-xl">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/75">{d}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-16 hidden md:block">
          <h2 data-reveal className="h-display mb-4 text-2xl sm:text-3xl">Price guides</h2>
          <ul data-reveal className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            {GUIDES.map((g) => (
              <li key={g.slug}>
                <Link prefetch={false} href={`/guides/${g.slug}`} className="font-medium text-ink underline-offset-4 hover:underline">
                  {g.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* The site's own star score and approved reviews (owner, 2026-11-03), loaded in the browser; nothing until there is a rating. */}
        <SiteReviews className="mt-16" />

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
        <JsonLd data={siteLd()} />
        <JsonLd data={faqLd(FAQ)} />
      </div>
    </>
  );
}
