// Runs in GitHub Actions every three hours (ops-monitor.yml), so it works when
// the site or the deploy is what broke. A failing check fails the run, and
// GitHub emails the owner. Add a check here for every new scheduled job, API
// or limit (family rule: the owner is not watching).
import fs from "node:fs";
import path from "node:path";
import { STORES } from "@/content/stores";
import type { Meta } from "@/lib/types";
import { HYPE_SEEDS } from "@/content/hype-seed";
import { seedLive, HYPE_LIST_DAYS, type HypeFile } from "@/lib/hype-score";
import { readAsinStatus, type AsinStatus } from "@/lib/amazon-asins";
import type { RegionCode } from "@/site";
import type { ReviewsFile } from "@/lib/reviews";
import { loadStore, reviewsConfigured } from "@/lib/reviews-store";
import type { PartnerPricesFile } from "@/lib/partner-feed";
import type { InrewardsFile } from "@/lib/inrewards";

type Status = "ok" | "warn" | "fail";
type Result = { name: string; status: Status; detail: string };
const site = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
const DATA = path.join(process.cwd(), "data/public");

async function check(name: string, fn: () => Promise<Omit<Result, "name">> | Omit<Result, "name">): Promise<Result> {
  try {
    return { name, ...(await fn()) };
  } catch (e) {
    return { name, status: "fail", detail: (e as Error).message };
  }
}

async function get(p: string) {
  const r = await fetch(`${site}${p}`, { signal: AbortSignal.timeout(20000), headers: { "User-Agent": "KaeYoung ops monitor" } });
  return r;
}

export function judgeFreshness(updatedAt: string, now = Date.now()): Omit<Result, "name"> {
  const h = (now - Date.parse(updatedAt)) / 3_600_000;
  if (h < 30) return { status: "ok", detail: `${h.toFixed(1)}h old` };
  return { status: h < 54 ? "warn" : "fail", detail: `prices are ${h.toFixed(0)}h old: check the Import prices workflow` };
}

export function judgeStores(meta: Meta, total: number): Omit<Result, "name"> {
  const bad = Object.entries(meta.stores).filter(([, s]) => !s.ok);
  // A store that answered with no products at all: it moved, closed or
  // stopped publishing products.json.
  const empty = Object.entries(meta.stores).filter(([, s]) => s.ok && s.listings === 0);
  if (!bad.length && !empty.length) return { status: "ok", detail: `${total} stores read` };
  const detail = [...bad.map(([k, s]) => `${k}: ${s.error}`), ...empty.map(([k]) => `${k}: no products`)].join("; ");
  return { status: bad.length > total / 3 ? "fail" : "warn", detail };
}

/** The daily reviews export (scripts/reviews-export.ts) and the reviews branch
 *  it reads, probed live (one GitHub API read with the job's token). Held
 *  reviews raise a warning once a day only (the 09:50 UTC run), so the owner
 *  gets one daily count, never a mail per review. A token expiry header, when
 *  there is one, is warned 14 days ahead (GitHub also emails the owner before
 *  the Vercel token expires). */
export function judgeReviews(
  file: ReviewsFile | null,
  configured: boolean,
  now = Date.now(),
  probe: { error?: string; tokenExpires?: string } = {},
): Omit<Result, "name"> {
  if (!configured) return { status: "warn", detail: "no token to read the reviews branch: ratings and reviews are off" };
  if (probe.error) return { status: "warn", detail: `the reviews branch can't be read: ${probe.error}` };
  if (probe.tokenExpires) {
    const days = (Date.parse(probe.tokenExpires.replace(" UTC", "Z").replace(" ", "T")) - now) / 86_400_000;
    if (Number.isFinite(days) && days < 14)
      return { status: "warn", detail: `the reviews token expires in ${Math.max(0, Math.floor(days))} day(s): make a new one and update REVIEWS_GITHUB_TOKEN in Vercel` };
  }
  if (!file) return { status: "warn", detail: "no reviews export yet (data/public/reviews.json missing)" };
  if (file.error) return { status: "warn", detail: `the last reviews export could not read the store: ${file.error}` };
  const h = (now - Date.parse(file.exportedAt)) / 3_600_000;
  if (h > 54) return { status: "warn", detail: `reviews last exported ${h.toFixed(0)}h ago: check the Import prices workflow` };
  const rated = Object.keys(file.products).length;
  if (file.held > 0 && new Date(now).getUTCHours() === 9) return { status: "warn", detail: `${file.held} review(s) waiting for you at /admin/reviews` };
  return { status: "ok", detail: `${rated} products rated${file.held ? `, ${file.held} held` : ""}` };
}

