"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  Search,
  Copy,
  Check,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Table2,
  Code2,
  Layers,
  FilterX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  buildStatusSummaryHtml,
  buildStatusSummaryMarkdown,
  buildStatusSummaryRows,
  buildStatusSummaryTsv,
  filterAndSortMergedRows,
  parseMergedSheetPreviewModel,
  type StatusEmailTableTheme,
  type StatusReportCounts,
  type StatusRowTone,
  type TableDensity,
} from "@/lib/daily-report-preferences";

function getToneBarClass(tone: StatusRowTone): string {
  switch (tone) {
    case "success":
      return "bg-emerald-500";
    case "warning":
      return "bg-amber-500";
    case "danger":
      return "bg-rose-500";
    case "info":
      return "bg-sky-500";
    case "purple":
      return "bg-violet-500";
    case "total":
      return "bg-blue-600";
    default:
      return "bg-slate-400";
  }
}

function getMergedCellStatusBadgeClass(statusValue: string): string {
  const s = statusValue.toLowerCase();
  if (s.includes("close") && !s.includes("pending") && !s.includes("auto")) {
    return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30";
  }
  if (s.includes("auto")) {
    return "bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30";
  }
  if (s.includes("wait") || s.includes("pending closure") || s.includes("resolved")) {
    return "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30";
  }
  if (s.includes("open") || s.includes("reopen")) {
    return "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30";
  }
  if (s.includes("progress")) {
    return "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30";
  }
  if (s.includes("internal") || s.includes("clarification")) {
    return "bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30";
  }
  return "bg-slate-500/12 text-slate-700 dark:text-slate-300 border-slate-500/25";
}

interface StatusSummaryTablePreviewProps {
  reportData: StatusReportCounts;
  reportDate: string;
  includeZeroStatusRows: boolean;
  emailTableTheme: StatusEmailTableTheme;
  tableDensity: TableDensity;
  categoryBreakdownHtml: string | null;
}

