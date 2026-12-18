// Every blog post shows REAL product photos (owner, 2026-12-18: "make sure all the guides we output have an image thumbnail of an
// actual product or card or item ... a requirement for any guide or blog we write in the future"). A post's photos are the stores'
// own photos (hotlinked, from today's products) of: the products its sections' picks select, then the brands its title names,
// then the most-stocked products of its category (`art`). They are its card on /blog, its header picture and its link preview;
// the old drawn thumbnails and category drawings are never a post's picture. tests/blog-photos.test.ts.
import type { Post } from "@/content/blog";
import { getProducts, popular } from "./data";
import type { Product } from "./types";

export type PostPhoto = { src: string; alt: string };

export function postPhotos(p: Post, n = 3): PostPhoto[] {
  const all = getProducts().filter((f) => !!f.img);
  const out: Product[] = [];
  const seen = new Set<string>();
  const add = (list: Product[]) => {
    for (const f of list) {
      if (out.length >= n) return;
      const key = f.brand + "|" + f.name.split("(")[0].trim().toLowerCase();
      if (seen.has(f.img!) || seen.has(key)) continue;
      seen.add(f.img!);
      seen.add(key);
      out.push(f);
    }
  };
  for (const s of p.sections ?? []) {
    if (!s.picks) continue;
    let re: RegExp;
    try {
      re = new RegExp(s.picks.match, "i");
    } catch {
      continue;
    }
    const cat = s.picks.cat;
    add(popular(10, all.filter((f) => re.test(f.name) && (!cat || f.cat === cat))));
  }
  const title = p.title.toLowerCase();
  const brands = [...new Set(all.map((f) => f.brand).filter((b) => b && b.length >= 3 && new RegExp(`\\b${b.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(title)))];
  for (const b of brands) add(popular(5, all.filter((f) => f.brand === b)));
  add(popular(20, all.filter((f) => f.cat === p.art)));
  add(popular(20, all));
  return out.map((f) => ({ src: f.img!, alt: `${f.brand ? `${f.brand} ` : ""}${f.name.startsWith(f.brand) ? f.name.slice(f.brand.length).trim() : f.name}: product photo` }));
}
