"use client";

import * as React from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { cn } from "@/lib/utils";
import { EASE_120HZ, GLASS_TAB_SPRING } from "@/lib/motion";
import { LiquidPill } from "@/components/vfx/liquid-pill";
import { RollingNumber } from "@/components/vfx/rolling-number";
import { prefersCalmMotion } from "@/lib/vfx-bus";

/* -------------------------------------------------------------------------- */
/* AnimatedNumber — Mechanical odometer digits                                */
/* -------------------------------------------------------------------------- */

export function AnimatedNumber({ value, className }: { value: number; className?: string }) {
  return <RollingNumber value={value} className={className} />;
}

/* -------------------------------------------------------------------------- */
/* GlassSpotlightCard — Cursor-tracking sapphire liquid glass card            */
/* -------------------------------------------------------------------------- */

/** Where the pointer leans the plate, -1 to 1 on each axis, already sprung. */
const TiltContext = React.createContext<{ x: MotionValue<number>; y: MotionValue<number> } | null>(null);

const TILT_SPRING = { stiffness: 210, damping: 24, mass: 0.7 };
const TILT_DEGREES = 5;
/** Pressing is quick and firm; the plate comes back up with a little life in it. */
const PRESS_SPRING = { stiffness: 520, damping: 26, mass: 0.6 };
/** A tilted card's box keeps changing, so it is measured now and then instead of on every move. */
const RECT_LIFETIME = 400;

/** Perspective only while leaning: at rest the card drops its 3D layer, so its text stays sharp. */
function tiltTransform(latest: Record<string, unknown>, generated: string) {
  const isFlat = (angle: unknown) => Math.abs(parseFloat(String(angle ?? 0))) < 0.01;
  if (!isFlat(latest.rotateX) || !isFlat(latest.rotateY)) return `perspective(900px) ${generated}`;
  return generated.replace(/rotate[XY]\([^)]*\)/g, "").trim() || "none";
}

/**
 * Content that floats above an interactive GlassSpotlightCard: it slides a few
 * pixels further than the plate as it tilts, which is what reads as depth.
 * Negative depth sits behind the glass.
 */
export function GlassDepth({
  depth = 6,
  className,
  children,
}: {
  depth?: number;
  className?: string;
  children: React.ReactNode;
}) {
  const tilt = React.useContext(TiltContext);
  const still = useMotionValue(0);
  const x = useTransform(tilt?.x ?? still, (v) => v * depth);
  const y = useTransform(tilt?.y ?? still, (v) => v * depth);
  return (
    <motion.div className={className} style={{ x, y }}>
      {children}
    </motion.div>
  );
}

export interface GlassSpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
  interactive?: boolean;
  delay?: number;
}

/**
 * Frosted glass container featuring a subtle cursor-tracking sapphire radial
 * highlight and top specular rim for high-craft UI depth. Interactive cards
 * tilt towards the pointer like a plate balanced on its centre, so the surface
 * never slides out from under the cursor, and give way where they are pressed.
 */
