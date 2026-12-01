import type { Metadata } from "next";
import { SITE } from "@/site";
import { STORES } from "@/content/stores";
import { PageHead } from "@/components/Section";
import { Prose } from "@/components/Prose";

export const metadata: Metadata = {
  title: "About KaeYoung: who runs it and how matching works",
  description: "Who runs KaeYoung, how it compares skincare and beauty prices: barcode matching, real beauty stores only, daily price checks, and how the site is paid for.",
  alternates: { canonical: "/about" },
};

export default function About() {
  return (
    <div className="mx-auto max-w-3xl px-4">
      <PageHead title="About KaeYoung" sub="An independent price guide for skincare and beauty. Stay young, pay less." />
      <Prose>
        <p>
          KaeYoung checks {STORES.length} real beauty stores every day and shows every store&apos;s price for the same product, side by side, in your own currency: the US, UK, Canada, Australia, New Zealand and Europe.
        </p>
        <h2>Who runs KaeYoung</h2>
        <p>
          KaeYoung is run by its two co-founders, Bill and George. We started it because buying popular skincare and K-beauty online meant opening a dozen store tabs to find out who was cheapest for the exact same bottle. We are a small, independent
          team: no brand, store or distributor owns, funds or sponsors us, and none of them can pay to be listed higher.
        </p>
        <p>
          We write the code and the guides with the help of AI tools, and every number on the site comes from the stores&apos; own prices on the day we read them. Nothing here is a paid review, and nothing is medical advice.
        </p>
        <h2>How a product is matched</h2>
        <p>
          Every packaged beauty product carries a 13-digit barcode (EAN) or a 12-digit UPC, from CeraVe and The Ordinary to COSRX and Beauty of Joseon. We match store listings <strong>only</strong> by that barcode, size by size. A listing without one is left out rather than guessed from its title, because the 30 ml and the 100 ml, the old and new packaging, a single sheet and a box of ten all look alike in a title.
        </p>
        <p>Testers, samples, short-dated stock, damaged boxes and store-made bundles are left out too. A product gets a page once at least two stores in one region sell it: comparing one shop is not a comparison.</p>
        <h2>Which stores</h2>
        <p>
          Skincare and K-beauty shops and brands&apos; own stores that sell new, sealed product. No open marketplaces in the store list, because counterfeit skincare is common there. eBay and Amazon appear above the store prices as rows labelled as
          ads, and big international retailers that deliver to your country (YesStyle, Stylevana) sit in their own labelled group as search links, because we can&apos;t read their prices. None of them is ever counted as a store or as &quot;the
          cheapest&quot;.
        </p>
        <h2>Prices and currencies</h2>
        <p>
          Each region shows prices in its own currency, exactly as the store lists them. We never convert currencies. Stores are sorted by the item price. Beside each store we show what delivery cost in that store&apos;s own quote for a small
          order to one city in your region, and from what order total it became free, checked once a week; your address can change it. To compare several products with delivery, use the <a href="/basket">basket</a>.
        </p>
        <h2>Why there is no Korea region</h2>
        <p>
          Shoppers in Korea pay domestic prices at Olive Young and Coupang, which no comparison can read, and the stores we compare sell abroad. Korean-based shops that ship worldwide in US dollars are listed with the US stores.
        </p>
        <h2>How fresh and how accurate</h2>
        <p>
          A program reads every store&apos;s own product feed once a day and the date of the last check is shown at the foot of every page. Between checks a store can change a price, run a sale or sell out, so the price at the store&apos;s
          checkout is always the one that counts. We would rather leave a listing out than show a wrong one: anything we can&apos;t match by barcode is dropped, and when three or more stores sell a product, a price far below or above the others
          is dropped as a likely mistake. When you find an error, email us and we fix it, usually the same day.
        </p>
        <h2>How the site is paid for</h2>
        <p>
          KaeYoung is free and has no ads beside the prices. It is paid for by affiliate links: if you buy after clicking eBay or Amazon (and, once their programs accept us, the big beauty retailers), we may earn a commission at no cost to you.
          Today none of the stores in the comparison pays us anything. Commission never changes the order: stores are always sorted by price. The details are in <a href="/disclosure">how we make money</a>. No sign-up, no accounts, no pop-ups.
        </p>
        <h2>What it costs to run</h2>
        <p>
          Hosting, the daily price checks, data and the tools behind KaeYoung and the other price guides we run cost us about A$790 a month (our own books, the 30 days to 15 November 2026). Commissions from the labelled links are how that
          gets paid; when they fall short, we pay the difference ourselves.
        </p>
        <h2>Spotted a mistake? Want a store added?</h2>
        <p>
          Email <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.
        </p>
      </Prose>
    </div>
  );
}
