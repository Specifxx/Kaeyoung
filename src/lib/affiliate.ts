// Every outbound link is tagged here, at build time (there is no /go route:
// a click costs no function). Tag format, as on every sister site:
// `ky-<region>-<placement>-<ean>` in EPN's `customid` and Amazon's
// `ascsubtag`, so the earnings reports split by site, market and placement.
// Store links get utm_source so a store sees what we send it (the start of a
// partner-code conversation).
import { REGION_BY_CODE, SITE, type RegionCode } from "@/site";
import { awinProgrammeFor, awinUrl, clickref } from "./awin";
import { STORE_BY_ID } from "@/content/stores";
import type { Offer, Product } from "./types";
import { inrewardsHref, type InrewardsFile } from "./inrewards";

/** One EPN campaign for every site in the family, hard-coded (owner,
 *  2026-10-30); no variable overrides it. The customid tag (`ky-…`) tells the
 *  sites apart in the reports. */
export const EBAY_CAMPAIGN_ID = "5339155912";

/** Amazon Associates: each marketplace is its own program and tag, so each has
 *  the owner's own, hard-coded (owner, 2026-11-02: no Vercel variable decides a
 *  tag). A region without an Associates programme shows no Amazon row. */
export function amazonTag(region: RegionCode): string | null {
  const tags: Partial<Record<RegionCode, string>> = {
    US: "riftcompare-20",
    AU: "kaeyoung-22",
    UK: "compareempi03-21",
    CA: "compareempire-20",
    EU: "compareempire-21",
  };
  return tags[region] ?? null;
}

const EBAY_ROTATION: Record<string, string> = {
  "ebay.com": "711-53200-19255-0",
  "ebay.co.uk": "710-53481-19255-0",
  "ebay.com.au": "705-53470-19255-0",
  "ebay.ca": "706-53473-19255-0",
  "ebay.de": "707-53477-19255-0",
};

export function subId(...parts: (string | number | null | undefined)[]): string {
  return (
    [SITE.key, ...parts]
      .filter((x) => x != null && x !== "")
      .join("-")
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "-")
      .slice(0, 60) || SITE.key
  );
}

