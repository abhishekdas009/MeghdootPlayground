"use client";

import * as React from "react";
import {
  animate,
  useDragControls,
  useMotionValue,
  usePresence,
  useTransform,
  type PanInfo,
} from "framer-motion";
import { prefersCalmMotion } from "@/lib/vfx-bus";

/** Room for the panel's shadow, so nothing peeks in from the edge while it is away. */
const SHADOW = 48;
const FLICK = 500;
const FLICK_BACK = 200;
/** A faster throw would be gone before the eye could follow it. */
const MAX_SPEED = 2600;

/**
 * A side panel you can push back where it came from.
 *
 * One motion value drives everything: while a finger is down the panel is the
 * finger, and when it lifts a spring takes over at the same speed. The scrim is
 * read from that value, so it is always exactly as faded as the panel is gone,
 * also when the panel is caught halfway.
 *
 * Use it in a component that is a direct child of AnimatePresence.
 */
export function useSwipeDrawer<T extends HTMLElement>({
  side,
  onClose,
}: {
  side: "left" | "right";
  onClose: () => void;
}) {
  const away = side === "left" ? -1 : 1;
  const panelRef = React.useRef<T>(null);
  const width = React.useRef(600);
  const released = React.useRef(0);
  const lastMove = React.useRef({ at: 0, velocity: 0 });
  const [isPresent, safeToRemove] = usePresence();
  const controls = useDragControls();

  const x = useMotionValue(away * 1200);
  const scrimOpacity = useTransform(x, (v) => Math.max(0, 1 - Math.abs(v) / width.current));

  React.useLayoutEffect(() => {
    if (!panelRef.current) return;
    width.current = panelRef.current.offsetWidth;
    x.set(away * (width.current + SHADOW));
  }, [away, x]);

  React.useEffect(() => {
    let current = true;
    const calm = prefersCalmMotion();
    const target = isPresent ? 0 : away * (width.current + SHADOW);
    const motion = animate(
      x,
      target,
      calm
        ? { duration: 0 }
        : { type: "spring", bounce: 0, duration: isPresent ? 0.42 : 0.3, velocity: released.current }
    );
    released.current = 0;
    if (!isPresent) motion.then(() => current && safeToRemove());
    return () => {
      current = false;
      motion.stop();
    };
  }, [away, isPresent, safeToRemove, x]);

  const onDrag = (_: unknown, info: PanInfo) => {
    if (!info.delta.x) return; // Motion can repeat the last move on the next frame
    const now = performance.now();
    const velocity = (info.delta.x / Math.max(now - lastMove.current.at, 8)) * 1000;
    lastMove.current = { velocity: Math.max(-MAX_SPEED, Math.min(MAX_SPEED, velocity)), at: now };
  };

  const onDragEnd = (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    // The browser took the gesture over, usually to scroll: that is not a release
    const cancelled = event.type === "pointercancel";
    const rested = performance.now() - lastMove.current.at > 50;
    const velocity = cancelled || rested ? 0 : lastMove.current.velocity;
    const outward = velocity * away;

    if (!cancelled && outward > -FLICK_BACK && (info.offset.x * away > width.current * 0.4 || outward > FLICK)) {
      released.current = velocity;
      onClose();
      return;
    }
    animate(x, 0, prefersCalmMotion() ? { duration: 0 } : { type: "spring", bounce: 0.12, duration: 0.38, velocity });
  };

  return {
    panelRef,
    scrimOpacity,
    dragControls: controls,
    /** Spread on the sliding motion element. */
    panelProps: {
      drag: "x" as const,
      dragControls: controls,
      dragDirectionLock: true,
      dragMomentum: false,
      dragConstraints: side === "left" ? { left: -1200, right: 0 } : { left: 0, right: 1200 },
      dragElastic: 0.06,
      onDrag,
      onDragEnd,
      style: { x },
    },
  };
}
