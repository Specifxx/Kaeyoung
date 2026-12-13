// What a store title is. The barcode decides WHICH product a listing is; the
// title only decides whether it belongs on the site at all (new, a single
// product the brand makes, not a store bundle, tester or short-dated stock)
// and gives a readable name, a category and a size. Every rule changed here
// gets a real store title in tests/title.test.ts.
import { CATEGORIES, type CatKey } from "@/site";

export type Refusal = "not-beauty" | "tester" | "pre-owned" | "damaged" | "short-dated" | "bundle" | "mystery" | "fan-extra" | "not-kpop";

const NOT_BEAUTY = /\b(gift\s*card|e-?gift|gift\s*voucher|shipping|insurance|protection\s*plan|route\s*package|tote\s*bag|donation|tip\b|membership)\b/i;
const TESTER = /\b(tester|testers|sample|samples|trial\s*size\s*sample|sachet|pouch\s*sample)\b/i;
const PRE_OWNED = /\b(pre[-\s]?owned|second\s*-?\s*hand|used|opened|open\s*box)\b/i;
const DAMAGED = /\b(damaged?|dented|box\s*damage|imperfect|defect(ive)?|as[\s-]is|no\s*box|without\s*box|ugly\s*(box|packag))/i;
const SHORT_DATED = /\b(short[\s-]*(dated|date|expiry|exp)|near[\s-]*expiry|expir(y|ing|es|ed)|best\s*before|bbd|outlet\s*sale)\b|\bexp\.?\s*[:\d]/i;
// Store-made sets: the brand's own kits have their own barcode and stay; a
// shop's "Cleanser + Toner duo" carries one product's barcode and does not.
const BUNDLE = /\b(bundle|combo|duo\s*set|trio\s*set|set\s*of\s*\d|\d+\s*-?\s*(?:piece|pc)s?\s*set|buy\s*\d+\s*get|bogo|gift\s*with\s*purchase|gwp|free\s*gift)\b|\b[2-9]\s*x\s+\D|\sx\s?[2-9]\b|\(\s*x?\s*[2-9]\s*x?\s*\)/i;
const MYSTERY = /\b(mystery|lucky\s*(bag|box)|blind\s*box|random|surprise\s*box|beauty\s*box)\b/i;

export interface TitleInfo {
  cat: CatKey;
  size: string | null;
}

// K-pop albums (owner, 2026-12-13: the pivot). A K-pop shop's listing is K-pop when its title or its product type and tags
// say album, CD, photobook, light stick, season's greetings or official merch; anything else such a shop sells (K-fashion,
// stationery, its own K-beauty shelf) is left out. The barcode still decides which product it is. Refused: anything signed
// (one copy, not the barcode's product), a store's own set of several albums or every version (one version's barcode on
// a bundle), and a pre-order benefit sold on its own. "Random ver." is the label's own product (one barcode), and so is a
// "Photocard Set" or "Lucky Draw" item, so `random` and `set` alone refuse nothing here. Real titles: tests/title.test.ts.
const KPOP_KIND = /\b(albums?|cds?|music|lp|vinyl|cassette|photo\s*books?|light\s*sticks?|lightsticks?|season'?s\s*greetings|merch\w*|md|goods|photo\s*cards?|photocards?|calendar|dvd|blu-?ray|k-?pop)\b/i;
const KPOP_TITLE = /(?<=\d)album\b|\b((?:mini|full|single|special|studio|debut|repackage|japan(?:ese)?)\s*album|album|ep|repackage|photo\s*book|digipa[ck]k|pocaalbum|poca|platform\s*(?:ver|album)|weverse\s*albums?|kit\s*ver|smart\s*album|light\s*stick|lightstick|season'?s\s*greetings|official\s*(?:md|merch\w*|goods)|lp|vinyl|cassette)\b/i;
const BEAUTY_WORDS = /\b(serum|cream|toner|cleans\w*|sunscreen|spf|ampoule|essence|lotion|sheet\s*mask|cushion|lipstick|lip\s*tint|shampoo)\b/i;
const SIGNED = /\b(signed|autograph(?:ed)?|fansign|hand[-\s]?signed)\b/i;
const ALBUM_SET = /\(\s*\d+\s*sets?\s*\)|\b\d+\s*sets?\s*package\b|\b(?:full|all|complete|whole)\s*(?:ver(?:sion)?s?\.?\s*)?set\b|\bset\s*of\s*(?:all|\d+\s*(?:ver|albums?|cds?))|\b\d+\s*(?:ver(?:sion)?s?\.?|albums?|cds?)\s*set\b/i;
const FAN_EXTRA = /^(?:\s*[[(][^\])]*[\])]\s*)*(?:pob\b|pre[-\s]?order\s*(?:benefit|gift)|benefit\b)/i;
const KPOP_MYSTERY = /\b(mystery|lucky\s*(bag|box)|blind\s*box|surprise\s*box)\b/i;
const KPOP_BUNDLE = /\b(bundle|combo|buy\s*\d+\s*get|bogo)\b|\b[2-9]\s*x\s+(?:albums?|cds?)\b|\(\s*x\s*[2-9]\s*\)/i;

