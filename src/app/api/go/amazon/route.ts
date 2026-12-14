// The ad block's Amazon tiles (SteerCo action A11, 2026-12-14). 7-9 Dec something fetched our tagged Amazon AU links straight
// out of the static HTML and /rails/<region> JSON (Associates: 651 clicks on one tag, 0 items, while our own buy_click events
// showed ~0 Amazon clicks), which can only hurt the account. So the tile carries no tag: it points here, and the tag is added
// on the way out, for everyone except a self-declared bot or a script's TLS (lib/bot-click.ts: zero false negatives, a real
// person always keeps the tag). The destination is always built by lib/affiliate.ts on the region's own Amazon: never an open
// redirect. Under /api/, so robots.txt already keeps crawlers off; never cached, so a bot's answer is never a person's.
import { looksLikeBot } from "@/lib/bot-click";
import { amazonItemUrl, amazonSearchUrl, untaggedAmazon } from "@/lib/affiliate";
import { REGIONS, SITE } from "@/site";

export const dynamic = "force-dynamic";

const NOT_FOUND = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "public, max-age=3600" } });

export function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const region = REGIONS.find((x) => x.code.toLowerCase() === (p.get("r") ?? "").toLowerCase())?.code;
  const sub = p.get("s") ?? "";
  const asin = p.get("a") ?? "";
  const q = (p.get("q") ?? "").trim().slice(0, 200);
  if (!region || !sub.startsWith(`${SITE.key}-`) || !/^[a-z0-9_-]{1,60}$/.test(sub)) return NOT_FOUND();
  const dest = (asin && amazonItemUrl(asin, region, sub)) || (q && amazonSearchUrl(q, region, sub)) || null;
  if (!dest) return NOT_FOUND();
  return new Response(null, {
    status: 302,
    headers: { Location: looksLikeBot(req.headers) ? untaggedAmazon(dest) : dest, "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" },
  });
}