export function StatusSummaryTablePreview({
  reportData,
  reportDate,
  includeZeroStatusRows,
  emailTableTheme,
  tableDensity,
  categoryBreakdownHtml,
}: StatusSummaryTablePreviewProps) {
  const [copiedMode, setCopiedMode] = React.useState<"html" | "md" | "tsv" | null>(null);

  const summaryRows = React.useMemo(
    () => buildStatusSummaryRows(reportData, includeZeroStatusRows),
    [reportData, includeZeroStatusRows]
  );

  const copySummaryFormat = async (mode: "html" | "md" | "tsv") => {
    const tsv = buildStatusSummaryTsv(summaryRows);
    const md = buildStatusSummaryMarkdown(summaryRows);
    const html = buildStatusSummaryHtml(summaryRows, emailTableTheme);

    try {
      if (mode === "html" && typeof window !== "undefined" && window.ClipboardItem) {
        await navigator.clipboard.write([
          new window.ClipboardItem({
            "text/html": new Blob([html], { type: "text/html" }),
            "text/plain": new Blob([tsv], { type: "text/plain" }),
          }),
        ]);
      } else {
        await navigator.clipboard.writeText(mode === "html" ? html : mode === "md" ? md : tsv);
      }
      setCopiedMode(mode);
      setTimeout(() => setCopiedMode(null), 1800);
      toast.success(
        mode === "html"
          ? "Formatted summary table copied!"
          : mode === "md"
            ? "Markdown table copied!"
            : "Excel TSV copied!"
      );
    } catch {
      toast.error("Failed to copy table to clipboard.");
    }
  };

  const cellPad = tableDensity === "compact" ? "px-3 py-1.5 text-xs" : "px-4 py-2.5 text-[13px]";

  return (
    <div className="p-5 sm:p-6 space-y-5">
      {/* Quick Copy Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/60">
        <div className="flex items-center gap-2">
          <Table2 className="h-4 w-4 text-sky-500" />
          <span className="text-xs font-extrabold uppercase tracking-wider text-foreground">
            Interactive Summary Table ({reportDate})
          </span>
          <Badge variant="outline" className="text-[10px] font-bold">
            {emailTableTheme === "salesforce-blue" ? "Salesforce Blue" : "Classic"}
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => copySummaryFormat("html")}
            className="h-7 px-2.5 text-[11px] font-bold rounded-lg gap-1"
          >
            {copiedMode === "html" ? (
              <Check className="h-3 w-3 text-emerald-500" />
            ) : (
              <Copy className="h-3 w-3 text-sky-500" />
            )}
            <span>HTML Table</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => copySummaryFormat("tsv")}
            className="h-7 px-2.5 text-[11px] font-bold rounded-lg gap-1"
          >
            {copiedMode === "tsv" ? (
              <Check className="h-3 w-3 text-emerald-500" />
            ) : (
              <FileSpreadsheet className="h-3 w-3 text-emerald-500" />
            )}
            <span>Excel TSV</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => copySummaryFormat("md")}
            className="h-7 px-2.5 text-[11px] font-bold rounded-lg gap-1"
          >
            {copiedMode === "md" ? (
              <Check className="h-3 w-3 text-emerald-500" />
            ) : (
              <Code2 className="h-3 w-3 text-violet-500" />
            )}
            <span>Markdown</span>
          </Button>
        </div>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="p-3 rounded-xl bg-surface-recessed/60 dark:bg-white/[0.03] border border-border/70">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
            Total Raised
          </span>
          <span className="text-lg font-black text-foreground">{reportData.total}</span>
        </div>
        <div className="p-3 rounded-xl bg-emerald-500/8 border border-emerald-500/20">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 block">
            Closed
          </span>
          <span className="text-lg font-black text-emerald-700 dark:text-emerald-300">
            {reportData.closed}
            <span className="text-xs font-bold ml-1.5 opacity-80">
              {reportData.total > 0
                ? `${((reportData.closed / reportData.total) * 100).toFixed(1)}%`
                : "0%"}
            </span>
          </span>
        </div>
        <div className="p-3 rounded-xl bg-amber-500/8 border border-amber-500/20">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 block">
            User Dependency
          </span>
          <span className="text-lg font-black text-amber-700 dark:text-amber-300">
            {reportData.waiting}
          </span>
        </div>
        <div className="p-3 rounded-xl bg-rose-500/8 border border-rose-500/20">
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300 block">
            Open + In Progress
          </span>
          <span className="text-lg font-black text-rose-700 dark:text-rose-300">
            {reportData.open + reportData.inProgress}
          </span>
        </div>
      </div>

      {/* Visual Breakdown Table */}
      <div className="overflow-x-auto rounded-xl border border-border/80 dark:border-white/[0.08] shadow-sm bg-white dark:bg-[#06070a]">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr
              className={cn(
                "border-b border-border/80 font-bold",
                emailTableTheme === "salesforce-blue"
                  ? "bg-[#0176D3] text-white"
                  : "bg-slate-100 dark:bg-white/[0.05] text-foreground"
              )}
            >
              <th className={cellPad}>Ticket Status</th>
              <th className={cn(cellPad, "text-center w-24")}>Count</th>
              <th className={cn(cellPad, "text-right w-28")}>Share (%)</th>
              <th className={cn(cellPad, "w-44 hidden sm:table-cell")}>Distribution</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50 dark:divide-white/[0.05]">
            {summaryRows.map((row) => (
              <tr
                key={row.key}
                className={cn(
                  "transition-colors",
                  row.isSummaryRow
                    ? "bg-sky-500/8 dark:bg-sky-500/10 font-bold"
                    : "hover:bg-slate-50/80 dark:hover:bg-white/[0.02]"
                )}
              >
                <td className={cn(cellPad, "text-foreground")}>{row.label}</td>
                <td className={cn(cellPad, "text-center font-mono text-foreground")}>
                  {row.count}
                </td>
                <td className={cn(cellPad, "text-right font-mono text-foreground")}>
                  {row.percentageLabel}
                </td>
                <td className={cn(cellPad, "hidden sm:table-cell")}>
                  <div className="h-2 w-full rounded-full bg-slate-200/80 dark:bg-white/[0.08] overflow-hidden">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-300",
                        getToneBarClass(row.tone)
                      )}
                      style={{ width: `${Math.min(100, row.percentage)}%` }}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Embedded Category Table Preview */}
      {categoryBreakdownHtml && (
        <div className="space-y-2.5 pt-2">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-foreground">
            <Layers className="h-3.5 w-3.5 text-sky-500" />
            <span>Included Issue Category Breakdown Table</span>
          </div>
          <div
            className="overflow-x-auto p-4 rounded-xl bg-white text-slate-900 border border-border/80 shadow-sm"
            dangerouslySetInnerHTML={{ __html: categoryBreakdownHtml }}
          />
        </div>
      )}
    </div>
  );
}