function host(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function ebayAffiliateUrl(url: string, sub: string): string {
  try {
    const u = new URL(url);
    const rot = EBAY_ROTATION[host(url)];
    if (!rot) return url;
    u.searchParams.set("mkevt", "1");
    u.searchParams.set("mkcid", "1");
    u.searchParams.set("mkrid", rot);
    u.searchParams.set("campid", EBAY_CAMPAIGN_ID);
    u.searchParams.set("toolid", "10001");
    u.searchParams.set("customid", sub);
    return u.toString();
  } catch {
    return url;
  }
}

export function storeUrl(storeId: string, url: string): string {
  try {
    const u = new URL(url);
    const store = STORE_BY_ID[storeId];
    const aff = store?.affiliate && process.env[store.affiliate.envVar];
    if (store?.affiliate && aff) u.searchParams.set(store.affiliate.param, aff);
    if (!u.searchParams.has("utm_source")) {
      u.searchParams.set("utm_source", SITE.domain);
      u.searchParams.set("utm_medium", "referral");
    }
    // A store that accepted us on Awin (src/lib/awin.ts): the same page through its tracked deep link.
    if (!(store?.affiliate && aff)) return awinUrl(u.toString(), clickref(SITE.key, storeId)) ?? u.toString();
    return u.toString();
  } catch {
    return url;
  }
}

/**
 * The buy button's link (mobile test, 2026-12-02, BUG-01): always the store's
 * own product page, never its checkout. A "View deal" that landed on a payment
 * form, with the item already in the cart, read as unsafe and lost the sale:
 * the buyer must see the product, photos, condition and seller before buying.
 * The old Shopify cart permalink (`/cart/<variant>:1`, owner 2026-11-06) is
 * gone on purpose. `to` stays "product" for the click event, so the test can
 * be read; if a checkout URL ever comes back, PriceRows labels its button
 * "Go to checkout" instead of "Shop".
 */
export function buyLink(o: Offer): { href: string; to: "checkout" | "product" } {
  return { href: storeUrl(o.s, o.u), to: "product" };
}

/** True when a click on this store's links can earn (shown as "Paid link"). */
export function storePays(storeId: string): boolean {
  const store = STORE_BY_ID[storeId];
  return !!(store?.affiliate && process.env[store.affiliate.envVar]) || !!(store && awinProgrammeFor(store.base));
}

/** The eBay a region's visitors shop on: its own, or eBay Australia for New
 *  Zealand (no eBay NZ in the Partner Network; Australian sellers ship there). */
export function ebayShopHost(region: RegionCode): string | null {
  return REGION_BY_CODE[region].ebayHost ?? (region === "NZ" ? "www.ebay.com.au" : null);
}

/** eBay search, Buy It Now, new, cheapest first, in the region's eBay. */
export function ebaySearchUrl(query: string, region: RegionCode, sub: string): string | null {
  const h = ebayShopHost(region);
  if (!h) return null;
  const u = `https://${h}/sch/i.html?_nkw=${encodeURIComponent(query)}&LH_BIN=1&LH_ItemCondition=1000&_sop=15`;
  return ebayAffiliateUrl(u, sub);
}

/** Amazon's own page of an item the Creators API matched by barcode (lib/amazon-live.ts), tagged the same way. */
export function amazonItemUrl(asin: string, region: RegionCode, sub: string): string | null {
  const tag = amazonTag(region);
  const h = REGION_BY_CODE[region].amazonHost;
  if (!tag || !h || !/^[A-Z0-9]{10}$/.test(asin)) return null;
  return `https://${h}/dp/${asin}?tag=${encodeURIComponent(tag)}&ascsubtag=${encodeURIComponent(sub)}`;
}

/**
 * The link to an item whose price the Creators API gave us: the API's own detailPageURL, EXACTLY as Amazon returned
 * it (owner, 2026-11-29). Amazon counts only clicks on its vended links ("retain all the URL parameters", "do not
 * edit"; linkCode=ogi marks them) toward the shipped revenue that sets our daily API limit after the first 30 days,
 * so nothing is added, not even ascsubtag. It is used only when it is https, on the region's own Amazon, for this
 * ASIN and carries our own tag; otherwise our usual tagged /dp/ link stands in.
 */
export function amazonVendedUrl(url: string | undefined, asin: string, region: RegionCode): string | null {
  const tag = amazonTag(region);
  const h = REGION_BY_CODE[region].amazonHost;
  if (!url || !tag || !h || !/^[A-Z0-9]{10}$/.test(asin)) return null;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || u.host !== h || !new RegExp(`/dp/${asin}(?:[/?]|$)`).test(u.pathname) || u.searchParams.get("tag") !== tag) return null;
  return url;
}

/** An Amazon-priced item's link: Amazon's vended URL when the build kept one (then `sub` is not added), else our tagged /dp/ link with `sub`. */
export function amazonPricedUrl(found: { asin: string; u?: string }, region: RegionCode, sub: string): string | null {
  return amazonVendedUrl(found.u, found.asin, region) ?? amazonItemUrl(found.asin, region, sub);
}

/**
 * The ad block's Amazon tile link (SteerCo action A11, 2026-12-14): our own /api/out/amazon redirect, which adds the tag on the
 * way out (for a real person always; lib/bot-click.ts). Null when the region has no Amazon programme, like the tagged builders.
 */
export function amazonOutUrl(region: RegionCode, sub: string, target: { asin?: string | null; query: string }): string | null {
  if (!amazonTag(region) || !REGION_BY_CODE[region].amazonHost) return null;
  const p = new URLSearchParams({ r: region.toLowerCase() });
  if (target.asin && /^[A-Z0-9]{10}$/.test(target.asin)) p.set("a", target.asin);
  else p.set("q", target.query);
  p.set("s", sub);
  return `/api/out/amazon?${p.toString()}`;
}

