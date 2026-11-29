// Amazon's Creators API prices (2026-11-05): fetched by the build, by barcode, shown 24 hours, never committed.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { amazonSaving, barcodeMatches, credentialsFor, isWrongAccount, itemsOf, pickListing, tokenEndpoint, type Item } from "../src/lib/amazon-creators";
import { dueForSearch, searchWords } from "../src/lib/amazon-asins";
import { judgeAmazon } from "../scripts/ops-monitor";
import { isFreshAmazonPrice } from "../src/lib/amazon-live";
import { amazonItemUrl } from "../src/lib/affiliate";

test("the token endpoint follows the credential version, else the store's home region", () => {
  assert.equal(tokenEndpoint("3.1", "AU"), "https://api.amazon.com/auth/o2/token");
  assert.equal(tokenEndpoint("3.3", "US"), "https://api.amazon.co.jp/auth/o2/token");
  assert.equal(tokenEndpoint(undefined, "UK"), "https://api.amazon.co.uk/auth/o2/token");
  assert.equal(tokenEndpoint(undefined, "AU"), "https://api.amazon.co.jp/auth/o2/token");
});

test("one credential serves every store: the AU-named variables are the default, a region's own win", () => {
  const au = { AMAZON_CREATORS_AU_CLIENT_ID: " a ", AMAZON_CREATORS_AU_CLIENT_SECRET: "b", AMAZON_CREATORS_AU_VERSION: "3.3" };
  assert.equal(credentialsFor("US", {}), null);
  assert.equal(credentialsFor("US", { AMAZON_CREATORS_AU_CLIENT_ID: "a" }), null);
  assert.deepEqual(credentialsFor("AU", au), { id: "a", secret: "b", version: "3.3" });
  assert.deepEqual(credentialsFor("US", au), { id: "a", secret: "b", version: "3.3" });
  assert.deepEqual(credentialsFor("US", { ...au, AMAZON_CREATORS_US_CLIENT_ID: "u", AMAZON_CREATORS_US_CLIENT_SECRET: "v" }), { id: "u", secret: "v", version: "3.1" });
});

const listing = (amount: number, o: Partial<{ cond: string; avail: string; cur: string; box: boolean; seller: string }> = {}) => ({
  price: { money: { amount, currency: o.cur ?? "USD" } },
  condition: { value: o.cond ?? "New" },
  availability: { type: o.avail ?? "IN_STOCK" },
  isBuyBoxWinner: o.box,
  merchantInfo: { name: o.seller ?? "Amazon.com" },
});
const item = (...listings: ReturnType<typeof listing>[]): Item => ({ asin: "B000000001", offersV2: { listings } });

test("the shown price is the new, in-stock buy box in the store's currency, else the cheapest such listing", () => {
  assert.deepEqual(pickListing(item(listing(30), listing(25, { box: true })), "USD"), { amount: 25, seller: undefined });
  assert.deepEqual(pickListing(item(listing(30, { seller: "K-Shop" }), listing(28)), "USD"), { amount: 28, seller: undefined });
  assert.equal(pickListing(item(listing(30, { seller: "K-Shop" })), "USD")!.seller, "K-Shop");
  assert.equal(pickListing(item(listing(10, { cond: "Used" })), "USD"), null, "used is never shown");
  assert.equal(pickListing(item(listing(10, { avail: "OUT_OF_STOCK" })), "USD"), null);
  assert.equal(pickListing(item(listing(10, { cur: "AUD" })), "USD"), null, "another currency is another store");
  assert.equal(pickListing({ asin: "B000000001", offersV2: null }, "USD"), null);
  assert.deepEqual(itemsOf({ itemResults: { items: [item()] } }).length, 1);
});

