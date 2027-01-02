"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/layout/sidebar";
import { VerticalUserRail } from "@/components/layout/vertical-user-rail";
import { AnimatedBackground } from "@/components/shared/animated-background";
import { VfxLayer } from "@/components/vfx/vfx-layer";
import { RouteStream } from "@/components/vfx/route-stream";
import { useHeroTilt } from "@/components/vfx/use-hero-tilt";
import { useRouteArrival } from "@/components/vfx/use-route-arrival";
import { useUIStore } from "@/store/ui-store";
import { ACCENT_COLORS, useThemeStore } from "@/lib/theme-store";
import { measureDisplayRefreshRate } from "@/lib/refresh-rate";
import { cn } from "@/lib/utils";

const MultiTaskingDock = dynamic(
  () => import("@/components/layout/multitasking-dock").then((m) => m.MultiTaskingDock),
  { ssr: false }
);
const KeyboardShortcutsModal = dynamic(
  () => import("@/components/layout/keyboard-shortcuts-modal").then((m) => m.KeyboardShortcutsModal),
  { ssr: false }
);
const WallpaperModal = dynamic(
  () => import("@/components/layout/wallpaper-modal").then((m) => m.WallpaperModal),
  { ssr: false }
);
const UserIdentityModal = dynamic(
  () => import("@/components/layout/user-identity-modal").then((m) => m.UserIdentityModal),
  { ssr: false }
);
const ErgonomicsModal = dynamic(
  () => import("@/components/layout/ergonomics-modal").then((m) => m.ErgonomicsModal),
  { ssr: false }
);

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const sidebarCollapsed = useUIStore((s) => s.sidebarCollapsed);
  const dockOpen = useUIStore((s) => s.dockOpen);
  const shortcutsModalOpen = useUIStore((s) => s.shortcutsModalOpen);
  const wallpaperModalOpen = useUIStore((s) => s.wallpaperModalOpen);
  const ergonomicsModalOpen = useUIStore((s) => s.ergonomicsModalOpen);
  const ergonomics = useUIStore((s) => s.ergonomics);
  const userModalOpen = useUIStore((s) => s.userModalOpen);
  const hydrateUserIdentity = useUIStore((s) => s.hydrateUserIdentity);
  const hydrateVisualErgonomics = useUIStore((s) => s.hydrateVisualErgonomics);
  const accentColor = useThemeStore((s) => s.accentColor);

  const [mountDock, setMountDock] = React.useState(false);
  const [mountShortcuts, setMountShortcuts] = React.useState(false);
  const [mountWallpaper, setMountWallpaper] = React.useState(false);
  const [mountErgonomics, setMountErgonomics] = React.useState(false);
  const [mountUserModal, setMountUserModal] = React.useState(false);

  React.useEffect(() => {
    if (dockOpen) setMountDock(true);
  }, [dockOpen]);

  React.useEffect(() => {
    if (shortcutsModalOpen) setMountShortcuts(true);
  }, [shortcutsModalOpen]);

  React.useEffect(() => {
    if (wallpaperModalOpen) setMountWallpaper(true);
  }, [wallpaperModalOpen]);

  React.useEffect(() => {
    if (ergonomicsModalOpen) setMountErgonomics(true);
  }, [ergonomicsModalOpen]);

  React.useEffect(() => {
    if (userModalOpen) setMountUserModal(true);
  }, [userModalOpen]);

  useHeroTilt();

  const stageRef = React.useRef<HTMLDivElement>(null);
  useRouteArrival(stageRef, pathname);

  // Auto-measure and calibrate refresh rate once on mount
  React.useEffect(() => {
    measureDisplayRefreshRate();
    hydrateUserIdentity();
    hydrateVisualErgonomics();
  }, [hydrateUserIdentity, hydrateVisualErgonomics]);

  // Apply persisted accent color across light and dark modes
  React.useEffect(() => {
    const color = ACCENT_COLORS[accentColor];
    if (!color) return;
    let styleEl = document.getElementById("theme-customizer-style");
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = "theme-customizer-style";
      document.head.appendChild(styleEl);
    }
    styleEl.innerHTML = `
      :root {
        --color-primary: ${color.light} !important;
        --color-primary-foreground: 255 255 255 !important;
      }
      .dark {
        --color-primary: ${color.dark} !important;
        --color-primary-foreground: 255 255 255 !important;
      }
      .sidebar-nav-link--active {
        color: ${color.hex} !important;
      }
    `;
  }, [accentColor]);

  return (
    <div className="app-shell relative min-h-screen overflow-x-clip bg-background text-foreground transition-colors duration-200">
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        {/* Subtle micro-dot grid for frosted glass refraction */}
        <div className="glass-backdrop-grid absolute inset-0 opacity-45 dark:opacity-55" />

        {/* Ambient radial light mode radiance (no expensive runtime CSS blur filter) */}
        <div
          className="absolute inset-0 dark:hidden"
          style={{
            backgroundImage:
              "radial-gradient(ellipse 55% 45% at 10% 5%, rgba(59, 130, 246, 0.08) 0%, transparent 70%), radial-gradient(ellipse 50% 45% at 92% 8%, rgba(56, 189, 248, 0.08) 0%, transparent 70%), radial-gradient(ellipse 55% 45% at 45% 95%, rgba(96, 165, 250, 0.07) 0%, transparent 70%)",
          }}
        />

        {/* Ambient radial dark mode sapphire spotlight aura */}
        <div
          className="hidden dark:block absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(ellipse 55% 45% at 45% 0%, rgba(14, 165, 233, 0.07) 0%, transparent 70%), radial-gradient(ellipse 45% 45% at 92% 65%, rgba(37, 99, 235, 0.05) 0%, transparent 70%)",
          }}
        />
      </div>
      <AnimatedBackground />
      <Header />
      <Sidebar />
      <VerticalUserRail />
      <main
        className={cn(
          "relative z-10 min-w-0 pt-[var(--app-header-height)] transition-[padding] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] md:pr-[78px] lg:pr-[100px] xl:pr-[116px] 2xl:pr-[126px]",
          sidebarCollapsed ? "md:pl-[104px]" : "md:pl-[288px]"
        )}
      >
        <div
          key={pathname}
          ref={stageRef}
          className="ergo-main-inner mx-auto min-h-[calc(100dvh-var(--app-header-height))] w-full max-w-[1920px] px-3 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:px-4 sm:py-5 lg:px-6 lg:py-6 2xl:px-8"
        >
          {children}
        </div>
      </main>
      {ergonomics.warmEyeCare > 0 && (
        <div
          aria-hidden="true"
          className="ergo-warm-veil pointer-events-none fixed inset-0 z-[45]"
        />
      )}
      <RouteStream />
      <VfxLayer />
      {mountDock && <MultiTaskingDock />}
      {mountShortcuts && <KeyboardShortcutsModal />}
      {mountWallpaper && <WallpaperModal />}
      {mountErgonomics && <ErgonomicsModal />}
      {mountUserModal && <UserIdentityModal />}
    </div>
  );
}
