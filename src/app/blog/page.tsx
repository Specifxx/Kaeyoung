import type { Metadata } from "next";
import Link from "next/link";
import { LIVE_POSTS } from "@/content/blog";
import { postPhotos } from "@/lib/blog-photos";
import { PageHead } from "@/components/Section";
import { niceDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "K-beauty price blog",
  description: "Korean skincare prices, read closely: brand stores against K-beauty shops, routines priced, sunscreen, and the biggest price gaps, from today's store prices.",
  alternates: { canonical: "/blog" },
};

export default function Blog() {
  return (
    <div className="mx-auto max-w-6xl px-4">
      <PageHead
        eyebrow="Blog"
        title="The K-beauty price blog"
        sub="Questions the prices answer: are brands' own stores cheaper, what a routine really costs, where sunscreen is cheapest. Every number comes from today's store prices."
      />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {LIVE_POSTS.map((p) => (
          <li key={p.slug}>
            <Link prefetch={false} href={`/blog/${p.slug}`} className="card tile-hover group flex h-full flex-col overflow-hidden">
              {/* Real product photos (owner, 2026-12-18; lib/blog-photos.ts), never a drawing. */}
              <div className="flex aspect-[1200/630] w-full items-center justify-center gap-2 bg-white p-3">
                {postPhotos(p).map((ph) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={ph.src} src={ph.src} alt={ph.alt} loading="lazy" decoding="async" className="h-full min-w-0 flex-1 object-contain" />
                ))}
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="eyebrow">{niceDate(p.date)}</p>
                <h2 className="h-display mt-1.5 text-xl leading-snug group-hover:text-accent-deep">{p.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-soft">{p.description}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
