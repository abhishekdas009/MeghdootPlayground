"use client";

import * as React from "react";
import { springEasing } from "@/lib/spring-easing";
import { emitSkyGust, prefersCalmMotion } from "@/lib/vfx-bus";

const SURFACES = ".page-hero, .app-card, .glass-panel, .glass-surface";
/** Each moving sheet re-blurs the sky behind it, and after the first few nobody is counting. */
const MAX_SURFACES = 6;

/** Position of a route in the sidebar, read from the sidebar itself so it can never drift. */
function navIndex(path: string): number {
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>(".desktop-icon-dock nav a[href]"));
  return links.findIndex((link) => {
    const href = link.getAttribute("href") ?? "";
    return path === href || path.startsWith(`${href}/`);
  });
}

/**
 * Page change as movement through a place: going down the sidebar brings the
 * next page up from below, going up brings it from above, and the sky behind
 * takes a gust in the same direction.
 *
 * Only the glass sheets themselves are animated. Fading a wrapper around them
 * would switch their backdrop blur off mid-flight and make the page flash.
 */
export function useRouteArrival(stageRef: React.RefObject<HTMLElement>, pathname: string) {
  const previousRef = React.useRef<string | null>(null);

  React.useLayoutEffect(() => {
    const from = previousRef.current;
    previousRef.current = pathname;
    // First load is already painted by the server; replaying an entrance would flash it
    if (from === null || from === pathname) return;

    const stage = stageRef.current;
    if (!stage || typeof stage.animate !== "function") return;

    const calm = prefersCalmMotion();
    const travel = navIndex(pathname) - navIndex(from) >= 0 ? 1 : -1;
    if (!calm) emitSkyGust({ direction: travel, strength: 1 });

    const sheets: HTMLElement[] = [];
    for (const el of Array.from(stage.querySelectorAll<HTMLElement>(SURFACES))) {
      if (sheets.length >= MAX_SURFACES) break;
      if (sheets.some((sheet) => sheet.contains(el))) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 80 || rect.height < 40 || rect.top > window.innerHeight || rect.bottom < 0) continue;
      sheets.push(el);
    }

    // The gaps shrink, so the group lands as one wave rather than a queue
    let delay = 0;
    let gap = 52;
    sheets.forEach((sheet, index) => {
      sheet.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: calm ? 160 : 240,
        delay: calm ? 0 : delay,
        easing: "cubic-bezier(0.23, 1, 0.32, 1)",
        fill: "backwards",
      });
      if (!calm) {
        const reach = index === 0 ? 34 : Math.max(26 - index * 1.4, 12);
        sheet.animate(
          [
            {
              transform: `perspective(1100px) translate3d(0, ${travel * reach}px, -70px) rotateX(${travel * -6}deg)`,
            },
            { transform: "perspective(1100px) translate3d(0, 0, 0) rotateX(0deg)" },
          ],
          { duration: 620, delay, easing: springEasing(0.84), fill: "backwards" }
        );
      }
      delay += gap;
      gap *= 0.76;
    });
  }, [pathname, stageRef]);
}