/** Is a K-pop shop's listing K-pop (an album, a light stick, official merch), from its title and its type and tags? */
export function isKpopListing(title: string, kind = ""): boolean {
  if (BEAUTY_WORDS.test(title)) return false;
  return KPOP_TITLE.test(title) || KPOP_KIND.test(kind);
}

/** Read a K-pop shop's listing: refusals, or the K-pop albums category (no size). */
export function readAlbumTitle(title: string, kind = ""): TitleInfo | { refused: Refusal } {
  if (NOT_BEAUTY.test(title)) return { refused: "not-beauty" };
  if (!isKpopListing(title, kind)) return { refused: "not-kpop" };
  if (PRE_OWNED.test(title)) return { refused: "pre-owned" };
  if (DAMAGED.test(title)) return { refused: "damaged" };
  if (SIGNED.test(title) || FAN_EXTRA.test(title)) return { refused: "fan-extra" };
  if (KPOP_MYSTERY.test(title)) return { refused: "mystery" };
  if (KPOP_BUNDLE.test(title) || ALBUM_SET.test(title)) return { refused: "bundle" };
  return { cat: "kpop", size: null };
}

// What a K-pop shop writes around an album's name: stock and pre-order flags ("[PRE-ORDER/EVENT]", "(PRE-ORDER
// 2026-12-15)"), a shop exclusive, the Korean name before an English one ("문별 (마마무) | Moon Byul ..."), the gift
// ("+ POB", "+ APPLEMUSIC Lucky Draw Photocard", "(🎁POB Included ...)"), "(2 VERSIONS)", "*ETA LATE DECEMBER*", "K-pop
// Official Sealed". The album's own name in brackets ("[BDAY RECORD : 1222]") stays: unlike a beauty title, it IS the name.
const ALBUM_NOISE: RegExp[] = [
  /^(?:\s*[[(](?:pre-?\s*order|in\s*stock|restock|event|sale|hot|new|us\s*exclusive|hello82(?:\s*exclusive)?|withmuu|signed|official|ships?[^\])]*)[^\])]*[\])]\s*)+/gi,
  /^[^a-z0-9[(]*[\u3131-\uD79D][^|]*\|\s*/i,
  /^\s*dreamus\s+/i,
  /\s*\+\s*(?:[a-z0-9]+\s+){0,4}(?:pob|benefit|gift|bonus|photo\s*cards?|photocards?|lucky\s*draw[^+]*)(?:\s*\([^)]*\))?\s*$/gi,
  /\s*\([^)]*(?:🎁|pob|benefit|event)[^)]*\)?\s*$/gi,
  /\s*\(\s*\d+\s*versions?\s*\)/gi,
  /\s*\*[^*]*\*\s*$/g,
  /\s*k-?pop\s*(?:official\s*)?sealed\b.*$/gi,
  /[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu,
];