/** The same Amazon page with our tag and sub-ID taken off: what a bot gets from /api/out/amazon. */
export function untaggedAmazon(url: string): string {
  try {
    const u = new URL(url);
    u.searchParams.delete("tag");
    u.searchParams.delete("ascsubtag");
    return u.toString();
  } catch {
    return url;
  }
}

export function amazonSearchUrl(query: string, region: RegionCode, sub: string): string | null {
  const tag = amazonTag(region);
  const h = REGION_BY_CODE[region].amazonHost;
  if (!tag || !h) return null;
  return `https://${h}/s?k=${encodeURIComponent(query)}&tag=${encodeURIComponent(tag)}&ascsubtag=${encodeURIComponent(sub)}`;
}

/**
 * Beauty retailers that sell the same products and pay through their own
 * programs or a network (YesStyle, Stylevana, Olive Young Global, iHerb,
 * LOOKFANTASTIC, Cult Beauty). None has a price feed we can read, so each is
 * a labelled search link pinned above the stores, shown ONLY once its env var
 * holds our tracking link template, set after the program accepts us (see
 * the Chrome setup prompt). The template carries {url} (the encoded search
 * URL, for network deep links) or {q} (the encoded query, for programs that
 * take a search URL plus a code):
 *   AFF_YESSTYLE="https://www.yesstyle.com/en/list.html?q={q}&rco=OURCODE"
 *   AFF_OLIVEYOUNG="https://invol.co/aff_m?offer_id=…&aff_id=…&url={url}"
 * A programme that has accepted us through Awin carries its template here,
 * hard-coded like the Amazon tags (owner's own IDs, public in every link), so
 * it earns from the next build with nothing to set; the env var still wins.
 */

/** The owner's Awin publisher account "Compare Empire" (active 2026-11-04). */
export const AWIN_PUBLISHER_ID = "3144410";

/** An Awin tracked deep link: our click lands on `{url}`, `{sub}` comes back as the click reference. */
export function awinTemplate(merchantId: string): string {
  return `https://www.awin1.com/cread.php?awinmid=${merchantId}&awinaffid=${AWIN_PUBLISHER_ID}&clickref={sub}&ued={url}`;
}

export interface Partner {
  key: string;
  name: string;
  envVar: string;
  regions: RegionCode[];
  search: (q: string) => string;
  note: string;
  /** Shown in every region it ships to even before its program accepts us,
   *  as a plain unpaid search link (a visitor's request, 2026-10-30: YesStyle
   *  and Stylevana are where K-beauty buyers check first). */
  always?: boolean;
  /** Our tracking template once a programme accepted us (Awin: awinTemplate). */
  template?: string;
  /** The GitHub secret holding its affiliate product feed's download URL
   *  (scripts/partner-feeds.ts): with it the row shows the retailer's own
   *  price for the exact barcode and links to the product, not a search. */
  feedEnv?: string;
  /** Regions where its InRewards short link pays (lib/inrewards.ts). There the row shows only once the
   *  import made that link, and it wins over any template. */
  inrewards?: RegionCode[];
}

export const PARTNERS: Partner[] = [
  { key: "yesstyle", name: "YesStyle", envVar: "AFF_YESSTYLE", regions: ["US", "UK", "CA", "AU", "NZ", "EU"], search: (q) => `https://www.yesstyle.com/en/list.html?q=${q}`, note: "ships from Hong Kong", always: true },
  { key: "stylevana", name: "Stylevana", envVar: "AFF_STYLEVANA", regions: ["US", "UK", "CA", "AU", "NZ", "EU"], search: (q) => `https://www.stylevana.com/en_US/catalogsearch/result/?q=${q}`, note: "ships worldwide", always: true, template: awinTemplate("90791"), feedEnv: "AWIN_FEED_STYLEVANA" },
  { key: "oliveyoung", name: "Olive Young Global", envVar: "AFF_OLIVEYOUNG", regions: ["US", "UK", "CA", "AU", "NZ", "EU"], search: (q) => `https://global.oliveyoung.com/display/search?query=${q}`, note: "ships from Korea" },
  { key: "iherb", name: "iHerb", envVar: "AFF_IHERB", regions: ["US", "UK", "CA", "AU", "NZ", "EU"], search: (q) => `https://www.iherb.com/search?kw=${q}`, note: "ships worldwide", inrewards: ["US"] },
  // Through InRewards only (2026-11-24): no row until the import made its tracked link.
  { key: "sephora", name: "Sephora", envVar: "AFF_SEPHORA", regions: ["US"], search: (q) => `https://www.sephora.com/search?keyword=${q}`, note: "US retailer", inrewards: ["US"] },
  { key: "lookfantastic", name: "LOOKFANTASTIC", envVar: "AFF_LOOKFANTASTIC", regions: ["UK"], search: (q) => `https://www.lookfantastic.com/search?q=${q}`, note: "UK retailer" },
  { key: "cultbeauty", name: "Cult Beauty", envVar: "AFF_CULTBEAUTY", regions: ["UK"], search: (q) => `https://www.cultbeauty.co.uk/search?q=${q}`, note: "UK retailer" },
];

