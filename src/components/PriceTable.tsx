// One region's price table. Stores are in delivered-total order (cheapest first, orderable first), each with what delivery costs
// when its weekly quote is known (lib/shipping.ts); eBay, Amazon and the paid partner rows sit at the top as ordinary price rows
// (owner, 2026-12-05), drawn exactly like a store row, except the cheapest row of all, marketplace or
// store, which leads the list with the BEST PRICE tag. Paid rows are never counted as a store; a marketplace row is the best price
// only when it beats the cheapest store's delivered total (and not by more than 25%).
import { REGION_BY_CODE, type RegionCode } from "@/site";
import { amazonItemUrl, amazonPricedUrl, buyLink, amazonSearchUrl, ebayAffiliateUrl, ebaySearchUrl, ebayShopHost, partnerAwinId, partnerProductUrl, inrewardsUrl, partnersFor, searchQuery, storePays, subId } from "@/lib/affiliate";
import { isShortLink } from "@/lib/inrewards";
import { bestTotalIn, deliveredTotalOf, getInrewards, getMeta, getPartnerPrices, getPromos, getShipping, storeName } from "@/lib/data";
import { STORE_BY_ID } from "@/content/stores";
import { awinProgrammeFor } from "@/lib/awin";
import { awinOffers, bestPerItem, dealNote, liveDeal, offerNote, type AwinPromotion } from "@/lib/promos";
import awinPromos from "@/lib/awin-promotions.json";
import { partnerPriceIn } from "@/lib/partner-feed";
import { AMAZON_CLOCK, amazonLive } from "@/lib/amazon-live";
import { readAsins, type AsinFile } from "@/lib/amazon-asins";
import { deliveryNote } from "@/lib/shipping";
import { money } from "@/lib/format";
import { isEbayStale, shortDate } from "@/lib/ebay";
import type { EbayPick, Product } from "@/lib/types";
import { orderRows } from "@/lib/row-order";
import { bestPriceHint, isPlainBest } from "@/lib/best-tag";
import { PriceRows, type RowData, type RowsData } from "./PriceRows";

const AWIN_OFFERS: AwinPromotion[] = Array.isArray((awinPromos as { promotions?: unknown }).promotions) ? ((awinPromos as { promotions: AwinPromotion[] }).promotions) : [];

/** A retailer's live Awin offers in this region, as one note ("Code GLOW15: 15% off (ends 30 Nov)"), or null. */
function offersNote(advertiserId: number | null, region: RegionCode): string | null {
  const live = awinOffers(AWIN_OFFERS, advertiserId, region);
  return live.length ? live.map(offerNote).join(" · ") : null;
}

export { searchQuery };

const asinCache = new Map<string, AsinFile>();
const asinsFor = (r: RegionCode) => {
  if (!asinCache.has(r)) asinCache.set(r, readAsins(r));
  return asinCache.get(r)!;
};

/** An eBay or Amazon price more than 25% under the cheapest store is a wrong product, never the best price. */
const BEST_MAX_UNDER_STORES = 0.75;

/** One region's rows: the cheapest store first by delivered total, then the
 *  stores in total order, then the paid marketplace rows in a labelled
 *  "Sponsored" section (mobile fixes, 2026-12-02, BUG-02/05; since 2026-12-05 they sit at the top as ordinary rows: the list used to
 *  open with eBay, Amazon and the paid rows, and sorted by the item price
 *  while showing it, so it read out of order). Plain data, so the quick view
 *  (/q/<slug>) draws the same rows as the product page. */
