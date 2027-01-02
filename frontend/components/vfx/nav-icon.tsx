"use client";

import * as React from "react";
import { prefersCalmMotion } from "@/lib/vfx-bus";

export type NavIconName =
  | "dashboard"
  | "terminal"
  | "warranty"
  | "formula"
  | "shield"
  | "ticket"
  | "sheet"
  | "book"
  | "bookmark"
  | "history"
  | "chart"
  | "help";

interface Move {
  /** The data-part that moves */
  part: string;
  /** Starts and ends at rest, so an icon is never left half way */
  frames: Keyframe[];
  ms: number;
  delay?: number;
  easing?: string;
}

interface Figure {
  shape: React.ReactNode;
  moves: Move[];
}

/** Gentle enough at the start to see the piece being pressed before it springs up */
const SETTLE = "cubic-bezier(0.3, 0.3, 0.4, 1)";
const SWING = "cubic-bezier(0.45, 0, 0.25, 1)";

/** Turn or stretch around a point of the 24 by 24 drawing */
const around = (x: number, y: number): React.CSSProperties => ({
  transformBox: "view-box",
  transformOrigin: `${x}px ${y}px`,
});

const turns = (...degrees: number[]): Keyframe[] => degrees.map((d) => ({ transform: `rotate(${d}deg)` }));
const scales = (...sizes: number[]): Keyframe[] => sizes.map((s) => ({ transform: `scale(${s})` }));
const grows = (...sizes: number[]): Keyframe[] => sizes.map((s) => ({ transform: `scaleY(${s})` }));

/** A line of the sheet: wiped, then written again from the left */
const written = (from: number): Keyframe[] => [
  { transform: "scaleX(1)", opacity: 1 },
  { transform: "scaleX(1)", opacity: 0, offset: 0.16 },
  { transform: "scaleX(0.05)", opacity: 0, offset: from },
  { transform: "scaleX(0.05)", opacity: 1, offset: from + 0.01 },
  { transform: "scaleX(1)", opacity: 1, offset: Math.min(from + 0.24, 1) },
  { transform: "scaleX(1)", opacity: 1 },
];

