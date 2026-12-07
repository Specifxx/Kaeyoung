// The dated seed of what is hot (lib/hype-score.ts): products that best-seller and viral lists name, read by hand. Each
// counts for 60 days after `seen`, then lapses by itself, so an old entry can stay in the file without holding a product up.
// The trend run refreshes it; the shops' own best-seller lists (data/public/hype.json) are the daily signal. A ranking aid
// only: a seed never matches a listing to a product and never touches a price.
import type { HypeSeed } from "@/lib/hype-score";

/** Not the product people mean: minis, samples, refills and sizes of 20 ml or less. */
const MINI = /\b(mini|miniature|trial|sample|travel|deluxe|refill|(1?\d|20)\s?ml)\b/i;

export const HYPE_SEEDS: HypeSeed[] = [
  // "Best-selling Korean skincare products right now" (biodance.com/pages/best-selling-korean-skincare, read 2026-12-07).
  { match: /biodance.*bio.?collagen real deep mask/i, source: "best-selling K-beauty list; Who What Wear TikTok-viral 2026", seen: "2026-12-07" },
  { match: /cosrx.*advanced snail 96 mucin power essence/i, not: MINI, source: "best-selling K-beauty list", seen: "2026-12-07" },
  { match: /beauty of joseon.*relief sun.*rice.*probiotics/i, not: MINI, source: "best-selling K-beauty list; Who What Wear TikTok-viral 2026", seen: "2026-12-07" },
  { match: /anua.*heartleaf pore control cleansing oil/i, not: MINI, source: "best-selling K-beauty list", seen: "2026-12-07" },
  { match: /medicube.*zero pore pad/i, not: MINI, source: "best-selling K-beauty list", seen: "2026-12-07" },
  { match: /laneige.*lip sleeping mask/i, not: MINI, source: "best-selling K-beauty list", seen: "2026-12-07" },
  { match: /round lab.*birch juice moisturizing sunscreen/i, not: MINI, source: "best-selling K-beauty list", seen: "2026-12-07" },
  { match: /torriden.*dive.?in low molecular hyaluronic acid serum/i, not: MINI, source: "best-selling K-beauty list; our own buy clicks", seen: "2026-12-07" },
  { match: /aestura.*atobarrier 365 cream(?! mist)/i, not: MINI, source: "best-selling K-beauty list; our own page views", seen: "2026-12-07" },
  // Who What Wear, "TikTok-viral beauty products 2026" (read 2026-12-07).
  { match: /medicube.*collagen night wrapping mask/i, not: MINI, source: "Who What Wear TikTok-viral 2026", seen: "2026-12-07" },
  // What our own visitors opened and clicked to buy most in the 28 days to 2026-12-06 (data/demand.json).
  { match: /skin1004.*centella.*azelaic acid 10 ampoule/i, not: MINI, source: "our own page views and buy clicks", seen: "2026-12-07" },
  { match: /anua.*azelaic acid 10.*hyaluron.*serum/i, not: MINI, source: "our own page views and buy clicks", seen: "2026-12-07" },
  { match: /medicube.*pdrn pink collagen/i, not: MINI, source: "our own page views and buy clicks", seen: "2026-12-07" },
  { match: /dr\.? ?althea.*345 relief cream(?! mist)/i, not: MINI, source: "our own page views and buy clicks", seen: "2026-12-07" },
  { match: /centellian ?24.*madeca cream/i, not: MINI, source: "our own page views and buy clicks", seen: "2026-12-07" },
  { match: /arencia.*vitamin c booster shot/i, not: MINI, source: "our own page views and buy clicks", seen: "2026-12-07" },
];
