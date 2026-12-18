# PAUSED (owner, 2026-12-18)

KaeYoung is paused to cut Vercel spend to US$5-6 a day (owner picked "Pause KaeYoung + riftboundstocks"): it earned A$1.43 in four
weeks against ~US$0.46 a day of Vercel. Its Vercel project is paused (not deleted), the domain stays registered, and every scheduled
workflow here is disabled except ci.yml (not deleted). Nothing in `data/` or this repo was removed. TCGEmpire's HQ, eBay quota and
live health no longer read it. Do no work here unless the owner unpauses it; to unpause: resume the Vercel project, enable the
workflows (`gh api -X PUT repos/Specifxx/kaeyoung/actions/workflows/<id>/enable`), and put the rows back in TCGEmpire.

# Working in this repo

**Pivoting to K-pop albums (owner, 2026-12-13; DECISIONS.md).** The `kpop` category ("K-pop albums", `/kpop`) is read from the
K-pop shops (`kpop: true` in `src/content/stores.ts`) by the album rules (`readAlbumTitle` in `src/lib/title.ts`,
`tests/kpop.test.ts`); the brand of an album is its artist (`albumBrand`). Barcode matching is unchanged. Until the December core
update has rolled out, `KPOP_IN_GOOGLE` (`src/lib/index-tiers.ts`) keeps every K-pop page `noindex, follow` and out of the sitemap.

KaeYoung (kaeyoung.com, tagline "Stay young.") compares popular skincare and beauty prices (best-sellers like CeraVe, The Ordinary and La Roche-Posay, plus the K-beauty that sells) across real beauty stores in the
US, UK, Canada, Australia, New Zealand and Europe. A sister site of RiftCompare (`Specifxx/TCGEmpire`) and FigureCompare,
built on FigureCompare's static engine, but carrying **no Compare branding** (owner, 2026-10-30). Read `README.md`, then
`DECISIONS.md`.

## A fully static site: data in GitHub, pages on Vercel's CDN

- The daily import (`.github/workflows/import.yml`: `scripts/import.ts`, then `scripts/ebay-import.ts`) writes
  `data/public/*.json` and commits it to `main` every day; **since 2026-12-11 (owner, traffic-first focus plan: this site is on
  autopilot) only Monday's (UTC) data commit, or a manual run, carries `[deploy]`: one production build a week**
  (`tests/weekly-release.test.ts`).
- Every page is prerendered at that build (`generateStaticParams` + `dynamicParams = false`): a visit is a static
  file, never a function. Product pages and `/q/<slug>` are the one exception (2026-11-06): the build writes the top
  500 (`prebuiltProducts`), the rest render once on first visit and are kept until the next release, never on a timer. No database, no middleware, no ISR timer, no page reads cookies, headers or `searchParams`,
  every `next/link` has `prefetch={false}`, image optimisation is off. `tests/cost-rules.test.ts` pins all of it.
- The only function is eBay's account-deletion hook (`src/app/api/ebay/marketplace-deletion`); keep it while an eBay
  keyset exists.
- No database at all. Reviews (DECISIONS.md "Reviews live on the public repo's reviews branch") are ONE public file,
  `reviews.json` on this repo's `reviews` branch (never deployed, `vercel.json`), reached only through
  `src/lib/reviews-store.ts`: the two POST-only `/api/reviews` routes write it with `REVIEWS_GITHUB_TOKEN` (Vercel
  only, never client-side); `scripts/reviews-export.ts` and the ops monitor read it with the Actions token. Pages read
  `data/public/reviews.json`, never the branch (`tests/cost-rules.test.ts`). Nothing about a reviewer is stored: no
  IP, no hash of one, no email (per-visitor limits are in memory only). Never merge `reviews` into `main` or edit it by
  hand except to moderate. Ratings never order prices.
- Never write anything private to `data/`: it is public with the source. Never edit `data/` by hand.
- The visitor's region is chosen in the browser (time zone, then their own pick in localStorage) by the script in
  `src/app/layout.tsx`; every region's prices are in the HTML and CSS shows one (`.rp-XX` in `globals.css`).

## Deploys are gated: never add `[deploy]` to a commit subject

