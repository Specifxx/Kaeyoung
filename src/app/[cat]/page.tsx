import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CATEGORIES, CAT_BY_KEY, type CatKey } from "@/site";
import { CatHub } from "@/components/CatHub";
import { fitTitle } from "@/lib/seo";
import { KPOP_IN_GOOGLE } from "@/lib/index-tiers";

export const dynamicParams = false;
export const generateStaticParams = () => CATEGORIES.map((c) => ({ cat: c.key }));

export function generateMetadata({ params }: { params: { cat: string } }): Metadata {
  const c = CAT_BY_KEY[params.cat as CatKey];
  if (!c) return {};
  const P = c.plural.replace(/^./, (x) => x.toUpperCase());
  const kpop = c.key === "kpop";
  return {
    title: fitTitle(`${P} prices: compare every store`, `${P} prices compared`, `${P} prices`),
    description: kpop
      ? "Compare K-pop album, repackage and light stick prices across real K-pop shops in the US, Canada, the UK, Australia and Europe. Matched by the barcode on the album, updated daily."
      : `Compare ${c.plural} prices across real beauty stores in the US, UK, Canada, Australia, New Zealand and Europe. Matched by barcode, size by size, updated daily.`,
    alternates: { canonical: `/${c.key}` },
    // Held out of Google during the core update (lib/index-tiers.ts KPOP_IN_GOOGLE).
    ...(kpop && !KPOP_IN_GOOGLE ? { robots: { index: false, follow: true } } : {}),
  };
}

export default function CatPage({ params }: { params: { cat: string } }) {
  if (!CAT_BY_KEY[params.cat as CatKey]) notFound();
  return <CatHub cat={params.cat as CatKey} page={1} />;
}