interface MergedSheetTablePreviewProps {
  mergedData: unknown[][] | null;
  rawInputRowCount: number;
  reportDate: string;
  tableDensity: TableDensity;
  defaultPageSize: 25 | 50 | 100;
  showDuplicateStats: boolean;
  hasCategorySheet: boolean;
}

export function MergedSheetTablePreview({
  mergedData,
  rawInputRowCount,
  reportDate,
  tableDensity,
  defaultPageSize,
  showDuplicateStats,
  hasCategorySheet,
}: MergedSheetTablePreviewProps) {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("ALL");
  const [sortColumnIndex, setSortColumnIndex] = React.useState<number | null>(null);
  const [sortDirection, setSortDirection] = React.useState<"asc" | "desc">("asc");
  const [pageSize, setPageSize] = React.useState<25 | 50 | 100>(defaultPageSize);
  const [pageIndex, setPageIndex] = React.useState(0);

  React.useEffect(() => {
    setPageSize(defaultPageSize);
    setPageIndex(0);
  }, [defaultPageSize]);

  const model = React.useMemo(
    () => parseMergedSheetPreviewModel(mergedData, rawInputRowCount),
    [mergedData, rawInputRowCount]
  );

  React.useEffect(() => {
    setPageIndex(0);
    setStatusFilter("ALL");
    setSearchQuery("");
    setSortColumnIndex(null);
  }, [mergedData]);

  const filteredRows = React.useMemo(
    () =>
      filterAndSortMergedRows(model.rows, {
        searchQuery,
        statusFilter,
        statusColumnIndex: model.statusColumnIndex,
        sortColumnIndex,
        sortDirection,
      }),
    [model.rows, model.statusColumnIndex, searchQuery, statusFilter, sortColumnIndex, sortDirection]
  );

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePageIndex = Math.min(pageIndex, totalPages - 1);
  const pageStart = safePageIndex * pageSize;
  const pageRows = filteredRows.slice(pageStart, pageStart + pageSize);

  const handleToggleSort = (colIdx: number) => {
    if (sortColumnIndex === colIdx) {
      if (sortDirection === "asc") {
        setSortDirection("desc");
      } else {
        setSortColumnIndex(null);
      }
    } else {
      setSortColumnIndex(colIdx);
      setSortDirection("asc");
    }
    setPageIndex(0);
  };

  if (model.headers.length === 0) {
    return (
      <div className="p-8 text-center text-sm text-muted-foreground">
        No merged sheet columns detected yet. Generate the report first.
      </div>
    );
  }

  const cellPad =
    tableDensity === "compact" ? "px-2.5 py-1.5 text-[11px]" : "px-3.5 py-2.5 text-xs";

  return (
    <div className="p-5 sm:p-6 space-y-4">
      {/* Excel Export Summary Diagnostics */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/60">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-foreground">
            <FileSpreadsheet className="h-4 w-4 text-emerald-500" />
            <span>Merged Excel Sheet Preview</span>
          </div>
          <Badge variant="outline" className="text-[10px] font-mono bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25">
            {model.totalRows} Unique Cases
          </Badge>
          {showDuplicateStats && (
            <Badge variant="outline" className="text-[10px] font-mono bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25">
              {model.duplicatesRemoved} Duplicate{model.duplicatesRemoved === 1 ? "" : "s"} Removed
            </Badge>
          )}
          <Badge variant="outline" className="text-[10px] font-mono">
            {model.headers.length} Columns
          </Badge>
        </div>

        <span className="text-[11px] text-muted-foreground font-mono">
          DailyReport_{reportDate.replace(/-/g, "")}.xlsx
          {hasCategorySheet ? " (+ Category Sheet)" : ""}
        </span>
      </div>

      {/* Search + Status Filters */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPageIndex(0);
              }}
              placeholder="Search case number, owner, subject, account..."
              className="h-8.5 pl-8.5 text-xs bg-surface-recessed/60 dark:bg-[#06070a] rounded-xl"
            />
          </div>

          {(searchQuery || statusFilter !== "ALL") && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("ALL");
                setPageIndex(0);
              }}
              className="h-8 px-2.5 text-xs font-bold text-muted-foreground hover:text-foreground gap-1 rounded-xl"
            >
              <FilterX className="h-3.5 w-3.5" />
              Reset Filters
            </Button>
          )}
        </div>

        {model.statusCounts.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setStatusFilter("ALL");
                setPageIndex(0);
              }}
              className={cn(
                "px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer",
                statusFilter === "ALL"
                  ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                  : "bg-surface-recessed/60 text-muted-foreground border-border/70 hover:text-foreground"
              )}
            >
              All ({model.totalRows})
            </button>
            {model.statusCounts.map((item) => {
              const active = statusFilter.toLowerCase() === item.status.toLowerCase();
              return (
                <button
                  key={item.status}
                  type="button"
                  onClick={() => {
                    setStatusFilter(item.status);
                    setPageIndex(0);
                  }}
                  className={cn(
                    "px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer",
                    active
                      ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                      : "bg-surface-recessed/60 text-muted-foreground border-border/70 hover:text-foreground"
                  )}
                >
                  {item.status} ({item.count})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Data Table */}
      <div className="overflow-auto max-h-[460px] rounded-xl border border-border/80 dark:border-white/[0.08] bg-white dark:bg-[#06070a] shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 z-10">
            <tr className="bg-[#0176D3] text-white border-b border-[#005fb2]">
              <th className={cn(cellPad, "font-bold text-center w-12 border-r border-[#005fb2]")}>
                #
              </th>
              {model.headers.map((header, colIdx) => {
                const isSorted = sortColumnIndex === colIdx;
                return (
                  <th
                    key={`${header}-${colIdx}`}
                    className={cn(
                      cellPad,
                      "font-bold whitespace-nowrap border-r border-[#005fb2] last:border-r-0 select-none"
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleSort(colIdx)}
                      className="inline-flex items-center gap-1 hover:opacity-90 cursor-pointer"
                      title={`Sort by ${header}`}
                    >
                      <span>{header}</span>
                      {isSorted ? (
                        sortDirection === "asc" ? (
                          <ArrowUp className="h-3 w-3 shrink-0" />
                        ) : (
                          <ArrowDown className="h-3 w-3 shrink-0" />
                        )
                      ) : (
                        <ArrowUpDown className="h-3 w-3 opacity-60 shrink-0" />
                      )}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
            {pageRows.length === 0 ? (
              <tr>
                <td
                  colSpan={model.headers.length + 1}
                  className="p-8 text-center text-xs text-muted-foreground"
                >
                  No rows match your current search or status filter.
                </td>
              </tr>
            ) : (
              pageRows.map((row, rIdx) => {
                const absoluteRowNum = pageStart + rIdx + 1;
                return (
                  <tr
                    key={absoluteRowNum}
                    className="hover:bg-slate-50/90 dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <td
                      className={cn(
                        cellPad,
                        "text-center font-mono text-muted-foreground border-r border-slate-100 dark:border-white/[0.05]"
                      )}
                    >
                      {absoluteRowNum}
                    </td>
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className={cn(
                          cellPad,
                          "border-r border-slate-100 dark:border-white/[0.05] last:border-r-0 max-w-[280px] truncate text-slate-800 dark:text-slate-200",
                          cIdx === model.caseNumberColumnIndex && "font-mono font-bold text-sky-600 dark:text-sky-400"
                        )}
                        title={cell || undefined}
                      >
                        {cIdx === model.statusColumnIndex && cell ? (
                          <span
                            className={cn(
                              "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border",
                              getMergedCellStatusBadgeClass(cell)
                            )}
                          >
                            {cell}
                          </span>
                        ) : (
                          cell || <span className="text-slate-300 dark:text-slate-600">—</span>
                        )}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-muted-foreground">
        <div>
          Showing{" "}
          <span className="font-bold text-foreground">
            {filteredRows.length === 0 ? 0 : pageStart + 1}
          </span>{" "}
          to{" "}
          <span className="font-bold text-foreground">
            {Math.min(pageStart + pageSize, filteredRows.length)}
          </span>{" "}
          of <span className="font-bold text-foreground">{filteredRows.length}</span> rows
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            {([25, 50, 100] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => {
                  setPageSize(sz);
                  setPageIndex(0);
                }}
                className={cn(
                  "px-2 py-0.5 rounded-md text-[10px] font-bold border cursor-pointer",
                  pageSize === sz
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-surface-recessed/60 border-border/70 text-muted-foreground"
                )}
              >
                {sz}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="icon"
              disabled={safePageIndex === 0}
              onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
              className="h-7 w-7 rounded-lg"
              aria-label="Previous page"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <span className="px-2 font-mono text-[11px] text-foreground">
              {safePageIndex + 1} / {totalPages}
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon"
              disabled={safePageIndex >= totalPages - 1}
              onClick={() => setPageIndex((p) => Math.min(totalPages - 1, p + 1))}
              className="h-7 w-7 rounded-lg"
              aria-label="Next page"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
