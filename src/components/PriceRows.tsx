"use client";
// A client component (2026-11-10, "Heavy pages"): the product page sends each region's rows once as data, not as
// a server tree whose cart, vote and link islands each carried their own copy of the row in the RSC payload.
// The rows of a price table, shared by the product page and the quick view.
// Order (mobile fixes, 2026-12-02, BUG-02/05): the cheapest row first, then the stores in delivered-total order, then the
// paid marketplace rows (eBay, Amazon, partner feeds) in a clearly labelled "Sponsored" section below the cheapest stores.
// The one exception is the cheapest row of all: when a marketplace row beats every store's delivered total it leads the list
// with the BEST PRICE tag, and the header names it too. Paid rows are never counted as a store. In the quick view the pinned
// rows are drawn larger (owner, 2026-12-02): a bigger price, a bigger Shop button, more room.
import type { Offer } from "@/lib/types";
import { OutLink } from "./OutLink";
import { AMAZON_PRICE_DISCLAIMER, AmazonPrice } from "./AmazonPrice";
import { StoreVote } from "./StoreVote";
import { CartAddButton } from "./cart/CartAddButton";
import { BestTag } from "./BestTag";
import { LiveAgo } from "./LiveAgo";
import { ago } from "@/lib/format";

const STOCK: Record<Offer["st"], { label: string; cls: string }> = {
  in: { label: "In stock", cls: "bg-save-pale text-save" },
  out: { label: "Sold out", cls: "bg-subtle text-soft" },
};

export interface RowData {
  name: string;
  sub: string | null;
  price: string | null;
  /** The delivered total (item + delivery) when delivery is known and charged: the row's main price (BUG-05). */
  total?: string | null;
  /** The delivered total in minor units, or null when delivery is unknown: the sort key. */
  totalCents?: number | null;
  /** When this row's price and stock were last checked (ISO): the row reads "In stock as of …" (BUG-08), never bare "In stock". */
  checkedAt?: string | null;
  status: Offer["st"] | null;
  href: string;
  paid: boolean;
  highlight?: boolean;
  /** The cheapest row is a plain store that pays us nothing (owner, 2026-11-18): a small neutral "Best price" tag instead of the highlight. */
  plainBest?: boolean;
  /** The cheapest row of all, marketplace or store: the big BEST PRICE tag (mobile fixes, 2026-12-02). */
  bestTag?: boolean;
  /** The tag's "i" hint (lib/best-tag.ts), only when the list has an eBay row. */
  bestHint?: string | null;
  /** A paid marketplace or partner row: drawn in the "Sponsored" section below the stores, never ranked with them. */
  sponsored?: boolean;
  /** eBay and Amazon: pinned first (owner, 2026-10-30), drawn exactly like a store row (owner, 2026-11-01). */
  brand?: "ebay" | "amazon";
  /** eBay or Amazon with no price to show: an "Also check on …" search row, tinted to stand out (owner, 2026-11-06). */
  check?: boolean;
  /** A link to our own page (the quick view's Amazon row): same tab, never an outbound click. */
  internal?: boolean;
  /** The price is the cheapest listing the last search found: shown as "from". */
  from?: boolean;
  /** Stores: what delivery costs (lib/shipping.ts deliveryNote), when known. */
  ship?: string | null;
  /** A multi-buy or free gift the store's own cart applied today (lib/promos.ts dealNote): a note, never the price. */
  deal?: string | null;
  /** the store's own name for that discount ("Buy 2 save 10%") */
  dealLabel?: string | null;
  /** The retailer's live Awin offers and vouchers (lib/promos.ts offerNote), with their end dates. */
  offer?: string | null;
  /** Amazon's own price from the Creators API (lib/amazon-live.ts): shown with its time, hidden after 24 hours. */
  live?: { at: string; timeZone: string; zoneLabel: string; off?: number; deal?: string; until?: string };
  /** the link opens the store's checkout with the item in it (lib/affiliate.ts buyLink) */
  checkout?: boolean;
  event: { source: string; region: string; placement: string; ean?: string; to?: string };
  /** Stores only: the store's own listing URL, for the shared thumbs up / down (StoreVote.tsx). */
  vote?: string;
  /** In-stock stores only: the cart list's line (components/cart, owner 2026-11-06). */
  cart?: { title: string; image: string | null; priceCents: number; currency: string };
}

