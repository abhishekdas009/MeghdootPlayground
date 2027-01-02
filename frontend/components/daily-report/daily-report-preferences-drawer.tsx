"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { BACKDROP_MOTION, DRAWER_MOTION } from "@/lib/motion";
import { toast } from "sonner";
import {
  SlidersHorizontal,
  X,
  RotateCcw,
  Save,
  Sparkles,
  Mail,
  Layers,
  GraduationCap,
  Settings2,
  Check,
  Table2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { LiquidPill } from "@/components/vfx/liquid-pill";
import { cn } from "@/lib/utils";
import {
  DEFAULT_DAILY_REPORT_PREFERENCES,
  cloneDefaultPreferences,
  countCustomizedPreferences,
  sanitizeDailyReportPreferences,
  type CategorySortOrder,
  type DailyReportPreferenceSection,
  type DailyReportPreferences,
  type DefaultTabPreference,
  type ReportDateFormat,
  type StatusEmailTableTheme,
  type TableDensity,
} from "@/lib/daily-report-preferences";

interface DailyReportPreferencesDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  preferences: DailyReportPreferences;
  onSavePreferences: (next: DailyReportPreferences) => void;
  onResetPreferences: (section?: DailyReportPreferenceSection) => void;
  initialSection?: DailyReportPreferenceSection;
}

const SECTION_TABS: Array<{
  id: DailyReportPreferenceSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "general", label: "General", icon: Settings2 },
  { id: "statusReport", label: "Status Email", icon: Mail },
  { id: "categoryBreakdown", label: "Category Table", icon: Layers },
  { id: "trainingMom", label: "Training MOM", icon: GraduationCap },
];

