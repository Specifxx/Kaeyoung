"use client";
// Every outbound buy link. The href is already tagged at build time; the click
// is a Vercel Analytics event (no function, no cookie).
import { track } from "@vercel/analytics";
import type { ReactNode } from "react";
import { cartArmNow } from "@/lib/cart-list";
import { dockArmNow } from "@/lib/dock-arm";

export function OutLink({
  href,
  children,
  className = "",
  paid = false,
  title,
  event,
  plainHref,
}: {
  href: string;
  /** The untracked URL to show in the HTML when `href` is a tracking short link (InRewards, 2026-12-11): crawlers that follow
   * every link in the static HTML read this, and a real visitor's press, middle-click or Enter swaps in `href` first, so only
   * people reach the tracker. The visitor still lands on the same retailer page, through the paid link. */
  plainHref?: string;
  children: ReactNode;
  className?: string;
  /** a link that can earn us a commission: rel sponsored */
  paid?: boolean;
  title?: string;
  event: { source: string; region: string; placement: string; ean?: string; /** "checkout" or "product": where a store link lands */ to?: string };
}) {
  return (
    <a
      href={plainHref ?? href}
      target="_blank"
      rel={paid ? "sponsored noopener" : "nofollow noopener"}
      className={className}
      title={title}
      {...(plainHref
        ? {
            onPointerDown: (e: React.PointerEvent<HTMLAnchorElement>) => void (e.currentTarget.href = href),
            onKeyDown: (e: React.KeyboardEvent<HTMLAnchorElement>) => void (e.currentTarget.href = href),
            onContextMenu: (e: React.MouseEvent<HTMLAnchorElement>) => void (e.currentTarget.href = href),
          }
        : {})}
      onClick={(e) => {
        if (plainHref) e.currentTarget.href = href;
        try {
          track("buy_click", { dock_arm: dockArmNow(), ...event, cart_arm: cartArmNow() });
        } catch {}
      }}
    >
      {children}
    </a>
  );
}
