// The K-pop comeback calendar (lib/comebacks.ts): dates only from the shops' own titles, never guessed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { comebackCalendar, isPreorderTitle, preorderOf, statedDate } from "@/lib/comebacks";
import { GUIDES } from "@/lib/guides";
import type { Product } from "@/lib/types";

test("a release date is read only where a shop prints one", () => {
  assert.equal(statedDate("(PRE-ORDER 2026-12-15) ATEEZ - 15th Mini Album [GOLDEN HOUR : Part.6] POCAALBUM Version"), "2026-12-15");
  assert.equal(statedDate("ENHYPEN - THE SIN : BLISS (Release date: 2027.01.09)"), "2027-01-09");
  assert.equal(statedDate("[Pre-Order] xikers 3rd Japan Single Album - JOY! (Regular Edition B)"), null);
  assert.equal(statedDate("NMIXX - N=MIXX 2027 Season's Greetings"), null, "a year alone is no date");
  assert.equal(statedDate("(PRE-ORDER 2026-13-40) bad date"), null);
  assert.equal(isPreorderTitle("[PRE-ORDER/EVENT] oftheblue - out of the blue"), true);
  assert.equal(isPreorderTitle("ATEEZ - GOLDEN HOUR : Part.4 DIGIPACK"), false);
});

test("a product's date is the one most shops print, the later on a tie; no pre-order, no calendar entry", () => {
  assert.deepEqual(preorderOf(["(PRE-ORDER 2026-12-15) A", "[Pre-Order] A", "(PRE-ORDER 2026-12-15) A", "(PRE-ORDER 2026-12-12) A"]), { pre: true, rel: "2026-12-15" });
  assert.deepEqual(preorderOf(["(PRE-ORDER 2026-12-12) A", "(PRE-ORDER 2026-12-19) A"]), { pre: true, rel: "2026-12-19" });
  assert.deepEqual(preorderOf(["[Pre-Order] A"]), { pre: true });
  assert.deepEqual(preorderOf(["ATEEZ - GOLDEN HOUR"]), {});
});

test("the calendar groups dated releases by month and day and lists undated pre-orders apart", () => {
  const p = (slug: string, extra: Partial<Product>, cat: Product["cat"] = "kpop") =>
    ({ ean: slug, slug, name: slug, brand: "", b: "", cat, size: null, img: null, first: "2026-12-01", offers: {}, ...extra }) as Product;
  const cal = comebackCalendar(
    [p("a", { pre: true, rel: "2027-01-09" }), p("b", { pre: true, rel: "2026-12-15" }), p("c", { pre: true, rel: "2026-12-15" }), p("old", { pre: true, rel: "2026-11-01" }), p("u", { pre: true }), p("beauty", { pre: true, rel: "2026-12-20" }, "serums")],
    "2026-12-13",
  );
  assert.deepEqual(cal.months.map((m) => m.month), ["2026-12", "2027-01"]);
  assert.deepEqual(cal.months[0].days[0].products.map((x) => x.slug), ["b", "c"]);
  assert.deepEqual(cal.undated.map((x) => x.slug), ["u"]);
  assert.ok(!cal.months.flatMap((m) => m.days).some((d) => d.date === "2026-11-01"), "long past releases drop off");
});

test("K-pop has the calendar, not a beauty price guide", () => {
  assert.ok(!GUIDES.some((g) => g.slug === "cheapest-kpop"));
});
