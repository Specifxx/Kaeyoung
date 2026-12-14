// Who an outbound redirect sends untagged (SteerCo action A11, 2026-12-14; the rules are Rift Compare's lib/bot-click.ts, kept
// the same on purpose). Owner, 2026-11-22: "literally zero false negatives when you filter bots, and false positives are okay":
// untagging a real person costs a sale, letting a bot through costs nothing we can see. So the tag comes off ONLY for a request
// that names itself a crawler or script, sends no User-Agent at all (no browser does), or connects with a script's TLS: no ALPN
// (Vercel's JA4 part a ending "00", which a browser never offers) AND no Sec-Fetch-Mode (which every current browser sends on a
// navigation, whatever proxy it sits behind). Missing Accept-Language, a cross-site Sec-Fetch-Site or an old iPhone are people.
// Without Vercel's x-vercel-ja4-digest (dev, tests) the TLS rule does nothing. Pure and edge-safe.
const BOT_UA =
  /bot\b|bot\/|crawl|spider|slurp|scrape|headless|phantom|puppeteer|playwright|selenium|python|curl|wget|httpx|okhttp|axios|node-fetch|undici|go-http|java\/|libwww|aiohttp|scrapy|feedfetcher|facebookexternalhit|bytespider|gptbot|claudebot|ccbot|perplexity|amazonbot|petalbot|semrush|ahrefs|mj12|dotbot/i;

export function looksLikeBot(headers: Headers): boolean {
  const ua = headers.get("user-agent") ?? "";
  return !ua || BOT_UA.test(ua.replace(/cubot/gi, "")) || (noAlpn(headers) && !headers.get("sec-fetch-mode"));
}

/** The TLS client offered no ALPN (JA4 part a ends in "00"): never a browser. False when Vercel did not send the digest. */
export function noAlpn(headers: Headers): boolean {
  return /^[tqd][0-9a-z]{2}[di]\d{4}00_/i.test(headers.get("x-vercel-ja4-digest") ?? "");
}
