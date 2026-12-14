/** @type {import('next').NextConfig} */
// Cost notes (DECISIONS.md "A fully static site"): every page is prerendered at
// the day's one [deploy] build from the committed data/, so a visit is a CDN
// file, never a function. The only function is eBay's account-deletion hook.
const { readCulledRedirects, readHubRedirects } = require("./retired-hub-redirects");

module.exports = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Store photos are hotlinked from the stores' CDNs at the size we ask for;
  // Vercel image optimisation is billed per source image, so it stays off.
  images: { unoptimized: true },
  // Product pages and quick-view files outside the prebuilt top 500 render on their
  // first request (DECISIONS.md 2026-11-06), so those functions must carry the data
  // they read: data.ts and ratings.ts read data/public, PriceTable data/amazon-live.
  // Without it data.ts's loader falls back to empty and every such page is a 404.
  experimental: {
    outputFileTracingIncludes: {
      "/product/[slug]": ["./data/public/**", "./data/amazon-live/**"],
      "/q/[slug]": ["./data/public/**", "./data/amazon-live/**"],
    },
  },
  // Category words a store once put in the Shopify vendor field made brand pages (2026-11-06: /brands/face-mask had
  // 325 Google impressions at position 3.8). src/lib/brand.ts NOT_A_BRAND stops new ones; these send the old URLs to
  // the category they meant, permanently, so Google moves the ranking to a real page (DECISIONS.md 2026-11-10).
  async redirects() {
    const to = {
      "face-mask": "masks", "face-masks": "masks", "sheet-mask": "masks", "sheet-masks": "masks", mask: "masks", masks: "masks",
      "skin-care": "", skincare: "", cosmetic: "", cosmetics: "", beauty: "",
      serum: "serums", serums: "serums", toner: "toners", toners: "toners", cleanser: "cleansers", cleansers: "cleansers",
      sunscreen: "sunscreen", sunscreens: "sunscreen", moisturiser: "moisturisers", moisturisers: "moisturisers",
      moisturizer: "moisturisers", moisturizers: "moisturisers",
    };
    return [
      // The Vercel project alias kaeyoung.vercel.app 308s to https://kaeyoung.com (2026-12-14, AEO research: Google listed mtgcompare.vercel.app beside
      // mtgcompare.app). Only the project's own alias: deployment URLs keep serving for the deploy probes, and /api/* is left
      // alone so a webhook or eBay POST is never sent through a redirect.
      { source: "/", has: [{ type: "host", value: "kaeyoung.vercel.app" }], destination: "https://kaeyoung.com/", permanent: true },
      { source: "/:path((?!api/).+)", has: [{ type: "host", value: "kaeyoung.vercel.app" }], destination: "https://kaeyoung.com/:path", permanent: true },
      ...Object.entries(to).map(([slug, cat]) => ({ source: `/brands/${slug}`, destination: `/${cat}`, permanent: true })),
      // Brand, ingredient, skin-concern and category /page/<n> URLs that were pages once and are not now
      // (retired-hub-redirects.js, data/public/retired-hubs.json): a real 308 to their index at the edge, a handful of rules.
      ...readHubRedirects({ brands: Object.keys(to) }),
      // Culled products (data/public/culled.json) to their category, at the edge with a real Location (retired-hub-redirects.js).
      ...readCulledRedirects(),
    ];
  },
  // The shared account and alert service, on THIS site's own address (owner, 2026-11-19: sign-in never sends a visitor to another
  // site). Vercel proxies these three paths to the service; the browser's address bar never leaves this site. Only these paths.
  async rewrites() {
    return [
      { source: "/account-service/alerts/:path(confirm|manage|unsubscribe)", destination: "https://riftcompare.com/api/sister-alerts/:path" },
      { source: "/account-service/oauth/:provider(google|discord)", destination: "https://riftcompare.com/api/sister-premium/oauth/:provider" },
      { source: "/account-service/oauth/:provider(google|discord)/callback", destination: "https://riftcompare.com/api/auth/oauth/:provider/callback" },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};
