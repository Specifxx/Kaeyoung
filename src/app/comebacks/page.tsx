import { InlineAds } from "@/components/InlineAds";
import type { Metadata } from "next";
import Link from "next/link";
import { getMeta, getProducts } from "@/lib/data";
import { comebackCalendar } from "@/lib/comebacks";
import { KPOP_IN_GOOGLE } from "@/lib/index-tiers";
import { TileGrid } from "@/components/ProductTile";
import { PageHead } from "@/components/Section";

// The K-pop comeback and pre-order calendar (lib/comebacks.ts): dates are the ones the shops print, never guessed. Built at
// the release like every page; held out of Google with the rest of K-pop during the core update (KPOP_IN_GOOGLE).
export const metadata: Metadata = {
  title: "K-pop comeback calendar: album pre-orders and release dates",
  description: "Upcoming K-pop albums open for pre-order, by the release date the shops give, with every shop's price compared by the album's barcode.",
  alternates: { canonical: "/comebacks" },
  ...(KPOP_IN_GOOGLE ? {} : { robots: { index: false, follow: true } }),
};

const monthName = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
const dayName = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });

export default function Comebacks() {
  const today = (getMeta()?.updatedAt ?? new Date().toISOString()).slice(0, 10);
  const cal = comebackCalendar(getProducts(), today);
  const empty = !cal.months.length && !cal.undated.length;
  return (
    <div className="mx-auto max-w-6xl px-4">
      <PageHead
        eyebrow="K-pop"
        title="K-pop comeback calendar"
        sub="Albums open for pre-order, by the release date the shops give. Every price is a shop's own, matched by the barcode on the album."
      />
      {empty && (
        <p className="card p-6 text-center text-soft">
          No pre-orders listed yet. See every <Link prefetch={false} href="/kpop" className="underline">K-pop album</Link>.
        </p>
      )}
      {cal.months.map((m) => (
        <section key={m.month} className="mb-10">
          <h2 className="mb-4 font-display text-2xl">{monthName(m.month)}</h2>
          {m.days.map((d) => (
            <div key={d.date} className="mb-6">
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-soft">
                {dayName(d.date)}
                {d.date < today ? " · out now" : ""}
              </h3>
              <TileGrid products={d.products} />
            </div>
          ))}
        </section>
      ))}
      {cal.undated.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-1 font-display text-2xl">Pre-order, date not announced</h2>
          <p className="mb-4 text-sm text-soft">The shops take pre-orders but print no release date yet.</p>
          <TileGrid products={cal.undated} />
        </section>
      )}
      <InlineAds page="comebacks" />
    </div>
  );
}