/** The search words a product's partner, eBay and Amazon search links use. */
export function searchQuery(f: Pick<Product, "name">): string {
  return f.name.replace(/[()]/g, " ").replace(/\s+/g, " ").trim();
}

/** The exact retailer URL InRewards converts for a partner and query (the import and the page must agree). */
export const inrewardsUrl = (p: Partner, query: string): string => p.search(encodeURIComponent(query));

/** A retailer in the family's joined Awin list (src/lib/awin.ts) earns with no template of its own. */
const awinJoinedTemplate = (p: Partner) => {
  const a = awinProgrammeFor(p.search("x"));
  return a ? awinTemplate(String(a.id)) : null;
};
const partnerTemplate = (p: Partner, env: Record<string, string | undefined>) => env[p.envVar] || p.template || awinJoinedTemplate(p) || null;

/** A partner's tracked search link for a query, or null while it has no template. */
export function partnerUrl(p: Partner, query: string, sub: string, env: Record<string, string | undefined> = process.env): string | null {
  const tpl = partnerTemplate(p, env);
  if (!tpl) return null;
  const q = encodeURIComponent(query);
  return tpl
    .replace("{url}", encodeURIComponent(p.search(q)))
    .replace("{q}", q)
    .replace("{sub}", encodeURIComponent(sub));
}

/** A partner's tracked link to one of its own product pages (from its feed),
 *  or null when its template cannot carry a URL (a search-only {q} template). */
export function partnerProductUrl(p: Partner, productUrl: string, sub: string, env: Record<string, string | undefined> = process.env): string | null {
  const tpl = partnerTemplate(p, env);
  if (!tpl || !tpl.includes("{url}")) return null;
  return tpl.replace("{url}", encodeURIComponent(productUrl)).replace("{q}", "").replace("{sub}", encodeURIComponent(sub));
}

/** The Awin advertiser behind a partner's links (for its offers, src/lib/promos.ts), or null when it is not on Awin. */
export function partnerAwinId(p: Partner, env: Record<string, string | undefined> = process.env): number | null {
  const m = (partnerTemplate(p, env) ?? "").match(/awinmid=(\d+)/);
  return m ? Number(m[1]) : null;
}

/** The retailer rows a region shows today: those whose tracking template is
 *  set (paid), plus the `always` ones as plain search links (unpaid). */
export function partnersFor(region: RegionCode, query: string, sub: string, env: Record<string, string | undefined> = process.env, inrewards: InrewardsFile | null = null): { p: Partner; href: string; paid: boolean }[] {
  return PARTNERS.filter((p) => p.regions.includes(region)).flatMap((p): { p: Partner; href: string; paid: boolean }[] => {
    const ir = inrewardsHref(inrewards, p.inrewards, region, inrewardsUrl(p, query));
    if (ir) return [{ p, href: ir, paid: true }];
    const href = partnerUrl(p, query, sub, env);
    if (href) return [{ p, href, paid: true }];
    return p.always ? [{ p, href: p.search(encodeURIComponent(query)), paid: false }] : [];
  });
}