export function priceRows(f: Product, region: RegionCode, ebay?: EbayPick, placement = "table"): RowsData {
  const offers = f.offers[region] ?? [];
  const r = REGION_BY_CODE[region];
  // Cheapest by delivered total (lib/data.ts bestTotalIn), not by item price: the header, the BEST PRICE tag and the first row
  // must name the same store.
  const best = bestTotalIn(f, region);
  const bestTotal = best ? deliveredTotalOf(best, region) ?? best.p : null;
  const checkedAt = getMeta()?.updatedAt ?? null;
  const q = searchQuery(f);
  const sub = subId(region, `${placement}_pinned`, f.ean);
  const ebayUrl = ebay ? ebayAffiliateUrl(ebay.u, sub) : ebaySearchUrl(q, region, sub);
  // Amazon's own listing and price when this build's Creators API lookup matched the barcode (2026-11-05), else a search.
  // The quick view carries the same tagged link (owner, 2026-11-06: a visitor-opened view of this one product is the
  // Associates policy's "pop-up windows in conjunction with your Site promoting Products closely associated with the
  // materials on your Site"), but never Amazon's price: that stays on the product page (24-hour licence, CLAUDE.md).
  const quick = placement.startsWith("quickview");
  const found = amazonLive(f.ean, region);
  const liveUrl = found && amazonPricedUrl(found, region, sub);
  const live = quick ? null : found;
  const amazonUrl = liveUrl ?? amazonSearchUrl(q, region, sub);
  const clock = AMAZON_CLOCK[region];
  const pinned: RowData[] = [];
  const cartTitle = f.brand && !f.name.toLowerCase().startsWith(f.brand.toLowerCase()) ? `${f.brand} ${f.name}` : f.name;
  // The build's date: an eBay price verified before today is stale (owner, 2026-12-02: kept, with its last-checked time).
  const today = new Date().toISOString().slice(0, 10);
  const ebayStale = ebay && isEbayStale(ebay.at, today);
  if (ebayUrl)
    pinned.push({
      // No listing priced: a standout "Also check on eBay" search row instead (owner, 2026-11-06).
      name: ebay ? "eBay" : "Also check on eBay",
      // The cheapest new local listing the last search found, delivered: listings come and go, so "from".
      sub: ebay ? `New, ${ebay.sh ? "incl. postage" : "free postage"}${ebayStale ? ` · last checked ${shortDate(ebay.at!)}` : ""}` : `New listings on ${ebayShopHost(region)?.replace("www.", "")}`,
      check: !ebay,
      brand: "ebay",
      price: ebay ? money(ebay.p, region) : null,
      from: !!ebay,
      // A priced eBay row works like a store row (owner, 2026-11-06): in stock, thumbs and the cart list.
      status: ebay ? "in" : null,
      href: ebayUrl,
      sponsored: true,
      // The listing's last-checked day (scripts/ebay-import.ts stamps it; a search that finds nothing keeps the last price and
      // moves this date, so the row never goes blank). Without one, the release's last check (checkedAt) stands in.
      checkedAt: ebay?.at ?? checkedAt,
      // Every price row has an Add to cart (owner, 2026-11-17): the search row's line opens this tagged link and says "See today's price".
      ...(ebay ? { vote: ebay.u } : {}),
      cart: { title: cartTitle, image: f.img, priceCents: ebay ? ebay.p : 0, currency: r.currency },
      paid: true,
      event: { source: "ebay", region, placement: `${placement}_pinned`, ean: f.ean },
    });
  // Amazon only with a real price (owner, 2026-11-12): no price, no row, and never in the quick view.
  if (amazonUrl && live)
    pinned.push({
      name: "Amazon",
      sub: liveUrl ? `${r.amazonHost?.replace("www.", "")} · new, this exact barcode` : `${r.amazonHost?.replace("www.", "")} · check the seller`,
      check: !live,
      brand: "amazon",
      price: liveUrl && live ? money(live.p, region) : null,
      // Amazon's own listing works like a store row too; the cart list drops its price after 24 hours (lib/cart-list.ts).
      status: liveUrl && live ? "in" : null,
      href: amazonUrl,
      sponsored: true,
      checkedAt: live?.at ?? checkedAt,
      ...(liveUrl && live ? { vote: liveUrl, cart: { title: cartTitle, image: f.img, priceCents: live.p, currency: r.currency } } : {}),
      live: liveUrl && live && clock ? { at: live.at, timeZone: clock.timeZone, zoneLabel: clock.label, off: live.off, deal: live.deal, until: live.until } : undefined,
      paid: true,
      event: { source: "amazon", region, placement: `${placement}_pinned`, ean: f.ean },
    });
  // Big international retailers (YesStyle, Stylevana…). One whose affiliate
  // product feed lists this exact barcode (lib/partner-feed.ts, 2026-11-06) gets
  // a row like eBay's and Amazon's, with its own price and a tracked link to the
  // product: pinned, labelled, never a store and never the best price. The rest
  // are a search link each, in their own labelled group, never ranked.
  const overseas: RowData[] = [];
  const feeds = getPartnerPrices();
  for (const { p, href, paid } of partnersFor(region, q, sub, process.env, getInrewards())) {
    const event = { source: p.key, region, placement: `${placement}_overseas`, ean: f.ean };
    const fed = paid ? partnerPriceIn(feeds, p.key, region, f.ean) : null;
    const productHref = fed && partnerProductUrl(p, fed.u, sub);
    const offer = paid ? offersNote(partnerAwinId(p), region) : null;
    if (fed && productHref) {
      pinned.push({ name: p.name, sub: `${p.note}, this exact barcode`, price: money(fed.p, region), status: "in", href: productHref, paid: true, sponsored: true, checkedAt, offer, cart: { title: cartTitle, image: f.img, priceCents: fed.p, currency: r.currency }, event: { ...event, placement: `${placement}_pinned` } });
      continue;
    }
    overseas.push({ name: p.name, sub: p.note, price: null, status: null, href, ...(isShortLink(href) ? { plainHref: inrewardsUrl(p, q) } : {}), paid, offer, cart: { title: cartTitle, image: f.img, priceCents: 0, currency: r.currency }, event });
  }
  // The cheapest row of the table carries the highlight, whichever row it is (owner, 2026-11-18, withdrawing "eBay and Amazon are never the
  // best price"): a priced eBay or Amazon row strictly under the cheapest in-stock store's delivered total, but never more than 25% under it
  // (that is a wrong product, not a deal). It also carries the big BEST PRICE tag (mobile fixes, 2026-12-02): the cheapest row, marketplace
  // or store, is the one the header names and the table puts first.
  const priced = pinned.filter((p) => (p.brand === "ebay" || p.brand === "amazon") && p.status === "in" && (p.cart?.priceCents ?? 0) > 0);
  const winner = best
    ? priced
        .filter((p) => p.cart!.priceCents < bestTotal! && p.cart!.priceCents >= bestTotal! * BEST_MAX_UNDER_STORES)
        .sort((a, b) => a.cart!.priceCents - b.cart!.priceCents)[0] ?? null
    // No store in stock: the cheapest priced eBay or Amazon row is the cheapest price there is (the import already bounds an
    // eBay pick against the stores' median, so no 25% guard applies here).
    : priced.sort((a, b) => a.cart!.priceCents - b.cart!.priceCents)[0] ?? null;
  if (winner) {
    winner.highlight = true;
    winner.bestTag = true;
    winner.sub = `Lowest price · ${winner.sub ?? ""}`.replace(/ · $/, "");
  }
  const ship = getShipping();
  const promos = getPromos();
  const fmt = (m: number) => money(m, region);
  // The cheapest in-stock store's row, for the header's cheapest row (below): captured while the rows are built.
  let bestStoreRow: RowData | null = null;
  const stores: RowData[] = offers.map((o) => {
    const link = buyLink(o);
    // A multi-buy or free gift the store's own cart applied (lib/promos.ts): a note, never the row's price or its rank.
    const d = o.st === "in" ? liveDeal(promos, o.s, f.ean, o.p) : null;
    const per = d && bestPerItem(d);
    const lowest = !!(per && best && per.q > 1 && per.each < best.p);
    const store = STORE_BY_ID[o.s];
    const plainBest = o === best && !winner && isPlainBest({ paid: storePays(o.s) });
    // The delivered total (BUG-05): the row's main price when delivery is known, and the sort key. deliveryFor is null when the
    // quote cannot say (between the last charged basket and the free threshold): those rows rank after the known ones, by price.
    const totalCents = o.st === "out" ? null : deliveredTotalOf(o, region);
    const row: RowData = {
      name: storeName(o.s),
      // The cheapest plain store gets the small "Best price" tag (owner, 2026-11-18), not a sub line; one that pays us keeps "Lowest store price".
      sub: o === best && !plainBest ? "Lowest store price" : null,
      // A sold-out row keeps its place at the bottom with no price (2026-11-06): a stale price there read as a deal.
      price: o.st === "out" ? null : money(o.p, region),
      total: totalCents != null && totalCents !== o.p ? money(totalCents, region) : null,
      totalCents,
      // When the row was last checked (BUG-08): the release's last import, shown as "In stock as of …", never a bare "In stock".
      checkedAt,
      status: o.st,
      href: link.href,
      vote: o.u,
      checkout: link.to === "checkout",
      paid: storePays(o.s),
      highlight: o === best && !winner && !plainBest,
      ...(plainBest ? { plainBest: true, bestHint: bestPriceHint(pinned) } : {}),
      ship: deliveryNote(ship[o.s], o.p, fmt),
      deal: d ? `${dealNote(d, fmt)}${lowest ? ` · lowest per item if you buy ${per!.q}` : ""}` : null,
      dealLabel: d ? (d.l ?? (d.t.length ? "Multi-buy" : "Free gift")) : null,
      offer: store ? offersNote((p => (p && !p.link ? p.id : null))(awinProgrammeFor(store.base)), region) : null,
      event: { source: o.s, region, placement, ean: f.ean, to: link.to },
      ...(o.st !== "out" ? { cart: { title: cartTitle, image: f.img, priceCents: o.p, currency: r.currency } } : {}),
    };
    if (o === best) bestStoreRow = row;
    return row;
  });
  // Cheapest first by delivered total (BUG-05, DexCompare's rank rule): in-stock rows with a known total by that total, then in-stock
  // rows with unknown delivery by item price, then sold out. orderRows keeps this order inside the stores it returns.
  stores.sort((a, b) => {
    const rank = (x: RowData) => (x.status === "out" ? 2 : x.totalCents != null ? 0 : 1);
    return rank(a) - rank(b) || (a.totalCents ?? a.cart?.priceCents ?? Infinity) - (b.totalCents ?? b.cart?.priceCents ?? Infinity);
  });
  // No Amazon price: the unpriced "Check on Amazon" row (owner, 2026-11-17: "even if there are no Amazon prices available, we should have
  // an option to check on Amazon in our price rows"), a pinned affiliate row at the TOP with eBay (owner, 2026-11-17), on the page and the quick view, the item's own page where the
  // daily ASIN pass matched this barcode, else the tagged search. Never pinned, ranked, the best price, a deal or an alert.
  if (!live && amazonUrl) {
    const asin = asinsFor(region)[f.ean]?.[0];
    const href = (asin && amazonItemUrl(asin, region, subId(region, "check_amazon", f.ean))) || amazonSearchUrl(q, region, subId(region, "check_amazon", f.ean));
    if (href)
      pinned.splice(pinned[0]?.event?.source === "ebay" ? 1 : 0, 0, {
        name: "Amazon",
        sub: `${r.amazonHost?.replace("www.", "")} · check the seller`,
        check: true,
        brand: "amazon",
        price: null,
        status: null,
        href,
        paid: true,
        sponsored: true,
        cart: { title: cartTitle, image: f.img, priceCents: 0, currency: r.currency },
        event: { source: "amazon", region, placement: "check_amazon", ean: f.ean },
      });
  }
  // The presentation order is the rows' own (PriceRows.tsx): paid marketplace rows at the top as ordinary rows, then the stores.
  // orderRows still groups the rows (lib/row-order.ts), PriceRows draws them.
  return { ...orderRows(pinned, stores), overseas, overseasTo: r.name, cheapest: winner ?? bestStoreRow };
}

export function PriceTable({ f, region, ebay, placement = "table" }: { f: Product; region: RegionCode; ebay?: EbayPick; placement?: string }) {
  return <PriceRows {...priceRows(f, region, ebay, placement)} />;
}
