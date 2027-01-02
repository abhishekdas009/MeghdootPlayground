/**
 * Unified 120Hz & Adaptive High-Refresh Motion Configurations
 * Optimized for Apple ProMotion (120Hz), high-refresh laptops (120-240Hz),
 * and standard 60Hz displays with fluid cubic-bezier and spring physics.
 */

import { pressOffset } from "@/lib/vfx-bus";

// Apple ProMotion fluid cubic-bezier curve (instant initial velocity + silky decelerating ease)
export const EASE_120HZ = [0.16, 1, 0.3, 1] as const;

// Responsive spring with high stiffness and balanced damping for zero-judder 120Hz tracking
export const SPRING_120HZ = {
  type: "spring" as const,
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};

// Gentle spring for larger surface areas / modals
export const SPRING_GENTLE_120HZ = {
  type: "spring" as const,
  stiffness: 340,
  damping: 28,
  mass: 0.9,
};

// Standard page enter/exit motion preset
export const PAGE_MOTION = {
  initial: { opacity: 0.9, y: 4 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0.9, y: -3 },
  transition: {
    duration: 0.14,
    ease: EASE_120HZ,
  },
};

const MODAL_AT_REST = "perspective(1200px) translate3d(0px, 0px, 0px) rotateX(0deg) scale(1, 1)";

// Modal / Dialog: a sheet of glass arriving from depth. It leaves faster than it came.
export const MODAL_MOTION = {
  // globals.css holds [data-rise] still when the user asked for calm motion
  "data-rise": "",
  // Read when a dialog mounts: it comes out of the button that was just pressed, a little squashed
  get initial() {
    const { x, y } = pressOffset();
    return {
      opacity: 0,
      transform: `perspective(1200px) translate3d(${Math.round(x * 0.16)}px, ${Math.round(y * 0.16 + 16)}px, -120px) rotateX(-4deg) scale(0.97, 0.91)`,
    };
  },
  animate: {
    opacity: 1,
    transform: MODAL_AT_REST,
    // A leftover 3D transform keeps the dialog on its own layer and softens its text
    transitionEnd: { transform: "none" },
    transition: {
      opacity: { duration: 0.18, ease: EASE_120HZ },
      transform: { type: "spring" as const, bounce: 0.2, duration: 0.5 },
    },
  },
  exit: {
    opacity: 0,
    transform: [MODAL_AT_REST, "perspective(1200px) translate3d(0px, 8px, -50px) rotateX(-2deg) scale(0.99, 0.97)"],
    transition: { duration: 0.16, ease: EASE_120HZ },
  },
};

// Scrim behind a modal
export const BACKDROP_MOTION = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.22, ease: EASE_120HZ } },
  exit: { opacity: 0, transition: { duration: 0.16, ease: EASE_120HZ } },
};

// Drawer / Slide-over sheet motion preset
export const DRAWER_MOTION = {
  initial: { x: "100%" },
  animate: { x: 0, transition: { type: "spring" as const, bounce: 0, duration: 0.42 } },
  exit: { x: "100%", transition: { duration: 0.24, ease: EASE_120HZ } },
};

// Segmented tab slider spring (shared across all glass tab bars)
export const GLASS_TAB_SPRING = {
  type: "spring" as const,
  stiffness: 460,
  damping: 34,
  mass: 0.75,
};

// Stagger container & item presets for snappy cascade reveals
export const STAGGER_CONTAINER = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.035,
      delayChildren: 0,
    },
  },
};

export const STAGGER_ITEM = {
  hidden: { opacity: 0, y: 12, scale: 0.985 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: "spring" as const,
      bounce: 0.12,
      duration: 0.42,
      opacity: { duration: 0.18, ease: EASE_120HZ },
    },
  },
};

// Panel crossfade transition for AnimatePresence mode="wait"
export const PANEL_SWAP_MOTION = {
  initial: { opacity: 0, y: 6, scale: 0.994 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -4, scale: 0.996 },
  transition: {
    duration: 0.15,
    ease: EASE_120HZ,
  },
};
