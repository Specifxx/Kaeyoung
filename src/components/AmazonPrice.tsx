"use client";
// Amazon's price from the Creators API, with the time it was fetched, as its licence requires. The page is
// static and may be served for a day, so the browser checks the age again: past 24 hours the price gives way
// to nothing (the row keeps its Shop button) rather than a stale number.
import { useEffect, useState } from "react";

const MAX_AGE_MS = 24 * 3600_000;
export const AMAZON_PRICE_DISCLAIMER =
  "Product prices and availability are accurate as of the date/time indicated and are subject to change. Any price and availability information displayed on Amazon at the time of purchase will apply to the purchase of this product.";

export function AmazonPrice({ price, at, timeZone, zoneLabel, off, deal, until, large = false }: { price: string; at: string; timeZone: string; zoneLabel: string; off?: number; deal?: string; until?: string; /** the quick view draws its pinned Amazon row larger (owner, 2026-12-02) */ large?: boolean }) {
  const [fresh, setFresh] = useState(true);
  const [dealOn, setDealOn] = useState(true);
  useEffect(() => setFresh(Date.now() - Date.parse(at) < MAX_AGE_MS), [at]);
  // A deal that ended since the build no longer speaks for the price.
  useEffect(() => setDealOn(!until || Date.now() < Date.parse(until)), [until]);
  if (!fresh) return null;
  const when = new Date(at).toLocaleString("en-GB", { timeZone, day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  return (
    <span className="shrink-0 text-right" title={AMAZON_PRICE_DISCLAIMER}>
      {/* Amazon's own saving or deal badge on this listing (Black Friday, 2026-11-27), Amazon's claim, gone with the price after 24 hours. */}
      {dealOn && (deal || off) && (
        <span className="block text-[11px] font-semibold text-save">
          {deal ? `${deal}${off ? ` · ${off}% off` : ""}` : `${off}% off at Amazon`}
        </span>
      )}
      <span className={`block font-semibold tabular-nums ${large ? "text-xl" : "text-lg"}`}>{price}</span>
      <span className="block text-[10px] text-soft">as of {when} {zoneLabel}*</span>
    </span>
  );
}
