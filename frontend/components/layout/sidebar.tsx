"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/store/ui-store";
import { NavDrop } from "@/components/vfx/nav-drop";
import { NavIcon, type NavIconName } from "@/components/vfx/nav-icon";
import { useSwipeDrawer } from "@/components/vfx/use-swipe-drawer";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface NavItem {
  label: string;
  href: string;
  icon: NavIconName;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: "dashboard" },
  { label: "SOQL Generator", href: "/soql-generator", icon: "terminal" },
  { label: "Warranty Finder", href: "/warranty-finder", icon: "warranty" },
  { label: "Formula Generator", href: "/formula-generator", icon: "formula" },
  { label: "Ticket Validator", href: "/ticket-validator", icon: "shield" },
  { label: "Ticket Formatter", href: "/ticket-formatter", icon: "ticket" },
  { label: "Daily Report Generator", href: "/daily-report-generator", icon: "sheet" },
  { label: "User Manual Library", href: "/user-manuals", icon: "book" },
  { label: "Query Library", href: "/template-manager", icon: "bookmark" },
  { label: "History", href: "/history", icon: "history" },
  { label: "Analytics", href: "/analytics", icon: "chart" },
  { label: "Help & Docs", href: "/help", icon: "help" },
];

// ─── Unified Frosted White & Sapphire Blue Icon Mapping ──────────────────────
const NAV_ICON_BG: Record<string, string> = {
  "/dashboard": "bg-blue-500/15 text-blue-700 dark:text-sky-300",
  "/soql-generator": "bg-sky-500/15 text-blue-700 dark:text-sky-300 font-extrabold",
  "/warranty-finder": "bg-blue-500/15 text-blue-700 dark:text-sky-300",
  "/formula-generator": "bg-sky-500/15 text-blue-700 dark:text-sky-300",
  "/ticket-validator": "bg-blue-500/15 text-blue-700 dark:text-sky-300",
  "/ticket-formatter": "bg-sky-500/15 text-blue-700 dark:text-sky-300",
  "/daily-report-generator": "bg-blue-500/15 text-blue-700 dark:text-sky-300",
  "/user-manuals": "bg-sky-500/15 text-blue-700 dark:text-sky-300",
  "/template-manager": "bg-blue-500/15 text-blue-700 dark:text-sky-300",
  "/history": "bg-sky-500/15 text-blue-700 dark:text-sky-300",
  "/analytics": "bg-blue-500/15 text-blue-700 dark:text-sky-300",
  "/help": "bg-sky-500/15 text-blue-700 dark:text-sky-300",
};
const DIVIDERS_AFTER = new Set(["/daily-report-generator", "/analytics"]);

