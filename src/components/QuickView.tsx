"use client";
// The quick view (owner, 2026-10-30: "like we have on RiftCompare … make the
// lag seem less"). A click on any product tile (a[data-qv]) opens this panel
// at once with what the tile already knows (photo, brand, name), then fills in
// every store's price from /q/<slug>, a static JSON on the CDN. The tile stays
// a real link: crawlers, new tabs and modified clicks go to the product page,
// whose server HTML keeps every price. eBay first, Amazon second, as on the page.
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { REGIONS, type RegionCode } from "@/site";
import { PriceRows, type RowsData } from "./PriceRows";
import { ProductImage } from "./ProductImage";
import { ShareButton } from "./ShareButton";
import { OutLink } from "./OutLink";
import { money } from "@/lib/format";
import { closeQuickViewUrl, onQuickViewHistory, openQuickViewUrl } from "@/lib/quick-view-url";

interface Head {
  slug: string;
  name: string;
  brand: string;
  img: string | null;
}
/** The day's picked eBay listing for one region, for the boxed ad tile (route /q: no eBay call). */
interface EbayTile {
  u: string;
  p: number;
  sh: number;
  t: string;
  img: string;
}
interface Data {
  size: string | null;
  ean: string;
  rows: Record<RegionCode, RowsData | null>;
  alternatives?: Partial<Record<RegionCode, { slug: string; name: string; cents: number }>>;
  tiles?: Partial<Record<RegionCode, EbayTile | null>>;
  /** the share message per region (lib/share-texts.ts) */
  share?: Partial<Record<string, string>>;
}

const cache = new Map<string, Promise<Data | null>>();
function load(slug: string): Promise<Data | null> {
  let p = cache.get(slug);
  if (!p) {
    p = fetch(`/q/${encodeURIComponent(slug)}`)
      .then((r) => (r.ok ? (r.json() as Promise<Data>) : null))
      .catch(() => null);
    p.then((d) => d || cache.delete(slug));
    cache.set(slug, p);
  }
  return p;
}