test("Amazon's own saving and deal badge ride on the shown listing, only when sane, live and open to everyone", () => {
  const now = Date.parse("2026-11-27T12:00:00Z");
  const was = { savingBasisType: "WAS_PRICE" };
  const l = (savings: unknown, dealDetails?: unknown, savingBasis: unknown = was) =>
    ({ ...listing(30), price: { money: { amount: 30, currency: "USD" }, savings, savingBasis }, dealDetails }) as never;
  assert.deepEqual(amazonSaving(l({ percentage: 24.6, money: { amount: 9.8, currency: "USD" } }), "USD", now), { off: 25 });
  assert.deepEqual(amazonSaving(l({ percentage: 25 }, undefined, { savingBasisType: "LIST_PRICE" }), "USD", now), {}, "a list price nobody pays");
  assert.deepEqual(amazonSaving(l({ percentage: 25 }, undefined, null), "USD", now), {}, "no basis, no claim");
  assert.deepEqual(amazonSaving(l({ percentage: 3 }), "USD", now), {}, "under 5% is noise");
  assert.deepEqual(amazonSaving(l({ percentage: 92 }), "USD", now), {});
  assert.deepEqual(amazonSaving(l({ percentage: 30, money: { currency: "CAD" } }), "USD", now), {}, "another currency");
  const bf = { badge: "Black Friday Deal", accessType: "ALL", endTime: "2026-11-28T08:00:00Z" };
  assert.deepEqual(amazonSaving(l({ percentage: 20 }, bf, { savingBasisType: "LIST_PRICE" }), "USD", now), { off: 20, deal: "Black Friday Deal", until: "2026-11-28T08:00:00.000Z" }, "a live deal speaks for its price");
  assert.deepEqual(amazonSaving(l({ percentage: 25 }, { badge: "Prime Exclusive Deal", accessType: "PRIME_EXCLUSIVE" }), "USD", now), {}, "a Prime-only price is not the one shown");
  assert.deepEqual(amazonSaving(l({ percentage: 25 }, { badge: "Lightning Deal" }), "USD", now), {}, "access unknown");
  assert.deepEqual(amazonSaving(l(null, { ...bf, endTime: "2026-11-27T11:00:00Z" }), "USD", now), {}, "an ended deal");
  assert.deepEqual(amazonSaving(l(null, { ...bf, startTime: "2026-11-28T00:00:00Z" }), "USD", now), {}, "a deal not started");
  assert.deepEqual(amazonSaving(l(null, { ...bf, badge: "<b>Deal</b>" }), "USD", now), {}, "never markup");
  const picked = pickListing({ asin: "B000000001", offersV2: { listings: [l({ percentage: 20 }, { badge: "Black Friday Deal", accessType: "ALL" })] } }, "USD");
  assert.deepEqual(picked, { amount: 30, seller: undefined, off: 20, deal: "Black Friday Deal" });
});

test("a price is shown for 24 hours after it was fetched, never from the future", () => {
  const now = Date.parse("2026-11-05T12:00:00Z");
  assert.ok(isFreshAmazonPrice("2026-11-05T00:00:00Z", now));
  assert.ok(!isFreshAmazonPrice("2026-11-04T11:00:00Z", now));
  assert.ok(!isFreshAmazonPrice("2026-11-06T00:00:00Z", now));
  assert.ok(!isFreshAmazonPrice(undefined, now));
});

test("an item link goes to Amazon's own page with the region's tag and the sub id", () => {
  assert.match(amazonItemUrl("B0ABCDEFGH", "US", "ky-us-table_pinned-880")!, /^https:\/\/www\.amazon\.com\/dp\/B0ABCDEFGH\?tag=riftcompare-20&ascsubtag=ky-us-table_pinned-880$/);
  assert.match(amazonItemUrl("B0ABCDEFGH", "AU", "t")!, /amazon\.com\.au\/dp\/.*tag=kaeyoung-22/);
  assert.equal(amazonItemUrl("B0ABCDEFGH", "NZ", "t"), null, "no Amazon NZ");
  assert.equal(amazonItemUrl("not-an-asin", "US", "t"), null);
});

const walk = (d: string): string[] => fs.readdirSync(d).flatMap((f) => (fs.statSync(path.join(d, f)).isDirectory() ? walk(path.join(d, f)) : [path.join(d, f)]));

test("the Creators API client stays build-side; only the price table and its paid alternative read live Amazon prices; prices are never committed", () => {
  for (const f of [...walk("src/app"), ...walk("src/components"), ...walk("src/lib")].filter((f) => /\.tsx?$/.test(f))) {
    const s = fs.readFileSync(f, "utf8");
    if (f !== "src/lib/amazon-creators.ts") assert.ok(!/amazon-creators/.test(s), `${f} imports the Creators API client`);
    // The price table, and the paid alternative under the hero's cheapest store, which quotes that same row (2026-11-10).
    // And the deals card (lib/deal-picks.ts, owner 2026-11-28), which shows the price with its time and drops it after 24 hours.
    if (/from "(@\/lib|\.)\/amazon-live"/.test(s)) assert.ok(["src/components/PriceTable.tsx", "src/lib/paid-alternative.ts", "src/lib/deal-picks.ts"].includes(f), `${f} reads live Amazon prices`);
    assert.ok(!/AMAZON_CREATORS/.test(s) || f === "src/lib/amazon-creators.ts", `${f} names the credentials`);
  }
  assert.match(fs.readFileSync(".gitignore", "utf8"), /^data\/amazon-live\/$/m);
  assert.match(JSON.parse(fs.readFileSync("package.json", "utf8")).scripts.build, /^\(tsx scripts\/fetch-amazon-prices\.ts \|\| true\) && (\(tsx scripts\/fetch-awin\.ts \|\| true\) && )?next build/);
});