export function GlassSpotlightCard({
  children,
  className,
  spotlightColor = "rgba(56, 189, 248, 0.14)",
  interactive = false,
  delay = 0,
}: GlassSpotlightCardProps) {
  const mouseX = useMotionValue(-300);
  const mouseY = useMotionValue(-300);

  const leanX = useMotionValue(0);
  const leanY = useMotionValue(0);
  const tiltX = useSpring(leanX, TILT_SPRING);
  const tiltY = useSpring(leanY, TILT_SPRING);
  const pressed = useMotionValue(0);
  const press = useSpring(pressed, PRESS_SPRING);
  const rotateX = useTransform([tiltY, press], ([v, p]: number[]) => v! * (1 + p! * 0.7) * -TILT_DEGREES);
  const rotateY = useTransform([tiltX, press], ([v, p]: number[]) => v! * (1 + p! * 0.7) * TILT_DEGREES);
  const scale = useTransform(press, (p) => 1 - p * 0.022);
  const tilt = React.useMemo(() => (interactive ? { x: tiltX, y: tiltY } : null), [interactive, tiltX, tiltY]);
  const box = React.useRef<{ rect: DOMRect; at: number } | null>(null);

  const handlePointerMove = React.useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === "touch") return;
      const now = performance.now();
      if (!box.current || now - box.current.at > RECT_LIFETIME) {
        box.current = { rect: e.currentTarget.getBoundingClientRect(), at: now };
      }
      const { rect } = box.current;
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      mouseX.set(px);
      mouseY.set(py);
      if (!interactive || prefersCalmMotion()) return;
      leanX.set((px / rect.width) * 2 - 1);
      leanY.set((py / rect.height) * 2 - 1);
    },
    [interactive, leanX, leanY, mouseX, mouseY]
  );

  const handlePointerDown = React.useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!interactive || e.button !== 0 || prefersCalmMotion()) return;
      pressed.set(1);
    },
    [interactive, pressed]
  );

  const handlePointerUp = React.useCallback(() => pressed.set(0), [pressed]);

  const handlePointerLeave = React.useCallback(() => {
    box.current = null;
    leanX.set(0);
    leanY.set(0);
    pressed.set(0);
  }, [leanX, leanY, pressed]);

  return (
    <motion.div
      initial={{ opacity: 0.9, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, delay: Math.min(delay, 0.12), ease: EASE_120HZ }}
      style={interactive ? { rotateX, rotateY, scale } : undefined}
      transformTemplate={interactive ? tiltTransform : undefined}
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      className={cn(
        "app-card group relative overflow-hidden rounded-3xl",
        interactive && "cursor-pointer",
        className
      )}
    >
      {/* Top specular inner highlight */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px glass-shimmer-line opacity-80" />

      {/* Pool of light under the pointer: painted once, then only moved */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -left-60 -top-60 z-0 h-[480px] w-[480px] opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-hover:will-change-transform"
        style={{
          x: mouseX,
          y: mouseY,
          background: `radial-gradient(circle closest-side, ${spotlightColor}, transparent)`,
        }}
      />

      <TiltContext.Provider value={tilt}>
        <div className="relative z-10 flex h-full flex-col">{children}</div>
      </TiltContext.Provider>
    </motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/* GlassHero — Cohesive frosted glass header banner with subtle aura          */
/* -------------------------------------------------------------------------- */

export interface GlassHeroProps {
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  title: React.ReactNode;
  highlight?: string;
  description: string;
  actions?: React.ReactNode;
  footer?: React.ReactNode;
  watermark?: string;
  className?: string;
}

/**
 * Architectural frosted glass hero banner shared across application modules.
 * Preserves pure white & sapphire blue palette with ambient radial depth.
 */
export function GlassHero({
  icon: Icon,
  badge,
  title,
  highlight,
  description,
  actions,
  footer,
  watermark,
  className,
}: GlassHeroProps) {
  return (
    <motion.section
      initial={{ opacity: 0.9, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: EASE_120HZ }}
      className={cn(
        "page-hero relative flex flex-col gap-5 overflow-hidden rounded-3xl",
        className
      )}
    >
      {/* Top specular rim */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px glass-shimmer-line" />

      {/* Ambient monochrome sapphire glass orbs */}
      <div className="pointer-events-none absolute -top-32 -right-28 h-80 w-80 rounded-full bg-sky-500/10 blur-3xl dark:bg-sky-400/[0.12]" />
      <div className="pointer-events-none absolute -bottom-32 -left-24 h-72 w-72 rounded-full bg-blue-600/10 blur-3xl dark:bg-blue-500/[0.08]" />

      {/* Subtle watermark typography */}
      {watermark && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-6 top-3 z-0 select-none overflow-hidden opacity-40 dark:opacity-25 hidden sm:block"
        >
          <span className="whitespace-nowrap text-[46px] lg:text-[64px] font-black leading-none tracking-tighter bg-gradient-to-b from-blue-500/30 to-transparent dark:from-sky-300/25 dark:to-transparent bg-clip-text text-transparent">
            {watermark}
          </span>
        </div>
      )}

      <div className="relative z-10 flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex items-start gap-4 min-w-0 flex-1">
          <motion.div
            whileHover={{ scale: 1.06, rotate: -3 }}
            transition={GLASS_TAB_SPRING}
            className="liquid-blob flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 via-blue-600 to-blue-700 text-white shadow-[0_8px_24px_rgba(2,132,199,0.38)] ring-1 ring-white/30"
          >
            <Icon className="h-6 w-6 sm:h-7 sm:w-7" />
          </motion.div>
          <div className="min-w-0 flex-1 space-y-1.5">
            {badge && (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/25 bg-blue-500/10 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest text-blue-700 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300 backdrop-blur-md whitespace-nowrap">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-500 dark:bg-sky-400 animate-pulse shrink-0" />
                <span>{badge}</span>
              </div>
            )}
            <h1 className="!text-2xl sm:!text-3xl font-black tracking-tight text-slate-950 dark:text-white leading-tight">
              {title}{" "}
              {highlight && (
                <span className="bg-gradient-to-r from-blue-600 via-sky-500 to-blue-700 dark:from-sky-300 dark:via-blue-400 dark:to-white bg-clip-text text-transparent">
                  {highlight}
                </span>
              )}
            </h1>
            <p className="max-w-2xl !text-xs sm:!text-sm font-medium text-slate-600 dark:text-slate-300/90 leading-relaxed">
              {description}
            </p>
          </div>
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2.5 max-w-full shrink-0">{actions}</div>
        )}
      </div>

      {footer && (
        <div className="relative z-10 border-t border-slate-200/70 dark:border-white/[0.08] pt-4">
          {footer}
        </div>
      )}
    </motion.section>
  );
}

/* -------------------------------------------------------------------------- */
/* GlassTabRail — Spring-animated segmented switcher with layoutId indicator  */
/* -------------------------------------------------------------------------- */

export interface GlassTabItem<T extends string = string> {
  id: T;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  badge?: string | number | null;
}

export function GlassTabRail<T extends string>({
  items,
  value,
  onChange,
  layoutId,
  className,
  size = "md",
}: {
  items: GlassTabItem<T>[];
  value: T;
  onChange: (next: T) => void;
  layoutId: string;
  className?: string;
  size?: "sm" | "md";
}) {
  return (
    <div
      role="tablist"
      className={cn(
        "glass-mode-toggle inline-flex flex-wrap sm:flex-nowrap items-center gap-1 p-1.5 relative",
        size === "sm" ? "rounded-xl" : "rounded-2xl",
        className
      )}
    >
      {items.map((item) => {
        const active = item.id === value;
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            role="tab"
            aria-selected={active}
            type="button"
            onClick={() => onChange(item.id)}
            className={cn(
              "relative z-10 flex items-center justify-center gap-2 font-bold transition-colors duration-200 cursor-pointer whitespace-nowrap select-none",
              size === "sm"
                ? "px-3 py-1.5 text-xs rounded-lg"
                : "px-4 py-2 text-xs sm:text-sm rounded-xl",
              active
                ? "text-white font-extrabold"
                : "text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white"
            )}
          >
            {active && (
              <LiquidPill
                id={layoutId}
                className={cn(
                  "absolute inset-0 -z-10 bg-gradient-to-r from-sky-400 via-blue-600 to-blue-700 border border-sky-300/40 shadow-[0_4px_16px_rgba(2,132,199,0.42),inset_0_1px_0_rgba(255,255,255,0.35)]",
                  size === "sm" ? "rounded-lg" : "rounded-xl"
                )}
              />
            )}
            {Icon && (
              <Icon
                className={cn(
                  "h-3.5 w-3.5 sm:h-4 sm:w-4 transition-colors",
                  active ? "text-white" : "text-blue-600 dark:text-sky-400"
                )}
              />
            )}
            <span>{item.label}</span>
            {item.badge !== undefined && item.badge !== null && (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-black leading-none transition-colors",
                  active
                    ? "bg-white/20 text-white border border-white/30"
                    : "bg-blue-500/10 text-blue-700 dark:bg-sky-500/15 dark:text-sky-300 border border-blue-500/20"
                )}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
