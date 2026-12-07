// The shops' own best-seller lists (lib/hype-score.ts): for each store the import read today, its collection list once and
// the first page of at most two "best sellers / trending" collections, in the shop's own order. The same public Shopify JSON,
// the same pace and the same rule as the price read: a store that answers 401, 403 or 429 is left alone for the run. Never
// fatal: the prices are published whatever happens here.
import type { Store } from "@/content/stores";
import { handleOf, hotCollections, listFromHandles, HYPE_TOP, type HypeList } from "../hype-score";
import type { Listing } from "../types";
import { fetchJson, sleep } from "./http";
import { PACE_MS } from "./shopify";

/** The whole pass stops after this long, whatever is left (the price import must not wait on it). */
export const HYPE_DEADLINE_MS = 8 * 60_000;

async function storeList(store: Store, eansByHandle: Map<string, string[]>, today: string): Promise<HypeList | null> {
  const cols = await fetchJson<{ collections: { handle: string; title?: string; products_count?: number }[] }>(`${store.base}/collections.json?limit=250`, {}, 1);
  const from = hotCollections(cols.collections ?? []);
  if (!from.length) return null;
  const handles: string[] = [];
  for (const h of from) {
    await sleep(PACE_MS);
    const d = await fetchJson<{ products: { handle: string }[] }>(`${store.base}/collections/${encodeURIComponent(h)}/products.json?limit=${Math.min(250, HYPE_TOP * 2)}`, {}, 1);
    for (const p of d.products ?? []) handles.push(p.handle);
  }
  const eans = listFromHandles(handles, eansByHandle);
  return eans.length ? { at: today, from, eans } : null;
}

/** Every readable store's best-seller list, by store id. `listings` are today's own reads (never carried ones). */
export async function readBestSellers(stores: readonly Store[], listings: readonly Listing[], today: string, log: (s: string) => void = console.log): Promise<Record<string, HypeList>> {
  const byStore = new Map<string, Map<string, string[]>>();
  for (const l of listings) {
    const h = handleOf(l.url);
    if (!h) continue;
    const m = byStore.get(l.store) ?? new Map<string, string[]>();
    m.set(h, [...(m.get(h) ?? []), l.ean]);
    byStore.set(l.store, m);
  }
  const out: Record<string, HypeList> = {};
  const queue = stores.filter((s) => byStore.has(s.id));
  const end = Date.now() + HYPE_DEADLINE_MS;
  async function worker() {
    for (let s = queue.shift(); s; s = queue.shift()) {
      if (Date.now() > end) return;
      try {
        const list = await storeList(s, byStore.get(s.id)!, today);
        if (list) {
          out[s.id] = list;
          log(`hype: ${s.id}: ${list.eans.length} best-sellers matched from ${list.from.join(", ")}`);
        }
      } catch (e) {
        log(`hype: ${s.id}: not read (${(e as Error).message.slice(0, 120)})`);
      }
      await sleep(PACE_MS);
    }
  }
  await Promise.all([worker(), worker()]);
  return out;
}