/** A clean display name from a K-pop shop's title. */
export function albumName(title: string): string {
  let t = title;
  for (const re of ALBUM_NOISE) t = t.replace(re, " ");
  return t
    .replace(/\[\s+/g, "[")
    .replace(/\s+\]/g, "]")
    .replace(/\(\s*\)|\[\s*\]/g, " ")
    .replace(/\s+([,:;)\]])/g, "$1")
    .replace(/^[\s\-–:|,*.]+|[\s\-–:|,*+]+$/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

// The words that end an artist's name at the start of an album title ("xikers 3rd Japan Single Album", "SEVENTEEN 2027
// SEASON'S GREETINGS", "BTS MERRY GO ROUND ..." has none, so it needs the " - " or the vendor).
const AFTER_ARTIST = /\s+(?:\d+(?:st|nd|rd|th)\b|20\d\d\b|(?:special|japan(?:ese)?|debut|mini|single|full|repackage|official|season'?s|album|photobook|[[('‘"“]))/i;

/** The artist an album title starts with: the part before " - " ("ATEEZ - GOLDEN HOUR"), else before the album's
 *  ordinal or kind ("Moon Byul Special Single Album"). Null when the title gives none. */
export function albumArtist(title: string): string | null {
  const t = albumName(title).replace(/^\s*[[(][^\])]*[\])]\s*(?=\S)/, "");
  // The artist ends at whichever comes first: " - " or the album's ordinal or kind.
  const ends = [t.match(/\s+[-–—]\s*/)?.index, t.match(AFTER_ARTIST)?.index].filter((i): i is number => i !== undefined && i > 0);
  if (!ends.length) return null;
  const a = t
    .slice(0, Math.min(...ends))
    .replace(/\s+(?:album|official\s*merch\w*)$/i, "")
    .replace(/\s*\([^)]*\)\s*$/, "")
    .trim();
  if (!a || a.length > 40 || /^(various\s*artists?|v\.?\s*a\.?|ost|o\.s\.t\.?)$/i.test(a) || KPOP_TITLE.test(a)) return null;
  return a;
}

/** Read a store title. Returns a refusal reason or the category and size. `album`: the listing is a K-pop shop's
 *  (Store.kpop), read by the album rules. */
export function readTitle(title: string, kind = "", album = false): TitleInfo | { refused: Refusal } {
  if (album) return readAlbumTitle(title, kind);
  if (NOT_BEAUTY.test(title)) return { refused: "not-beauty" };
  if (TESTER.test(title)) return { refused: "tester" };
  if (PRE_OWNED.test(title)) return { refused: "pre-owned" };
  if (DAMAGED.test(title)) return { refused: "damaged" };
  if (SHORT_DATED.test(title)) return { refused: "short-dated" };
  if (MYSTERY.test(title)) return { refused: "mystery" };
  if (BUNDLE.test(title)) return { refused: "bundle" };
  return { cat: categoryOf(title, kind), size: sizeOf(title) };
}

// Checked in order: the first that matches wins. Specific beats general
// ("hand cream" and "body wash" are body, "cleansing balm" is a cleanser,
// "eye cream" is eye care, "sun cushion" is makeup, "sleeping mask" is a mask).
const CAT_RULES: [CatKey, RegExp][] = [
  ["body-hair", /\b(shampoo|conditioner|hair|scalp|body|hand\s*(cream|lotion|wash|balm)|foot|feet|deodorant|toothpaste|shower)\b/i],
  ["cleansers", /\b(cleans(?:er|ing)|face\s*wash|facial\s*wash|foam(?:ing)?\s*wash|cleansing|micellar|make-?up\s*remover|remover|peeling\s*gel|exfoliat\w*\s*gel|scrub|wash|enzyme\s*powder|powder\s*wash|clean\s*balm|cleansing\s*balm|melting\s*balm)\b|\bfoam\b/i],
  ["lip-care", /\blip\s*(balm|mask|sleeping|oil|care|treatment|scrub|serum|essence|butter|glowy\s*balm)\b/i],
  ["eye-care", /\b(eye\s*(cream|serum|essence|patch(?:es)?|gel|mask|balm|stick|contour)|under\s*eye|eye\s*care)\b/i],
  ["makeup", /\b(cushion|foundation|bb\s*cream|cc\s*cream|concealer|lip\s*(tint|stick|gloss|lacquer|liner)|lipstick|tint|mascara|eye\s*liner|eyeliner|eye\s*shadow|eyeshadow|palette|brow|blush|blusher|highlighter|contour|setting\s*(powder|spray)|primer|make-?up\s*base|pact|compact|powder|velvet|matte\s*lip)\b/i],
  ["sunscreen", /\b(sun\s*(screen|cream|block|stick|serum|essence|gel|milk|fluid|lotion|spray|cushion|care|protect\w*)|sunscreen|sunblock|uv\s*(protect\w*|shield|defen[cs]e|cream|essence)|spf\s*\d+)\b/i],
  ["masks", /\b(sheet\s*masks?|mask\s*sheets?|masks?|mask\s*pack|sleeping\s*(pack|mask)|wash[-\s]?off\s*(pack|mask)|clay|peel[-\s]?off|modeling\s*pack|hydrogel|nose\s*strip)\b/i],
  ["toners", /\b(toner|tonic|skin\s*softener|softener|toner\s*pads?|pads?|mist|essence\s*water|facial\s*water|refresher)\b/i],
  ["serums", /\b(serum|essence|ampoule|ampule|booster|concentrate|treatment|spot\s*care|first\s*care|activator|elixir|oil|drops?)\b/i],
  ["moisturisers", /\b(cream|creme|lotion|emulsion|moisturi[sz]\w*|gel|balm|hydrator|fluid|milk|soothing\s*gel)\b/i],
];