**One production build per 12 hours, and production only (owner, 2026-11-02: Vercel spend capped at $5–6 a
day).** `scripts/vercel-ignore-build.sh` skips a `[deploy]` commit within 12 hours of the last production
deployment (it rides the next release); `[urgent]` in the subject shortens that to 8 hours (never less: 2026-11-19, a network ceiling of 57 builds a day), only when the owner says
so. `vercel.json` disables every branch except production (`"**": false`), so no preview is ever built.
Never dispatch a manual release just to ship a merge. DECISIONS.md, 2026-11-02.
**No gap since 2026-12-04 (owner: "get rid of the limit"; "the daily price releases must always ignore the limits"):** the
12-hour and 8-hour gaps are 0 and a price data commit always builds; urgent code releases had kept every site's price release
out on 3 Dec. `[deploy]` in the subject still decides what builds.

Production builds only a commit whose SUBJECT carries `[deploy]` (`scripts/vercel-ignore-build.sh`,
`tests/vercel-ignore-build.test.ts`). Monday's data commit carries it (weekly releases since 2026-12-11). "Push to prod" means land on `main` and ride
the next release; use *Production deploy* (or `[deploy]`) only when the owner says it is urgent, and say so.
Previews build only with `[preview]`, when the owner asks. `claude/*` and `ccr-*` branches never deploy (`vercel.json`).

## Matching: the barcode on the box or nothing (any maker since 2026-12-01)

- A listing is matched ONLY by a valid EAN-13 or UPC-A outside the internal, book and coupon ranges (`src/lib/ean.ts` `isProductEan`; was Korea's 880 only until the pivot), read from the variant
  barcode, the SKU or a labelled "EAN:" in a single-variant description. No barcode, no listing. Never match on a
  title: sizes, refills, old and new packaging, a single sheet and a box of ten look alike.
- Every Shopify variant is its own listing (a 30 ml and a 100 ml are two products). `products.json` has no barcode,
  so `/products/<handle>.json` is read once per product and cached in `data/state/barcodes.json`
  (`fill-barcodes.yml` does big fills on 16 runners). In `mixed` stores only known K-beauty or popular beauty brands (`K_BRANDS`, `POPULAR_BRANDS`) are looked up.
- The title decides only whether a listing belongs (`src/lib/title.ts`): testers, samples, short-dated, damaged,
  pre-owned, store-made bundles and mystery boxes are refused; it also gives the category and size. Every rule
  changed gets a store title in `tests/title.test.ts`. Never refuse " + " (real names: "Rice + Probiotics").
- A product gets a page only when 2+ stores in one region sell it (`SITE.minStoresPerRegion`). With 3+ stores,
  prices under 40% or over 250% of the median are dropped. Mirrors (one stock, two domains) count once.
- The brand is the Shopify vendor, folded by `src/lib/brand.ts` (a vendor that is the store's own name falls back
  to a known brand in the title).
- **Old URLs redirect, never 404 (2026-12-09):** a culled product (`lib/focus.ts`, sticky `data/public/culled.json`) goes to its
  category through `next.config.js` (`retired-hub-redirects.js`, at the edge with a real Location), with
  `product/[slug]/layout.tsx` as the fallback (the layout sets the status, not the page); a brand, ingredient, skin-concern or
  category `/page/<n>` that is no longer a page goes to its index (`data/public/retired-hubs.json`, `scripts/hub-pages.ts`).
  Never redirect by throwing from a prerendered page: its Location header is lost. `tests/focus.test.ts`, ops check "Old URLs redirect".
- Real stores only, never marketplaces (counterfeits). Stores live in `src/content/stores.ts`; read two at a time;
  a 403, 429 or captcha stops that store (never worked around). Prices are never converted between currencies; a
  store whose own currency is not its region's is skipped. Slugs are kept forever (`data/state/slugs.json`).
- No Korea region (DECISIONS.md, 2026-10-30).

## What is hot leads (owner, 2026-12-07)

`src/lib/hype-score.ts`: a product is hot when the shops' own best-seller lists say so (`data/public/hype.json`, read by the
daily import through `src/lib/import/bestsellers.ts`, a list lives 7 days) or the dated seed names it
(`src/content/hype-seed.ts`, an entry lapses after 60 days: refresh it, never pad it). Hot products lead the home page,
/popular and /deals, are prebuilt, in the sitemap and asked about first on eBay and Amazon. Hype only orders lists of
products: never a match, a price order, the cheapest or the alert feed. `tests/hype.test.ts`.

