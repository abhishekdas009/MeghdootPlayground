"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Search,
  Command,
  Menu,
  BellRing,
  Clock,
  Check,
  CheckCircle2,
  ChevronRight,
  Terminal,
  FileSearch,
  Star,
  Ticket,
  XCircle,
  ArrowRightLeft,
  Users,
  FilePlus,
  Layers3,
  Sun,
  Moon,
  Layers,
  Palette,
  Keyboard,
  SlidersHorizontal,
} from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useDashboardStore, type ActivityEntry } from "@/lib/dashboard-store";
import { countCustomizedErgonomics } from "@/lib/visual-ergonomics";
import { motion, AnimatePresence } from "framer-motion";
import { Input } from "@/components/ui/input";
import { useUIStore } from "@/store/ui-store";
import dynamic from "next/dynamic";
import { cn } from "@/lib/utils";
import { EmptyActivityIllustration } from "@/components/ui/illustrations";
import { prefersCalmMotion } from "@/lib/vfx-bus";

const GlobalSearchModal = dynamic(
  () => import("@/components/layout/global-search-modal").then((m) => m.GlobalSearchModal),
  { ssr: false }
);

type ThemeMode = "light" | "dark";

type ViewTransitionDocument = Document & {
  startViewTransition?: (updateCallback: () => void | Promise<void>) => {
    finished: Promise<void>;
  };
};

const THEME_STORAGE_KEY = "meghdoot-theme-v2";
/** The page background of each theme, see --color-background in globals.css */
const STATUS_BAR_COLORS: Record<ThemeMode, string> = { light: "#f8fafc", dark: "#030305" };
const NOTIFICATION_LAST_SEEN_STORAGE_KEY = "meghdoot-last-seen-activity-at";

function notificationMeta(type: ActivityEntry["type"]) {
  switch (type) {
    case "soql-generated":
      return { icon: Terminal, surface: "bg-blue-500/10 dark:bg-blue-500/20", text: "text-blue-600 dark:text-blue-300" };
    case "excel-operation":
      return { icon: FileSearch, surface: "bg-emerald-500/10 dark:bg-emerald-500/20", text: "text-emerald-600 dark:text-emerald-300" };
    case "favourite-added":
    case "favourite-removed":
      return { icon: Star, surface: "bg-amber-500/10 dark:bg-amber-500/20", text: "text-amber-600 dark:text-amber-300" };
    case "ticket-formatted":
      return { icon: Ticket, surface: "bg-orange-500/10 dark:bg-orange-500/20", text: "text-orange-600 dark:text-orange-300" };
    case "ticket-cancellation":
      return { icon: XCircle, surface: "bg-rose-500/10 dark:bg-rose-500/20", text: "text-rose-600 dark:text-rose-300" };
    case "asset-transfer":
      return { icon: ArrowRightLeft, surface: "bg-violet-500/10 dark:bg-violet-500/20", text: "text-violet-600 dark:text-violet-300" };
    case "case-assignment":
      return { icon: Users, surface: "bg-teal-500/10 dark:bg-teal-500/20", text: "text-teal-600 dark:text-teal-300" };
    case "template-created":
    case "template-updated":
    case "template-deleted":
      return { icon: FilePlus, surface: "bg-indigo-500/10 dark:bg-indigo-500/20", text: "text-indigo-600 dark:text-indigo-300" };
    default:
      return { icon: Layers3, surface: "bg-slate-500/10 dark:bg-slate-500/20", text: "text-slate-600 dark:text-slate-300" };
  }
}

