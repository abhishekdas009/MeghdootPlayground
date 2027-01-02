"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LiquidPill } from "@/components/vfx/liquid-pill";
import { BACKDROP_MOTION, MODAL_MOTION } from "@/lib/motion";
import {
  SlidersHorizontal,
  X,
  RotateCcw,
  Check,
  Maximize2,
  Minimize2,
  AlignJustify,
  Type,
  Eye,
  Sparkles,
  SunMedium,
  Contrast,
  PanelLeft,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/store/ui-store";
import { ACCENT_COLORS, useThemeStore, type AccentColor } from "@/lib/theme-store";
import {
  ERGONOMICS_PRESETS,
  countCustomizedErgonomics,
  detectMatchingPreset,
  type ErgonomicsContentWidth,
  type ErgonomicsContrastMode,
  type ErgonomicsDensity,
  type ErgonomicsMotionComfort,
  type ErgonomicsSurfaceStyle,
  type ErgonomicsTextScale,
  type ErgonomicsWarmthLevel,
} from "@/lib/visual-ergonomics";

export function ErgonomicsModal() {
  const ergonomicsModalOpen = useUIStore((s) => s.ergonomicsModalOpen);
  const setErgonomicsModalOpen = useUIStore((s) => s.setErgonomicsModalOpen);
  const ergonomics = useUIStore((s) => s.ergonomics);
  const updateVisualErgonomics = useUIStore((s) => s.updateVisualErgonomics);
  const resetVisualErgonomics = useUIStore((s) => s.resetVisualErgonomics);
  const sidebarCollapsed = useUIStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);

  const { accentColor, setAccentColor } = useThemeStore();

  React.useEffect(() => {
    if (!ergonomicsModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setErgonomicsModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [ergonomicsModalOpen, setErgonomicsModalOpen]);

  const activePreset = React.useMemo(
    () => detectMatchingPreset(ergonomics),
    [ergonomics]
  );
  const customizedCount = React.useMemo(
    () => countCustomizedErgonomics(ergonomics),
    [ergonomics]
  );

  return (
    <AnimatePresence>
      {ergonomicsModalOpen && <div
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
        role="dialog"
        aria-modal="true"
        aria-label="Visual Ergonomics and Density Controls"
      >
        {/* Backdrop */}
        <motion.div
          {...BACKDROP_MOTION}
          onClick={() => setErgonomicsModalOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm"
        />

        {/* Studio Modal Window */}
        <motion.div
          {...MODAL_MOTION}
          className="relative w-full max-w-4xl max-h-[92dvh] flex flex-col rounded-3xl border border-slate-200/80 dark:border-white/15 bg-white/95 dark:bg-[#080d19]/95 backdrop-blur-3xl shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-200/80 dark:border-white/[0.08] bg-slate-50/60 dark:bg-white/[0.02]">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-10 w-10 shrink-0 rounded-2xl bg-gradient-to-br from-sky-400 via-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-blue-500/25">
                <SlidersHorizontal className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-black tracking-tight text-slate-900 dark:text-white">
                    Visual Ergonomics &amp; Density Controls
                  </h2>
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 whitespace-nowrap">
                    Alt + E
                  </span>
                  {customizedCount > 0 && (
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 whitespace-nowrap">
                      {customizedCount} Active Customization{customizedCount === 1 ? "" : "s"}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Tune layout spacing, content width, typography scale, glass surfaces, contrast, and motion comfort workspace-wide.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setErgonomicsModalOpen(false)}
              className="h-8 w-8 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/[0.08] text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              aria-label="Close ergonomics studio"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6 text-xs">
            {/* 1. One-Click Ergonomic Presets */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-extrabold uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-sky-500" />
                  One-Click Ergonomic Profiles
                </h3>
                <span className="text-[11px] text-muted-foreground">
                  Applies immediately across all pages
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {ERGONOMICS_PRESETS.map((preset) => {
                  const isActive = activePreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        updateVisualErgonomics(preset.settings);
                        toast.success(`Applied "${preset.label}" ergonomic profile`);
                      }}
                      className={cn(
                        "text-left p-3 rounded-2xl border transition-all flex flex-col justify-between gap-2 cursor-pointer",
                        isActive
                          ? "bg-blue-600/12 border-blue-500 shadow-sm ring-1 ring-blue-500/30"
                          : "bg-slate-50/80 dark:bg-white/[0.02] border-slate-200/80 dark:border-white/[0.08] hover:border-blue-500/40"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2 w-full">
                        <span className="font-extrabold text-foreground text-xs">
                          {preset.label}
                        </span>
                        <span
                          className={cn(
                            "text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full border",
                            isActive
                              ? "bg-blue-600 text-white border-blue-600"
                              : "bg-muted text-muted-foreground border-border/70"
                          )}
                        >
                          {preset.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        {preset.tagline}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 2. Density & Layout Width */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2 border-t border-border/60">
              {/* Density Cards */}
              <div className="lg:col-span-7 space-y-2.5">
                <label className="text-[11px] font-extrabold uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                  <AlignJustify className="h-3.5 w-3.5 text-sky-500" />
                  Information &amp; Table Density
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      {
                        id: "compact",
                        label: "Compact",
                        hint: "High data capacity",
                        bars: [3, 3, 3, 3],
                        gap: "gap-1",
                      },
                      {
                        id: "comfortable",
                        label: "Comfortable",
                        hint: "Balanced rhythm",
                        bars: [4, 4, 4],
                        gap: "gap-1.5",
                      },
                      {
                        id: "spacious",
                        label: "Spacious",
                        hint: "Relaxed whitespace",
                        bars: [5, 5],
                        gap: "gap-2.5",
                      },
                    ] as Array<{
                      id: ErgonomicsDensity;
                      label: string;
                      hint: string;
                      bars: number[];
                      gap: string;
                    }>
                  ).map((opt) => {
                    const active = ergonomics.density === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateVisualErgonomics({ density: opt.id })}
                        className={cn(
                          "p-3 rounded-2xl border text-left transition-all flex flex-col gap-2 cursor-pointer",
                          active
                            ? "bg-blue-600/12 border-blue-500 shadow-sm"
                            : "bg-slate-50/70 dark:bg-white/[0.02] border-border/70 hover:border-blue-500/40"
                        )}
                      >
                        <div className={cn("h-10 w-full rounded-lg bg-slate-200/70 dark:bg-white/[0.05] p-1.5 flex flex-col justify-center", opt.gap)}>
                          {opt.bars.map((h, i) => (
                            <div
                              key={i}
                              className={cn(
                                "w-full rounded-sm",
                                active ? "bg-blue-500/70" : "bg-slate-400/45 dark:bg-white/20"
                              )}
                              style={{ height: `${h}px` }}
                            />
                          ))}
                        </div>
                        <div>
                          <div className="font-extrabold text-foreground flex items-center justify-between">
                            <span>{opt.label}</span>
                            {active && <Check className="h-3.5 w-3.5 text-blue-500" />}
                          </div>
                          <div className="text-[10px] text-muted-foreground">{opt.hint}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Width & Sidebar Lock */}
              <div className="lg:col-span-5 space-y-3">
                <label className="text-[11px] font-extrabold uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                  <Maximize2 className="h-3.5 w-3.5 text-sky-500" />
                  Canvas Content Width
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "focused", label: "Focused", icon: Minimize2 },
                      { id: "wide", label: "Wide", icon: AlignJustify },
                      { id: "full", label: "Full Bleed", icon: Maximize2 },
                    ] as Array<{
                      id: ErgonomicsContentWidth;
                      label: string;
                      icon: React.ComponentType<{ className?: string }>;
                    }>
                  ).map((w) => {
                    const Icon = w.icon;
                    const active = ergonomics.contentWidth === w.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => updateVisualErgonomics({ contentWidth: w.id })}
                        className={cn(
                          "relative px-2.5 py-2.5 rounded-xl border font-bold flex flex-col items-center gap-1 transition-colors cursor-pointer",
                          active
                            ? "z-10 text-white border-transparent"
                            : "z-0 bg-slate-50/70 dark:bg-white/[0.02] border-border/70 text-foreground hover:border-blue-500/40"
                        )}
                      >
                        {active && <LiquidPill id="ergonomicsWidth" className="absolute -inset-px -z-10 rounded-xl bg-blue-600 shadow-sm" />}
                        <Icon className="h-3.5 w-3.5" />
                        <span className="text-[11px]">{w.label}</span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={toggleSidebar}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-slate-50/70 dark:bg-white/[0.02] border border-border/70 hover:border-blue-500/40 transition-all cursor-pointer"
                >
                  <span className="flex items-center gap-2 font-bold text-foreground">
                    <PanelLeft className="h-3.5 w-3.5 text-sky-500" />
                    Navigation Sidebar Mode
                  </span>
                  <span className="text-[11px] font-mono font-bold text-primary">
                    {sidebarCollapsed ? "Auto-Minimized" : "Pinned Open"}
                  </span>
                </button>
              </div>
            </section>

            {/* 3. Typography, Surfaces, Motion, Contrast & Eye Care */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2 border-t border-border/60">
              {/* Text Scale */}
              <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-white/[0.02] border border-border/70 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-foreground flex items-center gap-1.5">
                    <Type className="h-3.5 w-3.5 text-sky-500" />
                    Text &amp; UI Scale
                  </span>
                  <span className="font-mono text-[11px] font-bold text-primary">
                    {ergonomics.textScale}%
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {([95, 100, 105, 112] as ErgonomicsTextScale[]).map((scale) => (
                    <button
                      key={scale}
                      type="button"
                      onClick={() => updateVisualErgonomics({ textScale: scale })}
                      className={cn(
                        "relative py-1.5 rounded-lg border font-mono text-[11px] font-bold cursor-pointer transition-colors",
                        ergonomics.textScale === scale
                          ? "z-10 text-white border-transparent"
                          : "z-0 bg-background text-muted-foreground border-border/70 hover:text-foreground"
                      )}
                    >
                      {ergonomics.textScale === scale && (
                        <LiquidPill id="ergonomicsTextScale" className="absolute -inset-px -z-10 rounded-lg bg-blue-600" />
                      )}
                      {scale}%
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-muted-foreground">
                  Adjusts global rem typography scale across cards, inputs, and tables.
                </p>
              </div>

              {/* Surface Finish */}
              <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-white/[0.02] border border-border/70 space-y-2.5">
                <span className="font-extrabold text-foreground flex items-center gap-1.5">
                  <Eye className="h-3.5 w-3.5 text-sky-500" />
                  Card Surface Finish
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: "glass", label: "Glass" },
                      { id: "frosted", label: "Frosted" },
                      { id: "crisp", label: "Crisp Solid" },
                    ] as Array<{ id: ErgonomicsSurfaceStyle; label: string }>
                  ).map((sf) => (
                    <button
                      key={sf.id}
                      type="button"
                      onClick={() => updateVisualErgonomics({ surfaceStyle: sf.id })}
                      className={cn(
                        "relative py-1.5 px-2 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors",
                        ergonomics.surfaceStyle === sf.id
                          ? "z-10 text-white border-transparent"
                          : "z-0 bg-background text-muted-foreground border-border/70 hover:text-foreground"
                      )}
                    >
                      {ergonomics.surfaceStyle === sf.id && (
                        <LiquidPill id="ergonomicsSurface" className="absolute -inset-px -z-10 rounded-lg bg-blue-600" />
                      )}
                      {sf.label}
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-muted-foreground">
                  Choose Crisp Solid to eliminate glass blur on bright monitors or boost GPU battery life.
                </p>
              </div>

              {/* Contrast & Focus Rings */}
              <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-white/[0.02] border border-border/70 space-y-2.5">
                <span className="font-extrabold text-foreground flex items-center gap-1.5">
                  <Contrast className="h-3.5 w-3.5 text-sky-500" />
                  Borders &amp; Focus Visibility
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: "standard", label: "Standard" },
                      { id: "high", label: "High Contrast" },
                    ] as Array<{ id: ErgonomicsContrastMode; label: string }>
                  ).map((ct) => (
                    <button
                      key={ct.id}
                      type="button"
                      onClick={() => updateVisualErgonomics({ contrastMode: ct.id })}
                      className={cn(
                        "relative py-1.5 px-2 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors",
                        ergonomics.contrastMode === ct.id
                          ? "z-10 text-white border-transparent"
                          : "z-0 bg-background text-muted-foreground border-border/70 hover:text-foreground"
                      )}
                    >
                      {ergonomics.contrastMode === ct.id && (
                        <LiquidPill id="ergonomicsContrast" className="absolute -inset-px -z-10 rounded-lg bg-blue-600" />
                      )}
                      {ct.label}
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-muted-foreground">
                  Sharpens input boundaries, keyboard focus rings, and alternating table rows.
                </p>
              </div>

              {/* Motion Comfort */}
              <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-white/[0.02] border border-border/70 space-y-2.5">
                <span className="font-extrabold text-foreground flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-sky-500" />
                  Motion &amp; 3D Tilt
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: "full", label: "Full 120Hz" },
                      { id: "system", label: "OS Sync" },
                      { id: "reduced", label: "Reduced" },
                    ] as Array<{ id: ErgonomicsMotionComfort; label: string }>
                  ).map((mo) => (
                    <button
                      key={mo.id}
                      type="button"
                      onClick={() => updateVisualErgonomics({ motionComfort: mo.id })}
                      className={cn(
                        "relative py-1.5 px-2 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors",
                        ergonomics.motionComfort === mo.id
                          ? "z-10 text-white border-transparent"
                          : "z-0 bg-background text-muted-foreground border-border/70 hover:text-foreground"
                      )}
                    >
                      {ergonomics.motionComfort === mo.id && (
                        <LiquidPill id="ergonomicsMotion" className="absolute -inset-px -z-10 rounded-lg bg-blue-600" />
                      )}
                      {mo.label}
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-muted-foreground">
                  Disables hover tilt, shimmer sweeps, and rapid transitions when reduced.
                </p>
              </div>

              {/* Warm Eye-Care Comfort */}
              <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-white/[0.02] border border-border/70 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-foreground flex items-center gap-1.5">
                    <SunMedium className="h-3.5 w-3.5 text-amber-500" />
                    Warm Eye Comfort
                  </span>
                  <span className="font-mono text-[11px] font-bold text-amber-600 dark:text-amber-400">
                    {ergonomics.warmEyeCare === 0 ? "Off" : `${ergonomics.warmEyeCare}%`}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {([0, 15, 30, 45] as ErgonomicsWarmthLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => updateVisualErgonomics({ warmEyeCare: lvl })}
                      className={cn(
                        "relative py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors",
                        ergonomics.warmEyeCare === lvl
                          ? "z-10 text-white border-transparent"
                          : "z-0 bg-background text-muted-foreground border-border/70 hover:text-foreground"
                      )}
                    >
                      {ergonomics.warmEyeCare === lvl && (
                        <LiquidPill id="ergonomicsWarmth" className="absolute -inset-px -z-10 rounded-lg bg-amber-500" />
                      )}
                      {lvl === 0 ? "Off" : `${lvl}%`}
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-muted-foreground">
                  Applies a gentle warm tint over bright whites during extended night shifts.
                </p>
              </div>

              {/* Accent Color Palette */}
              <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-white/[0.02] border border-border/70 space-y-2.5">
                <span className="font-extrabold text-foreground block">
                  Primary Accent Color
                </span>
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  {(Object.keys(ACCENT_COLORS) as AccentColor[]).map((key) => {
                    const color = ACCENT_COLORS[key];
                    const selected = accentColor === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setAccentColor(key)}
                        className={cn(
                          "flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-all cursor-pointer",
                          selected
                            ? "border-foreground/40 bg-background shadow-xs text-foreground"
                            : "border-border/70 text-muted-foreground hover:text-foreground"
                        )}
                      >
                        <span
                          className="h-3 w-3 rounded-full shrink-0 border border-black/15 dark:border-white/20"
                          style={{ backgroundColor: color.hex }}
                        />
                        <span>{color.label}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[10px] text-muted-foreground">
                  Syncs buttons, focus outlines, and active navigation highlights.
                </p>
              </div>
            </section>
          </div>

          {/* Footer */}
          <div className="border-t border-slate-200/80 dark:border-white/[0.08] px-6 py-4 bg-slate-50/80 dark:bg-[#060a14]/90 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                resetVisualErgonomics();
                toast.info("Restored Balanced Studio visual ergonomics.");
              }}
              className="h-8.5 px-3 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/[0.06] text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset to Balanced Default</span>
            </button>

            <div className="flex items-center gap-3 ml-auto">
              <span className="hidden sm:inline text-[11px] font-mono text-muted-foreground">
                {ergonomics.density} · {ergonomics.contentWidth} · {ergonomics.textScale}% · {ergonomics.surfaceStyle}
              </span>
              <button
                type="button"
                onClick={() => setErgonomicsModalOpen(false)}
                className="h-8.5 px-4 rounded-xl bg-[#0176D3] hover:bg-blue-600 text-white font-bold text-xs shadow-sm shadow-blue-500/25 active:scale-95 transition-all cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </motion.div>
      </div>}
    </AnimatePresence>
  );
}
