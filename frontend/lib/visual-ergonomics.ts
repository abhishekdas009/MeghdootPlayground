import type { StorageLike } from "@/lib/daily-report-preferences";

export type ErgonomicsDensity = "compact" | "comfortable" | "spacious";
export type ErgonomicsContentWidth = "focused" | "wide" | "full";
export type ErgonomicsTextScale = 95 | 100 | 105 | 112;
export type ErgonomicsSurfaceStyle = "glass" | "frosted" | "crisp";
export type ErgonomicsMotionComfort = "full" | "system" | "reduced";
export type ErgonomicsContrastMode = "standard" | "high";
export type ErgonomicsWarmthLevel = 0 | 15 | 30 | 45;

export interface VisualErgonomicsSettings {
  version: 1;
  density: ErgonomicsDensity;
  contentWidth: ErgonomicsContentWidth;
  textScale: ErgonomicsTextScale;
  surfaceStyle: ErgonomicsSurfaceStyle;
  motionComfort: ErgonomicsMotionComfort;
  contrastMode: ErgonomicsContrastMode;
  warmEyeCare: ErgonomicsWarmthLevel;
  updatedAt?: string;
}

export type ErgonomicsPresetId =
  | "balanced"
  | "data-dense"
  | "executive-reading"
  | "night-focus";

export interface ErgonomicsPreset {
  id: ErgonomicsPresetId;
  label: string;
  tagline: string;
  badge: string;
  settings: Omit<VisualErgonomicsSettings, "version" | "updatedAt">;
}

export const VISUAL_ERGONOMICS_STORAGE_KEY = "meghdoot_visual_ergonomics_v1";

export const DEFAULT_VISUAL_ERGONOMICS: VisualErgonomicsSettings = {
  version: 1,
  density: "comfortable",
  contentWidth: "wide",
  textScale: 100,
  surfaceStyle: "glass",
  motionComfort: "full",
  contrastMode: "standard",
  warmEyeCare: 0,
};

export const ERGONOMICS_PRESETS: ErgonomicsPreset[] = [
  {
    id: "balanced",
    label: "Balanced Studio",
    tagline: "Standard Liquid Glass spacing and 120Hz motion clarity",
    badge: "Default",
    settings: {
      density: "comfortable",
      contentWidth: "wide",
      textScale: 100,
      surfaceStyle: "glass",
      motionComfort: "full",
      contrastMode: "standard",
      warmEyeCare: 0,
    },
  },
  {
    id: "data-dense",
    label: "Data Dense",
    tagline: "Compact padding and full-bleed width for wide tables & SOQL batches",
    badge: "Power Ops",
    settings: {
      density: "compact",
      contentWidth: "full",
      textScale: 95,
      surfaceStyle: "frosted",
      motionComfort: "full",
      contrastMode: "standard",
      warmEyeCare: 0,
    },
  },
  {
    id: "executive-reading",
    label: "Executive Reading",
    tagline: "Spacious typography, focused reading column, and high-contrast borders",
    badge: "Readable",
    settings: {
      density: "spacious",
      contentWidth: "focused",
      textScale: 105,
      surfaceStyle: "frosted",
      motionComfort: "reduced",
      contrastMode: "high",
      warmEyeCare: 15,
    },
  },
  {
    id: "night-focus",
    label: "Night Focus",
    tagline: "Solid blur-free surfaces, reduced motion, and warm blue-light comfort",
    badge: "Low Glare",
    settings: {
      density: "comfortable",
      contentWidth: "wide",
      textScale: 100,
      surfaceStyle: "crisp",
      motionComfort: "reduced",
      contrastMode: "high",
      warmEyeCare: 30,
    },
  },
];

function getSafeStorage(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function pickEnum<T extends string>(val: unknown, allowed: readonly T[], fallback: T): T {
  return typeof val === "string" && (allowed as readonly string[]).includes(val)
    ? (val as T)
    : fallback;
}

function pickNumberEnum<T extends number>(
  val: unknown,
  allowed: readonly T[],
  fallback: T
): T {
  return typeof val === "number" && (allowed as readonly number[]).includes(val)
    ? (val as T)
    : fallback;
}

export function cloneDefaultVisualErgonomics(): VisualErgonomicsSettings {
  return { ...DEFAULT_VISUAL_ERGONOMICS };
}

export function sanitizeVisualErgonomics(raw: unknown): VisualErgonomicsSettings {
  const defaults = cloneDefaultVisualErgonomics();
  const rec =
    raw && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};

  const result: VisualErgonomicsSettings = {
    version: 1,
    density: pickEnum(rec.density, ["compact", "comfortable", "spacious"] as const, defaults.density),
    contentWidth: pickEnum(
      rec.contentWidth,
      ["focused", "wide", "full"] as const,
      defaults.contentWidth
    ),
    textScale: pickNumberEnum(
      rec.textScale,
      [95, 100, 105, 112] as const,
      defaults.textScale
    ),
    surfaceStyle: pickEnum(
      rec.surfaceStyle,
      ["glass", "frosted", "crisp"] as const,
      defaults.surfaceStyle
    ),
    motionComfort: pickEnum(
      rec.motionComfort,
      ["full", "system", "reduced"] as const,
      defaults.motionComfort
    ),
    contrastMode: pickEnum(
      rec.contrastMode,
      ["standard", "high"] as const,
      defaults.contrastMode
    ),
    warmEyeCare: pickNumberEnum(
      rec.warmEyeCare,
      [0, 15, 30, 45] as const,
      defaults.warmEyeCare
    ),
  };

  if (typeof rec.updatedAt === "string" && rec.updatedAt.trim()) {
    result.updatedAt = rec.updatedAt;
  }

  return result;
}