/** Partner product feeds (scripts/partner-feeds.ts): quiet until a feed secret exists, amber when its last
 *  read failed or is two days old (the rows fall back to tracked searches after three). */
export function judgePartnerFeeds(file: PartnerPricesFile | null, now = Date.now()): Omit<Result, "name"> {
  const feeds = Object.entries(file?.feeds ?? {});
  if (!feeds.length) return { status: "ok", detail: "no partner feed set up yet (Stylevana links still earn through Awin)" };
  const bad: string[] = [];
  const good: string[] = [];
  for (const [k, r] of feeds) {
    const h = r.at ? (now - Date.parse(r.at)) / 3_600_000 : Infinity;
    if (r.error) bad.push(`${k}: ${r.error}`);
    else if (h > 54) bad.push(`${k}: last read ${h.toFixed(0)}h ago`);
    else good.push(`${k} ${r.kept}/${r.rows}`);
  }
  return bad.length ? { status: "warn", detail: bad.join("; ") } : { status: "ok", detail: `${good.join(", ")} prices kept` };
}

/** InRewards short links (scripts/inrewards-links.ts): quiet until the key exists, amber when the last run
 *  stopped on an error or is two days old. */
export function judgeInrewards(file: InrewardsFile | null, keySet: boolean, now = Date.now()): Omit<Result, "name"> {
  if (!file?.run) return { status: "ok", detail: keySet ? "no InRewards run yet" : "INREWARDS_API_KEY not set yet (Sephora/iHerb rows stay hidden)" };
  const h = (now - Date.parse(file.run.at)) / 3_600_000;
  if (file.run.error) return { status: "warn", detail: `InRewards stopped: ${file.run.error}` };
  if (h > 54) return { status: "warn", detail: `InRewards links last made ${h.toFixed(0)}h ago` };
  return { status: "ok", detail: `${Object.keys(file.links).length} links, ${file.run.made} made last run, ${file.run.pending} waiting` };
}

/** The weekly delivery quotes (scripts/shipping.ts, shipping.yml). */
export function judgeShipping(file: Record<string, { at: string }> | null, stores: number, now = Date.now()): Omit<Result, "name"> {
  if (!file) return { status: "warn", detail: "no delivery quotes yet (data/public/shipping.json missing): run the Delivery quotes workflow" };
  const ats = Object.values(file).map((s) => Date.parse(s.at));
  const newest = ats.length ? Math.max(...ats) : 0;
  const days = (now - newest) / 86_400_000;
  if (days > 9) return { status: "warn", detail: `delivery quotes last refreshed ${days.toFixed(0)} days ago: check the Delivery quotes workflow` };
  const n = ats.length;
  if (n < stores * 0.3) return { status: "warn", detail: `delivery quotes for only ${n} of ${stores} stores` };
  return { status: "ok", detail: `${n} of ${stores} stores quoted` };
}

/** The daily store-deals check (scripts/promos.ts, promos.yml). Deals older than two days are hidden by the pages,
 *  so a stopped check only means no deal notes: amber, never red. */
/** The /codes pages (lib/codes.ts): refreshed by every import; a stale file means codes that ended still show. */
export function judgeCodes(updatedAt: string, live: number, now = Date.now()): Omit<Result, "name"> {
  const h = (now - Date.parse(updatedAt)) / 3_600_000;
  if (!(h < 54)) return { status: "warn", detail: `codes are ${h.toFixed(0)}h old: check the "Discount codes" step of Import prices` };
  return live > 0 ? { status: "ok", detail: `${live} live codes and deals, ${h.toFixed(1)}h old` } : { status: "warn", detail: "no live codes at any store: is Compare Empire's Awin offers read running?" };
}

/** Off while promos.yml is disabled (2026-12-10); the check stays ready for when a source without cart probing exists. */
export const STORE_DEALS_ON = false;

