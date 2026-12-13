// K-pop album store probe (research only; never touches data/ or main).
// Per host: Shopify? currency? products, K-pop album-like products, and from a
// capped sample of single-product reads (newest albums of the biggest acts
// first) how many carry a valid EAN-13/UPC-A barcode. Also a normalised
// "artist + title" key per album so overlap can be judged without barcodes.
// About one request a second; a 401/403/429 stops the host.
import fs from "node:fs";

const SHARD = Number(process.env.SHARD ?? 0);
const SHARDS = Number(process.env.SHARDS ?? 1);
const PAGES = Number(process.env.PROBE_PAGES ?? 20);
const LOOKUPS = Number(process.env.PROBE_LOOKUPS ?? 80);
const UA = "Mozilla/5.0 (compatible; CompareEmpireProbe/1.0; +https://compareempire.com)";

const ALBUM = /\b(album|mini ?album|full ?album|single ?album|repackage|photobook|photo ?book|digipack|digipak|jewel ?case|platform ver|weverse albums?|kit ver|nemo|poca|ep\b|lp\b|cd\b)/i;
const KPOP_TAG = /\b(k-?pop|kpop)\b/i;
const MERCH = /\b(light ?stick|lightstick|official light|season'?s greetings|photocard|photo ?card|pob)\b/i;
const NOT = /\b(serum|cream|toner|cleans|sunscreen|mask|lipstick|cushion|ampoule|shampoo|essence|lotion|pad|patch|spf)\b/i;
const TOP = /\b(bts|blackpink|stray kids|seventeen|enhypen|ateez|txt|tomorrow x together|newjeans|aespa|twice|le ?sserafim|ive|nct|zerobaseone|zb1|riize|boynextdoor|illit|babymonster|treasure|tws|ive|itzy|\(g\)i-dle|i-dle|kiss of life|xdinary heroes|day6|meovv|katseye|hearts2hearts|cortis|jimin|jungkook|jin|j-hope|suga|rm|v\b|jisoo|jennie|rose|lisa)\b/i;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
class Stop extends Error {}
async function get(url, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" }, redirect: "follow", signal: AbortSignal.timeout(25_000) });
      if ([401, 403, 429].includes(res.status)) throw new Stop(`HTTP ${res.status}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      await sleep(1000);
      return { url: res.url, json: JSON.parse(text) };
    } catch (e) {
      if (e instanceof Stop || i === tries - 1) throw e;
      await sleep(3000);
    }
  }
}
const code = (s) => {
  let d = String(s ?? "").replace(/\D/g, "");
  if (d.length === 12) d = "0" + d; // UPC-A as EAN-13
  if (!/^\d{13}$/.test(d)) return null;
  const sum = [...d.slice(0, 12)].reduce((a, c, i) => a + Number(c) * (i % 2 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === Number(d[12]) ? d : null;
};
const key = (p) => `${p.vendor ?? ""} ${p.title}`.toLowerCase()
  .replace(/\[[^\]]*\]|\([^)]*\)|【[^】]*】/g, " ")
  .replace(/\b(pre-?order|random|ver\.?|version|set|photobook|digipack|jewel|limited|edition|weverse|platform|official|kpop|k-pop|album|mini|full|the|\d+(st|nd|rd|th))\b/g, " ")
  .replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean).slice(0, 8).join(" ");

const hosts = [...new Set(fs.readFileSync(new URL("./candidates.txt", import.meta.url), "utf8").split("\n")
  .map((l) => l.replace(/#.*/, "").trim().toLowerCase()).filter(Boolean))].filter((_, i) => i % SHARDS === SHARD);

async function probe(host) {
  const r = { host };
  let base;
  try {
    const first = await get(`https://${host}/products.json?limit=250&page=1`, 2);
    if (!Array.isArray(first.json.products)) return { ...r, shopify: false };
    base = new URL(first.url).origin;
    r.shopify = true; r.base = base;
    try { const m = await get(`${base}/meta.json`, 1); r.name = m.json.name; r.currency = m.json.currency; r.country = m.json.country; } catch {}
    const products = [...first.json.products];
    for (let p = 2; p <= PAGES && products.length === (p - 1) * 250; p++) {
      const d = await get(`${base}/products.json?limit=250&page=${p}`);
      products.push(...d.json.products);
    }
    r.products = products.length;
    const text = (p) => `${p.product_type ?? ""} ${(p.tags ?? []).join(" ")} ${p.vendor ?? ""} ${p.title}`;
    const albums = products.filter((p) => ALBUM.test(text(p)) && !NOT.test(p.title) && (KPOP_TAG.test(text(p)) || TOP.test(text(p)) || /album/i.test(p.product_type ?? "") || /ver\b|version/i.test(p.title)));
    r.albums = albums.length;
    r.merch = products.filter((p) => MERCH.test(text(p)) && !NOT.test(p.title)).length;
    r.inStockAlbums = albums.filter((p) => (p.variants ?? []).some((v) => v.available)).length;
    r.topAct = albums.filter((p) => TOP.test(text(p))).length;
    r.keys = [...new Set(albums.map(key).filter((k) => k.length > 3))];
    const codes = new Set();
    let skuCodes = 0;
    for (const p of albums) for (const v of p.variants ?? []) { const c = code(v.sku); if (c) { skuCodes++; codes.add(c); } }
    r.skuCodes = skuCodes;
    const recent = (p) => Date.parse(p.published_at ?? p.created_at ?? 0) || 0;
    const ranked = [...albums].sort((a, b) => (TOP.test(text(b)) - TOP.test(text(a))) || recent(b) - recent(a));
    const sample = ranked.filter((p) => !(p.variants ?? []).some((v) => code(v.sku))).slice(0, LOOKUPS);
    let looked = 0, withBarcode = 0;
    for (const p of sample) {
      try {
        const d = await get(`${base}/products/${p.handle}.json`, 2);
        looked++;
        let any = false;
        for (const v of d.json.product?.variants ?? []) { const c = code(v.barcode); if (c) { any = true; codes.add(c); } }
        if (any) withBarcode++;
      } catch (e) { if (e instanceof Stop) { r.stopped = e.message; break; } }
    }
    r.sampleLooked = looked; r.sampleWithBarcode = withBarcode;
    r.codes = [...codes];
    return r;
  } catch (e) {
    return { ...r, shopify: base ? true : null, error: String(e.message ?? e) };
  }
}

const out = [];
for (const h of hosts) {
  const t = Date.now();
  const res = await probe(h).catch((e) => ({ host: h, error: String(e) }));
  out.push(res);
  const { codes, keys, ...log } = res;
  console.log(JSON.stringify(log), `${Math.round((Date.now() - t) / 1000)}s`);
  fs.writeFileSync(new URL(`./out-${SHARD}.json`, import.meta.url), JSON.stringify(out));
}