export function DailyReportPreferencesDrawer({
  isOpen,
  onClose,
  preferences,
  onSavePreferences,
  onResetPreferences,
  initialSection = "general",
}: DailyReportPreferencesDrawerProps) {
  const [mounted, setMounted] = React.useState(false);
  const [activeSection, setActiveSection] =
    React.useState<DailyReportPreferenceSection>(initialSection);
  const [draft, setDraft] = React.useState<DailyReportPreferences>(preferences);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    if (isOpen) {
      setDraft(preferences);
      setActiveSection(initialSection);
    }
  }, [isOpen, preferences, initialSection]);

  const customizedCount = React.useMemo(() => countCustomizedPreferences(draft), [draft]);

  const handleSave = () => {
    const cleaned = sanitizeDailyReportPreferences(draft);
    onSavePreferences(cleaned);
    toast.success("Daily Report preferences saved and applied.");
    onClose();
  };

  const handleResetSection = () => {
    const defaults = cloneDefaultPreferences();
    setDraft((prev) => ({
      ...prev,
      [activeSection]: { ...defaults[activeSection] },
    }));
    onResetPreferences(activeSection);
    toast.info(`Reset ${SECTION_TABS.find((t) => t.id === activeSection)?.label ?? activeSection} defaults.`);
  };

  const handleResetAll = () => {
    const defaults = cloneDefaultPreferences();
    setDraft(defaults);
    onResetPreferences();
    toast.info("All Daily Report preferences restored to factory defaults.");
  };

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && <motion.div
      {...BACKDROP_MOTION}
      className="fixed inset-0 z-50 flex items-center justify-end bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Daily Report Preferences"
    >
      <motion.div
        {...DRAWER_MOTION}
        className="w-full max-w-xl h-full bg-white/95 dark:bg-[#080b12]/95 backdrop-blur-2xl border-l border-slate-200/80 dark:border-white/[0.1] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-border/70 bg-slate-50/80 dark:bg-[#0c101a]/90">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300 border border-sky-500/25 flex items-center justify-center shrink-0">
              <SlidersHorizontal className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-black uppercase tracking-wider text-foreground">
                  Daily Report Preferences
                </h2>
                <Badge
                  variant="outline"
                  className={cn(
                    "text-[10px] font-bold px-2 py-0.5 rounded-full",
                    customizedCount > 0
                      ? "bg-sky-500/10 text-sky-600 dark:text-sky-300 border-sky-500/30"
                      : "bg-muted/60 text-muted-foreground border-border/70"
                  )}
                >
                  {customizedCount > 0 ? `${customizedCount} Customized` : "Defaults"}
                </Badge>
              </div>
              <p className="text-[11px] text-muted-foreground truncate">
                Saved locally in your browser and automatically applied across report generators
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="rounded-xl text-muted-foreground hover:text-foreground shrink-0"
            aria-label="Close preferences"
          >
            <X className="h-4.5 w-4.5" />
          </Button>
        </div>

        {/* Section Switcher */}
        <div className="px-6 py-2.5 border-b border-border/60 bg-muted/20 dark:bg-white/[0.02] flex flex-wrap gap-1.5">
          {SECTION_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id)}
                className={cn(
                  "relative flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer",
                  active
                    ? "z-10 border-transparent text-white"
                    : "z-0 bg-white/70 dark:bg-white/[0.04] text-slate-600 dark:text-slate-300 border-border/70 hover:text-foreground"
                )}
              >
                {active && (
                  <LiquidPill id="reportPreferencesSection" className="absolute -inset-px -z-10 rounded-xl bg-blue-600 shadow-sm shadow-blue-500/25" />
                )}
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 text-xs">
          {activeSection === "general" && (
            <div className="space-y-5">
              <div className="space-y-2">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground block">
                  Default Startup Tab
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(
                    [
                      { id: "category-breakdown", label: "Issue Category Breakdown" },
                      { id: "status-merger", label: "Status Report & Merger" },
                      { id: "training-mom", label: "Training MOM Maker" },
                      { id: "remember-last", label: "Remember Last Active Tab" },
                    ] as Array<{ id: DefaultTabPreference; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          general: { ...prev.general, defaultTab: opt.id },
                        }))
                      }
                      className={cn(
                        "flex items-center justify-between px-3 py-2.5 rounded-xl border text-left font-semibold transition-all cursor-pointer",
                        draft.general.defaultTab === opt.id
                          ? "bg-blue-600/12 border-blue-500 text-blue-700 dark:text-sky-300"
                          : "bg-surface-recessed/50 dark:bg-white/[0.02] border-border/70 text-foreground hover:border-blue-500/40"
                      )}
                    >
                      <span>{opt.label}</span>
                      {draft.general.defaultTab === opt.id && (
                        <Check className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Deep links with a <code className="font-mono text-primary">?tab=</code> parameter
                  still take priority when opening the page.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border/60">
                <div className="space-y-2">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground block">
                    Report Date Format
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: "dd-MMM-yyyy", label: "13-Dec-2026" },
                        { id: "dd-MM-yyyy", label: "13-12-2026" },
                      ] as Array<{ id: ReportDateFormat; label: string }>
                    ).map((fmt) => (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            general: { ...prev.general, dateFormat: fmt.id },
                          }))
                        }
                        className={cn(
                          "px-2.5 py-2 rounded-xl border font-mono text-[11px] font-bold transition-all cursor-pointer",
                          draft.general.dateFormat === fmt.id
                            ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                            : "bg-surface-recessed/50 dark:bg-white/[0.02] border-border/70 text-foreground"
                        )}
                      >
                        {fmt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Table2 className="h-3.5 w-3.5 text-sky-500" />
                    Table Preview Density
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: "comfortable", label: "Comfortable" },
                        { id: "compact", label: "Compact" },
                      ] as Array<{ id: TableDensity; label: string }>
                    ).map((den) => (
                      <button
                        key={den.id}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            general: { ...prev.general, tableDensity: den.id },
                          }))
                        }
                        className={cn(
                          "px-2.5 py-2 rounded-xl border text-[11px] font-bold transition-all cursor-pointer",
                          draft.general.tableDensity === den.id
                            ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                            : "bg-surface-recessed/50 dark:bg-white/[0.02] border-border/70 text-foreground"
                        )}
                      >
                        {den.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeSection === "statusReport" && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground block">
                  Default Addressed To (Manager)
                </label>
                <Input
                  value={draft.statusReport.managerName}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      statusReport: { ...prev.statusReport, managerName: e.target.value },
                    }))
                  }
                  placeholder={DEFAULT_DAILY_REPORT_PREFERENCES.statusReport.managerName}
                  className="bg-surface-recessed/60 dark:bg-[#06070a] border-border/70 text-xs rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground block">
                  Default CC Recipients (comma-separated)
                </label>
                <Textarea
                  rows={2}
                  value={draft.statusReport.ccEmails}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      statusReport: { ...prev.statusReport, ccEmails: e.target.value },
                    }))
                  }
                  placeholder="name1@company.com, name2@company.com"
                  className="bg-surface-recessed/60 dark:bg-[#06070a] border-border/70 font-mono text-[11px] rounded-xl resize-y"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground block">
                    Subject Prefix
                  </label>
                  <Input
                    value={draft.statusReport.subjectPrefix}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        statusReport: { ...prev.statusReport, subjectPrefix: e.target.value },
                      }))
                    }
                    className="bg-surface-recessed/60 dark:bg-[#06070a] border-border/70 text-xs rounded-xl"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground block">
                    Summary Table Style
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: "classic", label: "Classic Clean" },
                        { id: "salesforce-blue", label: "Salesforce Blue" },
                      ] as Array<{ id: StatusEmailTableTheme; label: string }>
                    ).map((themeOpt) => (
                      <button
                        key={themeOpt.id}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            statusReport: { ...prev.statusReport, emailTableTheme: themeOpt.id },
                          }))
                        }
                        className={cn(
                          "px-2.5 py-2 rounded-xl border text-[11px] font-bold transition-all cursor-pointer",
                          draft.statusReport.emailTableTheme === themeOpt.id
                            ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                            : "bg-surface-recessed/50 dark:bg-white/[0.02] border-border/70 text-foreground"
                        )}
                      >
                        {themeOpt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground block">
                  Email Opening Paragraph (supports{" "}
                  <code className="font-mono text-primary">{"{{date}}"}</code>)
                </label>
                <Textarea
                  rows={2}
                  value={draft.statusReport.openingLine}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      statusReport: { ...prev.statusReport, openingLine: e.target.value },
                    }))
                  }
                  className="bg-surface-recessed/60 dark:bg-[#06070a] border-border/70 text-xs rounded-xl resize-y"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground block">
                  Optional Email Sign-Off / Signature
                </label>
                <Textarea
                  rows={2}
                  value={draft.statusReport.signatureText}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      statusReport: { ...prev.statusReport, signatureText: e.target.value },
                    }))
                  }
                  placeholder={"Thanks & Regards,\nSalesforce Operations Team"}
                  className="bg-surface-recessed/60 dark:bg-[#06070a] border-border/70 text-xs rounded-xl resize-y"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-surface-recessed/50 dark:bg-white/[0.03] border border-border/70 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.statusReport.includeKpiSnapshot}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        statusReport: {
                          ...prev.statusReport,
                          includeKpiSnapshot: e.target.checked,
                        },
                      }))
                    }
                    className="rounded text-blue-600 h-4 w-4"
                  />
                  <div>
                    <div className="font-bold text-foreground">Include KPI Snapshot</div>
                    <div className="text-[10px] text-muted-foreground">
                      Append Closure / Dependency lines below table
                    </div>
                  </div>
                </label>

                <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-surface-recessed/50 dark:bg-white/[0.03] border border-border/70 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.statusReport.includeZeroStatusRows}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        statusReport: {
                          ...prev.statusReport,
                          includeZeroStatusRows: e.target.checked,
                        },
                      }))
                    }
                    className="rounded text-blue-600 h-4 w-4"
                  />
                  <div>
                    <div className="font-bold text-foreground">Show Zero-Count Rows</div>
                    <div className="text-[10px] text-muted-foreground">
                      Keep statuses with count = 0 in summary table
                    </div>
                  </div>
                </label>

                <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-surface-recessed/50 dark:bg-white/[0.03] border border-border/70 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.statusReport.showDuplicateStats}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        statusReport: {
                          ...prev.statusReport,
                          showDuplicateStats: e.target.checked,
                        },
                      }))
                    }
                    className="rounded text-blue-600 h-4 w-4"
                  />
                  <div>
                    <div className="font-bold text-foreground">Merge Dedupe Badges</div>
                    <div className="text-[10px] text-muted-foreground">
                      Display duplicate count removed in table preview
                    </div>
                  </div>
                </label>

                <div className="p-2.5 rounded-xl bg-surface-recessed/50 dark:bg-white/[0.03] border border-border/70 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-foreground">Preview Page Size</div>
                    <div className="text-[10px] text-muted-foreground">Rows per table page</div>
                  </div>
                  <div className="flex items-center gap-1">
                    {([25, 50, 100] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            statusReport: {
                              ...prev.statusReport,
                              mergedPreviewPageSize: sz,
                            },
                          }))
                        }
                        className={cn(
                          "px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer",
                          draft.statusReport.mergedPreviewPageSize === sz
                            ? "bg-blue-600 text-white border-blue-600"
                            : "bg-background text-muted-foreground border-border/70"
                        )}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeSection === "categoryBreakdown" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground block">
                    Default Department Mode
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(["UCPG", "CPSD"] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            categoryBreakdown: {
                              ...prev.categoryBreakdown,
                              defaultReportMode: mode,
                            },
                          }))
                        }
                        className={cn(
                          "py-2 rounded-xl border font-bold cursor-pointer",
                          draft.categoryBreakdown.defaultReportMode === mode
                            ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                            : "bg-surface-recessed/50 dark:bg-white/[0.02] border-border/70 text-foreground"
                        )}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground block">
                    Default Sort Order
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: "count-desc", label: "Highest" },
                        { id: "count-asc", label: "Lowest" },
                        { id: "alpha-asc", label: "A → Z" },
                        { id: "original", label: "Original" },
                      ] as Array<{ id: CategorySortOrder; label: string }>
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            categoryBreakdown: { ...prev.categoryBreakdown, sortBy: s.id },
                          }))
                        }
                        className={cn(
                          "px-2 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer",
                          draft.categoryBreakdown.sortBy === s.id
                            ? "bg-blue-600 text-white border-blue-600"
                            : "bg-surface-recessed/50 dark:bg-white/[0.02] border-border/70 text-foreground"
                        )}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {(
                  [
                    {
                      key: "normalizeVariations",
                      label: "Smart Normalize",
                      hint: "Merge typo variants automatically",
                    },
                    {
                      key: "autoTitleCase",
                      label: "Auto Title Case",
                      hint: "Normalize capitalization",
                    },
                    {
                      key: "skipHeaderRow",
                      label: "Ignore Header Row",
                      hint: "Skip first header line",
                    },
                    {
                      key: "bandedRows",
                      label: "Banded Zebra Rows",
                      hint: "Alternate light row shading",
                    },
                    {
                      key: "showDataBars",
                      label: "Show Data Bars",
                      hint: "Render % visual fill bar",
                    },
                    {
                      key: "showCumulative",
                      label: "Cumulative % Column",
                      hint: "Show Pareto running total",
                    },
                  ] as const
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center gap-2 p-2.5 rounded-xl bg-surface-recessed/50 dark:bg-white/[0.03] border border-border/70 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(draft.categoryBreakdown[item.key])}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          categoryBreakdown: {
                            ...prev.categoryBreakdown,
                            [item.key]: e.target.checked,
                          },
                        }))
                      }
                      className="rounded text-blue-600 h-4 w-4"
                    />
                    <div>
                      <div className="font-bold text-foreground">{item.label}</div>
                      <div className="text-[10px] text-muted-foreground">{item.hint}</div>
                    </div>
                  </label>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-border/60">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground">
                    Col 1 Header
                  </label>
                  <Input
                    value={draft.categoryBreakdown.headerCategory}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        categoryBreakdown: {
                          ...prev.categoryBreakdown,
                          headerCategory: e.target.value,
                        },
                      }))
                    }
                    className="h-8 text-xs rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground">
                    Col 2 Header
                  </label>
                  <Input
                    value={draft.categoryBreakdown.headerCount}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        categoryBreakdown: {
                          ...prev.categoryBreakdown,
                          headerCount: e.target.value,
                        },
                      }))
                    }
                    className="h-8 text-xs rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground">
                    Col 3 Header
                  </label>
                  <Input
                    value={draft.categoryBreakdown.headerPercentage}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        categoryBreakdown: {
                          ...prev.categoryBreakdown,
                          headerPercentage: e.target.value,
                        },
                      }))
                    }
                    className="h-8 text-xs rounded-lg"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-sky-500/8 border border-sky-500/20 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.categoryBreakdown.autoSyncPreferences}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      categoryBreakdown: {
                        ...prev.categoryBreakdown,
                        autoSyncPreferences: e.target.checked,
                      },
                    }))
                  }
                  className="rounded text-blue-600 h-4 w-4"
                />
                <div>
                  <div className="font-bold text-foreground flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-sky-500" />
                    Remember Category Settings Automatically
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    Changes made inside Category Breakdown Customization persist across page reloads
                  </div>
                </div>
              </label>
            </div>
          )}

          {activeSection === "trainingMom" && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground block">
                  Default Training Track
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(["SDE", "CP"] as const).map((track) => (
                    <button
                      key={track}
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          trainingMom: { ...prev.trainingMom, defaultMode: track },
                        }))
                      }
                      className={cn(
                        "py-2 rounded-xl border font-bold cursor-pointer",
                        draft.trainingMom.defaultMode === track
                          ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                          : "bg-surface-recessed/50 dark:bg-white/[0.02] border-border/70 text-foreground"
                      )}
                    >
                      {track} Training
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground block">
                    Recipient / Salutation
                  </label>
                  <Input
                    value={draft.trainingMom.recipientName}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        trainingMom: { ...prev.trainingMom, recipientName: e.target.value },
                      }))
                    }
                    className="text-xs rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground block">
                    Manager Email
                  </label>
                  <Input
                    value={draft.trainingMom.recipientEmail}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        trainingMom: { ...prev.trainingMom, recipientEmail: e.target.value },
                      }))
                    }
                    className="text-xs rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground block">
                  Default MOM CC Recipients (optional)
                </label>
                <Input
                  value={draft.trainingMom.ccEmails}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      trainingMom: { ...prev.trainingMom, ccEmails: e.target.value },
                    }))
                  }
                  placeholder="Optional comma-separated CC emails"
                  className="text-xs font-mono rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground block">
                    Default Start Time
                  </label>
                  <Input
                    value={draft.trainingMom.startTime}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        trainingMom: { ...prev.trainingMom, startTime: e.target.value },
                      }))
                    }
                    className="text-xs font-mono rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground block">
                    Default End Time
                  </label>
                  <Input
                    value={draft.trainingMom.endTime}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        trainingMom: { ...prev.trainingMom, endTime: e.target.value },
                      }))
                    }
                    className="text-xs font-mono rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-surface-recessed/50 dark:bg-white/[0.03] border border-border/70 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.trainingMom.defaultIncludeCP}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        trainingMom: {
                          ...prev.trainingMom,
                          defaultIncludeCP: e.target.checked,
                        },
                      }))
                    }
                    className="rounded text-blue-600 h-4 w-4"
                  />
                  <div>
                    <div className="font-bold text-foreground">Include + CP Portal</div>
                    <div className="text-[10px] text-muted-foreground">Auto-check in SDE track</div>
                  </div>
                </label>
                <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-surface-recessed/50 dark:bg-white/[0.03] border border-border/70 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.trainingMom.defaultIncludeFSL}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        trainingMom: {
                          ...prev.trainingMom,
                          defaultIncludeFSL: e.target.checked,
                        },
                      }))
                    }
                    className="rounded text-blue-600 h-4 w-4"
                  />
                  <div>
                    <div className="font-bold text-foreground">Include + FSL App</div>
                    <div className="text-[10px] text-muted-foreground">Auto-check in MOM topics</div>
                  </div>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-4 border-t border-border/70 bg-muted/20 dark:bg-[#0c101a]/90">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetSection}
              className="text-xs font-semibold text-muted-foreground hover:text-foreground gap-1.5 rounded-xl"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Section
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetAll}
              className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 gap-1.5 rounded-xl"
            >
              Reset All
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="rounded-xl text-xs font-bold"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSave}
              className="rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 text-white font-bold text-xs gap-1.5 shadow-md shadow-blue-500/20"
            >
              <Save className="h-3.5 w-3.5" />
              Save Preferences
            </Button>
          </div>
        </div>
      </motion.div>
    </motion.div>}
    </AnimatePresence>,
    document.body
  );
}
