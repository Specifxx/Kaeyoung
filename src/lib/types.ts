import type { CatKey, RegionCode } from "@/site";

export type Stock = "in" | "out";

/** One store's listing of one product, as committed in data/public/products.json. */
export interface Offer {
  /** store id (src/content/stores.ts) */
  s: string;
  /** price in the region currency's minor unit (cents) */
  p: number;
  st: Stock;
  /** the listing's own URL (untagged; links are tagged at render) */
  u: string;
  /** the Shopify variant id, when known: the buy button opens the store's checkout with it (lib/affiliate.ts buyLink) */
  v?: string;
}

export interface Product {
  /** EAN-13 barcode, Korean prefix 880 */
  ean: string;
  slug: string;
  name: string;
  brand: string;
  /** brand slug, for /brands/<slug> */
  b: string;
  cat: CatKey;
  /** "50ml", "120g", "10 sheets" when the titles say it */
  size: string | null;
  /** a store's own product photo, hotlinked */
  img: string | null;
  /** date (YYYY-MM-DD) the importer first saw this barcode */
  first: string;
  offers: Partial<Record<RegionCode, Offer[]>>;
}

export interface StoreRun {
  ok: boolean;
  /** The store's last good read (lib/import/carry.ts): a failed store's offers are carried only while it is recent. */
  lastOkAt?: string;
  error?: string;
  listings: number;
  matched: number;
  refused: Record<string, number>;
  noEan: number;
  ms: number;
  /** Set when this store's stock is another store's (dropMirrors): not counted. */
  mirrorOf?: string;
}

export interface Meta {
  updatedAt: string;
  products: number;
  /** Products the merge produced before the low-traction cull (lib/focus.ts); the import's half-size guard compares this. */
  merged?: number;
  stores: Record<string, StoreRun>;
  ebay?: { at: string; day: string; calls: number; budget: number; listings: number; skipped?: string; /** eBay's (Pacific) quota day and the calls spent on it so far */ qday?: string; qcalls?: number; /** calls per region on that quota day */ qregions?: Partial<Record<RegionCode, number>> };
}

/** The importer's raw reading of one store listing (one variant). */
export interface Listing {
  store: string;
  region: RegionCode;
  /** product title, with the variant's own title appended when it names a size or shade */
  title: string;
  /** the store's vendor field (the brand), when it has one */
  vendor: string;
  /** the store's product type and tags, for the category */
  kind: string;
  ean: string;
  cents: number;
  st: Stock;
  url: string;
  /** the Shopify variant id */
  vid?: string;
  img: string | null;
}

/** Cheapest real eBay Buy It Now listing for a product (data/public/ebay.json). */
export interface EbayPick {
  /** DELIVERED price (item + postage) in the region currency's minor unit (since 2026-10-31; before, the item price) */
  p: number;
  /** the postage included in `p` (minor units; 0 = free). Absent on a row from before 2026-10-31: never shown. */
  sh?: number;
  /** the date (YYYY-MM-DD) the price was last verified by a search that found it (scripts/ebay-import.ts, owner 2026-12-02: a
   *  search that finds nothing keeps the last price and its date, so the row can say when it was last checked). Absent on a
   *  pick written before then: its date is unknown, so no label. */
  at?: string;
  u: string;
  t: string;
  img: string | null;
  /** the day this listing was last checked, YYYY-MM-DD (scripts/ebay-import.ts stamps it): the row shows "last checked" from it,
   *  and a row is kept when a later search finds nothing (mobile fixes, 2026-12-02: keep the last price, never an empty row). */
  at?: string;
}
export type EbayData = Record<string, Partial<Record<RegionCode, EbayPick>>>;

/** Lowest orderable price per region, recorded only when it changes:
 *  [daysSinceEpoch, minorUnits] pairs (data/public/history.json). */
export type History = Record<string, Partial<Record<RegionCode, [number, number][]>>>;