/** The category a title (or, failing that, the store's product type and tags) says. */
export function categoryOf(title: string, kind = ""): CatKey {
  for (const [cat, re] of CAT_RULES) if (re.test(title)) return cat;
  for (const [cat, re] of CAT_RULES) if (re.test(kind)) return cat;
  return "other";
}

const SIZE = /(\d+(?:[.,]\d+)?)\s?(ml|g|gr|fl\.?\s?oz|oz|ea|sheets?|pcs|pads?|patches)\b/gi;

function sizeLabel(m: RegExpMatchArray): string | null {
  const n = m[1].replace(",", ".");
  const u = m[2].toLowerCase().replace(/\s/g, "").replace("gr", "g").replace("fl.oz", "fl oz").replace("floz", "fl oz");
  if (Number(n) <= 0) return null;
  if (u === "ml" || u === "g" || u === "oz" || u === "fl oz") return `${n}${u === "fl oz" ? " fl oz" : u === "oz" ? " oz" : u}`;
  if (u === "ea" || u === "pcs") return `${n} pcs`;
  return `${n} ${u.replace(/s?$/, "s")}`;
}

/** The pack size a title states ("150ml", "30g", "10 sheets"): the one in the
 *  variant's own trailing brackets when there is one ("Toner 150ml/300ml
 *  (300ml)" is the 300 ml), else the first. */
export function sizeOf(title: string): string | null {
  const tail = title.match(/\(([^()]*)\)\s*$/);
  if (tail) for (const m of tail[1].matchAll(SIZE)) { const s = sizeLabel(m); if (s) return s; }
  for (const m of title.matchAll(SIZE)) { const s = sizeLabel(m); if (s) return s; }
  return null;
}

/** A size as a number in one of two dimensions, for comparing listings:
 *  amount (ml, g and oz are treated as one, 1 ml ≈ 1 g) or count (sheets, pads, pcs). */
export interface Amount {
  dim: "amount" | "count";
  n: number;
}

export function amountOf(size: string | null): Amount | null {
  if (!size) return null;
  const m = size.match(/^([\d.]+)\s?(.*)$/);
  if (!m) return null;
  const n = Number(m[1]);
  if (!(n > 0)) return null;
  const u = m[2];
  if (u === "ml" || u === "g") return { dim: "amount", n };
  if (u === "oz" || u === "fl oz") return { dim: "amount", n: n * 29.57 };
  return { dim: "count", n };
}

/** Two sizes that cannot be the same pack (a 50 ml against a 100 ml, a single
 *  sheet against a box of ten). Within 10% is the same pack written two ways
 *  ("5.24 oz" and "155ml"); different dimensions are not compared. */
export function sizesConflict(a: Amount | null, b: Amount | null): boolean {
  if (!a || !b || a.dim !== b.dim) return false;
  return Math.abs(a.n - b.n) / Math.max(a.n, b.n) > 0.1;
}

/**
 * The sizes a listing can be trusted to be, at most one per dimension ("25ml
 * (10 sheets)" is both an amount and a count). The variant's own trailing
 * brackets decide a dimension they name; otherwise a title naming two
 * different packs ("Toner 150ml / 300ml") says nothing about which this is.
 */
export function listingAmounts(title: string): Amount[] {
  const read = (t: string) => [...t.matchAll(SIZE)].map((m) => amountOf(sizeLabel(m))).filter((a): a is Amount => !!a);
  const tail = title.match(/\(([^()]*)\)\s*$/);
  const fromTail = tail ? read(tail[1]) : [];
  const all = read(title);
  const out: Amount[] = [];
  for (const dim of ["amount", "count"] as const) {
    const t = fromTail.find((a) => a.dim === dim);
    if (t) {
      out.push(t);
      continue;
    }
    const xs = all.filter((a) => a.dim === dim);
    if (xs.length && !xs.some((a) => sizesConflict(a, xs[0]))) out.push(xs[0]);
  }
  return out;
}

