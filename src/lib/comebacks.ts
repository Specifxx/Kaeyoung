// The K-pop comeback calendar (owner, 2026-12-13: albums + a comeback calendar on kaeyoung.com). Built only from what the
// shops themselves print: a listing is a pre-order when its title says so, and its release date is the one a shop writes
// in the title ("(PRE-ORDER 2026-12-15)", "Release date: 2026.12.15"). A date is never guessed: a pre-order no shop dates
// is listed as "date not announced". DECISIONS.md, 2026-12-13.
import type { Product } from "./types";

const PRE = /\bpre[-\s]?orders?\b/i;
const DATED = /\b(?:pre[-\s]?orders?|release[sd]?(?:\s*date)?|ships?|shipping|out)\b[^0-9\n]{0,12}(20\d\d)[-./](\d{1,2})[-./](\d{1,2})\b/i;

/** Does a shop's title say this listing is a pre-order? */
export const isPreorderTitle = (title: string): boolean => PRE.test(title);

/** The release date a shop prints in its title, as YYYY-MM-DD, or null. */
export function statedDate(title: string): string | null {
  const m = title.match(DATED);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const iso = `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  return Number.isNaN(Date.parse(`${iso}T00:00:00Z`)) ? null : iso;
}

/** A product's pre-order facts from its shops' titles: pre-order when any shop says so, and the date most shops print
 *  (the latest on a tie, as a release can only slip). */
export function preorderOf(titles: string[]): { pre?: true; rel?: string } {
  if (!titles.some(isPreorderTitle)) return {};
  const count = new Map<string, number>();
  for (const t of titles) {
    const d = statedDate(t);
    if (d) count.set(d, (count.get(d) ?? 0) + 1);
  }
  const rel = [...count].sort((a, b) => b[1] - a[1] || b[0].localeCompare(a[0]))[0]?.[0];
  return { pre: true, ...(rel ? { rel } : {}) };
}

export interface Calendar {
  /** Dated releases from a week ago on, soonest first, grouped by month ("2026-12"). */
  months: { month: string; days: { date: string; products: Product[] }[] }[];
  /** Pre-orders no shop has dated yet. */
  undated: Product[];
}

/** The calendar from the day's K-pop products (`today` YYYY-MM-DD). */
export function comebackCalendar(products: Product[], today: string): Calendar {
  const from = new Date(Date.parse(`${today}T00:00:00Z`) - 7 * 86400_000).toISOString().slice(0, 10);
  const kpop = products.filter((p) => p.cat === "kpop");
  const dated = kpop.filter((p) => p.rel && p.rel >= from).sort((a, b) => a.rel!.localeCompare(b.rel!) || a.name.localeCompare(b.name));
  const months: Calendar["months"] = [];
  for (const p of dated) {
    const month = p.rel!.slice(0, 7);
    let m = months.find((x) => x.month === month);
    if (!m) months.push((m = { month, days: [] }));
    let d = m.days.find((x) => x.date === p.rel);
    if (!d) m.days.push((d = { date: p.rel!, products: [] }));
    d.products.push(p);
  }
  const undated = kpop.filter((p) => p.pre && !p.rel).sort((a, b) => b.first.localeCompare(a.first) || a.name.localeCompare(b.name));
  return { months, undated };
}