export function loadVisualErgonomics(storage?: StorageLike): VisualErgonomicsSettings {
  const store = getSafeStorage(storage);
  if (!store) return cloneDefaultVisualErgonomics();
  try {
    const raw = store.getItem(VISUAL_ERGONOMICS_STORAGE_KEY);
    if (!raw) return cloneDefaultVisualErgonomics();
    return sanitizeVisualErgonomics(JSON.parse(raw));
  } catch {
    return cloneDefaultVisualErgonomics();
  }
}

export function saveVisualErgonomics(
  settings: VisualErgonomicsSettings,
  storage?: StorageLike
): VisualErgonomicsSettings {
  const sanitized = sanitizeVisualErgonomics({
    ...settings,
    updatedAt: new Date().toISOString(),
  });
  const store = getSafeStorage(storage);
  if (store) {
    try {
      store.setItem(VISUAL_ERGONOMICS_STORAGE_KEY, JSON.stringify(sanitized));
    } catch {
      // Ignore storage quota errors
    }
  }
  return sanitized;
}

export function resetVisualErgonomics(storage?: StorageLike): VisualErgonomicsSettings {
  const store = getSafeStorage(storage);
  if (store) {
    try {
      store.removeItem(VISUAL_ERGONOMICS_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  return cloneDefaultVisualErgonomics();
}

export function detectMatchingPreset(
  settings: VisualErgonomicsSettings
): ErgonomicsPresetId | null {
  for (const preset of ERGONOMICS_PRESETS) {
    const s = preset.settings;
    if (
      settings.density === s.density &&
      settings.contentWidth === s.contentWidth &&
      settings.textScale === s.textScale &&
      settings.surfaceStyle === s.surfaceStyle &&
      settings.motionComfort === s.motionComfort &&
      settings.contrastMode === s.contrastMode &&
      settings.warmEyeCare === s.warmEyeCare
    ) {
      return preset.id;
    }
  }
  return null;
}

export function countCustomizedErgonomics(settings: VisualErgonomicsSettings): number {
  const keys: Array<
    keyof Pick<
      VisualErgonomicsSettings,
      | "density"
      | "contentWidth"
      | "textScale"
      | "surfaceStyle"
      | "motionComfort"
      | "contrastMode"
      | "warmEyeCare"
    >
  > = [
    "density",
    "contentWidth",
    "textScale",
    "surfaceStyle",
    "motionComfort",
    "contrastMode",
    "warmEyeCare",
  ];

  let count = 0;
  for (const key of keys) {
    if (settings[key] !== DEFAULT_VISUAL_ERGONOMICS[key]) count++;
  }
  return count;
}

export interface AppliedErgonomicsAttributes {
  density: ErgonomicsDensity;
  width: ErgonomicsContentWidth;
  surface: ErgonomicsSurfaceStyle;
  motion: "full" | "reduced";
  contrast: ErgonomicsContrastMode;
  fontSizePercent: string;
  warmOverlayOpacity: string;
}

export function resolveAppliedErgonomicsAttributes(
  settings: VisualErgonomicsSettings,
  prefersSystemReducedMotion = false
): AppliedErgonomicsAttributes {
  const effectiveReducedMotion =
    settings.motionComfort === "reduced" ||
    (settings.motionComfort === "system" && prefersSystemReducedMotion);

  const warmAlpha =
    settings.warmEyeCare === 0
      ? "0"
      : settings.warmEyeCare === 15
        ? "0.045"
        : settings.warmEyeCare === 30
          ? "0.085"
          : "0.13";

  return {
    density: settings.density,
    width: settings.contentWidth,
    surface: settings.surfaceStyle,
    motion: effectiveReducedMotion ? "reduced" : "full",
    contrast: settings.contrastMode,
    fontSizePercent: `${settings.textScale}%`,
    warmOverlayOpacity: warmAlpha,
  };
}

export function applyVisualErgonomicsToDocument(
  settings: VisualErgonomicsSettings,
  rootElement?: HTMLElement | null
): AppliedErgonomicsAttributes {
  const prefersReduced =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const attrs = resolveAppliedErgonomicsAttributes(settings, prefersReduced);
  const target =
    rootElement ?? (typeof document !== "undefined" ? document.documentElement : null);

  if (target) {
    target.setAttribute("data-density", attrs.density);
    target.setAttribute("data-width", attrs.width);
    target.setAttribute("data-surface", attrs.surface);
    target.setAttribute("data-motion", attrs.motion);
    target.setAttribute("data-contrast", attrs.contrast);
    target.style.fontSize = attrs.fontSizePercent;
    target.style.setProperty("--ergo-warm-opacity", attrs.warmOverlayOpacity);
  }

  return attrs;
}
