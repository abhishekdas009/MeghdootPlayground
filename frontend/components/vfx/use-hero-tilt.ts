"use client";

import * as React from "react";
import { prefersCalmMotion } from "@/lib/vfx-bus";

const MAX_DEGREES = 2.2;
const LIFT = 0.008;
/** Damping ratio 0.85: heavy glass that settles with one barely visible sway. */
const STIFFNESS = 170;
const DAMPING = 22;

interface Plate {
  el: HTMLElement;
  rect: DOMRect | null;
  /** Current value, velocity and target of each axis, plus how far the plate is lifted. */
  tiltX: [number, number, number];
  tiltY: [number, number, number];
  lift: [number, number, number];
}

function advance(axis: [number, number, number], dt: number) {
  axis[1] += ((axis[2] - axis[0]) * STIFFNESS - axis[1] * DAMPING) * dt;
  axis[0] += axis[1] * dt;
}

const atRest = ([value, velocity, target]: [number, number, number]) =>
  Math.abs(target - value) < 0.002 && Math.abs(velocity) < 0.01;

/**
 * Leans the page banner towards the pointer like a heavy sheet of glass.
 *
 * It lifts, leans and returns on one spring, so it can be caught and turned
 * around at any moment, and it moves the same on a 60 Hz and a 144 Hz screen.
 */
export function useHeroTilt() {
  React.useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const plates = new Map<HTMLElement, Plate>();
    let current: Plate | null = null;
    let frame: number | null = null;
    let last = 0;

    const tick = (now: number) => {
      // Two half steps keep the spring stable when a frame arrives late
      const dt = Math.min((now - last) / 1000, 0.05) / 2;
      last = now;

      plates.forEach((plate) => {
        for (const axis of [plate.tiltX, plate.tiltY, plate.lift]) {
          advance(axis, dt);
          advance(axis, dt);
        }
        const resting = atRest(plate.tiltX) && atRest(plate.tiltY) && atRest(plate.lift);

        if (resting && plate !== current) {
          plate.el.style.transform = "";
          plate.el.classList.remove("tilt-active");
          plates.delete(plate.el);
          return;
        }
        plate.el.style.transform =
          `perspective(1200px) rotateX(${plate.tiltX[0].toFixed(3)}deg) ` +
          `rotateY(${plate.tiltY[0].toFixed(3)}deg) scale(${(1 + LIFT * plate.lift[0]).toFixed(5)})`;
      });

      const moving = Array.from(plates.values()).some(
        (plate) => plate !== current || !atRest(plate.tiltX) || !atRest(plate.tiltY) || !atRest(plate.lift)
      );
      frame = moving ? requestAnimationFrame(tick) : null;
    };

    const wake = () => {
      if (frame !== null) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const release = () => {
      if (!current) return;
      current.tiltX[2] = 0;
      current.tiltY[2] = 0;
      current.lift[2] = 0;
      current.rect = null;
      current.el.removeAttribute("data-lean");
      current = null;
      wake();
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const el = (e.target as Element | null)?.closest<HTMLElement>(".page-hero") ?? null;
      if (!el || prefersCalmMotion()) {
        release();
        return;
      }

      if (current?.el !== el) {
        release();
        current = plates.get(el) ?? {
          el,
          rect: null,
          tiltX: [0, 0, 0],
          tiltY: [0, 0, 0],
          lift: [0, 0, 1],
        };
        current.lift[2] = 1;
        plates.set(el, current);
        el.classList.add("tilt-active");
        el.setAttribute("data-lean", "");
      }

      // Measured once per visit: reading it on every move would force a layout each time
      const rect = (current.rect ??= el.getBoundingClientRect());
      const px = (e.clientX - rect.left) / (rect.width || 1);
      const py = (e.clientY - rect.top) / (rect.height || 1);
      current.tiltX[2] = (py * 2 - 1) * -MAX_DEGREES;
      current.tiltY[2] = (px * 2 - 1) * MAX_DEGREES;
      el.style.setProperty("--shine-x", `${(px * 100).toFixed(1)}%`);
      el.style.setProperty("--shine-y", `${(py * 100).toFixed(1)}%`);
      wake();
    };

    const forgetRect = () => {
      if (current) current.rect = null;
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", release);
    window.addEventListener("scroll", forgetRect, { passive: true });
    window.addEventListener("resize", forgetRect, { passive: true });

    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", release);
      window.removeEventListener("scroll", forgetRect);
      window.removeEventListener("resize", forgetRect);
      plates.forEach(({ el }) => {
        el.style.transform = "";
        el.classList.remove("tilt-active");
        el.removeAttribute("data-lean");
      });
    };
  }, []);
}
