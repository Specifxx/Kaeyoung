import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ALL_POSTS as POSTS } from "../src/content/blog";
import { postPhotos } from "../src/lib/blog-photos";

// Owner, 2026-12-18: every guide and blog post has a thumbnail of an actual product, now and for every future post.
const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

test("every post has one to three real product photos, with alt text", () => {
  for (const p of POSTS) {
    const ph = postPhotos(p);
    assert.ok(ph.length >= 1 && ph.length <= 3, `${p.slug}: ${ph.length} photos`);
    for (const x of ph) {
      assert.match(x.src, /^https:\/\//, `${p.slug}: ${x.src}`);
      assert.ok(x.alt.trim(), `${p.slug}: empty alt`);
    }
  }
});

test("the /blog cards, the post header and the link preview are those photos, never the drawing or a drawn thumbnail", () => {
  const index = read("src/app/blog/page.tsx");
  assert.match(index, /postPhotos\(p\)\.map/);
  assert.doesNotMatch(index, /p\.image|CatIcon/);
  const page = read("src/app/blog/[slug]/page.tsx");
  assert.match(page, /const photo = postPhotos\(p\)\[0\]/);
  assert.match(page, /postPhotos\(p\)\.map/);
  assert.doesNotMatch(page, /p\.image/);
});
