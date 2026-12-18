import type { MetadataRoute } from "next";
import { SITE } from "@/site";

// Rift Compare's list of bulk crawlers that send nobody (DECISIONS.md there,
// "Vercel cost"). Google, Bing, the AI answer engines, AhrefsBot and
// SemrushBot stay allowed.
// Meta's AI crawler (meta-externalagent) is no longer blocked (owner's card, 2026-12-18, AEO review): it follows the "*" rules,
// and the Vercel firewall still denies it /api/ and image optimisation. Meta AI cites sites it can read.
const BLOCKED_BOTS = [
  "Bytespider", "MJ12bot", "DotBot", "PetalBot", "DataForSeoBot", "BLEXBot", "Barkrowler", "serpstatbot", "SeekportBot", "ImagesiftBot", "Timpibot",
];
// No sitemap URL carries a query; the longest rule wins, so these beat "/*?".
// A shared link (utm_source=share, lib/share-link.ts) too: X and Reddit fetch its preview and obey robots.txt.
const QUERY_ALLOWS = ["/_next/", "/*opengraph-image", "/icon", "/apple-icon", "/*utm_source=share"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: ["/", ...QUERY_ALLOWS], disallow: ["/api/", "/admin", "/search", "/*?"] },
      { userAgent: BLOCKED_BOTS, disallow: "/" },
    ],
    sitemap: `${SITE.url}/sitemap.xml`,
    host: SITE.url,
  };
}