/** The drawings are Lucide's, split into the pieces that can move on their own. */
const FIGURES: Record<NavIconName, Figure> = {
  // Four tiles being pressed into place, one after another
  dashboard: {
    shape: (
      <>
        <rect data-part="a" style={around(6.5, 7.5)} width="7" height="9" x="3" y="3" rx="1" />
        <rect data-part="b" style={around(17.5, 5.5)} width="7" height="5" x="14" y="3" rx="1" />
        <rect data-part="c" style={around(17.5, 16.5)} width="7" height="9" x="14" y="12" rx="1" />
        <rect data-part="d" style={around(6.5, 18.5)} width="7" height="5" x="3" y="16" rx="1" />
      </>
    ),
    moves: ["a", "b", "c", "d"].map((part, i) => ({ part, frames: scales(1, 0.7, 1.07, 1), ms: 400, delay: i * 60 })),
  },
  // Someone presses Enter and the cursor blinks
  terminal: {
    shape: (
      <>
        <path data-part="prompt" d="m7 11 2-2-2-2" />
        <path data-part="cursor" d="M11 13h4" />
        <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
      </>
    ),
    moves: [
      {
        part: "prompt",
        frames: [{ transform: "none" }, { transform: "translateX(2px)" }, { transform: "translateX(-0.4px)" }, { transform: "none" }],
        ms: 380,
      },
      { part: "cursor", frames: [1, 0, 1, 0, 1].map((opacity) => ({ opacity })), ms: 760, delay: 90, easing: "ease-in-out" },
    ],
  },
  // The magnifying glass reads across the page
  warranty: {
    shape: (
      <>
        <path d="M14 2v4a2 2 0 0 0 2 2h4" />
        <path d="M4.268 21a2 2 0 0 0 1.727 1H18a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v3" />
        <g data-part="lens" style={around(5, 14)}>
          <path d="m9 18-1.5-1.5" />
          <circle cx="5" cy="14" r="3" />
        </g>
      </>
    ),
    moves: [
      {
        part: "lens",
        frames: [
          { transform: "translate(0, 0) scale(1)" },
          { transform: "translate(4px, -3.5px) scale(1.12)", offset: 0.3 },
          { transform: "translate(8px, -1px) scale(1.12)", offset: 0.58 },
          { transform: "translate(0, 0) scale(1)" },
        ],
        ms: 860,
        easing: SWING,
      },
    ],
  },
  // Digits flip over like a counter
  formula: {
    shape: (
      <>
        <rect data-part="a" style={around(8, 7)} x="6" y="4" width="4" height="6" rx="2" />
        <g data-part="b" style={around(16, 7)}>
          <path d="M14 10h4" />
          <path d="M14 4h2v6" />
        </g>
        <g data-part="c" style={around(8, 17)}>
          <path d="M6 20h4" />
          <path d="M6 14h2v6" />
        </g>
        <rect data-part="d" style={around(16, 17)} x="14" y="14" width="4" height="6" rx="2" />
      </>
    ),
    moves: ["a", "b", "c", "d"].map((part, i) => ({ part, frames: grows(1, 0.06, 1.1, 1), ms: 420, delay: i * 75 })),
  },
  // The shield braces itself and signs off again
  shield: {
    shape: (
      <>
        <path
          data-part="shield"
          style={around(12, 12)}
          d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"
        />
        <path data-part="check" pathLength={1} d="m9 12 2 2 4-4" />
      </>
    ),
    moves: [
      { part: "shield", frames: scales(1, 0.9, 1.06, 1), ms: 520 },
      {
        part: "check",
        frames: [
          { strokeDasharray: "1 2", strokeDashoffset: 0, opacity: 1 },
          { strokeDasharray: "1 2", strokeDashoffset: 0, opacity: 0, offset: 0.2 },
          { strokeDasharray: "1 2", strokeDashoffset: 0.98, opacity: 0, offset: 0.34 },
          { strokeDasharray: "1 2", strokeDashoffset: 0.94, opacity: 1, offset: 0.37 },
          { strokeDasharray: "1 2", strokeDashoffset: 0, opacity: 1 },
        ],
        ms: 680,
        easing: "linear",
      },
    ],
  },
  // A ticket waved at the gate, its perforation catching the light
  ticket: {
    shape: (
      <g data-part="ticket" style={around(12, 12)}>
        <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
        <path data-part="a" d="M13 5v2" />
        <path data-part="b" d="M13 11v2" />
        <path data-part="c" d="M13 17v2" />
      </g>
    ),
    moves: [
      { part: "ticket", frames: turns(0, -15, 10, -4, 0), ms: 700, easing: "ease-in-out" },
      ...["a", "b", "c"].map((part, i) => ({
        part,
        frames: [1, 0.1, 1].map((opacity) => ({ opacity })),
        ms: 320,
        delay: 100 + i * 90,
        easing: "ease-in-out",
      })),
    ],
  },
  // Its cells are filled in, left to right, row by row
  sheet: {
    shape: (
      <>
        <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
        <path d="M14 2v4a2 2 0 0 0 2 2h4" />
        <path data-part="a" style={around(8, 13)} d="M8 13h2" />
        <path data-part="b" style={around(14, 13)} d="M14 13h2" />
        <path data-part="c" style={around(8, 17)} d="M8 17h2" />
        <path data-part="d" style={around(14, 17)} d="M14 17h2" />
      </>
    ),
    moves: ["a", "b", "c", "d"].map((part, i) => ({ part, frames: written(0.22 + i * 0.17), ms: 820, easing: "linear" })),
  },
  // A page turns over
  book: {
    shape: (
      <>
        <path d="M12 7v14" />
        <path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" />
        <path
          data-part="page"
          style={{ ...around(12, 12), opacity: 0 }}
          d="M12 7a4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3"
        />
      </>
    ),
    moves: [
      {
        part: "page",
        frames: [
          { transform: "skewY(0deg) scaleX(1)", opacity: 1 },
          { transform: "skewY(-16deg) scaleX(0.4)", opacity: 1, offset: 0.36 },
          { transform: "skewY(16deg) scaleX(-0.4)", opacity: 1, offset: 0.64 },
          { transform: "skewY(0deg) scaleX(-1)", opacity: 1 },
        ],
        ms: 720,
        easing: "linear",
      },
    ],
  },
  // The ribbon is pulled up and drops back between the pages
  bookmark: {
    shape: (
      <path data-part="ribbon" style={around(12, 3)} d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />
    ),
    moves: [
      {
        part: "ribbon",
        frames: [
          { transform: "translateY(0) scaleY(1)" },
          { transform: "translateY(-3px) scaleY(0.9)", offset: 0.32 },
          { transform: "translateY(0.6px) scaleY(1.08)", offset: 0.66 },
          { transform: "translateY(0) scaleY(1)" },
        ],
        ms: 560,
        easing: "ease-in-out",
      },
    ],
  },
  // The clock is wound back: once round for the long hand, a little for the short one
  history: {
    shape: (
      <>
        <g data-part="ring" style={around(12, 12)}>
          <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
          <path d="M3 3v5h5" />
        </g>
        <path data-part="long" style={around(12, 12)} d="M12 7v5" />
        <path data-part="short" style={around(12, 12)} d="m12 12 4 2" />
      </>
    ),
    moves: [
      { part: "ring", frames: turns(0, -30, 5, 0), ms: 780, easing: "ease-in-out" },
      {
        part: "long",
        frames: [
          { transform: "rotate(0deg)" },
          { transform: "rotate(-372deg)", offset: 0.82 },
          { transform: "rotate(-360deg)" },
        ],
        ms: 860,
        easing: SWING,
      },
      { part: "short", frames: turns(0, -42, 4, 0), ms: 860, easing: "ease-in-out" },
    ],
  },
  // The bars drop and rise to their value
  chart: {
    shape: (
      <>
        <line data-part="a" style={around(6, 20)} x1="6" x2="6" y1="20" y2="14" />
        <line data-part="b" style={around(12, 20)} x1="12" x2="12" y1="20" y2="4" />
        <line data-part="c" style={around(18, 20)} x1="18" x2="18" y1="20" y2="10" />
      </>
    ),
    moves: ["a", "b", "c"].map((part, i) => ({ part, frames: grows(1, 0.16, 1.12, 1), ms: 560, delay: i * 80 })),
  },
  // The question wobbles on its dot
  help: {
    shape: (
      <>
        <circle cx="12" cy="12" r="10" />
        <path data-part="hook" style={around(12, 15)} d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
        <path data-part="dot" d="M12 17h.01" />
      </>
    ),
    moves: [
      { part: "hook", frames: turns(0, -20, 14, -6, 0), ms: 720, easing: "ease-in-out" },
      {
        part: "dot",
        frames: [{ transform: "none" }, { transform: "translateY(-1.6px)" }, { transform: "none" }],
        ms: 300,
        delay: 260,
        easing: "ease-in-out",
      },
    ],
  },
};

