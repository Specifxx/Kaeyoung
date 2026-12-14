// The ad block's Amazon redirect (SteerCo action A11, 2026-12-14): a real person always keeps the tag; only a self-declared bot or
// a script's TLS goes untagged; the destination is only ever the region's own Amazon.
import { test } from "node:test";
import assert from "node:assert/strict";
import { GET } from "../src/app/api/out/amazon/route";
import { looksLikeBot } from "../src/lib/bot-click";
import { SITE } from "../src/site";

const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 15_8 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.6 Mobile/15E148 Safari/604.1";
const sub = `${SITE.key}-au-inline-amazon-8809000000000`;
const go = (qs: string, h: Record<string, string>) => GET(new Request(`https://example.com/api/out/amazon?${qs}`, { headers: h }));

test("people keep the tag: browsers, old iPhones with no Sec-Fetch headers, pasted links, no Accept-Language", () => {
  for (const h of <Record<string, string>[]>[
    { "user-agent": CHROME, "sec-fetch-mode": "navigate", "accept-language": "en-AU" },
    { "user-agent": IPHONE },
    { "user-agent": CHROME, "sec-fetch-mode": "navigate", "sec-fetch-site": "none" },
    // a TLS-intercepting office proxy: no ALPN, but the browser still says it is navigating
    { "user-agent": CHROME, "sec-fetch-mode": "navigate", "x-vercel-ja4-digest": "t13d131100_f57a46bbacb6_f50d94e863eb" },
  ]) {
    assert.equal(looksLikeBot(new Headers(h)), false, JSON.stringify(h));
    const res = go(`r=au&q=Beauty+of+Joseon+Relief+Sun&s=${sub}`, h);
    assert.equal(res.status, 302);
    const loc = new URL(res.headers.get("location")!);
    assert.ok(loc.searchParams.get("tag"), "tagged");
    assert.equal(loc.searchParams.get("ascsubtag"), sub);
    assert.equal(res.headers.get("cache-control"), "private, no-store");
  }
});

test("bots and scripts go untagged, to the same Amazon page", () => {
  for (const h of <Record<string, string>[]>[{}, { "user-agent": "python-requests/2.31" }, { "user-agent": "Googlebot/2.1" }, { "user-agent": CHROME, "x-vercel-ja4-digest": "t13d131100_f57a46bbacb6_f50d94e863eb" }]) {
    const res = go(`r=au&a=B0ABCDEFGH&s=${sub}`, h);
    assert.equal(res.status, 302);
    const loc = new URL(res.headers.get("location")!);
    assert.match(loc.pathname, /^\/dp\/B0ABCDEFGH$/);
    assert.equal(loc.searchParams.get("tag"), null, JSON.stringify(h));
    assert.equal(loc.searchParams.get("ascsubtag"), null);
  }
});

test("only our own sub-IDs, only a known region, never somewhere else", () => {
  const h = { "user-agent": CHROME, "sec-fetch-mode": "navigate" };
  assert.equal(go(`r=xx&q=a&s=${sub}`, h).status, 404);
  assert.equal(go(`r=au&q=a&s=someone-else`, h).status, 404);
  assert.equal(go(`r=au&s=${sub}`, h).status, 404);
  const loc = new URL(go(`r=au&q=https://evil.example&s=${sub}`, h).headers.get("location")!);
  assert.match(loc.hostname, /(^|\.)amazon\./);
});
