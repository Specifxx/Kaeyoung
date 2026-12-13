// Research only (2026-12-13): dump real album listing shapes (title, vendor, type,
// tags, variants, barcodes) from the shops the K-pop pivot will read, so the
// title rules and their tests use real store titles. ~1 request a second.
import fs from "node:fs";
const UA = "Mozilla/5.0 (compatible; CompareEmpireProbe/1.0; +https://compareempire.com)";
const SHOPS = ["choicemusicla.com", "musicplaza.com", "kpopmerch.com", "kpop.exchange", "kplaceshop.com", "withmuu-us.com", "cokodive.com", "culture-korean.com", "lightupk.com", "ktowns.ca", "amuseground.com", "thekshop.ca", "kpoptime.com.au", "nolae.eu", "tokkipop.com"];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url) {
  const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: AbortSignal.timeout(25_000) });
  await sleep(1000);
  if ([401, 403, 429].includes(res.status)) throw Object.assign(new Error(`HTTP ${res.status}`), { stop: true });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}
const out = {};
for (const host of SHOPS) {
  try {
    const items = [];
    for (let p = 1; p <= 2; p++) items.push(...(await get(`https://${host}/products.json?limit=250&page=${p}`)).products);
    const pick = items.slice(0, 120);
    const rows = [];
    for (const [i, x] of pick.entries()) {
      const row = { title: x.title, vendor: x.vendor, type: x.product_type, tags: (x.tags ?? []).slice(0, 10), handle: x.handle,
        variants: (x.variants ?? []).slice(0, 6).map((v) => ({ t: v.title, sku: v.sku, a: v.available, p: v.price })) };
      if (i < 25) { try { const d = await get(`https://${host}/products/${x.handle}.json`); row.barcodes = (d.product?.variants ?? []).slice(0, 6).map((v) => v.barcode); } catch (e) { if (e.stop) break; } }
      rows.push(row);
    }
    out[host] = rows;
    console.log(host, rows.length);
  } catch (e) { out[host] = { error: String(e.message) }; console.log(host, e.message); }
}
fs.writeFileSync(new URL("./titles.json", import.meta.url), JSON.stringify(out, null, 1));
