"use client";

import * as React from "react";
import { pour, pourDuration, type Box } from "@/lib/liquid";
import { cn } from "@/lib/utils";
import { prefersCalmMotion } from "@/lib/vfx-bus";

/** Where the pill of each group was when it left, and when that was. */
const lastSeen = new Map<string, { box: Box; at: number }>();
/** The old pill leaves and the new one appears in the same update; anything older is another visit. */
const SAME_UPDATE = 120;

const read = (el: HTMLElement): Box => {
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height };
};

/**
 * The highlight behind the selected tab, option or row of a group. Render it
 * inside the selected item only, with the same `id` for the whole group: it
 * flows over from wherever the group's pill was, also when that one was still
 * on its way.
 */
export function LiquidPill({
  id,
  className,
  style,
}: {
  id: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const ref = React.useRef<HTMLSpanElement>(null);

  React.useLayoutEffect(() => {
    const pill = ref.current;
    if (!pill) return;

    const previous = lastSeen.get(id);
    let flow: Animation | undefined;
    if (previous && performance.now() - previous.at < SAME_UPDATE && !prefersCalmMotion()) {
      const from = previous.box;
      const to = read(pill);
      const moved = Math.abs(from.x - to.x) + Math.abs(from.y - to.y) > 1;
      if (moved && from.w && to.w && to.h) {
        flow = pill.animate(
          pour(from, to, (x, y) => `translate(${(x - to.x).toFixed(2)}px, ${(y - to.y).toFixed(2)}px)`),
          { duration: pourDuration(from, to), easing: "linear" }
        );
      }
    }

    return () => {
      lastSeen.set(id, { box: read(pill), at: performance.now() });
      flow?.cancel();
    };
  }, [id]);

  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={cn("liquid-pill", className)}
      style={{ ...style, pointerEvents: "none", transformOrigin: "0 0" }}
    />
  );
}
