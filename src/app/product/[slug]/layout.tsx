import { notFound, permanentRedirect } from "next/navigation";
import { culledTarget } from "@/lib/culled";
import { getProduct } from "@/lib/data";

// Product pages outside the prebuilt top 500 render on their first visit (DECISIONS.md 2026-11-06). The page streams
// behind loading.tsx, so a notFound() or a redirect inside it answers 200; this layout sits outside that boundary, so a
// slug the release does not know gets its real status before anything is sent: a culled product (lib/focus.ts) a 308 to
// its category, anything else a 404. The redirect MUST be here too: with only the 404 here, every culled URL answered
// 404 and the page's own redirect never ran (review, 2026-12-09; tests/focus.test.ts).
export default function ProductLayout({ children, params }: { children: React.ReactNode; params: { slug: string } }) {
  if (!getProduct(params.slug)) {
    const to = culledTarget(params.slug);
    if (to) permanentRedirect(to);
    notFound();
  }
  return children;
}