export interface RowsData {
  pinned: RowData[];
  /** Big international retailers (YesStyle, Stylevana…): search links, no price. */
  overseas?: RowData[];
  /** the region's name, for "Big retailers that deliver to Australia" */
  overseasTo?: string;
  stores: RowData[];
  /** The row the page's cheapest-price header shows (owner, 2026-12-02): the cheapest priced row, eBay or Amazon included when
   *  one genuinely beats the cheapest store, else the cheapest in-stock store's row; null when nothing has a price. Only
   *  `priceRows` sets it; the rows themselves never read it. */
  cheapest?: RowData | null;
}

/** Cheapest first by delivered total: rows with a known total by that total, then rows with unknown delivery by item price,
 *  then sold out. Mirrors the table's own sort (PriceTable.tsx) for the affiliated stores orderRows grouped with the pinned rows. */
function byTotal(a: RowData, b: RowData): number {
  const rank = (x: RowData) => (x.status === "out" ? 2 : x.totalCents != null ? 0 : 1);
  return rank(a) - rank(b) || (a.totalCents ?? a.cart?.priceCents ?? Infinity) - (b.totalCents ?? b.cart?.priceCents ?? Infinity);
}

export function PriceRows({ pinned, overseas = [], overseasTo, stores, large = false }: RowsData & { large?: boolean }) {
  // orderRows (lib/row-order.ts) groups the affiliated in-stock stores with the pinned rows; here they rank with the stores again.
  const storeRows = [...stores, ...pinned.filter((r) => !r.sponsored)].sort(byTotal);
  const sponsored = pinned.filter((r) => r.sponsored);
  // The cheapest row of all leads the list with the BEST PRICE tag; the rest of the paid rows sit below the stores.
  const first = sponsored.find((r) => r.bestTag) ?? null;
  const sponsoredRest = sponsored.filter((r) => r !== first);
  const anyTotal = storeRows.some((r) => r.total != null);
  return (
    <div className="space-y-2">
      {anyTotal && <p className="px-1 text-xs text-soft">Sorted by total incl. shipping. The big price is what one item costs delivered.</p>}
      {first && <Row {...first} large={large} />}
      <ol data-reveal="stagger" className="space-y-2">
        {storeRows.map((r) => (
          <li key={r.event.source}>
            <Row {...r} />
          </li>
        ))}
      </ol>
      {sponsoredRest.length > 0 && (
        <section aria-label="Sponsored" className="space-y-2 rounded-xl border border-dashed border-line bg-subtle/60 p-2.5">
          <p className="px-1 text-xs font-semibold text-soft">
            Sponsored <span className="font-normal">· paid links: we may earn a commission if you buy, at no cost to you</span>
          </p>
          <div className="space-y-2">
            {sponsoredRest.map((r) => (
              <Row key={r.name} {...r} large={large} />
            ))}
          </div>
          {sponsoredRest.some((r) => r.live) && <p className="px-1 text-xs text-soft">* Amazon price: {AMAZON_PRICE_DISCLAIMER}</p>}
        </section>
      )}
      {/* Below every store row (owner, 2026-11-06: the price rows run straight on from eBay and Amazon). */}
      {overseas.length > 0 && (
        <div className="rounded-xl border border-dashed border-line bg-card px-3.5 py-3" aria-label="Big retailers that deliver here">
          <p className="text-sm font-semibold">Big K-beauty retailers that deliver{overseasTo ? ` to ${overseasTo}` : ""}</p>
          <p className="mt-0.5 text-xs text-soft">
            Not part of the store comparison: we can&apos;t read their prices, so each button searches their site. Compare at their checkout, with delivery and any import charges.
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {overseas.map((r) => (
              <OutLink key={r.name} href={r.href} paid={r.paid} event={r.event} className={`btn-pop px-3.5 py-1.5 text-sm ${r.paid ? "btn-buy" : "border border-line bg-card text-ink hover:border-soft"}`}>
                {r.name} <span className={`text-xs font-normal ${r.paid ? "opacity-90" : "text-soft"}`}>· {r.sub}{r.paid ? " · Paid link" : ""}</span>
                {r.offer && <span className={`text-xs font-medium ${r.paid ? "" : "text-accent-deep"}`}>· {r.offer}</span>} <span aria-hidden>→</span>
              </OutLink>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** The deal and offer lines under a row, in the accent colour: the store's word, dated, never part of the price. */
function Deals({ deal, dealLabel, offer }: Pick<RowData, "deal" | "dealLabel" | "offer">) {
  if (!deal && !offer) return null;
  return (
    <>
      {deal && (
        <span className="block w-full text-xs font-medium text-accent-deep">
          <span className="chip mr-1.5 bg-accent/10 text-accent-deep">{dealLabel ?? "Multi-buy"}</span>
          {deal} <span className="font-normal text-soft">· applied in the store&apos;s cart</span>
        </span>
      )}
      {offer && (
        <span className="block w-full text-xs font-medium text-accent-deep">
          <span className="chip mr-1.5 bg-accent/10 text-accent-deep">Offer</span>
          {offer}
        </span>
      )}
    </>
  );
}

function Row({ name, sub, price, total, checkedAt, status, href, paid, highlight = false, plainBest = false, bestTag = false, bestHint = null, brand, check = false, internal = false, from = false, ship, live, checkout = false, deal, dealLabel, offer, event, vote, cart, large = false }: RowData & { large?: boolean }) {
  const s = status ? STOCK[status] : null;
  // BUG-08: stock is always "as of" a check, never a bare "In stock". The server's text is corrected in the browser (LiveAgo).
  const stockLabel = s && status === "in" && checkedAt ? (
    <span className={`chip ${s.cls}`}>
      In stock as of <LiveAgo iso={checkedAt} initial={ago(checkedAt)} />
    </span>
  ) : s ? (
    <span className={`chip ${s.cls}`}>{s.label}</span>
  ) : null;
  const mainPrice = total && total !== price ? total : price;
  // BUG-01: a button that opens a checkout must say so. buyLink no longer builds checkout links, so this is the safety net,
  // not the usual label: the usual button says Shop, a search row says Check eBay / Amazon, a sold-out row says View.
  const buttonLabel = (
    <>
      {checkout ? "Go to checkout" : check && brand ? `Check ${brand === "ebay" ? "eBay" : "Amazon"}` : brand ? "Shop" : status === "out" ? "View" : price ? "Shop" : "Search"} <span aria-hidden>→</span>
    </>
  );
  return (
    <div
      className={`mo-row pr ${
        // Calm palette (2026-11-12, DECISIONS.md): no coloured outlines or tints per marketplace. The best price is the one marked row
        // (a faint green ground and edge); eBay's and Amazon's rows are plain rows with their "Ad · Paid link" tag, still on top.
        highlight && !check ? "border-save/50 bg-save/5" : "border-line bg-card"
      } ${status === "out" ? "opacity-60" : ""}`}
    >
      <div className="pr-m">
        <p className="pr-n">
          <span className={check ? "min-w-0" : "pr-t"}>{name}</span>
          {vote && <StoreVote url={vote} name={name} className="pr-v" />}
        </p>
        <p className="pr-s">
          {stockLabel}
          {plainBest && <BestTag hint={bestHint} />}
          {bestTag && <BestTag big />}
          {sub && <span className={highlight ? "font-semibold text-save" : ""}>{sub}</span>}
          {ship && <span>{ship}</span>}
          {paid && (brand ? <span className="chip bg-subtle text-soft">Ad · Paid link</span> : <span>Paid link</span>)}
          {/* Phones: the cart list's add button as a word on this line, where the row has no width to spare. */}
          {cart && (
            <CartAddButton inline href={href} productUrl={vote ?? href} storeName={name} title={cart.title} priceCents={cart.priceCents} currency={cart.currency} image={cart.image} className="text-xs sm:hidden" />
          )}
          <Deals deal={deal} dealLabel={dealLabel} offer={offer} />
        </p>
      </div>
      {price && live && <AmazonPrice price={price} at={live.at} timeZone={live.timeZone} zoneLabel={live.zoneLabel} off={live.off} deal={live.deal} until={live.until} large={large} />}
      {price && !live && (
        <span className={`${highlight ? "pr-p text-accent-deep" : "pr-p"} ${large ? "text-xl" : ""}`}>
          {total && total !== price ? (
            <>
              <span className="block text-right">{total}</span>
              <span className="block text-right text-xs font-normal text-soft">item {price}</span>
            </>
          ) : (
            <>
              {from && <span className="mr-1 text-xs font-normal text-soft">from</span>}
              {mainPrice}
            </>
          )}
        </span>
      )}
      {cart && (
        <CartAddButton href={href} productUrl={vote ?? href} storeName={name} title={cart.title} priceCents={cart.priceCents} currency={cart.currency} image={cart.image} className="hidden text-soft sm:inline-flex" />
      )}
      {internal ? (
        <a href={href} className="btn-pop pr-b btn-buy">
          {buttonLabel}
        </a>
      ) : (
        <OutLink
          href={href}
          paid={paid}
          event={event}
          title={checkout ? `Opens ${name}'s checkout with this item` : undefined}
          className={`btn-pop pr-b ${
            // BUG-02: the Amazon row takes the same button style as every other row: no more amber standout with no price.
            brand || highlight ? "btn-buy" : "border border-line bg-card text-ink hover:border-soft"
          }`}
        >
          {buttonLabel}
        </OutLink>
      )}
    </div>
  );
}
