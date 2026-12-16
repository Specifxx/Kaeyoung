// The quick view's data: one small static JSON per product, written at build
// (force-static, every slug prerendered), so opening a quick view reads a file
// from the CDN, never a function. Rows come from priceRows(), the same rows the
// product page draws: eBay first, Amazon second, then the stores by price.
import { REGIONS } from "@/site";
import { availableVariant } from "@/lib/shop-suggestions";
import { variantsOf, bestIn, getEbay, getProduct, getProducts, regionsOf } from "@/lib/data";
import { priceRows } from "@/components/PriceTable";
import { ebayAffiliateUrl, subId } from "@/lib/affiliate";
import { prebuiltProducts } from "@/lib/index-tiers";
import { shareTexts } from "@/lib/share-texts";

export const dynamic = "force-static";
// Like the product page: the top products at build, any other on its first
// request, then kept until the next release (DECISIONS.md 2026-11-06).
export const dynamicParams = true;
export function generateStaticParams() {
  return prebuiltProducts(getProducts()).map((f) => ({ slug: f.slug }));
}

export function GET(_req: Request, { params }: { params: { slug: string } }) {
  const f = getProduct(params.slug);
  if (!f) return new Response("Not found", { status: 404 });
  const ebay = getEbay()[f.ean] ?? {};
  const sold = new Set(regionsOf(f));
  const rows = Object.fromEntries(REGIONS.map((r) => [r.code, sold.has(r.code) ? priceRows(f, r.code, ebay[r.code], "quickview") : null]));
  // The eBay ad tiles (owner, 2026-12-06: the RiftCompare quick view's boxed listing, labelled Ad): each region's picked eBay
  // listing with its photo, the same pick the eBay row shows. No eBay call; a region without a photo has no tile.
  const tiles = Object.fromEntries(REGIONS.map((r) => {
    const pick = ebay[r.code];
    return [r.code, sold.has(r.code) && pick?.img ? { u: ebayAffiliateUrl(pick.u, subId(r.code, "quickview_tile", f.ean)), p: pick.p, sh: pick.sh ?? 0, t: pick.t, img: pick.img } : null];
  }));
  // The share messages per region (lib/share-texts.ts), written here at build like the rest.
  const variants = variantsOf(f);
  const alternatives = Object.fromEntries(REGIONS.flatMap(({ code }) => {
    const alt = availableVariant(f, variants, item => bestIn(item, code)?.offer.p);
    return alt ? [[code, alt]] : [];
  }));
  return Response.json({ slug: f.slug, alternatives, size: f.size, ean: f.ean, rows, tiles, share: shareTexts(f) });
}
