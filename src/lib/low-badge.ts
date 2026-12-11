// "Lowest in N days" (2026-12-11, competitor review: PriceSpy and Keepa flag a price that is the lowest it has been
// in a while). Read only from our own recorded history (lib/history.ts: the lowest orderable price per product and
// region, one point per change), never from a store's "was" price and never typed in.
//
// The badge says the cheapest store price today is at or under every lowest price we recorded in the window, AND that
// the lowest price was at least MIN_DROP higher at some point in it: a price that never moved, or only wobbled, is not
// news, so it gets no badge. The window
// is 90 days, cut to the days we have actually tracked; with fewer than MIN_DAYS tracked we say nothing, because
// "lowest in 9 days" is not a claim worth a shopper's trust.

/** The longest window the badge looks back over. */
export const WINDOW_DAYS = 90;
/** The fewest tracked days the badge needs before it says anything. */
export const MIN_DAYS = 30;
/** How far under the window's highest lowest-price today must be: a 1% wobble is not a drop worth a badge. */
export const MIN_DROP = 0.05;
/** The drop to today's price must be this recent: a price that fell once, weeks ago, and sat still is not a fresh low
 *  (and the first days after a site's launch, while stores were still being read, are the usual source of those). */
export const RECENT_DAYS = 30;

export type LowBadge = { days: number };

/**
 * `series`: [day number, price] points, oldest first, one per change (the price holds until the next point).
 * `today`: today's day number. `now`: the cheapest orderable price today, in the same minor units.
 * The last recorded point must equal `now` (the history and the offers come from the same import); if they disagree
 * the history is stale or ahead of the page, and the badge says nothing.
 */
export function lowBadge(series: [number, number][] | undefined, today: number, now: number | null | undefined): LowBadge | null {
  if (!series?.length || now == null) return null;
  const last = series[series.length - 1];
  if (last[1] !== now || last[0] > today || today - last[0] > RECENT_DAYS) return null;
  const tracked = today - series[0][0];
  if (tracked < MIN_DAYS) return null;
  const days = Math.min(WINDOW_DAYS, tracked);
  const start = today - days;
  // Prices in force at some point in [start, today]: the last point on or before the start (carried in) and every point after it.
  let carried: number | null = null;
  const seen: number[] = [];
  for (const [d, p] of series) {
    if (d <= start) carried = p;
    else seen.push(p);
  }
  if (carried != null) seen.unshift(carried);
  if (!seen.length) return null;
  const lo = Math.min(...seen);
  const hi = Math.max(...seen);
  if (now > lo || now > hi * (1 - MIN_DROP)) return null;
  return { days };
}

/** The badge's words: "Lowest in 90 days", or the shorter tracked span. */
export const lowBadgeText = (b: LowBadge) => `Lowest price in ${b.days} days`;