## Money

- Affiliate tags are added at build (`src/lib/affiliate.ts`): `ky-<region>-<placement>-<ean>` in EPN `customid`,
  Amazon `ascsubtag` and the retailers' `{sub}`; stores get `utm_source=kaeyoung.com`. A row with an Amazon API price links Amazon's own
  vended URL exactly as returned, no ascsubtag added (`amazonPricedUrl`; 2026-11-29): only vended links count toward the API limit.
- **No banner ads** (owner, 2026-10-30: "cut down on the banner ads … a really nice website"): no eBay strips, no
  AdSense, no nav ad boxes, no side rails (owner, 2026-11-13: off, and replaced). **One exception, which the owner asked for
  explicitly on 2026-11-13: ONE native in-content block per page** (`InlineAds.tsx`, `lib/side-rails.ts`, static
  `/rails/<region>`): a full-column-width section in the site's own card, hairline and text tokens with a small "Ad" label, an
  eBay row first and an Amazon row second, up to ten larger tiles each, scrolling sideways (about six show on a desktop). It
  sits BELOW the main content (home: between sections, never the hero; product page: under the price table; lists: after the
  grid), never beside a buy button or above a price, never fixed or floating, no side space, no pop-up. Browser only, its
  height reserved in CSS (CLS 0); Amazon tiles are tagged links with NO price; every link rel sponsored under the tags
  `inline-ebay` / `inline-amazon`. On phones (below 768px) the eBay tiles also go to the phone dock (`AdDock.tsx`: after a
  scroll, never on a product page, ✕ for the visit; never Amazon, an overlay). Never re-add rails or a second block. **Phones (owner, 2026-12-10: ads near the top, without scrolling):** below 768px ONE compact eBay-only row sits at the top of every page under the header (`PhoneTopAd.tsx`, `PHONE_TOP_ON`, tag `top-ebay`), never Amazon, never fixed.
  Otherwise paid links live only in a product's price table, drawn exactly like a store row (owner, 2026-11-01; 2026-12-05: no coloured or larger pinned rows, only the Best price tag and a small Ad tag) and labelled. **Only eBay and Amazon sit at the top (owner, 2026-12-08: the partner rows flooded the top):** a partner with its own feed price ranks among the stores like a store whose delivery is unknown (by item price, after the stores with a known delivered total), never above the cheapest store, and the partners that are only a search link are ONE compact "Also search" line under the prices (`PriceRows.tsx`, `tests/mobile-fixes.test.ts`); every link keeps its tag and click event. KaeYoung and ScentCompare only; the other sites keep every paid row on top. The partner rows:
  retailers in `PARTNERS` (YesStyle, Stylevana, Olive Young Global, iHerb, LOOKFANTASTIC, Cult Beauty), each shown
  only once its `AFF_*` tracking template is set in Vercel. Stylevana is the exception (Awin, 2026-11-06): its Awin
  template is hard-coded (`awinTemplate`), and with the `AWIN_FEED_STYLEVANA` secret its row shows Stylevana's own price
  for the exact barcode (`scripts/partner-feeds.ts`, `lib/partner-feed.ts`, 60–160% of the store median, never a store). None is ever counted as a store or "the cheapest";
  commission never decides order. `tests/site.test.ts` pins it.
- eBay listings come only from `scripts/ebay-import.ts` in GitHub Actions (Browse API by GTIN, new, Buy It Now,
  never from CN/HK sellers, 60%–300% of the store median). KaeYoung's keyset is the owner's new third one (pending
  eBay approval, 2026-10-30), shared with CamCompare: 2,500 calls a day each, so `EBAY_DAILY_CAP` defaults to
  2,500 and the pass is a no-op until `EBAY_CLIENT_ID`/`EBAY_CLIENT_SECRET` exist. Never point it at a sister's
  keyset or raise the cap without the owner. Per region (owner, 2026-11-10): `EBAY_REGION_DAILY_CAP` holds UK 480,
  CA 320 and EU 160 a quota day; the US (first) and Australia take the rest. Move a ceiling only with the measured
  calls, listings and visitors per region, and keep the US uncapped.
