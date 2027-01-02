/**
 * Presentation-only glue between UI surfaces and the VFX layers, so they need
 * not import each other or share state.
 *
 * Nothing in here touches application data: if no layer is mounted, the
 * events simply go unheard.
 */

export const SKY_GUST_EVENT = "meghdoot:sky-gust";

export interface SkyGustDetail {
  /** -1 (drift left) to 1 (drift right) */
  direction: number;
  /** 0 to 1 */
  strength: number;
}

/** True when either the OS or the app's own Motion Comfort control asks for less movement. */
export function prefersCalmMotion(): boolean {
  if (typeof window === "undefined") return true;
  return (
    document.documentElement.getAttribute("data-motion") === "reduced" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** A window that opens later than this after a press no longer looks like its answer. */
const PRESS_MEMORY = 4000;
let lastPress: { x: number; y: number; at: number } | null = null;

/** Called by the VFX layer: where on screen something was pressed, or null for a keyboard shortcut. */
export function rememberPress(point: { x: number; y: number } | null) {
  lastPress = point && { ...point, at: performance.now() };
}

/** From the middle of the screen to the last press, in pixels. Zero when nothing was pressed just now. */
export function pressOffset(): { x: number; y: number } {
  if (!lastPress || performance.now() - lastPress.at > PRESS_MEMORY) return { x: 0, y: 0 };
  return { x: lastPress.x - window.innerWidth / 2, y: lastPress.y - window.innerHeight / 2 };
}

/** Ref for a window styled with .modal-rise, so that it comes out of the button that opened it. */
export function riseFromPress(el: HTMLElement | null) {
  if (!el) return;
  const { x, y } = pressOffset();
  el.style.setProperty("--rise-x", `${Math.round(x * 0.16)}px`);
  el.style.setProperty("--rise-y", `${Math.round(y * 0.16 + 16)}px`);
}

/** Blow a gust of wind through the living sky, e.g. when the route changes. */
export function emitSkyGust(detail: SkyGustDetail) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<SkyGustDetail>(SKY_GUST_EVENT, { detail }));
}