export function judgePromos(file: Record<string, { at: string; deals: Record<string, unknown> }> | null, stores: number, now = Date.now()): Omit<Result, "name"> {
  if (!file || !Object.keys(file).length) return { status: "warn", detail: "no store deals checked yet (data/public/promos.json empty): run the Store deals workflow" };
  const ats = Object.values(file).map((s) => Date.parse(s.at));
  const days = (now - Math.max(...ats)) / 86_400_000;
  if (days > 3) return { status: "warn", detail: `store deals last checked ${days.toFixed(0)} days ago: deal notes are hidden until the Store deals workflow runs` };
  const n = ats.length;
  if (n < stores * 0.3) return { status: "warn", detail: `store deals checked at only ${n} of ${stores} stores` };
  const withDeals = Object.values(file).filter((s) => Object.keys(s.deals).length).length;
  const deals = Object.values(file).reduce((t, s) => t + Object.keys(s.deals).length, 0);
  return { status: "ok", detail: `${n} of ${stores} stores checked; ${withDeals} run multi-buys or gifts on ${deals} products` };
}

/** Amazon's ASIN finder (scripts/amazon-asins.ts) per store. Never red: without access the rows keep their
 *  tagged search links. "refused" is Amazon's 10-sales gate and is expected for weeks, so it stays green with
 *  its reason; only a finder that stopped reporting for two days is amber. */
export function judgeAmazon(statuses: Partial<Record<RegionCode, AsinStatus | null>>, now = Date.now()): Omit<Result, "name"> {
  const rows = Object.entries(statuses) as [RegionCode, AsinStatus | null][];
  const seen = rows.filter(([, s]) => s);
  if (!seen.length) return { status: "ok", detail: "no Amazon ASIN run recorded yet: the Amazon rows are tagged searches" };
  const stale = seen.filter(([, s]) => (now - Date.parse(s!.at)) / 3_600_000 > 54).map(([r]) => r);
  const parts = seen.map(([r, s]) =>
    s!.state === "ok" ? `${r} ${s!.known ?? 0} ASINs (${s!.waiting ?? 0} waiting)` : s!.state === "refused" ? `${r} waiting for Amazon API access` : `${r} no credential`,
  );
  if (stale.length) return { status: "warn", detail: `Amazon ASIN finder last ran over two days ago for ${stale.join(", ")}: check the Import prices workflow. ${parts.join("; ")}` };
  return { status: "ok", detail: parts.join("; ") };
}

/**
 * Old URLs must redirect, never 404 (URL freeze). On 2026-12-09 every culled product URL was found answering 404 (the route's
 * layout decided the status before the page's redirect ran), unnoticed since the cull of 7 Nov. `seen`: [path, HTTP status,
 * Location header] of a few culled products and retired hub pages, asked without following redirects. A 200 is a page the next
 * release has not removed yet. A 404, or a redirect with no Location (a cached redirect that lost its header), fails.
 */
export function judgeOldUrls(seen: [string, number, string | null][]): Omit<Result, "name"> {
  if (!seen.length) return { status: "ok", detail: "nothing culled or retired yet" };
  const bad = seen.filter(([, status, to]) => status !== 200 && !([301, 308].includes(status) && to));
  if (bad.length) return { status: "fail", detail: bad.map(([p, s, to]) => `${p}: HTTP ${s}${[301, 308].includes(s) && !to ? " with no Location" : ""}`).join("; ") };
  return { status: "ok", detail: `${seen.filter(([, s]) => s !== 200).length} of ${seen.length} old URLs redirect, none is a 404` };
}

/** A few old URLs to ask: culled products spread across culled.json, one retired brand page and one retired category page. */
function oldUrlSample(): string[] {
  const json = <T,>(f: string, fallback: T): T => {
    try {
      return JSON.parse(fs.readFileSync(path.join(DATA, f), "utf8")) as T;
    } catch {
      return fallback;
    }
  };
  const culled = Object.keys(json<Record<string, string>>("culled.json", {}));
  const hubs = json<{ live?: { catPages?: Record<string, number> }; retired?: { brands?: string[]; catPages?: Record<string, number> } }>("retired-hubs.json", {});
  const pick = (list: string[], n: number) => Array.from({ length: Math.min(n, list.length) }, (_, i) => list[Math.floor(((i + 0.5) * list.length) / n) % list.length]);
  const catPage = Object.entries(hubs.retired?.catPages ?? {}).find(([c, n]) => n > (hubs.live?.catPages?.[c] ?? 1));
  return [
    ...pick(culled, 4).map((s) => `/product/${s}`),
    ...pick(hubs.retired?.brands ?? [], 1).map((s) => `/brands/${s}`),
    ...(catPage ? [`/${catPage[0]}/page/${catPage[1]}`] : []),
  ];
}