test("an ASIN counts only when Amazon's own barcodes carry ours (EAN-13, or the UPC-A inside it)", () => {
  const it = (eans: string[], upcs: string[] = []): Item => ({ asin: "B000000001", itemInfo: { externalIds: { eans: { displayValues: eans }, upcs: { displayValues: upcs } } } });
  assert.ok(barcodeMatches(it(["3614272049529"]), "3614272049529"));
  assert.ok(barcodeMatches(it([], ["085715166234"]), "0085715166234"), "a UPC-A is our EAN without its leading 0");
  assert.ok(barcodeMatches(it(["0085715166234"]), "0085715166234"));
  assert.ok(!barcodeMatches(it(["3614272049536"]), "3614272049529"), "the 100 ml is not the 30 ml");
  assert.ok(!barcodeMatches({ asin: "B000000001" }, "3614272049529"), "no barcodes on Amazon's side, no match");
});

test("a credential from another country's account stops that store at once", () => {
  assert.ok(isWrongAccount('{"__type":"InvalidAssociate","message":"Your credential is not linked to the partner tag"}'));
  assert.ok(!isWrongAccount('{"__type":"ThrottleException"}'));
});

test("a found ASIN is kept; a miss is searched again after 30 days", () => {
  assert.ok(dueForSearch(undefined, "2026-11-06"));
  assert.ok(!dueForSearch(["B000000001", "2026-01-01"], "2026-11-06"));
  assert.ok(!dueForSearch([null, "2026-10-20"], "2026-11-06"));
  assert.ok(dueForSearch([null, "2026-10-01"], "2026-11-06"));
  // A homepage product's miss is searched again after a week (owner, 2026-11-19).
  assert.ok(dueForSearch([null, "2026-10-30"], "2026-11-06", true));
  assert.ok(!dueForSearch([null, "2026-11-01"], "2026-11-06", true));
  assert.ok(!dueForSearch(["B000000001", "2026-01-01"], "2026-11-06", true));
});

test("the name search says the brand once and the size", () => {
  assert.equal(searchWords({ brand: "COSRX", name: "Advanced Snail 96 Mucin Power Essence", size: "100ml" }), "COSRX Advanced Snail 96 Mucin Power Essence 100ml");
  assert.equal(searchWords({ brand: "Anua", name: "Anua Heartleaf 77% Soothing Toner 250ml", size: "250ml" }), "Anua Heartleaf 77% Soothing Toner 250ml");
});

test("the ops check is never red: Amazon's sales gate is expected, only a silent finder turns amber", () => {
  const now = Date.parse("2026-11-06T12:00:00Z");
  assert.equal(judgeAmazon({}, now).status, "ok");
  const r = judgeAmazon({ US: { at: "2026-11-06T06:00:00Z", state: "refused", note: "AssociateNotEligible" }, AU: { at: "2026-11-06T06:00:00Z", state: "ok", known: 40, waiting: 3 } }, now);
  assert.equal(r.status, "ok");
  assert.match(r.detail, /US waiting for Amazon API access; AU 40 ASINs/);
  assert.equal(judgeAmazon({ US: { at: "2026-11-03T06:00:00Z", state: "ok" } }, now).status, "warn");
});

test("pages never read the ASIN files; the import finds ASINs with the credentials as GitHub secrets", () => {
  for (const f of [...walk("src/app"), ...walk("src/components")].filter((f) => /\.tsx?$/.test(f)))
    assert.ok(!/amazon-asins/.test(fs.readFileSync(f, "utf8")) || f === "src/components/PriceTable.tsx", `${f} reads the ASIN files`); // PriceTable: the unpriced "Check on Amazon" row (owner, 2026-11-17)
  const wf = fs.readFileSync(".github/workflows/import.yml", "utf8");
  assert.match(wf, /npx tsx scripts\/amazon-asins\.ts/);
  for (const r of ["US", "UK", "CA", "EU", "AU"]) assert.match(wf, new RegExp(`AMAZON_CREATORS_${r}_CLIENT_SECRET: \\$\\{\\{ secrets\\.AMAZON_CREATORS_${r}_CLIENT_SECRET \\}\\}`));
});

