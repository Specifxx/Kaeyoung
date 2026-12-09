// Keeps data/public/retired-hubs.json (lib/retired-hubs.ts): the brand, ingredient, skin-concern and category /page/<n> URLs
// that were published once and are not pages now, so each still redirects to its index instead of a 404.
//   tsx scripts/hub-pages.ts before   (import.yml, before the store import) writes `live` from the data as released, only when
//                                     the file does not exist yet: the first run then knows what the import is about to retire
//   tsx scripts/hub-pages.ts after    (after the import) retires what was live and is not now
// Reads the same loaders the pages use, so it can never disagree with the build about what is a page. Ported from ScentCompare.
import fs from "node:fs";
import path from "node:path";
import { CATEGORIES } from "@/site";
import { getBrands, needHubs, productsOfCat } from "@/lib/data";
import { HUB_PER_PAGE } from "@/lib/sitemap";
import { retireHubs, type HubSet, type RetiredHubsFile } from "@/lib/retired-hubs";
import SEED from "@/content/hub-pages-seed.json";

const FILE = path.resolve(process.cwd(), process.env.KY_DATA_DIR || "data/public", "retired-hubs.json");
const mode = process.argv[2];

export function liveHubs(): HubSet {
  return {
    brands: getBrands().map((b) => b.slug),
    ingredients: needHubs("ingredient").map((h) => h.need.slug),
    concerns: needHubs("concern").map((h) => h.need.slug),
    // The same count as CatHub's pageCount (catProducts is productsOfCat, re-sorted).
    catPages: Object.fromEntries(CATEGORIES.map((c) => [c.key, Math.max(1, Math.ceil(productsOfCat(c.key).length / HUB_PER_PAGE))])),
  };
}

if (mode === "print") {
  console.log(JSON.stringify(liveHubs()));
} else {
  let prev: RetiredHubsFile | null = null;
  try {
    prev = JSON.parse(fs.readFileSync(FILE, "utf8")) as RetiredHubsFile;
  } catch {
    prev = null;
  }
  const exists = !!prev;
  // The first run: every hub URL the daily releases published from 31 Oct to 8 Dec 2026 (measured from each release's
  // data/public with these same loaders; src/content/hub-pages-seed.json), so the ones already gone get their redirect too.
  prev ??= { live: SEED as HubSet, retired: { brands: [], ingredients: [], concerns: [], catPages: {} } };
  if (mode === "before" && exists) {
    console.log("hub pages: retired-hubs.json exists; nothing to do before the import.");
  } else if (mode === "before" || mode === "after") {
    const next = retireHubs(prev, liveHubs());
    fs.writeFileSync(FILE, JSON.stringify(next) + "\n");
    const r = next.retired;
    console.log(`hub pages (${mode}): live ${next.live.brands.length} brands, ${next.live.ingredients.length} ingredients, ${next.live.concerns.length} concerns; retired ${r.brands.length} brands, ${r.ingredients.length} ingredients, ${r.concerns.length} concerns`);
  } else {
    console.error("usage: tsx scripts/hub-pages.ts before|after|print");
    process.exit(1);
  }
}