async function main() {
  if (!fs.existsSync(path.join(DATA, "meta.json"))) {
    // Before the first import there is nothing to judge; a setup step, not an incident.
    console.log("WARN Daily price import: no import has run yet (data/public/meta.json not set)");
    return;
  }
  const meta = JSON.parse(fs.readFileSync(path.join(DATA, "meta.json"), "utf8")) as Meta;
  const size = fs.statSync(path.join(DATA, "products.json")).size;
  const results = await Promise.all([
    check("Live site", async () => {
      if (!site) return { status: "warn", detail: "SITE_URL repository variable not set: live checks skipped" };
      const r = await get("/");
      return r.ok ? { status: "ok", detail: `HTTP ${r.status}` } : { status: "fail", detail: `HTTP ${r.status}` };
    }),
    check("Search index", async () => {
      if (!site) return { status: "warn", detail: "SITE_URL not set" };
      const r = await get("/search-index.json");
      if (!r.ok) return { status: "fail", detail: `HTTP ${r.status}` };
      const n = ((await r.json()) as unknown[]).length;
      return n >= meta.products * 0.5 ? { status: "ok", detail: `${n} products live` } : { status: "warn", detail: `live site has ${n} products, data has ${meta.products}: is the daily release deploying?` };
    }),
    check("Old URLs redirect", async () => {
      if (!site) return { status: "warn", detail: "SITE_URL not set" };
      const seen: [string, number, string | null][] = [];
      for (const p of oldUrlSample()) {
        const r = await fetch(`${site}${p}`, { redirect: "manual", signal: AbortSignal.timeout(20000), headers: { "User-Agent": "KaeYoung ops monitor" } });
        seen.push([p, r.status, r.headers.get("location")]);
      }
      return judgeOldUrls(seen);
    }),
    check("Daily price import", () => judgeFreshness(meta.updatedAt)),
    check("Store imports", () => judgeStores(meta, STORES.length)),
    check("Catalogue", () => (meta.products > 0 ? { status: "ok", detail: `${meta.products} products` } : { status: "fail", detail: "no products in data/public/products.json" })),
    check("Data size", () =>
      size < 12e6 ? { status: "ok", detail: `${(size / 1e6).toFixed(1)} MB` } : { status: "warn", detail: `products.json is ${(size / 1e6).toFixed(1)} MB: builds slow down; trim fields in src/lib/products-file.ts before raising minStoresPerRegion` },
    ),
    check("Ratings and reviews", async () => {
      const f = path.join(DATA, "reviews.json");
      const probe: { error?: string; tokenExpires?: string } = {};
      if (reviewsConfigured()) {
        try {
          probe.tokenExpires = (await loadStore()).tokenExpires;
        } catch (e) {
          probe.error = (e as Error).message.slice(0, 160);
        }
      }
      return judgeReviews(fs.existsSync(f) ? (JSON.parse(fs.readFileSync(f, "utf8")) as ReviewsFile) : null, reviewsConfigured(), Date.now(), probe);
    }),
    check("Delivery quotes", () => {
      const f = path.join(DATA, "shipping.json");
      return judgeShipping(fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null, STORES.length);
    }),
    check("Discount codes", () => {
      const file = path.join(DATA, "codes.json");
      const f = fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, "utf8")) as { updatedAt?: string; stores?: Record<string, { live: unknown[] }> }) : null;
      if (!f?.updatedAt) return { status: "warn", detail: "no data/public/codes.json yet: the next import writes it" };
      const live = Object.values(f.stores ?? {}).reduce((a, s) => a + s.live.length, 0);
      return judgeCodes(f.updatedAt, live);
    }),
    // What is hot now (lib/hype-score.ts): the shops' best-seller lists the import reads, and the dated seed. A warning only:
    // without either the site falls back to its stocking order.
    check("Hype lists", () => {
      const file = path.join(DATA, "hype.json");
      const f = fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, "utf8")) as HypeFile) : null;
      const day = new Date().toISOString().slice(0, 10);
      const fresh = Object.values(f?.lists ?? {}).filter((l) => (Date.parse(day) - Date.parse(l.at)) / 86_400_000 <= HYPE_LIST_DAYS).length;
      const seeds = HYPE_SEEDS.filter((s) => seedLive(s, day)).length;
      if (fresh >= 3) return { status: "ok", detail: `${fresh} stores' best-seller lists in use, ${seeds} live seeds` };
      if (fresh || seeds) return { status: fresh ? "ok" : "warn", detail: `${fresh} stores' best-seller lists in use, ${seeds} live seeds${fresh ? "" : ": the import read no best-seller list; the seed alone decides what is hot"}` };
      return { status: "warn", detail: "no best-seller list and no live seed: nothing is marked hot. Refresh src/content/hype-seed.ts and check the import's hype lines" };
    }),
    check("Store deals", () => {
      // The Store deals workflow (promos.yml) is disabled on purpose (owner's card, 2026-12-10: 3 in 4 Shopify stores answer
      // 429 to cart probing); deal notes stay hidden. Re-enable both together: set STORE_DEALS_ON to true.
      if (!STORE_DEALS_ON) return { status: "ok", detail: "off on purpose since 2026-12-10 (promos.yml disabled): no deal notes shown" };
      const f = path.join(DATA, "promos.json");
      return judgePromos(fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null, STORES.length);
    }),
    check("Partner feeds", () => {
      const f = path.join(DATA, "partners.json");
      return judgePartnerFeeds(fs.existsSync(f) ? (JSON.parse(fs.readFileSync(f, "utf8")) as PartnerPricesFile) : null);
    }),
    check("InRewards links", () => {
      const f = path.join(DATA, "inrewards.json");
      return judgeInrewards(fs.existsSync(f) ? (JSON.parse(fs.readFileSync(f, "utf8")) as InrewardsFile) : null, !!process.env.INREWARDS_API_KEY);
    }),
    check("Amazon ASINs", () => judgeAmazon(Object.fromEntries((["US", "UK", "CA", "EU", "AU"] as RegionCode[]).map((r) => [r, readAsinStatus(r)])))),
    check("eBay listings", () => {
      if (!process.env.EBAY_CLIENT_ID) return { status: "warn", detail: "EBAY_CLIENT_ID not set in GitHub secrets: no eBay listings yet (search links still earn)" };
      if (!meta.ebay) return { status: "warn", detail: "no eBay run recorded yet" };
      const age = (Date.now() - Date.parse(meta.ebay.at)) / 3_600_000;
      if (age > 30) return { status: "warn", detail: `last eBay run ${age.toFixed(0)}h ago` };
      return { status: "ok", detail: `${meta.ebay.calls}/${meta.ebay.budget} calls on ${meta.ebay.day}` };
    }),
  ]);
  for (const r of results) console.log(`${r.status.toUpperCase().padEnd(4)} ${r.name}: ${r.detail}`);
  // Empire HQ's copy (riftcompare.com/admin/hq and the one Monday report; owner, 2026-11-02): the
  // workflow publishes it on the public `ops-status` branch. Status and our own sentences only.
  const overall = results.some((r) => r.status === "fail") ? "fail" : results.some((r) => r.status === "warn") ? "warn" : "ok";
  fs.writeFileSync(process.env.OPS_STATUS_FILE || "ops-status.json", JSON.stringify({ v: 1, site: "kaeyoung.com", at: new Date().toISOString(), overall, checks: results }, null, 1) + "\n");
  // Only red fails the run (GitHub's failed-run email is the alert); amber waits for HQ and Monday.
  const bad = results.filter((r) => r.status === "fail");
  if (bad.length) {
    console.error(`\n${bad.length} check(s) failed: ${bad.map((r) => r.name).join(", ")}`);
    process.exit(1);
  }
}

if (process.argv[1]?.endsWith("ops-monitor.ts")) main();