/**
 * A sidebar icon that does what it stands for: once when the pointer reaches
 * its link, and once when its page is chosen. A run always plays to its end,
 * so sweeping over the list never leaves an icon cut off.
 */
export function NavIcon({ name, active, className }: { name: NavIconName; active: boolean; className?: string }) {
  const ref = React.useRef<SVGSVGElement>(null);
  const running = React.useRef(false);

  const play = React.useCallback(() => {
    const icon = ref.current;
    if (!icon || running.current || prefersCalmMotion()) return;

    const runs = FIGURES[name].moves.flatMap(({ part, frames, ms, delay = 0, easing = SETTLE }) => {
      const piece = icon.querySelector(`[data-part="${part}"]`);
      return piece ? [piece.animate(frames, { duration: ms, delay, easing })] : [];
    });
    running.current = true;
    void Promise.allSettled(runs.map((run) => run.finished)).then(() => {
      running.current = false;
    });
  }, [name]);

  React.useEffect(() => {
    const link = ref.current?.closest("a");
    if (!link) return;
    // A finger has no hover: on touch the icon plays when its page is chosen
    const onEnter = (e: PointerEvent) => {
      if (e.pointerType !== "touch") play();
    };
    link.addEventListener("pointerenter", onEnter);
    return () => link.removeEventListener("pointerenter", onEnter);
  }, [play]);

  const wasActive = React.useRef(active);
  React.useEffect(() => {
    if (active && !wasActive.current) play();
    wasActive.current = active;
  }, [active, play]);

  return (
    <svg
      ref={ref}
      width={24}
      height={24}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      style={{ overflow: "visible" }}
    >
      {FIGURES[name].shape}
    </svg>
  );
}
