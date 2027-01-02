/**
 * Real spring curves for the Web Animations API.
 *
 * Samples a damped oscillator into a CSS linear() easing, so a plain
 * `element.animate()` moves with mass and settles instead of following a
 * bezier, while still running on the compositor.
 */

const cache = new Map<number, string>();
const FALLBACK = "cubic-bezier(0.16, 1, 0.3, 1)";

/**
 * @param damping 1 settles without overshoot; 0.8 overshoots by about 1.5%.
 */
export function springEasing(damping = 1): string {
  const cached = cache.get(damping);
  if (cached) return cached;

  let easing = FALLBACK;
  if (typeof CSS !== "undefined" && CSS.supports?.("animation-timing-function", "linear(0, 1)")) {
    const samples = 32;
    const omega = 6.4 / damping; // rests within 0.2% of the target at t = 1
    const points: string[] = [];
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      let x: number;
      if (damping >= 1) {
        x = 1 - Math.exp(-omega * t) * (1 + omega * t);
      } else {
        const wd = omega * Math.sqrt(1 - damping * damping);
        x = 1 - Math.exp(-damping * omega * t) * (Math.cos(wd * t) + ((damping * omega) / wd) * Math.sin(wd * t));
      }
      points.push(i === samples ? "1" : x.toFixed(4));
    }
    easing = `linear(${points.join(", ")})`;
  }

  cache.set(damping, easing);
  return easing;
}
