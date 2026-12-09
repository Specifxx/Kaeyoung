// The permanent redirects for hub pages that no longer exist (src/lib/retired-hubs.ts; URL freeze: an old URL never 404s).
// Read by next.config.js at build from data/public/retired-hubs.json, which scripts/hub-pages.ts keeps. They are config
// redirects on purpose: answered at the edge with a real Location header, never a function. A page that throws a redirect
// while it is prerendered is stored as a 308 WITHOUT its Location header (Next 14.2), which a crawler cannot follow.
// A few rules, not one per URL: each rule lists many slugs (`/brands/:slug(a|b|c)`), kept under MAX_SOURCE characters.
// Ported from ScentCompare (2026-12-09).
const fs = require("node:fs");
const path = require("node:path");

const MAX_SOURCE = 3000;
const SAFE = /^[a-z0-9][a-z0-9-]*$/;

/** One rule per chunk of slugs: `${prefix}/:slug(a|b|…)` → destination. Slugs that are not plain a-z, 0-9 and "-" are left out. */
function chunked(prefix, slugs, destination) {
  const rules = [];
  let part = [];
  let size = 0;
  const flush = () => {
    if (part.length) rules.push({ source: `${prefix}/:slug(${part.join("|")})`, destination, permanent: true });
    part = [];
    size = 0;
  };
  for (const s of slugs) {
    if (!SAFE.test(s)) continue;
    if (size + s.length + 1 > MAX_SOURCE) flush();
    part.push(s);
    size += s.length + 1;
  }
  flush();
  return rules;
}

/**
 * Pure: the redirect rules for a retired-hubs file. A slug that is live in the same file never gets a rule (it is a page), nor
 * does one in `skip` (a slug next.config.js already redirects elsewhere).
 */
function hubRedirects(file, skip = {}) {
  if (!file || !file.retired) return [];
  const live = file.live || {};
  const gone = (k) => (file.retired[k] || []).filter((s) => !(live[k] || []).includes(s) && !(skip[k] || []).includes(s));
  const rules = [
    ...chunked("/brands", gone("brands"), "/brands"),
    ...chunked("/ingredients", gone("ingredients"), "/ingredients"),
    ...chunked("/skin-concerns", gone("concerns"), "/skin-concerns"),
  ];
  // /<cat>/page/<n> past today's last page, up to the highest page the category ever had, goes to the category.
  for (const [cat, max] of Object.entries(file.retired.catPages || {})) {
    const now = Math.max(1, (live.catPages || {})[cat] || 1);
    if (!SAFE.test(cat) || !(max > now)) continue;
    const pages = Array.from({ length: max - now }, (_, i) => String(now + 1 + i));
    rules.push({ source: `/${cat}/page/:n(${pages.join("|")})`, destination: `/${cat}`, permanent: true });
  }
  return rules;
}

/**
 * Pure: culled products (data/public/culled.json, slug → category key) as a few rules per category, to the same place
 * lib/culled.ts sends them ("other" → "/"). At the edge, so a culled URL is a real redirect with its Location on every visit
 * and never runs a function: on a production build the layout's redirect answered a repeat visit with a 308 and NO Location
 * (Next 14.2 caches the on-demand redirect without its header; checked 2026-12-09). The layout stays as the fallback.
 */
/**
 * The most culled-product rules next.config.js may carry (review, 2026-12-09). Vercel refuses a deployment with more than
 * 2,048 redirects, and a refused deployment means stale prices, so the map must never grow the build into that: today it is
 * 166 rules. Past the cap the rules stop (categories in order) and the remaining culled URLs keep the layout's redirect.
 */
const MAX_CULLED_RULES = 600;

function culledRedirects(culled) {
  const by = new Map();
  for (const [slug, cat] of Object.entries(culled || {})) {
    const to = cat && cat !== "other" ? `/${cat}` : "/";
    if (!by.has(to)) by.set(to, []);
    by.get(to).push(slug);
  }
  return [...by.keys()].sort().flatMap((to) => chunked("/product", by.get(to).sort(), to)).slice(0, MAX_CULLED_RULES);
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(path.resolve(process.cwd(), process.env.KY_DATA_DIR || "data/public", file), "utf8"));
  } catch {
    return null;
  }
}

const readHubRedirects = (skip) => hubRedirects(readJson("retired-hubs.json"), skip);
const readCulledRedirects = () => culledRedirects(readJson("culled.json"));

module.exports = { hubRedirects, culledRedirects, readHubRedirects, readCulledRedirects, MAX_SOURCE, MAX_CULLED_RULES };
