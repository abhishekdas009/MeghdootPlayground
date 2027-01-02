"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const POUR = { type: "spring" as const, bounce: 0.16, duration: 0.95 };

/**
 * The fill of a progress track, poured rather than stretched: the liquid slides
 * in whole (so its rounded front stays round), runs slightly past the mark and
 * settles. Put it inside a track that is `overflow-hidden` and has a height.
 */
export function LiquidBar({
  percent,
  className,
  delay = 0,
}: {
  percent: number;
  className?: string;
  delay?: number;
}) {
  const level = Math.min(100, Math.max(0, Number.isFinite(percent) ? percent : 0));
  return (
    <motion.div
      aria-hidden="true"
      initial={{ x: "-100%" }}
      animate={{ x: `${level - 100}%` }}
      transition={{ ...POUR, delay }}
      className={cn("liquid-bar h-full w-full rounded-full", className)}
    />
  );
}