/** The phone's navigation: pull it out from the left, push it back with a finger. */
function MobileDrawer({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  const { panelRef, panelProps, scrimOpacity } = useSwipeDrawer<HTMLElement>({ side: "left", onClose });

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <>
      <motion.button
        type="button"
        aria-label="Close navigation overlay"
        className="fixed inset-0 z-50 touch-none bg-black/60 active:![scale:none] md:hidden"
        style={{ opacity: scrimOpacity }}
        onClick={onClose}
      />
      <motion.aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Primary mobile navigation"
        {...panelProps}
        className="fixed inset-y-0 left-0 z-50 flex w-[min(19rem,calc(100vw-2rem))] flex-col overflow-hidden border-r border-border/20 bg-card/[0.97] dark:bg-card dark:border-white/10 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] shadow-2xl md:hidden"
      >
        {children}
      </motion.aside>
    </>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const sidebarCollapsed = useUIStore((s) => s.sidebarCollapsed);
  const sidebarHovered = useUIStore((s) => s.sidebarHovered);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const setSidebarHovered = useUIStore((s) => s.setSidebarHovered);
  const onSidebarHoverStart = useUIStore((s) => s.onSidebarHoverStart);
  const onSidebarHoverEnd = useUIStore((s) => s.onSidebarHoverEnd);
  const mobileSidebarOpen = useUIStore((s) => s.mobileSidebarOpen);
  const setMobileSidebarOpen = useUIStore((s) => s.setMobileSidebarOpen);
  const activeUserName = useUIStore((s) => s.activeUserName);
  const askNameOnStart = useUIStore((s) => s.askNameOnStart);
  const userIdentityHydrated = useUIStore((s) => s.userIdentityHydrated);
  const setUserModalOpen = useUIStore((s) => s.setUserModalOpen);

  const isExpanded = !sidebarCollapsed || sidebarHovered;

  // The selection moves on the click itself; the page follows as soon as it has loaded
  const [pendingHref, setPendingHref] = React.useState<string | null>(null);
  React.useEffect(() => setPendingHref(null), [pathname]);
  React.useEffect(() => {
    if (!pendingHref) return;
    const giveUp = window.setTimeout(() => setPendingHref(null), 20_000);
    return () => window.clearTimeout(giveUp);
  }, [pendingHref]);

  const currentHref = NAV_ITEMS.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
  )?.href;
  const selectedHref = pendingHref ?? currentHref;

  const closeMobileSidebar = React.useCallback(() => setMobileSidebarOpen(false), [setMobileSidebarOpen]);

  const renderNavItems = (onNavigate?: () => void, isMobile = false) =>
    NAV_ITEMS.map((item) => {
      const isActive = item.href === selectedHref;
      const isCompact = !isExpanded && !isMobile;
      const iconBg = NAV_ICON_BG[item.href] ?? "bg-blue-500/15 text-blue-700 dark:text-sky-300";
      const showDivider = DIVIDERS_AFTER.has(item.href);

      return (
        <React.Fragment key={item.href}>
          <Link
            href={item.href}
            onClick={() => {
              if (sidebarCollapsed) {
                setSidebarHovered(false);
              }
              onNavigate?.();
            }}
            onNavigate={() => setPendingHref(item.href)}
            draggable={isMobile ? false : undefined}
            aria-current={item.href === currentHref ? "page" : undefined}
            data-active={isActive ? "true" : undefined}
            className={cn(
              "sidebar-nav-link group relative flex items-center rounded-xl border border-transparent text-[13px] font-bold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
              isCompact ? "w-[50px] h-[50px] justify-center p-0 gap-0 mx-auto" : "min-h-[44px] w-full px-3 py-2.5 gap-3",
              isActive
                ? "sidebar-nav-link--active font-extrabold"
                : "text-muted-foreground hover:bg-blue-500/[0.06] dark:hover:bg-white/[0.05] hover:text-foreground"
            )}
            title={isCompact ? item.label : undefined}
          >
            {/* Icon box */}
            <div
              className={cn(
                "sidebar-nav-icon flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-transform duration-150 group-hover:scale-105",
                isActive
                  ? iconBg
                  : "text-muted-foreground group-hover:text-blue-600 dark:group-hover:text-sky-300 bg-transparent group-hover:bg-blue-500/10 dark:group-hover:bg-white/[0.06]"
              )}
            >
              <NavIcon name={item.icon} active={isActive} />
            </div>

            {/* Label (CSS transition avoids per-frame JS width reflow across 12 links) */}
            <span
              className={cn(
                "truncate tracking-tight whitespace-nowrap transition-opacity duration-150",
                isCompact ? "hidden w-0 opacity-0" : "sidebar-label-in inline-block opacity-100"
              )}
            >
              {item.label}
            </span>
          </Link>

          {/* Section divider */}
          {showDivider && !isCompact && (
            <div className="mx-3 my-2.5 h-px bg-border/60" />
          )}
          {showDivider && isCompact && (
            <div className="mx-2 my-2 h-px bg-border/60" />
          )}
        </React.Fragment>
      );
    });

  // Footer section with workspace identity and system status.
  const renderSidebarFooter = (isMobile = false) => {
    const isCompact = !isExpanded && !isMobile;

    return (
      <div className="border-t border-border/20 p-3 bg-transparent space-y-2">
        {/* Desktop Collapse Toggle (kept above workspace badge so bottom-left corner overlays never occlude it) */}
        {!isMobile && (
          <button
            type="button"
            onClick={toggleSidebar}
            className={cn(
              "flex min-h-[36px] w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors duration-150 hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
              isCompact ? "justify-center px-0" : ""
            )}
            aria-label={sidebarCollapsed ? "Expand and pin sidebar" : "Collapse sidebar"}
            title={sidebarCollapsed ? "Expand and pin sidebar" : "Collapse sidebar"}
          >
            {sidebarCollapsed ? (
              <ChevronRight className="h-4 w-4 text-primary" />
            ) : (
              <>
                <ChevronLeft className="h-4 w-4 text-primary" />
                <span>Collapse Sidebar</span>
              </>
            )}
          </button>
        )}

        {/* Workspace identity & active Case Owner switcher */}
        <button
          type="button"
          onClick={() => {
            setUserModalOpen(true);
            if (isMobile) setMobileSidebarOpen(false);
          }}
          title={
            userIdentityHydrated && activeUserName
              ? `${activeUserName} • Click to switch user or toggle Ask Name First`
              : "Click to choose your Case Owner name"
          }
          className={cn(
            "w-full flex items-center justify-between gap-2 rounded-xl p-2 bg-background/40 hover:bg-primary/10 dark:hover:bg-white/[0.06] backdrop-blur-sm border border-border/30 hover:border-primary/40 shadow-none transition-colors duration-150 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
            isCompact ? "flex-col justify-center p-1.5 gap-1.5" : ""
          )}
        >
        <div className="flex items-center gap-2.5 min-w-0 w-full">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 ring-1 ring-primary/30 overflow-hidden">
            <Image
              src="/logo%20white.png"
              alt="Meghdoot Logo"
              width={32}
              height={32}
              className="h-full w-full object-contain dark:hidden"
            />
            <Image
              src="/logo1.png"
              alt="Meghdoot Logo"
              width={32}
              height={32}
              className="hidden h-full w-full object-contain dark:block"
            />
          </div>
          {(!isCompact || isMobile) && (
            <div className="min-w-0 flex-1 leading-tight">
              <div className="text-xs font-extrabold text-foreground truncate">
                {userIdentityHydrated && activeUserName ? activeUserName : "Salesforce Team"}
              </div>
              <div className="text-[10px] font-sans text-emerald-600 dark:text-emerald-400 truncate flex items-center gap-1">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500 motion-safe:animate-pulse" />
                <span className="truncate">
                  {userIdentityHydrated && activeUserName
                    ? `Switch \u2022 Ask: ${askNameOnStart ? "ON" : "OFF"}`
                    : "Choose Case Owner"}
                </span>
              </div>
            </div>
          )}
        </div>
      </button>
    </div>
  );
};

  return (
    <>
      {/* ─── Desktop & Tablet Sidebar ────────────────────────────────── */}
      <aside
        data-sidebar-collapsed={sidebarCollapsed ? "true" : "false"}
        data-sidebar-peeking={sidebarCollapsed && sidebarHovered ? "true" : "false"}
        onMouseEnter={onSidebarHoverStart}
        onMouseLeave={onSidebarHoverEnd}
        className={cn(
          "desktop-icon-dock fixed left-0 top-[var(--app-header-height)] hidden h-[calc(100dvh-var(--app-header-height))] flex-col overflow-hidden border-r transition-[width,background-color] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] md:flex",
          isExpanded ? "w-[256px]" : "w-[84px]",
          sidebarCollapsed && sidebarHovered
            ? "z-40 bg-background/95 dark:bg-card backdrop-blur-lg border-border/80 shadow-2xl shadow-black/25 dark:shadow-black/75"
            : "z-30 bg-background/55 backdrop-blur-md border-border/40 border-r border-border"
        )}
      >
        {/* Nav items container */}
        <nav className="relative flex-1 space-y-1 overflow-y-auto px-2.5 pb-3 pt-2 no-scrollbar">
          <NavDrop href={selectedHref} />
          {renderNavItems()}
        </nav>

        {/* Footer with Theme toggle, User avatar, and Collapse button */}
        {renderSidebarFooter(false)}
      </aside>

      {/* ─── Mobile Phone & Touch Screen Slide-Over Drawer ───────────── */}
      <AnimatePresence initial={false}>
        {mobileSidebarOpen && (
            <MobileDrawer key="mobile-drawer" onClose={closeMobileSidebar}>
              {/* Mobile Header with Logo and Close X */}
              <div className="flex min-h-16 items-center justify-between border-b border-border/20 px-4 bg-transparent">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Image
                    src="/logo%20white.png"
                    alt="Meghdoot Logo"
                    width={42}
                    height={42}
                    className="shrink-0 rounded-xl shadow-sm dark:hidden"
                  />
                  <Image
                    src="/logo1.png"
                    alt="Meghdoot Logo"
                    width={42}
                    height={42}
                    className="hidden shrink-0 rounded-xl shadow-sm dark:block"
                  />
                  <div className="flex flex-col leading-none">
                    <span className="truncate text-lg font-extrabold text-foreground tracking-tight">
                      Meghdoot
                    </span>
                    <span className="text-[11px] font-extrabold text-primary ">
                      Lightning v2.4
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground border border-border/60 bg-card shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                  onClick={closeMobileSidebar}
                  aria-label="Close navigation"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Mobile Scrollable Nav List */}
              <nav className="relative flex-1 space-y-1 overflow-y-auto px-3 pb-4 pt-3 no-scrollbar">
                <NavDrop href={selectedHref} />
                {renderNavItems(closeMobileSidebar, true)}
              </nav>

              {/* Mobile Footer with Theme Toggle and User Profile */}
              {renderSidebarFooter(true)}
            </MobileDrawer>
        )}
      </AnimatePresence>
    </>
  );
}

export default Sidebar;
