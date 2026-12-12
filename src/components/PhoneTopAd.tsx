"use client";
// The phone top strip (owner, 2026-12-10: "Mobile phone ads for our websites must be near the top … not near the bottom … should appear
// without having to scroll"). Phones had no ad block at all (the in-content block and the dock are off since 2026-12-03); their only ads
// were the eBay and Amazon rows inside a product's price table, a scroll down. Below md the layout now puts ONE compact eBay row at the
// top of every page, under the header:
//
//   • eBay only, never Amazon (owner: no Amazon in strips; its tiles carry no price): the rails' eBay tiles (/rails/<region>, the same
//     static file), Buy It Now listings with a photo and a delivered price first, then the rails' own eBay searches (photo, "See price"), up to TOP_MAX, scrolling sideways. 116px tall, so the page's
//     own heading still starts in the first screen.
//   • A small "Ad" label, every link rel sponsored, tagged `<site>-<region>-top-ebay-<ean>` and placement `top_ebay`, read on their own.
//   • Not fixed, not floating, no pop-up, no prompt. Its height is reserved in the server HTML (an empty aria-hidden box, no content:
//     no SEO change), hidden from md up by CSS, so nothing moves when it draws (CLS 0). Nothing is fetched on a wider screen.
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { OutLink } from "./OutLink";
import { DOCK_MIN_WIDTH, MIN_TILES, useRails } from "./InlineAds";
import { CORE_QUIET } from "@/lib/core-quiet";

/** Off while the core update rolls out (lib/core-quiet.ts); nothing replaces it meanwhile. */
export const PHONE_TOP_ON = !CORE_QUIET;
export const TOP_MAX = 8;
/** The strip's height: padding 16 + head 20 + gap 6 + row 74. */
export const PHONE_TOP_H = 116;

/** The eBay tag with this strip's placement in it (inline-ebay → top-ebay), so EPN's customid report tells it apart. Pure. */
export function topHref(href: string): string {
  return href.replace(/(customid=[a-z]+-[a-z]+-)inline-ebay/, "$1top-ebay");
}

export function PhoneTopAd() {
  const path = usePathname() || "/";
  const [phone, setPhone] = useState<boolean | null>(null);
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${DOCK_MIN_WIDTH - 1}px)`);
    const update = () => setPhone(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  const rails = useRails(phone === true);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (phone !== true) return;
    // A failed or empty /rails read collapses the box once, rather than holding an empty space.
    const t = window.setTimeout(() => setFailed(true), 8000);
    return () => window.clearTimeout(t);
  }, [phone]);
  // Never on /premium (owner, 2026-12-11: the plan, its price and the price-rise note are "at the very top so people can see it
  // without scrolling"): on a phone this strip pushed the plan card's price and button off the first screen.
  if (!PHONE_TOP_ON || phone === false || /^\/premium(\/|$)/.test(path)) return null;
  const tiles = rails ? rails.ebay.tiles.slice(0, TOP_MAX) : [];
  if ((rails && tiles.length < MIN_TILES) || (!rails && failed)) return null;
  const box = "mx-auto max-w-6xl px-4 pt-3 md:hidden";
  if (!rails) return <div className={box} aria-hidden="true"><div style={{ height: PHONE_TOP_H }} /></div>;
  return (
    <div className={box}>
      <section data-ad="top-ebay" aria-label={`Ad: on ${rails.ebay.label}`} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-card p-2" style={{ height: PHONE_TOP_H }}>
        <div className="flex h-5 shrink-0 items-center gap-1.5">
          <span className="rounded bg-subtle px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-soft">Ad</span>
          <span className="min-w-0 flex-1 truncate text-xs font-semibold text-ink">Popular on {rails.ebay.label}</span>
          {rails.ebay.more && (
            <OutLink href={topHref(rails.ebay.more)} paid className="shrink-0 text-xs font-semibold text-accent-deep hover:underline" event={{ source: "ebay", region: rails.region, placement: "top_ebay" }}>
              More →
            </OutLink>
          )}
        </div>
        <ul role="list" className="ex-scroll mt-1.5 flex h-[74px] shrink-0 gap-2 overflow-x-auto overflow-y-hidden">
          {tiles.map((t, i) => (
            <li key={t.id} className="w-[188px] shrink-0">
              <OutLink href={topHref(t.href)} paid className="group flex h-full items-center gap-2 rounded-xl border border-line p-1.5 hover:bg-subtle" event={{ source: "ebay", region: rails.region, placement: "top_ebay", ean: t.id }}>
                <span className="relative block h-[60px] w-[60px] shrink-0 overflow-hidden rounded-lg bg-white">
                  <img src={t.img} alt={`${t.name} on ${rails.ebay.label}`} width={60} height={60} loading={i < 2 ? "eager" : "lazy"} decoding="async" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-contain p-1" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="line-clamp-2 text-[11px] font-medium leading-4 text-ink group-hover:text-accent-deep">{t.name}</span>
                  {t.price ? (
                    <span className="mt-0.5 truncate text-sm font-semibold tabular-nums text-ink">{t.price}</span>
                  ) : (
                    <span className="mt-0.5 truncate text-xs text-soft">See price ↗</span>
                  )}
                </span>
              </OutLink>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
