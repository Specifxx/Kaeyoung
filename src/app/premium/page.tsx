import type { Metadata } from "next";
import { SITE } from "@/site";
import { Prose } from "@/components/Prose";
import { PremiumPanel } from "@/components/premium/PremiumPanel";
import { PREMIUM_PRICE_LINE } from "@/lib/premium-member";

// KaeYoung Premium (owner, 2026-11-19: "a premium feature … like with the deals and everything"). Static; the browser asks the
// shared account service. Comparing prices, the cheapest price and the deals page stay free for everyone.
const DESCRIPTION = `KaeYoung Premium: up to 200 price-drop and back-in-stock alerts on a watch list that follows you. ${PREMIUM_PRICE_LINE}. Comparing prices stays free.`;
export const metadata: Metadata = {
  title: "Premium: 200 price alerts",
  description: DESCRIPTION,
  alternates: { canonical: "/premium" },
};

const SUB = "Comparing K-beauty prices stays free, and so do price alerts, back-in-stock emails and today's deals. Premium is for people who watch a lot of products and want alerts that follow them.";

export default function PremiumPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 pb-12">
      {/* THE PLAN IS ON THE FIRST SCREEN (owner, 2026-12-11: "the actual prices and plan and note that premium is increasing is
          at the very top so people can see it without scrolling … it should look like how riftcompare does it"): the plan card
          (the price-rise note, Monthly / Yearly / One-off pass, the price and the button) sits beside the title on a desktop and
          straight under a one-line title on a phone, where the sentence follows the card. */}
      <div className="mt-4 grid items-start gap-6 sm:mt-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-10">
        <header className="wash relative overflow-hidden rounded-3xl border border-line px-5 py-4 sm:px-8 sm:py-9">
          <p className="eyebrow mb-2 hidden text-accent-deep sm:block">Premium</p>
          <h1 className="h-display text-[1.6rem] leading-[1.12] sm:text-4xl">{`${SITE.name} Premium`}</h1>
          <p className="mt-3 hidden max-w-[62ch] text-[15px] leading-relaxed text-soft sm:block">{SUB}</p>
        </header>
        <PremiumPanel />
      </div>
      <p className="mt-6 text-[15px] leading-relaxed text-soft sm:hidden">{SUB}</p>
      <div className="mt-8">
      <Prose>
        <h2>What you get</h2>
        <ul>
          <li><strong>Up to 200 alerts</strong> instead of 25: price drops at the price you pick, and an email when a sold-out product is back at any store in your region.</li>
          <li><strong>A watch list</strong> at <a href="/watches">My watch list</a>: every alert you have set, with today&rsquo;s lowest in-stock price, on every device you sign in on.</li>
        </ul>
        <h2>How it works</h2>
        <p>
          Sign in on {SITE.name} with Google, Discord or an emailed link (no password), pick monthly or yearly, and subscribe through Stripe&rsquo;s secure checkout.
          You can cancel any time from <strong>Manage billing</strong> on this page. If it lapses, the extras stop; your free alerts keep working.
        </p>
        <h2>What it does not do</h2>
        <p>
          It does not change which stores are shown or in what order, hide any price, remove any ads, or promise stock: alerts use the same daily store check as the site, so a product that sells out within hours can be gone by the time you click.
          Prices are the lowest in-stock store price, before delivery.
        </p>
        <p>Questions? <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.</p>
      </Prose>
      </div>
    </div>
  );
}