export function QuickView() {
  const [head, setHead] = useState<Head | null>(null);
  const [data, setData] = useState<Data | null | "loading">(null);

  // The tab's title and description follow the product while its quick view is open (Fiverr review F8, 2026-11-17: the tab kept the list's
  // title); both go back on close. Only the browser's document is touched, never the server's HTML.
  const titleName = head?.name || "";
  useEffect(() => {
    if (!head || !titleName) return;
    const prevTitle = document.title;
    const suffix = prevTitle.includes(" | ") ? prevTitle.slice(prevTitle.lastIndexOf(" | ")) : "";
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const prevDesc = meta?.content;
    document.title = `${titleName} prices${suffix}`;
    if (meta) meta.content = `Compare every store's price for ${titleName}, cheapest first.`;
    return () => {
      document.title = prevTitle;
      if (meta && prevDesc != null) meta.content = prevDesc;
    };
  }, [head, titleName]);
  const closeRef = useRef<HTMLButtonElement>(null);
  // Closing steps back to the list's own URL (lib/quick-view-url.ts); the details link only hides it, and lands on the URL already shown.
  const close = useCallback(() => {
    setHead(null);
    closeQuickViewUrl();
  }, []);
  const hide = useCallback(() => setHead(null), []);

  useEffect(() => {
    // Capture phase on the document: runs before Next's Link, which then sees
    // the click already handled and does not navigate.
    function onClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = productLink(e.target as Element | null);
      if (!a) return;
      e.preventDefault();
      // A tile (Tiles.tsx) carries an empty data-qv: the slug comes from its href, the photo, name and brand from the tile.
      const pic = a.querySelector("img");
      const h: Head = {
        slug: qvSlug(a),
        name: a.dataset.qvName || pic?.alt || a.querySelector("h3")?.textContent || "",
        brand: a.dataset.qvBrand || a.querySelector(".eyebrow")?.textContent || "",
        img: a.dataset.qvImg || pic?.getAttribute("src") || null,
      };
      show(h);
      // The product's own link in the address bar while it is open (owner, 2026-11-03), so it can be copied, shared or bookmarked.
      openQuickViewUrl(`/product/${h.slug}`, h);
    }
    function show(h: Head | null) {
      setHead(h);
      if (!h) return;
      setData("loading");
      load(h.slug).then((d) => setData((cur) => (cur === "loading" ? d : cur)));
    }
    // Back closes the pop-up, Forward reopens it.
    const offHistory = onQuickViewHistory<Head>(show);
    // Warm the file when a pointer rests on a tile, so most opens are instant.
    function onOver(e: PointerEvent) {
      const a = productLink(e.target as Element | null);
      if (a && e.pointerType === "mouse") load(qvSlug(a));
    }
    document.addEventListener("click", onClick, true);
    document.addEventListener("pointerover", onOver, { passive: true });
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("pointerover", onOver);
      offHistory();
    };
  }, []);

  useEffect(() => {
    if (!head) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [head, close]);

  if (!head) return null;
  const href = `/product/${head.slug}`;
  const short = head.brand && head.name.startsWith(head.brand) ? head.name.slice(head.brand.length).trim() : head.name;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={head.name}>
      <button type="button" aria-label="Close" tabIndex={-1} className="qv-backdrop absolute inset-0 bg-ink/40 backdrop-blur-[2px]" onClick={close} />
      <div className="qv-panel relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-line bg-card shadow-2xl sm:rounded-3xl">
        {/* RiftCompare's open layout (copied 2026-12-06, owner): the big photo on the left, the name, the boxed eBay ad tile and the
            price rows on the right. Phones keep the photo beside the title to leave room for prices. */}
        <button ref={closeRef} type="button" onClick={close} aria-label="Close" className="absolute right-2 top-2 z-10 grid h-11 w-11 place-items-center rounded-full text-soft hover:bg-subtle hover:text-ink">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 md:grid md:grid-cols-[13rem_1fr] md:gap-5">
          <div className="float-left mr-3 md:float-none md:sticky md:top-0 md:mr-0 md:self-start">
            <div className="mx-auto grid aspect-[3/4] w-[72px] place-items-center overflow-hidden rounded-2xl plate md:w-full">
              <ProductImage src={head.img} alt={head.name} label={head.brand || "K-beauty"} eager className="h-full w-full object-contain p-2" />
            </div>
          </div>
          <div className="min-w-0">
            <div className="flow-root min-h-[96px] pr-9">
              {head.brand && <p className="eyebrow truncate">{head.brand}</p>}
              <h2 className="h-display mt-0.5 break-words text-lg leading-snug sm:text-xl">{short}</h2>
              {data && data !== "loading" && data.size && <p className="mt-1 text-xs text-soft">{data.size}</p>}
              {data && data !== "loading" && <ShareButton title={short} path={`/product/${head.slug}`} texts={data.share} className="mt-2" />}
            </div>
            {data && data !== "loading" && REGIONS.map((r) => {
              const t = data.tiles?.[r.code];
              return t ? (
                <div key={r.code} className={`rp rp-${r.code} mt-4`} data-ad="">
                  <EbayAdTile tile={t} region={r.code} ean={data.ean} />
                </div>
              ) : null;
            })}
            <h3 className="mb-3 mt-4 text-base font-semibold">Every store&apos;s price</h3>
            {data === "loading" ? (
              <Skeleton />
            ) : data ? (
              REGIONS.map((r) => {
                const rows = data.rows[r.code];
                const alt = data.alternatives?.[r.code];
                return (
                  <div key={r.code} className={`rp rp-${r.code}`}>
                    {/* Owner, 2026-12-05: the paid rows are ordinary price rows at the top, the same size as the store rows. */}
                    {rows ? <PriceRows {...rows} /> : <p className="rounded-xl border border-line p-4 text-sm text-soft">No store {r.phrase} lists this product yet. The full page shows where it is sold.</p>}
                    {alt && (
                      <Link prefetch={false} href={`/product/${alt.slug}`} onClick={hide}
                        className="mt-3 block rounded-xl border border-line bg-subtle p-3 text-sm hover:border-soft">
                        <span className="block text-xs text-soft">Another variant available {r.phrase}</span>
                        <span className="block font-semibold">{alt.name}</span>
                        <span className="mt-1 block font-semibold underline underline-offset-2">
                          Compare from {money(alt.cents, r.code)} before shipping →
                        </span>
                      </Link>
                    )}
                  </div>
                );
              })
            ) : (
              <p className="rounded-xl border border-line p-4 text-sm text-soft">Prices did not load. The full page has every store&apos;s price.</p>
            )}
          </div>
        </div>
        <div className="border-t border-line p-4 sm:px-5">
          <Link prefetch={false} href={href} onClick={hide} className="btn-pop btn-buy flex min-h-12 w-full justify-center px-5 py-3 text-base" data-qv-full-page>
            See full page: price history and details <span aria-hidden>→</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

/** The eBay ad tile: the listing's photo and delivered price in a box, labelled Ad (RiftCompare's open quick view). */
function EbayAdTile({ tile, region, ean }: { tile: EbayTile; region: RegionCode; ean: string }) {
  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <span className="text-sm font-extrabold tracking-tight" aria-label="eBay">
          <span className="text-[#e53238]">e</span><span className="text-[#0064d2]">b</span><span className="text-[#f5af02]">a</span><span className="text-[#86b817]">y</span>
        </span>
        <span className="text-[11px] font-semibold uppercase tracking-wide text-soft">Ad · live listing on eBay</span>
      </div>
      <OutLink href={tile.u} paid event={{ source: "ebay", region, placement: "quickview_tile", ean }} title={`${tile.t} · ${money(tile.p, region)}`} className="flex items-center gap-3 rounded-xl border border-line bg-card p-2.5 transition-colors hover:border-soft">
        <span className="grid h-20 w-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-subtle">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={tile.img} alt="" width={64} height={80} loading="lazy" decoding="async" className="h-full w-full object-contain p-1" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 block text-[13px] leading-snug text-soft">{tile.t}</span>
          <span className="mt-1 block text-base font-extrabold tabular-nums text-ink">{money(tile.p, region)}</span>
        </span>
      </OutLink>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="space-y-2" aria-label="Loading prices" aria-busy="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="flex items-center gap-3 rounded-xl border border-line px-3.5 py-3.5">
          <div className="flex-1 space-y-1.5">
            <div className="qv-shimmer h-3.5 w-1/3 rounded" />
            <div className="qv-shimmer h-2.5 w-1/4 rounded" />
          </div>
          <div className="qv-shimmer h-9 w-24 rounded-full" />
        </div>
      ))}
    </div>
  );
}

/**
 * The product link a click is on (owner, 2026-11-17: quick view must open from EVERY product link, hero, lists, blog, recent):
 * a tile with data-qv, or any other plain link to /product/<slug>. Never a new-tab or download link, a link inside the quick
 * view, a button's own click, or the page already open. tests/quick-view-all-links.test.ts pins it.
 */
function productLink(t: Element | null): HTMLAnchorElement | null {
  if (!t?.closest || t.closest("button")) return null;
  const a = t.closest("a[href]") as HTMLAnchorElement | null;
  if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download") || a.closest("[role=dialog]")) return null;
  if (a.hasAttribute("data-qv")) return a;
  const href = a.getAttribute("href") ?? "";
  if (!/^\/product\/[^/?#]+\/?$/.test(href) || window.location.pathname.replace(/\/$/, "") === href.replace(/\/$/, "")) return null;
  return a;
}

/** A tile's product slug: its data-qv, or (Tiles.tsx, which leaves data-qv empty) its /product/<slug> href. */
function qvSlug(a: HTMLAnchorElement): string {
  return a.dataset.qv || (a.getAttribute("href") ?? "").replace(/^\/product\//, "").replace(/\/$/, "");
}
