"use client";

import * as React from "react";
import { pour, pourDuration, type Box } from "@/lib/liquid";
import { prefersCalmMotion } from "@/lib/vfx-bus";

const at = (x: number, y: number) => `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;

/**
 * Marks the selected link of the `nav` it is placed in. Render it as that
 * nav's first child. Unlike LiquidPill it is one element that stays, so it can
 * move on the click itself, before the next page has loaded.
 */
export function NavDrop({ href }: { href: string | undefined }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const restingRef = React.useRef<Box | null>(null);

  React.useLayoutEffect(() => {
    const drop = ref.current;
    const nav = drop?.parentElement;
    if (!drop || !nav) return;

    const link = href ? nav.querySelector<HTMLElement>(`a[href="${href}"]`) : null;
    if (!link) {
      nav.removeAttribute("data-drop");
      drop.style.opacity = "0";
      restingRef.current = null;
      return;
    }

    const measure = (): Box => ({ x: link.offsetLeft, y: link.offsetTop, w: link.offsetWidth, h: link.offsetHeight });
    const rest = (box: Box) => {
      restingRef.current = box;
      drop.style.width = `${box.w}px`;
      drop.style.height = `${box.h}px`;
      drop.style.transform = at(box.x, box.y);
      drop.style.opacity = "1";
      nav.setAttribute("data-drop", "");
    };

    const to = measure();
    const previous = restingRef.current;
    if (previous && previous.y !== to.y && !prefersCalmMotion() && typeof drop.animate === "function") {
      // Where the drop is on screen right now, so a second click can catch it on its way
      const seen = drop.getBoundingClientRect();
      const frame = nav.getBoundingClientRect();
      const from: Box = { ...previous, y: seen.top - frame.top + nav.scrollTop, h: seen.height };
      drop.getAnimations().forEach((animation) => animation.cancel());
      rest(to);
      drop.animate(pour(from, to, at), { duration: pourDuration(from, to), easing: "linear" });
    } else {
      rest(to);
    }

    // The sidebar widens and narrows, and the drop has to go along
    const observer = new ResizeObserver(() => {
      const box = measure();
      const old = restingRef.current;
      if (old && old.x === box.x && old.y === box.y && old.w === box.w && old.h === box.h) return;
      drop.getAnimations().forEach((animation) => animation.cancel());
      rest(box);
    });
    observer.observe(nav);
    observer.observe(link);
    return () => observer.disconnect();
  }, [href]);

  return <span ref={ref} aria-hidden="true" className="nav-drop" style={{ opacity: 0, transformOrigin: "0 0" }} />;
}