export function Header() {
  const router = useRouter();
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const sidebarCollapsed = useUIStore((s) => s.sidebarCollapsed);
  const onSidebarHoverStart = useUIStore((s) => s.onSidebarHoverStart);
  const onMenuButtonMouseLeave = useUIStore((s) => s.onMenuButtonMouseLeave);
  const setMobileSidebarOpen = useUIStore((s) => s.setMobileSidebarOpen);
  const dockOpen = useUIStore((s) => s.dockOpen);
  const toggleDock = useUIStore((s) => s.toggleDock);
  const setShortcutsModalOpen = useUIStore((s) => s.setShortcutsModalOpen);
  const wallpaperModalOpen = useUIStore((s) => s.wallpaperModalOpen);
  const setWallpaperModalOpen = useUIStore((s) => s.setWallpaperModalOpen);
  const ergonomics = useUIStore((s) => s.ergonomics);
  const ergonomicsModalOpen = useUIStore((s) => s.ergonomicsModalOpen);
  const setErgonomicsModalOpen = useUIStore((s) => s.setErgonomicsModalOpen);
  const activity = useDashboardStore((s) => s.activity);
  const ergonomicsCustomCount = React.useMemo(
    () => countCustomizedErgonomics(ergonomics),
    [ergonomics]
  );

  const formatTime = (ts: string) => {
    const diff = Date.now() - new Date(ts).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  const [searchFocused, setSearchFocused] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [mountSearch, setMountSearch] = React.useState(false);

  React.useEffect(() => {
    if (searchOpen) setMountSearch(true);
  }, [searchOpen]);
  const [theme, setTheme] = React.useState<ThemeMode>("dark");
  const [lastSeenActivityAt, setLastSeenActivityAt] = React.useState<string | null>(null);
  const [notificationReadStateLoaded, setNotificationReadStateLoaded] = React.useState(false);
  const searchInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
    const nextTheme: ThemeMode = savedTheme === "light" ? "light" : "dark";

    setTheme(nextTheme);
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
  }, []);

  // A phone colours its status bar with this, so it has to follow the theme
  React.useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", STATUS_BAR_COLORS[theme]);
  }, [theme]);

  React.useEffect(() => {
    const storedMarker = window.localStorage.getItem(NOTIFICATION_LAST_SEEN_STORAGE_KEY);
    const hasValidMarker = storedMarker && Number.isFinite(Date.parse(storedMarker));
    const marker = hasValidMarker ? storedMarker : new Date().toISOString();

    if (!hasValidMarker) {
      window.localStorage.setItem(NOTIFICATION_LAST_SEEN_STORAGE_KEY, marker);
    }

    setLastSeenActivityAt(marker);
    setNotificationReadStateLoaded(true);
  }, []);

  const applyTheme = React.useCallback((nextTheme: ThemeMode) => {
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
    window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    setTheme(nextTheme);
  }, []);

  const toggleTheme = React.useCallback((event?: React.MouseEvent) => {
    const nextTheme: ThemeMode = theme === "dark" ? "light" : "dark";
    const root = document.documentElement;
    const prefersReducedMotion = prefersCalmMotion();

    const doc = document as ViewTransitionDocument;
    if (typeof doc.startViewTransition === "function" && !prefersReducedMotion) {
      let x = window.innerWidth / 2;
      let y = 0;
      if (event && (event.clientX || event.clientY)) {
        x = event.clientX;
        y = event.clientY;
      } else if (event?.currentTarget) {
        const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
        x = rect.left + rect.width / 2;
        y = rect.top + rect.height / 2;
      }

      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      const transition = doc.startViewTransition(() => {
        applyTheme(nextTheme);
      });

      transition.ready
        ?.then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 640,
              easing: "cubic-bezier(0.77, 0, 0.175, 1)",
              pseudoElement: "::view-transition-new(root)",
            }
          );
        })
        .catch(() => {
          applyTheme(nextTheme);
        });
      return;
    }

    if (!prefersReducedMotion) {
      root.classList.add("theme-transition");
    }
    applyTheme(nextTheme);
    if (!prefersReducedMotion) {
      window.setTimeout(() => root.classList.remove("theme-transition"), 480);
    }
  }, [theme, applyTheme]);

  const unreadActivityIds = React.useMemo(() => {
    if (!notificationReadStateLoaded || !lastSeenActivityAt) return new Set<string>();

    const lastSeenTimestamp = Date.parse(lastSeenActivityAt);
    return new Set(
      activity
        .filter((item) => Date.parse(item.timestamp) > lastSeenTimestamp)
        .map((item) => item.id)
    );
  }, [activity, lastSeenActivityAt, notificationReadStateLoaded]);

  const unreadActivityCount = unreadActivityIds.size;
  const notificationBadge = unreadActivityCount > 9 ? "9+" : unreadActivityCount;

  const markNotificationsAsRead = React.useCallback(() => {
    const marker = new Date().toISOString();
    window.localStorage.setItem(NOTIFICATION_LAST_SEEN_STORAGE_KEY, marker);
    setLastSeenActivityAt(marker);
  }, []);

  // Enable universal global shortcuts: Ctrl+K, Alt+D (Dock), Alt+T (Theme), ? (Shortcuts)
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isInput = target?.tagName === "INPUT" || target?.tagName === "TEXTAREA" || target?.isContentEditable;

      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if ((e.key === "d" && e.altKey) || (e.key === "\\" && (e.ctrlKey || e.metaKey))) {
        e.preventDefault();
        toggleDock();
      } else if (e.key === "t" && e.altKey) {
        e.preventDefault();
        toggleTheme();
      } else if (e.key.toLowerCase() === "e" && e.altKey) {
        e.preventDefault();
        setErgonomicsModalOpen(!ergonomicsModalOpen);
      } else if (e.key === "?" && !isInput && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setShortcutsModalOpen(true);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [toggleDock, setShortcutsModalOpen, toggleTheme, setErgonomicsModalOpen, ergonomicsModalOpen]);

  return (
    <header className="desktop-command-bar fixed top-0 left-0 right-0 z-50 h-14 w-full border-b border-border/40 bg-background/70 backdrop-blur-md shadow-[0_1px_0_rgb(255_255_255_/_0.04)] transition-colors duration-150" suppressHydrationWarning>
      <div className="flex h-full items-center justify-between px-3 sm:px-5 gap-2 sm:gap-3" suppressHydrationWarning>
        {/* Left Section: Menu & Brand */}
        <div className="flex items-center gap-2.5 shrink-0" suppressHydrationWarning>
          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileSidebarOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 md:hidden"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Desktop sidebar toggle (3 lines) */}
          <button
            onClick={toggleSidebar}
            onMouseEnter={onSidebarHoverStart}
            onMouseLeave={onMenuButtonMouseLeave}
            className={cn(
              "hidden h-9 w-9 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 md:flex",
              !sidebarCollapsed
                ? "bg-primary/15 text-primary dark:bg-primary/25 dark:text-sky-300 font-bold"
                : "text-muted-foreground hover:bg-hover hover:text-foreground"
            )}
            title={
              sidebarCollapsed
                ? "Click to pin sidebar open (hover to peek full names)"
                : "Click to minimize sidebar"
            }
            aria-label={sidebarCollapsed ? "Expand and pin sidebar" : "Minimize sidebar"}
            aria-expanded={!sidebarCollapsed}
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Logo + Brand */}
          <div
            className="group relative flex items-center h-12 cursor-pointer"
            onClick={() => router.push("/")}
            role="button"
            tabIndex={0}
          >
            {/* Default State */}
            <div className="flex items-center gap-2.5 transition-all duration-300 group-hover:opacity-0 group-hover:-translate-y-2 group-hover:pointer-events-none">
              <Image
                src="/logo%20white.png"
                alt="Meghdoot Logo"
                width={42}
                height={42}
                className="shrink-0 rounded-xl shadow-sm dark:hidden"
                priority
              />
              <Image
                src="/logo1.png"
                alt="Meghdoot Logo"
                width={42}
                height={42}
                className="hidden shrink-0 rounded-xl shadow-sm dark:block"
                priority
              />
              <div className="hidden flex-col leading-none min-[350px]:flex sm:pr-4">
                <span className="text-lg font-extrabold tracking-tight text-foreground">
                  Meghdoot
                </span>
                <span className="hidden sm:inline text-[11px] font-extrabold tracking-[0.15em] text-muted-foreground/90 uppercase">
                  Playground
                </span>
              </div>
            </div>

            {/* Hover State */}
            <div className="absolute inset-y-0 left-0 flex items-center gap-2.5 opacity-0 translate-y-2 transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0 pointer-events-none">
              <span className="text-sm font-extrabold tracking-tight text-muted-foreground italic whitespace-nowrap">
                Made by
              </span>
              <div className="h-10 w-28 lg:w-36">
                <Image
                  src="/signature-black-cropped.png"
                  alt="Abhishek signature"
                  width={144}
                  height={60}
                  className="h-full w-full object-contain object-left opacity-90 dark:hidden"
                  priority
                />
                <Image
                  src="/signature-white-cropped.png"
                  alt="Abhishek signature"
                  width={144}
                  height={60}
                  className="hidden h-full w-full object-contain object-left opacity-100 dark:block"
                  priority
                />
              </div>
            </div>
          </div>
        </div>

        {/* Center Section: Global Search Bar */}
        <div className="hidden md:flex flex-1 items-center justify-center max-w-2xl px-4">
          <div
            onClick={() => setSearchOpen(true)}
            className={cn(
              "relative w-full items-center rounded-xl border transition-all duration-200 cursor-pointer flex",
              searchFocused || searchOpen
                ? "border-primary ring-2 ring-primary/20 bg-card shadow-sm dark:shadow-[0_0_20px_rgba(56,189,248,0.15)]"
                : "border-border/70 bg-card/60 hover:border-border hover:bg-card/90"
            )}
          >
            <Search
              className={cn(
                "absolute left-3.5 h-4 w-4 transition-colors",
                searchFocused || searchOpen ? "text-primary" : "text-muted-foreground"
              )}
            />
            <Input
              ref={searchInputRef}
              readOnly
              placeholder="Search templates, queries, history..."
              className="h-9.5 border-0 bg-transparent pl-10 pr-16 text-xs font-semibold focus-visible:ring-0 focus-visible:ring-offset-0 placeholder:text-muted-foreground cursor-pointer"
              onClick={() => setSearchOpen(true)}
              onFocus={() => {
                setSearchFocused(true);
                setSearchOpen(true);
                searchInputRef.current?.blur();
              }}
              onBlur={() => setSearchFocused(false)}
            />
            <div className="absolute right-2.5 flex items-center text-muted-foreground pointer-events-none">
              <kbd className="hidden h-5.5 items-center gap-0.5 rounded-md border border-border/70 bg-muted/60 px-2 text-[10px] font-extrabold tracking-widest text-muted-foreground lg:inline-flex shadow-xs">
                <Command className="h-3 w-3" />K
              </kbd>
            </div>
          </div>
        </div>

        <div className="flex flex-1 md:flex-none items-center justify-end gap-2 sm:gap-3 shrink-0">
          {/* Mobile Search Trigger Button */}
          <button
            onClick={() => setSearchOpen(true)}
            className="flex h-9 w-9 shrink-0 items-center justify-center gap-2 rounded-full border border-border/80 bg-muted/30 text-xs font-bold text-muted-foreground shadow-xs transition-colors hover:bg-muted/50 hover:text-foreground sm:w-auto sm:px-3 md:hidden"
            aria-label="Search"
          >
            <Search className="h-3.5 w-3.5 text-primary" />
            <span className="hidden sm:inline">Search...</span>
          </button>

          {/* Mobile Ergonomics Button */}
          <button
            type="button"
            onClick={() => setErgonomicsModalOpen(true)}
            className="relative flex md:hidden h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border/70 bg-muted/30 hover:bg-muted/50 text-muted-foreground hover:text-foreground transition-colors shadow-xs"
            aria-label="Open visual ergonomics and density controls"
            title="Visual Ergonomics & Density (Alt+E)"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
            {ergonomicsCustomCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-primary" />
            )}
          </button>

          {/* Mobile Theme Toggle Button */}
          <button
            type="button"
            onClick={toggleTheme}
            className="flex md:hidden h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border/70 bg-muted/30 hover:bg-muted/50 text-muted-foreground hover:text-foreground transition-colors shadow-xs"
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-sky-600" />
            )}
          </button>


          {/* Theme rail + activity updates */}
          <div className="hidden md:flex items-center gap-2">
              <button
                type="button"
                role="switch"
                aria-checked={theme === "dark"}
                onClick={toggleTheme}
                className={cn(
                  "relative flex h-[34px] w-[70px] shrink-0 items-center overflow-hidden rounded-full transition-colors duration-500 ease-in-out border",
                  theme === "dark" 
                    ? "bg-[#07080c] border-white/10 shadow-[inset_0_2px_4px_rgba(0,0,0,0.8)]" 
                    : "bg-[#e0f2fe] border-sky-200 shadow-inner"
                )}
                aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
                title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              >
                {/* Dark Mode Decor: Stars */}
                <div
                  className={cn(
                    "absolute inset-0 transition-opacity duration-500",
                    theme === "dark" ? "opacity-100" : "opacity-0"
                  )}
                >
                  <svg width="100%" height="100%" viewBox="0 0 70 34" className="absolute inset-0 pointer-events-none">
                    <g transform="translate(45, 8) scale(0.6)">
                      <path d="M 5 0 L 6.5 3.5 L 10 3.5 L 7 5.5 L 8.5 9 L 5 7 L 1.5 9 L 3 5.5 L 0 3.5 L 3.5 3.5 Z" fill="white" opacity="0.9" />
                    </g>
                    <g transform="translate(56, 17) scale(0.4)">
                      <path d="M 5 0 L 6.5 3.5 L 10 3.5 L 7 5.5 L 8.5 9 L 5 7 L 1.5 9 L 3 5.5 L 0 3.5 L 3.5 3.5 Z" fill="white" opacity="0.6" />
                    </g>
                    <g transform="translate(41, 21) scale(0.5)">
                      <path d="M 5 0 L 6.5 3.5 L 10 3.5 L 7 5.5 L 8.5 9 L 5 7 L 1.5 9 L 3 5.5 L 0 3.5 L 3.5 3.5 Z" fill="white" opacity="0.4" />
                    </g>
                  </svg>
                </div>

                {/* Light Mode Decor: Clouds */}
                <div
                  className={cn(
                    "absolute inset-0 transition-opacity duration-500",
                    theme === "light" ? "opacity-100" : "opacity-0"
                  )}
                >
                  <svg width="100%" height="100%" viewBox="0 0 70 34" className="absolute inset-0 pointer-events-none">
                    <rect x="10" y="10" width="12" height="4" rx="2" fill="white" opacity="0.95" />
                    <rect x="14" y="8" width="6" height="4" rx="2" fill="white" opacity="0.95" />

                    <rect x="18" y="22" width="14" height="4" rx="2" fill="white" opacity="0.8" />
                    <rect x="22" y="20" width="8" height="4" rx="2" fill="white" opacity="0.8" />
                    
                    <rect x="6" y="20" width="8" height="3" rx="1.5" fill="white" opacity="0.6" />
                  </svg>
                </div>

                {/* Thumb */}
                <motion.span
                  aria-hidden="true"
                  animate={{ x: theme === "dark" ? 3 : 39 }}
                  transition={{ type: "spring", stiffness: 320, damping: 26, mass: 0.8 }}
                  className="absolute flex h-[28px] w-[28px] items-center justify-center rounded-full shadow-sm"
                >
                    {/* Moon */}
                    <motion.div
                      initial={false}
                      animate={{
                        opacity: theme === "dark" ? 1 : 0,
                        rotate: theme === "dark" ? 0 : -90,
                        scale: theme === "dark" ? 1 : 0.5
                      }}
                      transition={{ type: "spring", stiffness: 320, damping: 26 }}
                      className="absolute inset-0 rounded-full bg-[#dcdcdc] overflow-hidden"
                    >
                        {/* Craters */}
                        <div className="absolute left-[4px] top-[6px] h-[6px] w-[6px] rounded-full bg-[#bebebe]" />
                        <div className="absolute left-[6px] bottom-[5px] h-[8px] w-[8px] rounded-full bg-[#bebebe]" />
                        <div className="absolute right-[8px] top-[12px] h-[5px] w-[5px] rounded-full bg-[#bebebe]" />
                    </motion.div>

                    {/* Sun */}
                    <motion.div
                      initial={false}
                      animate={{
                        opacity: theme === "light" ? 1 : 0,
                        rotate: theme === "light" ? 0 : 90,
                        scale: theme === "light" ? 1 : 0.5
                      }}
                      transition={{ type: "spring", stiffness: 320, damping: 26 }}
                      className="absolute inset-0 rounded-full bg-[#f8c844] border-[3px] border-[#d8a127]"
                    />
                </motion.span>
              </button>

            {/* Visual Ergonomics & Density Controls Button */}
            <button
              type="button"
              onClick={() => setErgonomicsModalOpen(true)}
              className={cn(
                "relative flex h-[34px] shrink-0 items-center justify-center gap-1.5 rounded-xl border px-2.5 transition-all duration-200 shadow-xs",
                ergonomicsModalOpen
                  ? "bg-gradient-to-br from-sky-400 via-blue-600 to-indigo-600 text-white border-sky-400/50 shadow-blue-500/30 ring-2 ring-sky-400/40"
                  : "border-border/70 bg-card/60 backdrop-blur-md hover:bg-card hover:border-primary/40 text-muted-foreground hover:text-foreground"
              )}
              title="Visual Ergonomics & Density Controls (Alt+E)"
              aria-label="Open visual ergonomics and density controls"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {ergonomicsCustomCount > 0 && (
                <span
                  className={cn(
                    "hidden lg:inline-flex items-center rounded-full px-1.5 py-0.2 text-[9px] font-black uppercase tracking-wider",
                    ergonomicsModalOpen
                      ? "bg-white/20 text-white"
                      : "bg-primary/15 text-primary"
                  )}
                >
                  {ergonomics.density}
                </span>
              )}
            </button>

            {/* Ambient Wallpaper & Background Picker Button */}
            <button
              type="button"
              onClick={() => setWallpaperModalOpen(true)}
              className={cn(
                "relative flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-xl border transition-all duration-200 shadow-xs",
                wallpaperModalOpen
                  ? "bg-gradient-to-br from-sky-400 via-blue-600 to-blue-700 text-white border-sky-400/50 shadow-blue-500/30 ring-2 ring-sky-400/40"
                  : "border-border/70 bg-card/60 backdrop-blur-md hover:bg-card hover:border-primary/40 text-muted-foreground hover:text-foreground"
              )}
              title="Ambient Wallpaper & Backgrounds (Alt+B)"
              aria-label="Open wallpaper and ambient background selector"
            >
              <Palette className="h-4 w-4" />
            </button>

            {/* Multi-Tasking Split Dock Toggle Button */}
            <button
              type="button"
              onClick={() => toggleDock()}
              className={cn(
                "relative flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-xl border transition-all backdrop-blur-md",
                dockOpen
                  ? "bg-gradient-to-br from-blue-600 to-sky-600 text-white border-blue-400/50 shadow-md shadow-blue-500/25 ring-2 ring-blue-400/30"
                  : "border-slate-200/80 dark:border-white/[0.08] bg-white/70 dark:bg-white/[0.04] hover:bg-white dark:hover:bg-white/[0.08] hover:border-blue-500/40 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400"
              )}
              title="Toggle Multi-Tasking Split Dock (Alt+D or Ctrl+\\)"
              aria-label="Toggle Multi-Tasking Split Dock"
            >
              <Layers className="h-4 w-4" />
            </button>

            {/* Universal Keyboard Shortcuts Modal Button */}
            <button
              type="button"
              onClick={() => setShortcutsModalOpen(true)}
              className="relative flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-white/70 dark:bg-white/[0.04] backdrop-blur-md hover:bg-white dark:hover:bg-white/[0.08] hover:border-blue-500/40 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-all"
              title="Keyboard Shortcuts Cheat Sheet (?)"
              aria-label="Open keyboard shortcuts cheat sheet"
            >
              <Keyboard className="h-4 w-4" />
            </button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="group relative flex h-10 w-10 shrink-0 items-center justify-center text-muted-foreground transition-[transform,color] duration-200 hover:-translate-y-px hover:text-[#0176d3] focus-visible:outline-none data-[state=open]:text-[#0176d3] dark:hover:text-blue-400"
                  aria-label={unreadActivityCount > 0 ? `Activity updates, ${unreadActivityCount} unread` : "Activity updates"}
                >
                  {/* Swings from its crown, and only when something new has arrived */}
                  <motion.span
                    key={unreadActivityCount}
                    animate={unreadActivityCount > 0 ? { rotate: [0, -16, 12, -8, 4, 0] } : undefined}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    style={{ transformOrigin: "50% 10%" }}
                    className="relative flex"
                  >
                    <BellRing className="h-[18px] w-[18px]" strokeWidth={1.9} />
                  </motion.span>
                  {unreadActivityCount > 0 && (
                    <motion.span
                      initial={{ scale: 0.65, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="absolute -right-1 -top-1 z-10 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-background bg-[#0176d3] px-1 text-[9px] font-extrabold leading-none text-white shadow-[0_2px_8px_rgba(1,118,211,0.55)]"
                    >
                      {notificationBadge}
                    </motion.span>
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                sideOffset={10}
                className="w-[360px] overflow-hidden rounded-2xl border border-border/80 bg-card/95 p-0 shadow-2xl backdrop-blur-2xl dark:bg-[#0b0c10]/95 dark:border-white/10 dark:shadow-[0_24px_60px_-15px_rgba(0,0,0,0.95)]"
              >
                <div className="relative overflow-hidden border-b border-border/50 px-4 py-3.5">
                  <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(56,189,248,0.12),transparent_55%)]" />
                  <div className="relative flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary shadow-inner">
                        <BellRing className="h-4.5 w-4.5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-extrabold tracking-tight text-foreground">Activity updates</h3>
                        <p className="mt-0.5 text-[11px] font-medium text-muted-foreground">
                          {unreadActivityCount > 0 ? `${unreadActivityCount} unread update${unreadActivityCount === 1 ? "" : "s"}` : "Everything is up to date"}
                        </p>
                      </div>
                    </div>
                    {unreadActivityCount > 0 ? (
                      <button
                        type="button"
                        onClick={markNotificationsAsRead}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-extrabold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Mark read
                      </button>
                    ) : (
                      <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                        <Check className="h-3.5 w-3.5" />
                        All caught up
                      </span>
                    )}
                  </div>
                </div>

                {activity.length === 0 ? (
                  <div className="flex flex-col items-center justify-center px-6 py-9 text-center">
                    <EmptyActivityIllustration className="mb-3 text-emerald-500 dark:text-emerald-400 drop-shadow-sm" />
                    <p className="text-sm font-extrabold text-foreground">You&apos;re all caught up</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">New workspace activity will appear here.</p>
                  </div>
                ) : (
                  <div className="max-h-[342px] space-y-0.5 overflow-y-auto px-2 py-2 no-scrollbar">
                    {activity.slice(0, 6).map((item) => {
                      const meta = notificationMeta(item.type);
                      const Icon = meta.icon;
                      const isUnread = unreadActivityIds.has(item.id);
                      const detail = item.meta || item.module;

                      return (
                        <div
                          key={item.id}
                          className="group flex gap-3 rounded-xl px-2.5 py-2.5 transition-colors hover:bg-muted/70"
                        >
                          <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ring-black/[0.03] dark:ring-white/[0.06]", meta.surface, meta.text)}>
                            <Icon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 flex-1 pt-0.5">
                            <div className="flex items-start gap-2">
                              <p className="min-w-0 flex-1 truncate text-[12px] font-bold leading-4 text-foreground">{item.label}</p>
                              {isUnread && <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-primary shadow-[0_0_8px_rgba(56,189,248,0.7)]" />}
                            </div>
                            <div className="mt-1 flex min-w-0 items-center gap-2 text-[10px] font-medium text-muted-foreground">
                              {detail && <span className="truncate">{detail}</span>}
                              <span className="ml-auto inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-muted-foreground/80">
                                <Clock className="h-3 w-3" />
                                {formatTime(item.timestamp)}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="border-t border-border/50 bg-muted/[0.28] p-2">
                  <button
                    type="button"
                    onClick={() => router.push("/analytics")}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  >
                    View all activity
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Blue Star Logo */}
          <a 
            href="https://www.bluestarindia.com/" 
            target="_blank" 
            rel="noopener noreferrer"
            className="hidden sm:flex h-8 md:h-10 w-24 md:w-32 border-l border-border/60 pl-2 md:pl-3 ml-1 md:ml-2 items-center shrink-0 hover:opacity-80 transition-opacity cursor-pointer"
          >
            <Image
              src="/Blue%20Star%20Logo%20PNG.png"
              alt="Blue Star Logo"
              width={128}
              height={40}
              className="h-full w-full object-contain object-right"
              priority
            />
          </a>
        </div>
      </div>

      {mountSearch && <GlobalSearchModal open={searchOpen} onOpenChange={setSearchOpen} />}
    </header>
  );
}