// Store noise stripped before a title becomes a product name.
const NOISE = [
  /\[[^\]]*\]/g,
  /【[^】]*】/g,
  /\((?:new|renewal|renewed|restock|in\s*stock|sale|hot|best\s*seller|bestseller|us\s*version|korean\s*version|ship[^)]*|new\s*packaging|old\s*packaging|upgrade[d]?|limited[^)]*)\)/gi,
  /\b(?:new\s*arrival|best\s*seller|bestseller|hot\s*item|on\s*sale|sale|restock(?:ed)?|in\s*stock|authentic|official|100%\s*genuine|genuine)\b\s*[:\-–!]?/gi,
  /\s[-–|]\s*(?:k-?beauty|korean\s*(?:skin\s*care|skincare|beauty|cosmetics?))\s*$/i,
  // Shop flags written as a starred word: "NEW*", "CLEARANCE*", "HOT*" ("mini*" is kept, as "Mini").
  /\b(?:new|clearance|sale|hot|best|restock|limited|special|deal|outlet)\*/gi,
  // Promotions written into the title: "$1 Deal", "*renew*".
  /\$\d+(?:\.\d+)?\s*deal\b|\*\s*[a-z][a-z ]{1,15}\s*\*/gi,
  // How many shades the listing has, not which one this is: "(11 Colors)", "5 Colors", "(40 shades)".
  /\(\s*\d+\s*(?:colou?rs?|shades?|types?|options?|scents?)\s*\)|\b\d+\s*(?:colou?rs|shades|types|options|scents)\b/gi,
  // A single unit says nothing: "1 pcs", "(1 pc)", "1ea".
  /\(\s*1\s*(?:pcs?|ea)\s*\)|\b1\s*(?:pcs?|ea)\b/gi,
  /\s{2,}/g,
];

/** A clean display name from a store title. */
export function cleanName(title: string): string {
  let t = title;
  for (const re of NOISE) t = t.replace(re, " ");
  t = t
    .replace(/\bmini\*\s*/gi, "Mini ")
    .replace(/\(\s*\)/g, " ")
    .replace(/\s+([,:;)])/g, "$1")
    .replace(/([(])\s+/g, "$1")
    .replace(/^[\s\-–:|,*.]+|[\s\-–:|,*]+$/g, "")
    .replace(/(\b(?:ml|g|oz|sheets?|pads?|pcs))\.$/i, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
  // Shouting stores: "COSRX ADVANCED SNAIL 96 MUCIN" → title case.
  if (t.length > 12 && t === t.toUpperCase() && /[A-Z]{4}/.test(t)) {
    t = t.toLowerCase().replace(/\b([a-z])/g, (c) => c.toUpperCase());
  }
  return t;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * One name shape for every store: the brand first, then the product, with the
 * store's own brand prefix removed ("COSRX - Advanced Snail 96 Mucin Power
 * Essence" and "Advanced Snail 96 Mucin Power Essence by COSRX" both become
 * "COSRX Advanced Snail 96 Mucin Power Essence").
 */
export function tidyName(title: string, brand: string, album = false): string {
  let t = album ? albumName(title) : cleanName(title);
  if (brand) {
    const b = brand.replace(/[^a-z0-9]+/gi, "[^a-z0-9]*");
    t = t.replace(new RegExp(`^\\s*${b}\\s*[-–:|]?\\s*`, "i"), "").replace(new RegExp(`\\s*(?:[-–|]|\\bby)\\s*${b}\\s*$`, "i"), "");
    t = t.replace(new RegExp(`^\\[?${esc(brand)}\\]?\\s*`, "i"), "");
  }
  t = t.replace(/^[\s\-–:|,]+|[\s\-–:|,]+$/g, "").trim();
  return brand ? `${brand} ${t}`.trim() : t;
}

/** Pick the product's display name from every store's tidied title: the most
 *  common one wins, then the one nearest a readable length. */
export function pickName(names: string[]): string {
  const ok = names.filter((n) => n.length >= 6);
  if (!ok.length) return names[0] ?? "";
  const count = new Map<string, number>();
  for (const n of ok) count.set(n.toLowerCase(), (count.get(n.toLowerCase()) ?? 0) + 1);
  const score = (n: string) => (count.get(n.toLowerCase()) ?? 0) * 1000 - Math.abs(n.length - 55) - (n === n.toUpperCase() ? 200 : 0);
  return ok.slice().sort((a, b) => score(b) - score(a) || a.localeCompare(b))[0];
}

export const CATEGORY_KEYS = CATEGORIES.map((c) => c.key);