test("a 429 waits Amazon's Retry-After when given, else the backoff table, with jitter (2026-11-19)", async () => {
  const { rateLimitWait, RATE_LIMIT_WAITS } = await import("../src/lib/amazon-creators");
  assert.equal(rateLimitWait(0, null, 0), RATE_LIMIT_WAITS[0]);
  assert.equal(rateLimitWait(2, null, 0), RATE_LIMIT_WAITS[2]);
  assert.equal(rateLimitWait(0, "7", 0), 7000);
  assert.equal(rateLimitWait(0, "600", 0), 60000, "capped at a minute");
  assert.equal(rateLimitWait(1, "soon", 0.5), RATE_LIMIT_WAITS[1] + 500);
});

test("the daily Amazon budget is the owner's share and env can only lower it (2026-11-19)", async () => {
  const { amazonBudget, AMAZON_BUDGET, byAccount } = await import("../src/lib/amazon-asins");
  assert.equal(amazonBudget("search", "US", {}), AMAZON_BUDGET.search.US);
  assert.equal(amazonBudget("search", "UK", {}), AMAZON_BUDGET.search.other);
  assert.equal(amazonBudget("build", "US", { AMAZON_BUILD_CALLS: "50" }), 50);
  assert.equal(amazonBudget("build", "US", { AMAZON_BUILD_CALLS: "99999" }), AMAZON_BUDGET.build.US, "never above the share");
  assert.equal(amazonBudget("search", "CA", { AMAZON_SEARCH_BUDGET: "0" }), 0);
  assert.equal(AMAZON_BUDGET.search.US + AMAZON_BUDGET.build.US, 300, "owner, 2026-11-26: KaeYoung's US share is 300 a day");
  // A US day stays inside Amazon's 8,640 with room for the other sites on the account.
  assert.ok(AMAZON_BUDGET.search.US + AMAZON_BUDGET.build.US <= 2500);
  // Regions on one account run one after another; separate accounts overlap.
  const log: string[] = [];
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  await byAccount(["US", "CA", "AU"], (c) => (c === "US" ? "us" : "au"), async (c) => {
    log.push(`${c}+`);
    await sleep(5);
    log.push(`${c}-`);
  });
  assert.ok(log.indexOf("CA-") < log.indexOf("AU+"), "CA and AU share AU's account, so never overlap");
  assert.ok(log.indexOf("AU+") < log.indexOf("US-") || log.indexOf("CA+") < log.indexOf("US-"), "US runs beside them");
});

test("both Amazon scripts spend only amazonBudget and run accounts with byAccount", () => {
  for (const f of ["scripts/amazon-asins.ts", "scripts/fetch-amazon-prices.ts"]) {
    const src = fs.readFileSync(path.join(process.cwd(), f), "utf8");
    assert.match(src, /amazonBudget\("(search|build)", code\)/, f);
    assert.match(src, /byAccount\(/, f);
    assert.doesNotMatch(src, /process\.env\.AMAZON_(SEARCH_BUDGET|BUILD_CALLS)/, f);
  }
});

test("a priced Amazon row links Amazon's vended URL unchanged, so the sale counts toward the API limit", async () => {
  const { amazonPricedUrl, amazonVendedUrl } = await import("../src/lib/affiliate");
  const tag = new URL(amazonItemUrl("B0199980K4", "US", "x")!).searchParams.get("tag")!;
  const vended = `https://www.amazon.com/dp/B0199980K4?tag=${tag}&linkCode=ogi&language=en_US&th=1&psc=1`;
  assert.equal(amazonVendedUrl(vended, "B0199980K4", "US"), vended);
  assert.equal(amazonPricedUrl({ asin: "B0199980K4", u: vended }, "US", "sub"), vended);
  // Another tag, another ASIN, another store, plain http or no URL: our own tagged link instead.
  assert.equal(amazonVendedUrl(vended.replace(tag, "someone-20"), "B0199980K4", "US"), null);
  assert.equal(amazonVendedUrl(vended, "B000000000", "US"), null);
  assert.equal(amazonVendedUrl(vended, "B0199980K4", "UK"), null);
  assert.equal(amazonVendedUrl(vended.replace("https:", "http:"), "B0199980K4", "US"), null);
  assert.equal(amazonPricedUrl({ asin: "B0199980K4" }, "US", "sub"), amazonItemUrl("B0199980K4", "US", "sub"));
});
