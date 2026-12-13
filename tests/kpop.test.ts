// K-pop albums (owner, 2026-12-13: KaeYoung pivots to K-pop albums). Every title here is a real K-pop shop title from the
// 2026-12-13 probe (the title sample is summarised in DECISIONS.md 2026-12-13).
import { test } from "node:test";
import assert from "node:assert/strict";
import { albumArtist, albumName, isKpopListing, readTitle, tidyName } from "@/lib/title";
import { albumBrand } from "@/lib/brand";
import { STORES } from "@/content/stores";
import { CATEGORIES, STEP_MENU_ORDER } from "@/site";
import { KPOP_IN_GOOGLE, isIndexable, kpopHeld } from "@/lib/index-tiers";
import type { Product } from "@/lib/types";

const album = (t: string, kind = "") => {
  const r = readTitle(t, kind, true);
  return "refused" in r ? r.refused : r.cat;
};

test("albums, light sticks, season's greetings and official merch are K-pop", () => {
  for (const [t, kind] of [
    ["[Pre-Order] xikers 3rd Japan Single Album - JOY! (Regular Edition B)", "Album"],
    ["ATEEZ - GOLDEN HOUR : Part.4 DIGIPACK", "Album"],
    ["(PRE-ORDER) FLARE U - OFFICIAL LIGHT STICK", ""],
    ["Exo - Exist 7th Full Album Smini Ver. [Random]", ""],
    ["(DIGIPACK) EXO EXIST The 7th Album (RANDOM Ver) K-POP SEALED", "Bookshelf Albums"],
    ["[PRE-ORDER] oftheblue - 1st EP out of the blue [POCAALBUM Ver.] + POB", "Album"],
    ["PLAVE - 2027 Season's Greetings : The Fairy's Sewing House", "Misc Merch"],
    ["BTS MERRY GO ROUND ORNAMENT SET", "Goods"],
    ["NMIXX - N=MIXX JAPAN SHOWCASE OFFICIAL GOODS / PHOTO CARD SET (Set of 7)", "Misc Merch"],
    ["[PRE-ORDER] AND2BLE - Random Trading Photocard ['W!nter inside' In Seoul FAN-CON Official MD]", "Official Merchandise"],
    ["ATEEZ -Zero : Fever Epilogue [Diary ver.] 1Album+Pre Order Limited Folded Poster", "Stickers"],
  ])
    assert.equal(album(t, kind), "kpop", t);
});

test("what a K-pop shop sells besides K-pop is left out", () => {
  for (const [t, kind] of [
    ["[BTS JUNG KOOK PICK] F8KE CHEMICAL CLUB KHAKI KNIT SHIRT", "K-FASHION_TOP_T-SHIRT"],
    ["Sticker Emoji Weather", "STICKER"],
    ["Dr.Althea 147 Barrier Cream", "KBeauty"],
    ["COSRX Advanced Snail Mucin Sheet Mask", ""],
  ])
    assert.equal(album(t, kind), "not-kpop", t);
  assert.equal(isKpopListing("Dr.Althea 345 Relief Cream Mist [100ml]", "KBeauty Album"), false, "beauty words win over a stray tag");
});

test("signed copies, store sets of several albums and loose benefits are refused; random and set alone are not", () => {
  assert.equal(album("[SIGNED] ENHYPEN - THE SIN : PARALLEL WORLD", "Album"), "fan-extra");
  assert.equal(album("POB Photocard - Stray Kids SUIATSU", "Photo Card"), "fan-extra");
  assert.equal(album("[PRE-ORDER/EVENT] oftheblue - out of the blue / 1st EP ALBUM (blue Ver. / out Ver.) (2 Set)", "Album"), "bundle");
  assert.equal(album("Nayeon Single Album - NA-sty (Cassette Tape Ver.) (2 Set Package)", "Album"), "bundle");
  assert.equal(album("SEVENTEEN - SPILL THE FEELS Full Set", "Album"), "bundle");
  assert.equal(album("Ateez - The World EP.Fin Will 2nd Full Album Standard Ver. (Random)", ""), "kpop");
  assert.equal(album("SEVENTEEN [ SNOW WITH MINITEEN ] Acrylic Stand Set", "Goods"), "kpop");
  assert.equal(album("Mofusand Hippers Blind Box (1/12)", "Goods"), "mystery");
  assert.equal(album("ATEEZ - GOLDEN HOUR : Part.4 (Opened)", "Album"), "pre-owned");
});

test("a beauty store's title is still read by the beauty rules", () => {
  const r = readTitle("COSRX Advanced Snail 96 Mucin Power Essence 100ml");
  assert.ok(!("refused" in r) && r.cat === "serums");
  assert.deepEqual(readTitle("Random ver. album"), { refused: "mystery" }, "random stays a mystery outside K-pop shops");
});

