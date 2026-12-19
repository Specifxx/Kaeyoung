"use client";
// The takeover pop-up (owner, 2026-12-16: "apply the optimal recommendation to all our other sites too", "All sites should have
// popups", by the programmes each site has: here eBay only, never Amazon in a pop-up). An explicit override of this site's
// 2026-10-30 "no pop-ups" line, on the owner's word. The rules are lib/takeover-kit.ts, shared with the other sites.
//   • eBay only: the rails' live eBay tiles for the visitor's region (static /rails/<region>, popular first, delivered Buy It Now
//     price), re-tagged takeover-ebay (EPN customid <site>-<region>-takeover-ebay-<ean>), else nothing (fewer than four: "empty").
import { useRegion } from "./RegionPicker";
import { NoPopupsForPremium } from "./premium/NoPopupsForPremium";
import { TakeoverKit, type KitConfig, type KitTile } from "./TakeoverKit";
import { trackPremium } from "@/lib/premium-member";
import { CORE_QUIET } from "@/lib/core-quiet";
import { ebaySearchUrl, subId } from "@/lib/affiliate";
import type { Rails } from "@/lib/side-rails";
import { SITE } from "@/site";

// Off since 19 Dec 2026 (owner: "Tone it down"; the pop-up retention read found weak tile clicks here). Kit k3.
export const SITE_TAKEOVER_ON = false;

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

/** The rails' eBay tiles, their EPN tag moved from inline-ebay to takeover-ebay. Pure. */
export function takeoverTiles(r: Rails | null): KitTile[] {
  return (r?.ebay.tiles ?? []).map((t) => ({ key: t.id, href: t.href.replace("-inline-ebay-", "-takeover-ebay-"), image: t.img, name: t.name, price: t.price }));
}

function Takeover() {
  const region = useRegion();
  const cfg: KitConfig = {
    on: SITE_TAKEOVER_ON,
    quiet: CORE_QUIET,
    stores: ["ebay"],
    holdout: 0,
    siteName: SITE.name,
    what: "skincare and beauty",
    allHref: () => ebaySearchUrl("Korean skincare", region, subId(region, "takeover-ebay", "all")) ?? "https://www.ebay.com/",
    // One RiftCompare Premium covers every site of the network (owner, 2026-12-17; lib/popup-upsell.ts).
    premium: { href: "/premium", onClick: () => trackPremium("premium_cta", { surface: "popup-upsell" }) },
  };
  return <TakeoverKit cfg={cfg} load={() => load(region).then(takeoverTiles)} />;
}

/** Never for Premium members (owner, 2026-12-13). */
export function SiteTakeover() {
  return (
    <NoPopupsForPremium>
      <Takeover />
    </NoPopupsForPremium>
  );
}
