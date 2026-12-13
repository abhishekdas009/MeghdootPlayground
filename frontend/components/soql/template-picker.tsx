"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import type { Template } from "@/lib/soql-generator-utils";
import { cn } from "@/lib/utils";
import { Bookmark, Check, ChevronDown, FileSpreadsheet } from "lucide-react";

export function TemplatePicker({
  templates,
  value,
  onChange,
}: {
  templates: Template[];
  value: string;
  onChange: (value: string) => void;
}) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [highlightedId, setHighlightedId] = React.useState(value);
  const [menuPosition, setMenuPosition] = React.useState<{
    left: number;
    width: number;
    top?: number;
    bottom?: number;
    maxHeight: number;
  } | null>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const listboxId = React.useId();

  const selectedTemplate = templates.find((template) => template.id === value);
  const builtInTemplates = templates.filter((template) => template.source !== "library");
  const savedTemplates = templates.filter((template) => template.source === "library");

  const updateMenuPosition = React.useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const viewportPadding = 12;
    const gap = 8;
    const spaceBelow = window.innerHeight - rect.bottom - viewportPadding;
    const spaceAbove = rect.top - viewportPadding;
    const opensBelow = spaceBelow >= 260 || spaceBelow >= spaceAbove;
    const availableHeight = Math.max(180, Math.min(460, (opensBelow ? spaceBelow : spaceAbove) - gap));

    setMenuPosition({
      left: Math.max(viewportPadding, Math.min(rect.left, window.innerWidth - rect.width - viewportPadding)),
      width: Math.min(rect.width, window.innerWidth - viewportPadding * 2),
      ...(opensBelow ? { top: rect.bottom + gap } : { bottom: window.innerHeight - rect.top + gap }),
      maxHeight: availableHeight,
    });
  }, []);

  const closeMenu = React.useCallback((restoreFocus = false) => {
    setIsOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  }, []);

  const openMenu = React.useCallback(() => {
    setHighlightedId(value);
    updateMenuPosition();
    setIsOpen(true);
  }, [updateMenuPosition, value]);

  const selectTemplate = React.useCallback(
    (templateId: string) => {
      onChange(templateId);
      setHighlightedId(templateId);
      closeMenu(true);
    },
    [closeMenu, onChange]
  );

  React.useEffect(() => {
    if (!templates.some((template) => template.id === highlightedId)) {
      setHighlightedId(value);
    }
  }, [highlightedId, templates, value]);

  React.useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!menuRef.current?.contains(target) && !triggerRef.current?.contains(target)) {
        closeMenu();
      }
    };
    const handleViewportChange = () => updateMenuPosition();

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [closeMenu, isOpen, updateMenuPosition]);

  const moveHighlight = (direction: 1 | -1) => {
    const currentIndex = Math.max(0, templates.findIndex((template) => template.id === highlightedId));
    const nextIndex = (currentIndex + direction + templates.length) % templates.length;
    setHighlightedId(templates[nextIndex]?.id ?? value);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!isOpen) openMenu();
      moveHighlight(event.key === "ArrowDown" ? 1 : -1);
      return;
    }

    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      if (!isOpen) openMenu();
      setHighlightedId(event.key === "Home" ? (templates[0]?.id ?? value) : (templates.at(-1)?.id ?? value));
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (isOpen) selectTemplate(highlightedId);
      else openMenu();
      return;
    }

    if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      closeMenu();
    }
  };

  const renderTemplate = (template: Template) => {
    const isSelected = template.id === value;
    const isHighlighted = template.id === highlightedId;
    const isLibraryTemplate = template.source === "library";

    return (
      <button
        key={template.id}
        id={`${listboxId}-${template.id}`}
        type="button"
        role="option"
        aria-selected={isSelected}
        onClick={() => selectTemplate(template.id)}
        onMouseEnter={() => setHighlightedId(template.id)}
        className={cn(
          "group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all duration-150",
          isSelected
            ? "bg-blue-500/10 text-blue-950 shadow-[inset_0_0_0_1px_rgba(1,118,211,0.32)] dark:bg-blue-500/20 dark:text-white dark:shadow-[inset_0_0_0_1px_rgba(96,182,255,0.38)]"
            : isHighlighted
              ? "bg-sky-500/10 text-blue-950 dark:bg-sky-400/10 dark:text-sky-50"
              : "text-slate-700 hover:bg-sky-500/10 hover:text-blue-950 dark:text-slate-300 dark:hover:bg-sky-400/10 dark:hover:text-sky-50"
        )}
      >
        <span
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors",
            isSelected
              ? "border-primary/30 bg-primary/10 text-primary dark:border-primary/30 dark:bg-primary/20 dark:text-sky-300"
              : "border-border/70 bg-muted/50 text-muted-foreground group-hover:border-primary/40 group-hover:text-primary dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-slate-400 dark:group-hover:border-primary/40 dark:group-hover:text-sky-300"
          )}
        >
          {isLibraryTemplate ? <Bookmark className="h-3.5 w-3.5" /> : <FileSpreadsheet className="h-3.5 w-3.5" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] md:text-xs font-bold leading-tight whitespace-normal pr-1 text-foreground">
            {template.name}
          </span>
          <span
            className={cn(
              "mt-1 block truncate text-[10px] font-semibold uppercase tracking-[0.12em]",
              isSelected ? "text-primary dark:text-sky-300" : "text-muted-foreground group-hover:text-primary"
            )}
          >
            {template.category}
          </span>
        </span>
        {isSelected && (
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm">
            <Check className="h-3.5 w-3.5 stroke-[3]" />
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listboxId : undefined}
        onClick={() => (isOpen ? closeMenu() : openMenu())}
        onKeyDown={handleKeyDown}
        className={cn(
          "group flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all duration-300 backdrop-blur-md",
          isOpen
            ? "border-sky-500/50 bg-white/80 ring-2 ring-sky-500/20 dark:bg-white/[0.08] dark:border-sky-400/50 text-foreground shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)]"
            : "border-slate-900/[0.08] bg-white/40 text-foreground hover:border-sky-500/40 hover:bg-white/70 dark:border-white/[0.08] dark:bg-white/[0.03] dark:hover:bg-white/[0.06] dark:hover:border-sky-400/30 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)]"
        )}
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-sky-500/25 bg-sky-500/10 text-sky-600 dark:border-sky-400/25 dark:bg-sky-400/15 dark:text-sky-300 shadow-[0_0_12px_rgba(56,189,248,0.15)] transition-transform duration-200 group-hover:scale-105">
          {selectedTemplate?.source === "library" ? (
            <Bookmark className="h-4 w-4" />
          ) : (
            <FileSpreadsheet className="h-4 w-4" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-bold leading-tight whitespace-normal text-slate-900 dark:text-white">
            {selectedTemplate?.name ?? "Select a template"}
          </span>
          <span className="mt-0.5 block truncate text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
            {selectedTemplate?.source === "library"
              ? "Saved template"
              : (selectedTemplate?.category ?? "Choose a query type")}
          </span>
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 group-hover:text-sky-500 dark:group-hover:text-sky-400",
            isOpen && "rotate-180 text-sky-500 dark:text-sky-400"
          )}
        />
      </button>

      {isOpen &&
        menuPosition &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            className="fixed z-[100] overflow-hidden rounded-2xl border border-border/80 bg-popover/98 p-1.5 text-foreground shadow-2xl backdrop-blur-md dark:border-white/[0.1] dark:bg-[#07080c]/95 dark:shadow-[0_25px_60px_rgba(0,0,0,0.85),0_0_0_1px_rgba(255,255,255,0.06)]"
            style={{
              left: menuPosition.left,
              minWidth: menuPosition.width,
              maxWidth: "calc(100vw - 24px)",
              width: "max-content",
              top: menuPosition.top,
              bottom: menuPosition.bottom,
              maxHeight: menuPosition.maxHeight,
            }}
          >
            <div
              id={listboxId}
              role="listbox"
              aria-label="Query templates"
              className="space-y-1 overflow-y-auto p-1.5"
              style={{ maxHeight: Math.max(120, menuPosition.maxHeight - 58) }}
            >
              {builtInTemplates.length > 0 && (
                <div className="pb-1 pt-1.5">
                  <span className="px-2 text-[10px] font-black uppercase tracking-[0.14em] text-muted-foreground">
                    Built-in templates
                  </span>
                </div>
              )}
              {builtInTemplates.map(renderTemplate)}
              {savedTemplates.length > 0 && (
                <>
                  <div className="my-1.5 border-t border-border/60 dark:border-white/[0.08]" />
                  <div className="flex items-center gap-2 px-2 pb-1 pt-0.5 text-[10px] font-black uppercase tracking-[0.14em] text-amber-600 dark:text-amber-400">
                    <Bookmark className="h-3 w-3" /> Saved templates
                  </div>
                  {savedTemplates.map(renderTemplate)}
                </>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