test("an album keeps its own bracketed name and loses the shop's flags", () => {
  assert.equal(albumName("문별 (마마무) |  Moon Byul SPECIAL SINGLE ALBUM [ BDAY RECORD : 1222 ]"), "Moon Byul SPECIAL SINGLE ALBUM [BDAY RECORD: 1222]");
  assert.equal(albumName("[PRE-ORDER/EVENT] EUNHA SINB UMJI - 2027 SEASON'S GREETINGS [結]"), "EUNHA SINB UMJI - 2027 SEASON'S GREETINGS [結]");
  assert.equal(albumName("(PRE-ORDER 2027-01-27) ROSÉ (ROSE BLACKPINK) - [rosie two years poster edition](🎁POB Included - Pre-order only"), "ROSÉ (ROSE BLACKPINK) - [rosie two years poster edition]");
  assert.equal(albumName("[Pre-Order] Nayeon Single Album - NA-sty (Cassette Tape Ver.) + APPLEMUSIC Lucky Draw Photocard"), "Nayeon Single Album - NA-sty (Cassette Tape Ver.)");
  assert.equal(albumName("KATSEYE - Official Light Stick *ETA LATE DECEMBER*"), "KATSEYE - Official Light Stick");
  assert.equal(albumName("ATEEZ - 12TH MINI ALBUM [GOLDEN HOUR : PART.3] POCA (9 VERSIONS)"), "ATEEZ - 12TH MINI ALBUM [GOLDEN HOUR: PART.3] POCA");
  assert.equal(tidyName("ATEEZ - GOLDEN HOUR : Part.4 DIGIPACK", "ATEEZ", true), "ATEEZ GOLDEN HOUR: Part.4 DIGIPACK");
});

test("the artist is read from the title, else the vendor when it is not a label or the shop", () => {
  assert.equal(albumArtist("[Pre-Order] xikers 3rd Japan Single Album - JOY! (Regular Edition B)"), "xikers");
  assert.equal(albumArtist("Moon Byul Special Single Album - BDAY RECORD : 1222"), "Moon Byul");
  assert.equal(albumArtist("ATEEZ - GOLDEN HOUR : Part.4 DIGIPACK"), "ATEEZ");
  assert.equal(albumArtist("PLAVE 2027 SEASON'S GREETINGS [ THE FAIRY'S SEWING HOUSE ]"), "PLAVE");
  assert.equal(albumArtist("V (BTS) - [LAYOVER] LP Vinyl Version"), "V");
  assert.equal(albumArtist("[SURPRISE FRIDAY] Stray Kids - 6th Fanmeeting"), "Stray Kids");
  assert.equal(albumArtist("Various Artists - TBX Hoodie Set ['THEBLACKLABEL X' 10th Anniversary Official MD]"), null);
  assert.equal(albumBrand("Avex Trax", "YUTA 2nd Japan Photobook - Zai", "Choice Music LA"), "YUTA");
  assert.equal(albumBrand("Avex Trax", "Zai", "Choice Music LA"), null, "a label is not the artist");
  assert.equal(albumBrand("MUSIC PLAZA", "BTS MERRY GO ROUND SNOW GLOBE MUSIC BOX", "Music Plaza"), null, "the shop is not the artist");
  assert.equal(albumBrand("Twice", "Official Light Stick Ver.2", "Kpop Exchange"), "Twice");
  assert.equal(albumBrand("JYP Entertainment", "Nayeon Single Album - NA-sty", "Choice Music LA"), "Nayeon");
});

test("the K-pop shops and the category", () => {
  const kpop = STORES.filter((s) => s.kpop);
  assert.ok(kpop.filter((s) => s.region === "US").length >= 8 && kpop.some((s) => s.region === "CA"));
  assert.ok(!STORES.some((s) => s.base.includes("broadcastfantasia")), "Amuse Ground's mirror is left out");
  assert.equal(new Set(STORES.map((s) => s.id)).size, STORES.length, "store ids are unique");
  assert.ok(CATEGORIES.some((c) => c.key === "kpop"));
  assert.equal(STEP_MENU_ORDER[0], "kpop", "K-pop leads the menus once it has products");
});

test("K-pop pages stay out of Google until the core update ends", () => {
  const p = (cat: Product["cat"]) => ({ ean: "8800371191930", slug: "x", name: "x", brand: "", b: "", cat, size: null, img: null, first: "2026-12-13", offers: { US: [{ s: "a", p: 1500, st: "in", u: "" }, { s: "b", p: 1600, st: "in", u: "" }] } }) as unknown as Product;
  assert.equal(KPOP_IN_GOOGLE, false);
  assert.equal(kpopHeld(p("kpop")), true);
  assert.equal(isIndexable(p("kpop")), false);
  assert.equal(isIndexable(p("serums")), true);
});