- Amazon's own price on the Amazon row (owner, 2026-11-05; ASINs 2026-11-06): the Creators API's getItems takes
  ASINs only, so `scripts/amazon-asins.ts` (daily import) finds each product's ASIN with searchItems (the barcode,
  then brand + name + size) and keeps it only when Amazon's own externalIds carry our barcode; ASINs and misses are committed in
  `data/amazon/` (prices never). `scripts/fetch-amazon-prices.ts` runs first in every build and asks getItems for those
  ASINs into the git-ignored `data/amazon-live/`; the row shows the price with its time for 24 hours only
  (`lib/amazon-live.ts`, `AmazonPrice.tsx`), else its tagged search link. Never committed, never a sort, badge, deal,
  feed or quick view; the one exception is Amazon's own live deal badge or saving beside its price on that row
  (`amazonSaving`, Black Friday 2026-11-27, DECISIONS.md). Credentials `AMAZON_CREATORS_<US|UK|CA|EU|AU>_*` (GitHub secrets + Vercel Production): each
  country's own (a credential works only for its own account's tags; AU is the fallback). Amazon refuses a store
  until its account has 10 qualifying sales in 30 days; the ops check "Amazon ASINs" shows that.
  `tests/amazon-api.test.ts` pins it.
- No pop-ups, no interstitials, no sign-up or accounts (owner, 2026-10-30).

## Design

Pretty, colourful and light (owner, 2026-10-30: "more colorful and pretty … like Korean sites", light by default; it
first asked for "very professional"): blush-white page, white cards with soft pink hairlines, rose (`--accent`) for
prices and buttons, a pastel set (`--peach`, `--lavender`, `--mint`, `--butter`, `--sky`) for step tiles and washes,
green only for savings, Fraunces headings and Inter text, no emoji decoration. Flat SVG drawings of generic bottles,
jars and tubes (`src/components/Art.tsx`), never a brand's own packaging. Light theme unless the visitor picks night.
A DexCompare-style side panel flush to the left edge from `lg` up (`SideNav`, `src/lib/nav.ts`), the same groups in
the phone menu. **No sister-site or family links** (owner, 2026-10-30: "this is just Korean beauty"). Product photos
are the stores' own, hotlinked. Icons and the share image come from `scripts/og/render.mjs`; look at them before
committing.

## Blog

`src/content/blog.ts` lists the posts; `src/app/blog/[slug]/page.tsx` writes each one around live blocks drawn from
the day's prices at build, so every number is a real store price. A post answers one question the data answers; it
never repeats a step hub or a price guide.

## Blog thumbnails: a real product photo, always (owner, 2026-12-18)

"Make sure all the guides we output have an image thumbnail of an actual product or card or item ... a requirement for any guide
or blog we write in the future." Every post's card on /blog, header picture and link preview are the stores' own photos of real
products from today's data (`postPhotos`, `src/lib/blog-photos.ts`: its picks, then brands its title names, then its category's
most-stocked). Never a drawn text-only cover, the category drawing, a generic illustration or AI art as a post's picture.
`tests/blog-photos.test.ts`.

## The site watches itself

`ops-monitor.yml` runs `scripts/ops-monitor.ts` every three hours; a failing check fails the run and GitHub emails
the owner. When you add a scheduled job, an external API or anything with a limit, add a check there.

## URL freeze, and no surprise navigation (owner, 2026-11-17; Grok growth report, items 5 and 9)

- **Public URLs are frozen.** No mass path change (renaming a path pattern, moving a folder of pages, a new slug scheme) ships
  without a redirect map that 301s every old URL to its new one, and a test that pins it. An old URL never 404s.
- **Hosts never change.** An agent never flips a site's host or domain. The one change in force is DexCompare's move to
  dexcompare.io (owner); every other host stays as it is.
- **No pop-unders, no `window.open` on load, no cross-host redirects, no interstitials, no ad-network pop scripts.** The only
  automatic navigation is a same-host market choice, and a click never opens anything but what it names.

## Checks

```
npm run typecheck
npm run lint
npm test
KY_DATA_DIR=tests/fixtures/data npx next build   # every page prerenders against the fixture
```

Record non-obvious decisions in `DECISIONS.md` (newest at the bottom).
