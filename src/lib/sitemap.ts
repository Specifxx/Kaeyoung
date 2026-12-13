import { codeStoreIndexable, codeStorePages } from "./codes-page";
import { CATEGORIES, SITE } from "@/site";
import { getBrands, getMeta, getProducts, needHubs } from "@/lib/data";
import { KPOP_IN_GOOGLE, sitemapProducts } from "@/lib/index-tiers";
import { GUIDES } from "@/lib/guides";
import { needPath, needIndexable } from "@/lib/needs";
import { LIVE_POSTS } from "@/content/blog";
import { withoutOffSeasonSales } from "@/lib/sale-seasons";

// A lean core (SEO audit 2026-11-07, src/lib/index-tiers.ts sitemapProducts): hubs, guides, the
// SITEMAP_PRODUCTS most widely stocked products and the brands that carry one of them. Every other
// indexable product, brand and hub page (/<category>/page/N) stays live and linked; it just isn't
// advertised here. Sold-out products stay reachable but noindex, and out of here.
// Split into an index of parts (SEO audit 2026-11-03: one 10,405-URL file): `pages`, then products in chunks of
// PRODUCTS_PER_FILE, widely stocked first. Served by the static routes /sitemap.xml and /sitemaps/<part>.xml.
export interface SitemapUrl {
  url: string;
  lastModified?: string;
  priority: number;
}
export const PRODUCTS_PER_FILE = 5000;
/** Products on one category hub page (CatHub's PER_PAGE). */
export const HUB_PER_PAGE = 48;

const updated = () => getMeta()?.updatedAt ?? new Date().toISOString();
// Pages whose words do not change with the day's prices carry no lastmod: dating them "today" on every release is the
// re-dating to look fresh that Google's guidance calls search-engine-first (search-engine-first audit, 2026-11-19).
const PROSE_PAGES = new Set(["/about", "/disclosure", "/how-we-pick-stores", "/list-your-store", "/creators", "/widgets", "/contact", "/terms", "/privacy"]);
const u = (p: string, priority: number): SitemapUrl => ({ url: `${SITE.url}${p}`, ...(PROSE_PAGES.has(p) ? {} : { lastModified: updated() }), priority });

const coreProducts = () => sitemapProducts(getProducts());
const productUrls = () => coreProducts().map((f) => u(`/product/${f.slug}`, 0.7));

export function sitemapParts(): string[] {
  const n = Math.max(1, Math.ceil(productUrls().length / PRODUCTS_PER_FILE));
  return ["pages", ...Array.from({ length: n }, (_, i) => `products-${i + 1}`)];
}

export function sitemapPart(part: string): SitemapUrl[] | null {
  if (part === "pages") return pageUrls();
  const m = /^products-(\d+)$/.exec(part);
  if (!m) return null;
  const i = Number(m[1]) - 1;
  const chunk = productUrls().slice(i * PRODUCTS_PER_FILE, (i + 1) * PRODUCTS_PER_FILE);
  return chunk.length ? chunk : null;
}

/** Every URL, in index order (IndexNow, tests). */
export const allSitemapUrls = () => sitemapParts().flatMap((p) => sitemapPart(p) ?? []);

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function urlsetXml(urls: SitemapUrl[]): string {
  const rows = urls.map((x) => `<url><loc>${esc(x.url)}</loc>${x.lastModified ? `<lastmod>${esc(x.lastModified)}</lastmod>` : ""}<priority>${x.priority}</priority></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join("\n")}\n</urlset>\n`;
}

export function sitemapIndexXml(): string {
  const rows = sitemapParts().map((p) => `<sitemap><loc>${SITE.url}/sitemaps/${p}.xml</loc><lastmod>${esc(updated())}</lastmod></sitemap>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join("\n")}\n</sitemapindex>\n`;
}

function pageUrls(): SitemapUrl[] {
  return [
    u("/", 1),
    ...CATEGORIES.filter((c) => c.key !== "kpop" || KPOP_IN_GOOGLE).map((c) => u(`/${c.key}`, 0.9)),
    ...(KPOP_IN_GOOGLE ? [u("/comebacks", 0.8)] : []),
    u("/popular", 0.8),
    u("/compare-korean-skincare-prices", 0.8),
    u("/deals", 0.8),
    u("/black-friday", 0.8),
    u("/cyber-monday", 0.8),
    ...withoutOffSeasonSales(["/boxing-day", "/january-sales"], new Date().toISOString().slice(0, 10)).map((p) => u(p, 0.7)),
    u("/basket", 0.5),
    u("/new", 0.7),
    u("/brands", 0.8),
    ...((core) => getBrands().filter((b) => b.products.some((f) => core.has(f.slug))))(new Set(coreProducts().map((f) => f.slug))).map((b) => u(`/brands/${b.slug}`, 0.8)),
    // Shop by need (lib/needs.ts): a hub is listed once it has NEED_INDEX_MIN products.
    u("/ingredients", 0.7),
    u("/skin-concerns", 0.7),
    ...needHubs().filter((h) => needIndexable(h.count)).map((h) => u(needPath(h.need), 0.8)),
    u("/guides", 0.7),
    ...GUIDES.map((g) => u(`/guides/${g.slug}`, 0.8)),
    u("/blog", 0.6),
    ...LIVE_POSTS.map((p) => u(`/blog/${p.slug}`, 0.7)),
    u("/stores", 0.6),
    u("/codes", 0.7),
    ...codeStorePages().filter(codeStoreIndexable).map((p) => u(`/codes/${p.s.slug}`, 0.7)),
    u("/widgets", 0.4),
    u("/price-report", 0.6),
    u("/is-this-a-good-price", 0.6),
    u("/about", 0.3),
    u("/creators", 0.4),
    u("/contact", 0.2),
    u("/how-we-pick-stores", 0.3),
    u("/list-your-store", 0.3),
  ];
}
