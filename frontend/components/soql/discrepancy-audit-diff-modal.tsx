"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { quoteCSVCell } from "@/lib/parsers";
import { type DiscrepancyDiffItem, downloadTextFile } from "@/lib/soql-generator-utils";
import { cn } from "@/lib/utils";
import { riseFromPress } from "@/lib/vfx-bus";
import { toast } from "sonner";
import { AlertTriangle, Check, Copy, Download, FileSearch, GitCompare, Search, Terminal, X } from "lucide-react";

export function DiscrepancyAuditDiffModal({
  isOpen,
  onClose,
  items,
  onCopyMissing,
  onAuditQuery,
}: {
  isOpen: boolean;
  onClose: () => void;
  items: DiscrepancyDiffItem[];
  missingTickets?: string[];
  onCopyMissing: () => void;
  onAuditQuery: () => void;
}) {
  const [mounted, setMounted] = React.useState(false);
  const [activeFilter, setActiveFilter] = React.useState<"all" | "missing" | "matched" | "duplicates" | "unexpected">("all");
  const [searchQuery, setSearchQuery] = React.useState("");

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !isOpen || typeof document === "undefined") return null;

  const totalRequested = items.filter((i) => i.isRequested).length;
  const matchedCount = items.filter((i) => i.status === "matched").length;
  const missingCount = items.filter((i) => i.status === "missing").length;
  const duplicateCount = items.filter((i) => i.isDuplicateInStep1).length;
  const unexpectedCount = items.filter((i) => i.status === "unexpected").length;

  const filteredItems = items.filter((item) => {
    if (activeFilter === "missing" && item.status !== "missing") return false;
    if (activeFilter === "matched" && item.status !== "matched") return false;
    if (activeFilter === "duplicates" && !item.isDuplicateInStep1) return false;
    if (activeFilter === "unexpected" && item.status !== "unexpected") return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchTicket = item.ticket.toLowerCase().includes(q);
      const matchId = item.salesforceRow?.id?.toLowerCase().includes(q) || false;
      const matchDiagnosis = item.diagnosis.toLowerCase().includes(q);
      return matchTicket || matchId || matchDiagnosis;
    }
    return true;
  });

  const handleExportCSV = () => {
    if (!items.length) {
      toast.error("No items to export");
      return;
    }

    const headers = [
      "Ticket Number",
      "Step 1 Count",
      "Reconciliation Status",
      "Salesforce WorkOrder Id",
      "Salesforce Status",
      "Diagnosis",
    ];
    const rows = filteredItems.map((item) => [
      quoteCSVCell(item.ticket),
      String(item.step1Count),
      quoteCSVCell(item.status.toUpperCase()),
      quoteCSVCell(item.salesforceRow?.id || ""),
      quoteCSVCell(item.salesforceRow?.status || "Not Returned"),
      quoteCSVCell(item.diagnosis),
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    downloadTextFile(`discrepancy-audit-${activeFilter}-${Date.now()}.csv`, csvContent, "text/csv;charset=utf-8;");
    toast.success(`Exported ${filteredItems.length} records to CSV!`);
  };

  const handleCopySingle = (text: string, label: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    toast.success(`Copied ${label}: ${text}`);
  };

  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div
        ref={riseFromPress}
        className="modal-rise w-full max-w-5xl max-h-[92dvh] flex flex-col rounded-3xl border border-border/80 dark:border-white/[0.12] bg-background dark:bg-[#07090e] shadow-[0_25px_70px_rgba(0,0,0,0.6)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 sm:p-6 border-b border-border/70 dark:border-white/[0.08] flex items-center justify-between gap-4 bg-muted/20 dark:bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-2xl bg-sky-500/10 border border-sky-500/20 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 shadow-xs">
              <GitCompare className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg sm:text-xl font-black text-foreground tracking-tight">
                  Discrepancy Audit Diff Viewer
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20">
                  Step 1 vs Step 3
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5 font-medium">
                Line-by-line reconciliation tracking which tickets returned, went missing, or had duplicate inputs.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="h-9 w-9 rounded-xl border border-border/60 hover:bg-muted/80 text-muted-foreground hover:text-foreground flex items-center justify-center transition-all shrink-0"
            title="Close Viewer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 p-4 sm:p-5 border-b border-border/70 dark:border-white/[0.06] bg-slate-50/60 dark:bg-[#05060a]">
          <div className="p-3 rounded-2xl bg-card dark:bg-white/[0.03] border border-border/60 dark:border-white/[0.06] shadow-xs">
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              Requested (Step 1)
            </span>
            <div className="text-lg sm:text-xl font-black text-foreground mt-0.5 tracking-tight">
              {totalRequested}
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 shadow-xs">
            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Ready to Cancel
            </span>
            <div className="text-lg sm:text-xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5 tracking-tight flex items-center gap-1.5">
              <Check className="h-4 w-4" /> {matchedCount}
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 shadow-xs">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-400">
              Missing from SF
            </span>
            <div className="text-lg sm:text-xl font-black text-amber-600 dark:text-amber-400 mt-0.5 tracking-tight flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4" /> {missingCount}
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-blue-500/5 border border-blue-500/20 shadow-xs">
            <span className="text-[10px] font-black uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Duplicates (Step 1)
            </span>
            <div className="text-lg sm:text-xl font-black text-blue-600 dark:text-blue-400 mt-0.5 tracking-tight">
              {duplicateCount}
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1 p-3 rounded-2xl bg-purple-500/5 border border-purple-500/20 shadow-xs">
            <span className="text-[10px] font-black uppercase tracking-wider text-purple-600 dark:text-purple-400">
              Outside SF Rows
            </span>
            <div className="text-lg sm:text-xl font-black text-purple-600 dark:text-purple-400 mt-0.5 tracking-tight">
              {unexpectedCount}
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-5 border-b border-border/70 dark:border-white/[0.06] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-card">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 custom-scrollbar">
            <button
              onClick={() => setActiveFilter("all")}
              className={cn(
                "px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap",
                activeFilter === "all"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              All ({items.length})
            </button>
            <button
              onClick={() => setActiveFilter("missing")}
              className={cn(
                "px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5",
                activeFilter === "missing"
                  ? "bg-amber-500 text-slate-950 shadow-sm"
                  : "text-amber-600 dark:text-amber-400 hover:bg-amber-500/10"
              )}
            >
              <AlertTriangle className="h-3 w-3" /> Missing ({missingCount})
            </button>
            <button
              onClick={() => setActiveFilter("matched")}
              className={cn(
                "px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5",
                activeFilter === "matched"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10"
              )}
            >
              <Check className="h-3 w-3" /> Matched ({matchedCount})
            </button>
            {duplicateCount > 0 && (
              <button
                onClick={() => setActiveFilter("duplicates")}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap",
                  activeFilter === "duplicates"
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-blue-600 dark:text-blue-400 hover:bg-blue-500/10"
                )}
              >
                Duplicates ({duplicateCount})
              </button>
            )}
            {unexpectedCount > 0 && (
              <button
                onClick={() => setActiveFilter("unexpected")}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap",
                  activeFilter === "unexpected"
                    ? "bg-purple-600 text-white shadow-sm"
                    : "text-purple-600 dark:text-purple-400 hover:bg-purple-500/10"
                )}
              >
                Outside ({unexpectedCount})
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search ticket, 0WO ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-7 py-1.5 text-xs font-medium bg-muted/40 border border-border/80 rounded-xl focus:outline-none focus:border-sky-400 transition-all placeholder:text-muted-foreground/60"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCSV}
              className="h-8 gap-1.5 text-xs font-bold shrink-0 border-border/80"
              title="Download CSV"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </Button>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-2 sm:p-4 bg-muted/10">
          {filteredItems.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center p-6 text-muted-foreground">
              <FileSearch className="h-10 w-10 text-muted-foreground/40 mb-3" />
              <p className="text-sm font-bold">No discrepancy rows found</p>
              <p className="text-xs text-muted-foreground/70 mt-1">
                {searchQuery ? "Try a different search query." : "No records match this filter condition."}
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-border/70 dark:border-white/[0.08] overflow-hidden bg-card shadow-xs">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-border/70 dark:border-white/[0.08] bg-muted/40 dark:bg-white/[0.02] text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                    <th className="py-3 px-3.5 w-12 text-center">#</th>
                    <th className="py-3 px-3.5">Ticket Number</th>
                    <th className="py-3 px-3.5">Step 1 Input</th>
                    <th className="py-3 px-3.5">Salesforce Record ID</th>
                    <th className="py-3 px-3.5">Reconciliation Status</th>
                    <th className="py-3 px-3.5">Audit Diagnosis</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50 dark:divide-white/[0.04] font-mono text-[11px]">
                  {filteredItems.map((item, idx) => {
                    const salesforceId = item.salesforceRow?.id;
                    return (
                      <tr
                        key={item.ticket + "_" + idx}
                        className={cn(
                          "transition-colors hover:bg-muted/30",
                          item.status === "missing" && "bg-amber-500/[0.03] dark:bg-amber-500/[0.05]",
                          item.status === "unexpected" && "bg-purple-500/[0.03] dark:bg-purple-500/[0.05]"
                        )}
                      >
                        <td className="py-2.5 px-3.5 text-center text-muted-foreground font-sans text-xs">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-3.5 font-bold text-foreground">
                          <div className="flex items-center gap-1.5">
                            <span>{item.ticket}</span>
                            <button
                              onClick={() => handleCopySingle(item.ticket, "Ticket")}
                              className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-all"
                              title="Copy Ticket"
                            >
                              <Copy className="h-3 w-3" />
                            </button>
                          </div>
                        </td>
                        <td className="py-2.5 px-3.5 font-sans">
                          {item.isRequested ? (
                            <span
                              className={cn(
                                "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold",
                                item.isDuplicateInStep1
                                  ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20"
                                  : "bg-muted text-muted-foreground"
                              )}
                            >
                              {item.step1Count}x {item.isDuplicateInStep1 ? "(Duplicate)" : ""}
                            </span>
                          ) : (
                            <span className="text-muted-foreground/60">— Not in Step 1</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3.5">
                          {salesforceId ? (
                            <div className="flex items-center gap-1.5 font-semibold text-sky-600 dark:text-sky-400">
                              <span>{salesforceId}</span>
                              <button
                                onClick={() => handleCopySingle(salesforceId, "WorkOrder ID")}
                                className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-all"
                                title="Copy WorkOrder ID"
                              >
                                <Copy className="h-3 w-3" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-muted-foreground/60 font-sans italic">Not Returned</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3.5 font-sans">
                          {item.status === "matched" && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                              <Check className="h-3 w-3" /> Ready
                            </span>
                          )}
                          {item.status === "missing" && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                              <AlertTriangle className="h-3 w-3" /> Missing from SF
                            </span>
                          )}
                          {item.status === "unexpected" && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                              Outside
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3.5 font-sans text-xs text-muted-foreground">
                          {item.diagnosis}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="p-4 sm:p-5 border-t border-border/70 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3 bg-muted/20 dark:bg-white/[0.02]">
          <div className="text-xs text-muted-foreground font-medium">
            Showing <strong className="text-foreground">{filteredItems.length}</strong> of{" "}
            <strong className="text-foreground">{items.length}</strong> records
          </div>
          <div className="flex items-center gap-2">
            {missingCount > 0 && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onCopyMissing}
                  className="h-8 gap-1.5 text-xs font-bold border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-200"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy {missingCount} Missing
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onAuditQuery}
                  className="h-8 gap-1.5 text-xs font-bold border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-200"
                >
                  <Terminal className="h-3.5 w-3.5" /> Audit SOQL
                </Button>
              </>
            )}
            <Button
              variant="primary"
              size="sm"
              onClick={onClose}
              className="h-8 px-4 text-xs font-bold rounded-xl"
            >
              Done
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
