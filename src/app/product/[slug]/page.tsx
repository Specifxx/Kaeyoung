import { shopSuggestions } from "@/lib/shop-suggestions";
import { HOME_DEMAND } from "@/lib/home-demand";
import { InlineAds } from "@/components/InlineAds";
import { WatchPrice } from "@/components/premium/WatchPrice";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { needIndexable, needPath, needsOfName } from "@/lib/needs";
import { culledTarget } from "@/lib/culled";
import { CAT_BY_KEY, REGIONS, SITE, type RegionCode } from "@/site";
import { productIndexed, bestIn, bestTotalIn, brandKo, cheapestDelivered, familyKey, getMeta, brandPages, getEbay, getHistory, getProduct, getProducts, productTitle, productsOfBrand, productsOfCat, productsForNeed, regionsOf, spreadIn, storeCount, storeName, variantLabel, variantLabels, variantsOf } from "@/lib/data";
import { dayNumber, lowestOrderable } from "@/lib/history";
import { lowBadge, lowBadgeText } from "@/lib/low-badge";
import { decimal, money, niceDate, pct } from "@/lib/format";
import { prebuiltProducts } from "@/lib/index-tiers";
import { buyLink } from "@/lib/affiliate";
import { ProductImage } from "@/components/ProductImage";
import { PriceTable, priceRows } from "@/components/PriceTable";
import { PriceHistory } from "@/components/Sparkline";
import { RegionTabs } from "@/components/RegionPicker";
import { TileGrid } from "@/components/ProductTile";
import { OutLink } from "@/components/OutLink";
import { PaidAlt } from "@/components/PaidAlt";
import { paidAlternativeFor } from "@/lib/paid-alternative";
import { AddToBasket } from "@/components/Basket";
import { ReportPrice } from "@/components/ReportForms";
import type { Product } from "@/lib/types";
import { reviewsOf, reviewsOpen } from "@/lib/ratings";
import { SCHEMA_MIN_RATINGS, starsText, type ProductReviews } from "@/lib/reviews";
import { Stars } from "@/components/reviews/Stars";
import { ReviewsSection } from "@/components/reviews/ReviewsSection";
import { ShareButton } from "@/components/ShareButton";
import { shareTexts } from "@/lib/share-texts";
import { JsonLd, breadcrumbLd, faqLd } from "@/lib/seo";
import { ProductFacts } from "@/components/ProductFacts";
import { factsQa, gtinProps, regionFacts, schemaRegion, sizeRows, type RegionFacts, type SizeRow } from "@/lib/product-facts";
import { popularity } from "@/lib/ratings";
import { SimilarList } from "@/components/explore/SimilarList";
import { TrackView } from "@/components/explore/TrackView";
import { RecentlyViewed } from "@/components/explore/RecentlyViewed";

