"use client";

// The side rails are back (owner, 2026-12-06: "some cards on the left and right side of the pages as ad listings … a couple
// of cards in rectangles that kinda blend into the background", "Keep our ad disclosures in extremely small fine print").
// They sit in the gutters beside the 1152px column, fixed in the viewport, so they never move the page (CLS 0) and never
// show below 1600px, where there is no gutter. They read the same static /rails/<region> file as the in-content block
// (lib/side-rails.ts): eBay on the right, Amazon on the left, no Amazon price (Associates rule 2(b)), every link rel sponsored.
// Never in the phone dock, never counted as a store. Browser only: nothing is in the server HTML.
import { useEffect, useState } from "react";
import { useRegion } from "@/components/RegionPicker";
import type { RailTile, Rails } from "@/lib/side-rails";

/** A rail shows at most this many rectangles, one column each side. */
const PER_SIDE = 2;
/** A row with fewer live tiles than this is not drawn (lib/side-rails.ts MIN_TILES). */
const MIN_TILES = 2;

const loaded = new Map<string, Promise<Rails | null>>();
function load(region: string): Promise<Rails | null> {
  const key = region.toLowerCase();
  let p = loaded.get(key);
  if (!p) {
    p = fetch(`/rails/${key}`)
      .then((r) => (r.ok ? (r.json() as Promise<Rails>) : null))
      .catch(() => null);
    loaded.set(key, p);
  }
  return p;
}

function useRails(): Rails | null {
  const region = useRegion();
  const [rails, setRails] = useState<Rails | null>(null);
  useEffect(() => {
    let live = true;
    load(region).then((r) => live && setRails(r));
    return () => {
      live = false;
    };
  }, [region]);
  return rails?.region === region ? rails : null;
}

function Rect({ tile, brand }: { tile: RailTile; brand: string }) {
  return (
    <a
      href={tile.href}
      rel="sponsored nofollow noopener"
      target="_blank"
      className="block rounded-lg border border-line/60 bg-card/70 p-2 text-ink/80 transition hover:border-line hover:text-ink"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={tile.img} alt="" aria-hidden="true" width={144} height={144} loading="lazy" decoding="async" className="mx-auto aspect-square w-full rounded object-contain" />
      <span className="mt-1.5 line-clamp-2 block text-[11px] leading-snug">{tile.name}</span>
      {tile.price && <span className="mt-0.5 block text-[11px] font-semibold tabular-nums">{tile.price}</span>}
      <span className="mt-1 block text-[9px] uppercase tracking-wide text-soft">Ad · {brand}</span>
    </a>
  );
}

function Column({ side, tiles, brand }: { side: "left" | "right"; tiles: RailTile[]; brand: string }) {
  if (tiles.length === 0) return null;
  return (
    <aside
      aria-label={`Ad: ${brand}`}
      className={`fixed top-32 z-10 hidden w-[152px] space-y-3 min-[1600px]:block ${side === "left" ? "left-3" : "right-3"}`}
    >
      {tiles.slice(0, PER_SIDE).map((t) => (
        <Rect key={`${side}-${t.id}`} tile={t} brand={brand} />
      ))}
    </aside>
  );
}

export function SideRails() {
  const rails = useRails();
  if (!rails) return null;
  const ebay = rails.ebay.tiles.length >= MIN_TILES ? rails.ebay.tiles : [];
  const amazon = rails.amazon && rails.amazon.tiles.length >= MIN_TILES ? rails.amazon.tiles : [];
  return (
    <>
      <Column side="left" tiles={amazon} brand="Amazon" />
      <Column side="right" tiles={ebay} brand="eBay" />
    </>
  );
}
