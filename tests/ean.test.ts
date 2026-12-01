import { test } from "node:test";
import assert from "node:assert/strict";
import { eanOf, isKoreanEan, isProductEan, normaliseBarcode, validEan13 } from "@/lib/ean";
import { ean } from "./helpers";

const SNAIL = ean("880941647000");

test("EAN-13 check digit", () => {
  assert.ok(validEan13(SNAIL));
  assert.ok(!validEan13(SNAIL.slice(0, 12) + ((Number(SNAIL[12]) + 1) % 10)));
  assert.ok(!validEan13("12345"));
});

test("only Korea's 880 prefix is K-beauty", () => {
  assert.ok(isKoreanEan(SNAIL));
  assert.ok(!isKoreanEan(ean("490430118637")), "a Japanese barcode (Hada Labo) is not covered");
  assert.ok(!isKoreanEan(ean("069690100002")), "a US barcode is not covered");
});

test("any retail barcode counts since the all-beauty pivot (2026-12-01)", () => {
  assert.ok(isProductEan(ean("490430118637")), "a Japanese barcode");
  assert.ok(isProductEan(ean("360000000000")), "a French barcode (La Roche-Posay, Bioderma)");
  assert.equal(eanOf({ barcode: "3337875545891" }), "3337875545891");
  assert.equal(eanOf({ barcode: ean("069690100002") }), ean("069690100002"), "a US barcode");
  assert.ok(!isProductEan(ean("200000000000")), "an in-store code");
  assert.ok(!isProductEan(ean("978000000000")), "an ISBN");
  assert.ok(!isProductEan(ean("990000000000")), "a coupon");
});

test("barcode, then SKU, then one labelled EAN in the text", () => {
  assert.equal(eanOf({ barcode: SNAIL }), SNAIL);
  assert.equal(eanOf({ barcode: "", sku: SNAIL }), SNAIL);
  assert.equal(eanOf({ sku: "COSRX-SNAIL-100" }), null);
  assert.equal(eanOf({ text: `<p>EAN: ${SNAIL}</p>` }), SNAIL);
  assert.equal(eanOf({ text: `EAN: ${SNAIL} / EAN: ${ean("880941647001")}` }), null, "two barcodes: a set, skipped");
  assert.equal(normaliseBarcode(" 8809 4164-70000 "), "8809416470000");
});
