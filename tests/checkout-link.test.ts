import test from "node:test";
import assert from "node:assert/strict";
import { buyLink } from "@/lib/affiliate";
import { STORES } from "@/content/stores";

// The buy button goes to the store's own product page, never its checkout (mobile test, 2026-12-02, BUG-01): a "View deal"
// that landed on a payment form, with the item already in the cart, read as unsafe and lost the sale. The old Shopify cart
// permalink is gone on purpose.
const store = STORES.find((s) => !s.affiliate)!;
const page = `${store.base}/products/a-mask`;

test("an in-stock Shopify offer with its variant opens the store's product page, never its checkout", () => {
  const l = buyLink({ s: store.id, p: 1800, st: "in", u: page, v: "44876543210987" });
  assert.equal(l.to, "product");
  const u = new URL(l.href);
  assert.equal(u.origin, new URL(store.base).origin);
  assert.equal(u.pathname, "/products/a-mask");
  assert.ok(!l.href.includes("/cart/"), l.href);
  assert.equal(u.searchParams.get("utm_source"), "kaeyoung.com");
});

test("sold out, no variant, or a bad variant: the product page as before", () => {
  for (const o of [
    { s: store.id, p: 1800, st: "out" as const, u: page, v: "123" },
    { s: store.id, p: 1800, st: "in" as const, u: page },
    { s: store.id, p: 1800, st: "in" as const, u: page, v: "12a/../x" },
    { s: "no-such-store", p: 1800, st: "in" as const, u: "https://elsewhere.example/p/1", v: "123" },
  ]) {
    const l = buyLink(o);
    assert.equal(l.to, "product");
    assert.ok(!l.href.includes("/cart/"), l.href);
  }
});

test("a store that pays us keeps its product page, where its tracking script runs", () => {
  const paying = STORES[1] as (typeof STORES)[number] & { affiliate?: { envVar: string; param: string } };
  const before = paying.affiliate;
  paying.affiliate = { envVar: "TEST_CHECKOUT_AFF", param: "ref" };
  process.env.TEST_CHECKOUT_AFF = "our-code";
  try {
    const l = buyLink({ s: paying.id, p: 1800, st: "in", u: `${paying.base}/products/x`, v: "123" });
    assert.equal(l.to, "product");
    assert.equal(new URL(l.href).searchParams.get("ref"), "our-code");
  } finally {
    paying.affiliate = before;
    delete process.env.TEST_CHECKOUT_AFF;
  }
});