// The build prerenders only the top products (prebuiltProducts, 500 of ~11,000):
// writing every page made the daily build slow (ScentCompare: 15+ minutes). Any other product renders
// on its first visit, from the same data in the same deployment, and is kept as a
// static file until the next release (no revalidate timer). A slug the release
// does not know is a real 404, answered by ./layout.tsx. DECISIONS.md 2026-11-06.
export const dynamicParams = true;
export function generateStaticParams() {
  return prebuiltProducts(getProducts()).map((f) => ({ slug: f.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const f = getProduct(params.slug);
  if (!f) return {};
  const n = storeCount(f);
  const lows = regionsOf(f)
    .map((r) => bestIn(f, r))
    .filter((b) => b != null)
    .slice(0, 2)
    .map((b) => `${money(b!.offer.p, b!.region)} ${REGIONS.find((x) => x.code === b!.region)!.phrase}`);
  const title = productTitle(f);
  const description = `${f.name} prices across ${n} beauty stores${lows.length ? `, from ${lows.join(" and ")}` : ""}. Same barcode (${f.ean}), every store side by side, updated daily.`;
  return {
    title,
    description,
    alternates: { canonical: `/product/${f.slug}` },
    robots: productIndexed(f) ? undefined : { index: false, follow: true },
    openGraph: { title, description, url: `/product/${f.slug}`, images: f.img ? [{ url: f.img }] : undefined },
  };
}

export default function ProductPage({ params }: { params: { slug: string } }) {
  const f = getProduct(params.slug);
  if (!f) {
    // Culled by the low-traction rule (lib/focus.ts): its category lists what is left.
    const to = culledTarget(params.slug);
    if (to) permanentRedirect(to);
    notFound();
  }
  const cat = CAT_BY_KEY[f.cat];
  const regions = regionsOf(f);
  const ebay = getEbay()[f.ean] ?? {};
  const history = getHistory()[f.ean] ?? {};
  const today = dayNumber(new Date().toISOString().slice(0, 10));
  const hasBrandPage = !!f.b && brandPages().has(f.b);
  const sameBrand = f.b ? productsOfBrand(f.b).filter((x) => x.ean !== f.ean) : [];
  const variants = variantsOf(f).sort((a, b) => variantLabel(a).localeCompare(variantLabel(b), undefined, { numeric: true }));
  const labels = variantLabels([f, ...variants]);
  const ko = brandKo(f.brand);
  const siblings = shopSuggestions(
    sameBrand.length >= 4 ? sameBrand : productsOfCat(f.cat).filter((x) => x.ean !== f.ean),
    regions, productIndexed, familyKey, HOME_DEMAND.clicks ?? {},
  );

  // Similar products beside the price table (2026-11-10): the same step, other product
  // families (sizes and shades have their own chips), sharing a skin need when one is
  // named, then the most stocked; other brands first so it reads as alternatives.
  const myNeeds = new Set(needsOfName(f.name).map((n) => `${n.kind}:${n.slug}`));
  const fam = familyKey(f);
  const similar = productsOfCat(f.cat)
    .filter((x) => x.ean !== f.ean && familyKey(x) !== fam && regionsOf(x).length > 0)
    .map((x) => ({ x, shared: needsOfName(x.name).filter((n) => myNeeds.has(`${n.kind}:${n.slug}`)).length, other: x.b !== f.b ? 1 : 0, p: popularity(x) }))
    .sort((a, b) => b.shared - a.shared || b.other - a.other || b.p - a.p || a.x.name.localeCompare(b.x.name))
    .slice(0, 5)
    .map((s) => s.x);
  const lowNow = Object.fromEntries(regions.flatMap((r) => { const b = bestIn(f, r); return b ? [[r, b.offer.p]] : []; }));

  const rated = reviewsOf(f);
  const meta = getMeta();
  const showSchema = !!rated && rated.n >= SCHEMA_MIN_RATINGS;
  // The page's own words about its prices (lib/product-facts.ts): the summary, the regions table, the sizes and the
  // computed questions all read these, and so does the one offer in the Product block.
  const facts = regionFacts(f, history);
  const sizes: Partial<Record<RegionCode, SizeRow[]>> = Object.fromEntries(regions.map((r) => [r, sizeRows(f, variants, r)]).filter(([, rows]) => (rows as SizeRow[]).length > 1));
  const offerIn = schemaRegion(facts);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: f.name,
    ...gtinProps(f.ean),
    sku: f.ean,
    size: f.size ?? undefined,
    brand: f.brand ? { "@type": "Brand", name: f.brand } : undefined,
    category: `Health & Beauty > Skin Care > ${cat.name}`,
    image: f.img ?? undefined,
    url: `${SITE.url}/product/${f.slug}`,
    // Only from a real sample (SCHEMA_MIN_RATINGS), and only what the page shows.
    aggregateRating: showSchema ? { "@type": "AggregateRating", ratingValue: starsText(rated!.avg), ratingCount: rated!.n, reviewCount: rated!.w || undefined, bestRating: 5, worstRating: 1 } : undefined,
    review: showSchema && rated!.reviews.length
      ? rated!.reviews.slice(0, 10).map((r) => ({
          "@type": "Review",
          reviewRating: { "@type": "Rating", ratingValue: r.s, bestRating: 5, worstRating: 1 },
          author: { "@type": "Person", name: r.n },
          datePublished: r.d,
          name: r.t,
          reviewBody: r.b,
        }))
      : undefined,
    // ONE offer, in one currency (2026-11-14): the first region, US first, where a store can sell it today. The page
    // used to list an offer per region, six currencies in one block, which a results page cannot show as one price.
    offers: offerIn
      ? {
          "@type": "AggregateOffer",
          priceCurrency: REGIONS.find((x) => x.code === offerIn.region)!.currency,
          lowPrice: decimal(offerIn.low!.p, offerIn.region),
          highPrice: decimal(offerIn.high!.p, offerIn.region),
          offerCount: offerIn.inStock,
          availability: "https://schema.org/InStock",
          // Prices refresh on the daily import: good until tomorrow (schema.org priceValidUntil).
          priceValidUntil: new Date(Date.now() + 86400e3).toISOString().slice(0, 10),
        }
      : undefined,
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-28 pt-5 md:pb-10">
      {/* Through JsonLd: it escapes "<", and the reviews in it are visitors' own text. */}
      <JsonLd data={jsonLd} />
      <JsonLd data={breadcrumbLd([{ name: cat.name, path: `/${cat.key}` }, ...(hasBrandPage ? [{ name: f.brand, path: `/brands/${f.b}` }] : []), { name: f.name, path: `/product/${f.slug}` }])} />
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-soft">
        <Link prefetch={false} href="/" className="hover:text-ink">Home</Link>
        <span className="mx-1.5">/</span>
        <Link prefetch={false} href={`/${cat.key}`} className="hover:text-ink">{cat.name}</Link>
        {hasBrandPage && (
          <>
            <span className="mx-1.5">/</span>
            <Link prefetch={false} href={`/brands/${f.b}`} className="hover:text-ink">{f.brand}</Link>
          </>
        )}
      </nav>

      <section className="grid grid-cols-1 gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div>
          <div className="card relative mx-auto max-w-[200px] overflow-hidden bg-white sm:max-w-sm md:max-w-none">
            <ProductImage src={f.img} alt={f.name} label={f.brand || "K-beauty"} eager className="relative aspect-square w-full object-contain p-5 sm:p-8" />
          </div>
          <p className="mt-2 text-center text-xs text-soft">Photo from a store listing.</p>
        </div>

        <div>
          {/* The brand and Share on one line, so the price card reaches the first phone screen. */}
          <div className="flex min-h-9 items-center justify-between gap-3">
          {f.brand ?
            (hasBrandPage ? (
              <Link prefetch={false} href={`/brands/${f.b}`} className="eyebrow hover:text-ink">
                {f.brand}
                {ko && <span lang="ko" className="ml-1.5 normal-case tracking-normal text-soft">{ko}</span>}
              </Link>
            ) : (
              <p className="eyebrow">
                {f.brand}
                {ko && <span lang="ko" className="ml-1.5 normal-case tracking-normal text-soft">{ko}</span>}
              </p>
            )) : <span />}
            <ShareButton title={f.name} path={`/product/${f.slug}`} texts={shareTexts(f)} className="shrink-0 [&>[role=status]]:left-auto [&>[role=status]]:right-0" />
          </div>
          <h1 className="h-display mt-1 text-[1.85rem] leading-[1.12] sm:text-[2.4rem]">{f.name}</h1>
          <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
            <span className="chip bg-subtle text-ink">{cat.name}</span>
            {f.size && <span className="chip bg-subtle text-ink">{f.size}</span>}
            <span className="chip bg-subtle text-soft">Barcode {f.ean}</span>
            {/* Shop by need (lib/needs.ts): the hubs this product's own name puts it in, once they are indexed. */}
            {needsOfName(f.name)
              .filter((n) => needIndexable(productsForNeed(n.kind, n.slug).length))
              .slice(0, 4)
              .map((n) => (
                <Link key={`${n.kind}:${n.slug}`} prefetch={false} href={needPath(n)} className="chip border border-line bg-card text-ink hover:border-soft">
                  {n.name}
                </Link>
              ))}
          </div>
          {rated && rated.n > 0 && (
            <a href="#reviews" className="mt-3 inline-flex items-center gap-2 text-sm text-soft hover:text-ink">
              <Stars value={rated.avg} size={16} />
              <span className="font-semibold tabular-nums text-ink">{starsText(rated.avg)}</span>
              <span className="underline-offset-4 hover:underline">
                {rated.n} rating{rated.n === 1 ? "" : "s"}
                {rated.w ? `, ${rated.w} review${rated.w === 1 ? "" : "s"}` : ""}
              </span>
            </a>
          )}

          {variants.length > 0 && (
            <div className="mt-4">
              <p className="eyebrow mb-1.5">Other sizes and shades</p>
              <ul className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto text-xs">
                <li>
                  <span aria-current="page" className="chip border border-ink bg-card font-semibold text-ink">{labels.get(f.ean)}</span>
                </li>
                {variants.slice(0, 60).map((v) => (
                  <li key={v.ean}>
                    <Link prefetch={false} href={`/product/${v.slug}`} className="chip border border-line bg-card text-ink hover:border-soft">
                      {labels.get(v.ean)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* One quotable sentence per region for answer engines (AEO review, 2026-12-18): the cheapest STORE (never eBay or
              Amazon), its item price, the day of our last check and how many stores we compared. Each region's is in the HTML; CSS shows one. */}
          {REGIONS.map((r) => {
            const priced = bestIn(f, r.code);
            const totalBest = bestTotalIn(f, r.code);
            const b = priced && totalBest ? { ...priced, offer: totalBest } : priced;
            if (!b) return null;
            return (
              <p key={r.code} data-answer="" className={`rp rp-${r.code} mt-3 text-sm text-soft`}>
                Cheapest in-stock store price for {f.name} {r.phrase}{meta ? ` (checked ${niceDate(meta.updatedAt)})` : ""}:{" "}
                <strong className="text-ink">{money(b.offer.p, r.code)}</strong> at {storeName(b.offer.s)}, {b.stores} store{b.stores === 1 ? "" : "s"} compared.
              </p>
            );
          })}

          {regions.length > 1 && (
            <div className="mt-5">
              <p className="eyebrow mb-1.5">Prices in</p>
              <RegionTabs available={regions} />
            </div>
          )}

          {REGIONS.map((r) => {
            // The header names the same cheapest store the table puts first (mobile fixes, 2026-12-02, BUG-05): cheapest by
            // delivered total, not by item price. The big number stays the store's item price; the total is on its row.
            const priced = bestIn(f, r.code);
            const totalBest = bestTotalIn(f, r.code);
            const b = priced && totalBest ? { ...priced, offer: totalBest } : priced;
            const s = spreadIn(f, r.code);
            // The cheapest priced row overall (owner, 2026-12-02): a priced eBay or Amazon row that genuinely beats the cheapest
            // store leads the header, not the store; the table already highlights it. Null when nothing has a price.
            const rows = priceRows(f, r.code, ebay[r.code]);
            const cheapest = rows.cheapest;
            const pinWin = cheapest && rows.pinned.includes(cheapest) ? cheapest : null;
            return (
              <div key={r.code} className={`rp rp-${r.code} mt-5`}>
                {cheapest ? (
                  <div className="card p-5">
                    <p className="text-sm text-soft">{pinWin ? "Lowest price" : "Lowest store price"} {r.phrase}</p>
                    <p className="mt-0.5 text-4xl font-semibold tabular-nums tracking-tight text-ink">{pinWin ? pinWin.price : money(b!.offer.p, r.code)}</p>
                    {(() => {
                      // "Lowest price in N days" from our own recorded history (lib/low-badge.ts, 2026-12-11). Only when the
                      // big number is the store price: a pinned eBay or Amazon winner is not what the history records.
                      const low = pinWin ? null : lowBadge(history[r.code], today, lowestOrderable(f.offers[r.code])?.p);
                      return low ? (
                        <p className="mt-1.5">
                          <span className="inline-flex items-center rounded-md bg-save-pale px-2 py-0.5 text-xs font-semibold text-save">{lowBadgeText(low)}</span>
                        </p>
                      ) : null;
                    })()}
                    <p className="mt-1 text-sm text-soft">
                      at <span className="font-medium text-ink">{pinWin ? pinWin.name : storeName(b!.offer.s)}</span>
                      {b ? <> · {b.stores} store{b.stores === 1 ? "" : "s"} compared</> : null}
                      {b && s != null && s >= 0.05 ? (
                        <>
                          {" "}· <span className="font-semibold text-save">save up to {pct(s)}</span>
                        </>
                      ) : null}
                    </p>
                    {b ? <DeliveredLine f={f} region={r.code} /> : null}
                    {pinWin ? (
                      <OutLink
                        href={pinWin.href}
                        paid={pinWin.paid}
                        event={{ ...pinWin.event, placement: "hero" }}
                        className="btn-pop btn-buy mt-4 px-7 py-2.5 text-[15px]"
                      >
                        Shop at {pinWin.name} <span aria-hidden>→</span>
                      </OutLink>
                    ) : (
                    (() => {
                      const link = buyLink(b!.offer);
                      return (
                        <>
                          <OutLink
                            href={link.href}
                            event={{ source: b!.offer.s, region: r.code, placement: "hero", ean: f.ean, to: link.to }}
                            className="btn-pop btn-buy mt-4 px-7 py-2.5 text-[15px]"
                          >
                            Shop at {storeName(b!.offer.s)} <span aria-hidden>→</span>
                          </OutLink>
                          {(() => {
                            // The cheapest paid row within 20% when the cheapest store pays nothing (lib/paid-alternative.ts).
                            const alt = paidAlternativeFor(f, r.code, ebay[r.code], "hero_alt");
                            return alt ? (
                              <PaidAlt
                                className="mt-2"
                                price={money(alt.c.p, r.code)}
                                name={alt.c.name}
                                note={alt.c.note}
                                pctMore={alt.pctMore}
                                href={alt.c.href}
                                at={alt.c.at}
                                event={{ source: alt.c.source, region: r.code, placement: "hero_alt", ean: f.ean }}
                              />
                            ) : null;
                          })()}
                        </>
                      );
                    })()
                    )}
                    <div>
                      <AddToBasket slug={f.slug} />
                    </div>
                    <WatchPrice productId={f.ean} region={r.code} priceCents={pinWin ? (pinWin.cart?.priceCents ?? b!.offer.p) : b!.offer.p} />
                  </div>
                ) : (
                  <div className="card p-5 text-sm">
                    <p className="font-semibold">{f.offers[r.code]?.length ? `Sold out at every store ${r.phrase} right now.` : `No store ${r.phrase} lists this product yet.`}</p>
                    {regions.filter((x) => x !== r.code).length > 0 && (
                      <p className="mt-1 text-soft">
                        It is sold {regions.filter((x) => x !== r.code).map((x) => REGIONS.find((y) => y.code === x)!.phrase).join(", ")}: pick a region above, or see the retailers below.
                      </p>
                    )}
                    {f.offers[r.code]?.length ? <WatchPrice productId={f.ean} region={r.code} priceCents={null} /> : null}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div>
          <h2 className="h-display mb-4 text-2xl">Every store&apos;s price</h2>
          {REGIONS.map((r) => (
            <div key={r.code} className={`rp rp-${r.code}`}>
              <PriceTable f={f} region={r.code} ebay={ebay[r.code]} />
            </div>
          ))}
          {/* The fine print, folded (still in the page's HTML): the table is the point, the method is one tap away. */}
          <details className="fine mt-3 text-xs leading-relaxed text-soft">
            <summary>How these prices are checked</summary>
          <p className="mt-2">
            Prices are what each store&apos;s own site showed at our last daily check{meta ? ` (${niceDate(meta.updatedAt)})` : ""}, and they can change at any time: the store&apos;s checkout is always the final price. The big price on each row is the total for one item with delivery, where we know the delivery cost; the item price sits under it, and rows are sorted by that total, cheapest first. Delivery
            costs are each store&apos;s own quote for a small order to one city in your region, checked weekly; they can differ for your address. Every store listing here carries this product&apos;s barcode ({f.ean}), so it is the same product and
            size, not a look-alike. Multi-buys and free gifts are what the store&apos;s own cart charged for 1, 2 and 3 of this product in the last two days.{" "}
            <Link prefetch={false} href="/basket" className="font-medium text-accent-deep hover:underline">Buying several products? Compare a whole basket →</Link>
          </p>
          </details>
          <ReportPrice
            product={`${f.name} (${f.ean})`}
            stores={REGIONS.flatMap((r) => (f.offers[r.code] ?? []).map((o) => ({ name: `${storeName(o.s)} (${r.code})`, price: money(o.p, r.code) })))}
          />
          <ProductFacts f={f} facts={facts} sizes={sizes} updatedAt={meta?.updatedAt} kind="beauty stores" />
        </div>

        <aside className="space-y-6">
          <SimilarList title={`Similar ${cat.name.toLowerCase()}`} products={similar} more={{ href: `/${cat.key}`, label: `All ${cat.name.toLowerCase()}` }} />
          <div className="card p-5">
            <h2 className="h-display mb-3 text-lg">Price history</h2>
            {REGIONS.map((r) => (
              <div key={r.code} className={`rp rp-${r.code}`}>
                <PriceHistory series={history[r.code]} region={r.code} today={today} />
              </div>
            ))}
          </div>
          <div className="card p-5 text-sm">
            <h2 className="h-display mb-3 text-lg">Product details</h2>
            <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5">
              {f.brand && (
                <>
                  <dt className="text-soft">Brand</dt>
                  <dd>{f.brand}</dd>
                </>
              )}
              <dt className="text-soft">Category</dt>
              <dd>{cat.name}</dd>
              {f.size && (
                <>
                  <dt className="text-soft">Size</dt>
                  <dd>{f.size}</dd>
                </>
              )}
              <dt className="text-soft">Barcode (EAN)</dt>
              <dd className="tabular-nums">{f.ean}</dd>
              <dt className="text-soft">Stores</dt>
              <dd>{storeCount(f)}</dd>
              <dt className="text-soft">First seen</dt>
              <dd>{niceDate(f.first)}</dd>
            </dl>
          </div>
        </aside>
      </section>

      {/* The one ad block, under the price table and the details, never beside a buy button or above a price. */}
      <InlineAds page="product" />

      {siblings.length > 0 && (
        <section className="mt-12">
          <h2 className="h-display mb-4 text-2xl">{sameBrand.length >= 4 ? `More from ${f.brand}` : `More ${cat.name.toLowerCase()}`}</h2>
          <TileGrid products={siblings} />
        </section>
      )}

      <RecentlyViewed prefix="ky" exclude={f.slug} />
      <TrackView prefix="ky" item={{ s: f.slug, n: f.name, b: f.brand, i: f.img, p: lowNow }} />

      <ReviewsSection ean={f.ean} slug={f.slug} name={f.name} data={rated} open={reviewsOpen()} />

      <section className="mt-12 max-w-3xl">
        <h2 className="h-display mb-4 text-2xl">Questions</h2>
        <Faq f={f} regions={regions} rated={rated} facts={facts} sizes={sizes} />
      </section>

      {/* Phone buy bar: the region's cheapest orderable store, always in reach. */}
      {REGIONS.map((r) => {
        const low = lowestOrderable(f.offers[r.code]);
        const alt = low ? paidAlternativeFor(f, r.code, ebay[r.code], "buybar_alt") : null;
        // The bar shows the cheapest priced row overall (owner, 2026-12-02), same rule as the hero above.
        const rows = priceRows(f, r.code, ebay[r.code]);
        const cheapest = rows.cheapest;
        const pinWin = cheapest && rows.pinned.includes(cheapest) ? cheapest : null;
        return (
          <div key={r.code} className={`rp rp-${r.code}`}>
            <div data-buybar className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-line bg-card/95 px-4 py-2.5 backdrop-blur md:hidden">
              <div className="min-w-0 flex-1">
                {pinWin ? (
                  <>
                    <p className="truncate text-xs text-soft">Lowest {r.phrase}: {pinWin.name}</p>
                    <p className="text-xl font-semibold tabular-nums">{pinWin.price}</p>
                  </>
                ) : low ? (
                  <>
                    <p className="truncate text-xs text-soft">Lowest {r.phrase}: {storeName(low.s)}</p>
                    <p className="text-xl font-semibold tabular-nums">{money(low.p, r.code)}</p>
                    {alt && (
                      <PaidAlt
                        className="text-xs"
                        price={money(alt.c.p, r.code)}
                        name={alt.c.name}
                        pctMore={alt.pctMore}
                        href={alt.c.href}
                        at={alt.c.at}
                        event={{ source: alt.c.source, region: r.code, placement: "buybar_alt", ean: f.ean }}
                      />
                    )}
                  </>
                ) : (
                  <p className="text-sm text-soft">No store {r.phrase} has it in stock</p>
                )}
              </div>
              {pinWin ? (
                <OutLink href={pinWin.href} paid={pinWin.paid} event={{ ...pinWin.event, placement: "buybar" }} className="btn-pop btn-buy px-6">
                  Shop
                </OutLink>
              ) : low && (
                <OutLink href={buyLink(low).href} event={{ source: low.s, region: r.code, placement: "buybar", ean: f.ean, to: buyLink(low).to }} className="btn-pop btn-buy px-6">
                  Shop
                </OutLink>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** The hero's second line: when delivery changes which store is cheapest. */
function DeliveredLine({ f, region }: { f: Product; region: RegionCode }) {
  const d = cheapestDelivered(f, region);
  if (!d) return null;
  return (
    <p className="mt-2 rounded-lg bg-subtle px-3 py-2 text-sm text-soft">
      With delivery for one item, <span className="font-medium text-ink">{storeName(d.offer.s)}</span> works out cheapest: {money(d.offer.p, region)} + {d.delivery ? money(d.delivery, region) : "free"} delivery ={" "}
      <span className="font-semibold text-ink">{money(d.total, region)}</span> (of the {d.known} stores whose delivery we know).
    </p>
  );
}

function Faq({ f, regions, rated, facts, sizes }: { f: Product; regions: RegionCode[]; rated: ProductReviews | undefined; facts: RegionFacts[]; sizes: Partial<Record<RegionCode, SizeRow[]>> }) {
  const qa: [string, string][] = [];
  // One question for every region, not one per region: the same question reworded for each country is copy written for
  // searches, not readers (search-engine-first audit, 2026-11-19).
  const cheapest = regions.flatMap((r) => {
    const b = bestIn(f, r);
    const reg = REGIONS.find((x) => x.code === r)!;
    return b ? [`${reg.phrase}, ${storeName(b.offer.s)} at ${money(b.offer.p, r)} (the lowest of ${b.stores} store${b.stores === 1 ? "" : "s"})`] : [];
  });
  if (cheapest.length) qa.push([`Where is ${f.name} cheapest?`, `At our last check: ${cheapest.join("; ")}.`]);
  // Computed from the day's offers and the recorded history: the spread between stores, the price per unit, the
  // best-value size (in the first region that sells two sizes) and the last price change.
  const sizeRegion = regions.find((r) => sizes[r]);
  qa.push(...factsQa(f, facts, sizeRegion ? { region: sizeRegion, rows: sizes[sizeRegion]! } : null));
  if (rated && rated.n >= SCHEMA_MIN_RATINGS) {
    qa.push([`What do shoppers rate ${f.name}?`, `${starsText(rated.avg)} out of 5 from ${rated.n} KaeYoung shoppers' ratings, with ${rated.dist[4] + rated.dist[3]} giving it four or five stars.`]);
  }
  qa.push([
    `How do you know every store sells the same ${f.name}?`,
    `We match listings only by the barcode printed on the box (${f.ean}). A listing without that barcode is left out rather than guessed, so other sizes, refills, old packaging and look-alikes never get mixed up.`,
  ]);
  qa.push([
    "Are these prices with shipping?",
    "The big price on each row is the total for one item with delivery, where we know the delivery cost, and the rows are sorted by that total, cheapest first. The item price sits under the total. Under each store we show what delivery cost in that store's own quote for a small order to a city in your region (checked weekly), and from what order total it becomes free, when we know it. Your address can change the cost, so check the store's checkout before you buy. Buying several products? The basket compares whole orders with delivery.",
  ]);
  return (
    <>
      <JsonLd data={faqLd(qa)} />
      <div className="divide-y divide-line rounded-xl border border-line bg-card">
        {qa.map(([q, a]) => (
          <details key={q} className="group px-5 py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
              {q}
              <span aria-hidden className="text-soft transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-2 text-sm leading-relaxed text-soft">{a}</p>
          </details>
        ))}
      </div>
    </>
  );
}
