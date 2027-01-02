"use client";

import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageOverlay } from "@/components/ui/page-overlay";
import { isStatusCompletedOrCanceled, type AccountCheckResult } from "@/lib/cancellation-algo";
import { LiquidPill } from "@/components/vfx/liquid-pill";
import { cn } from "@/lib/utils";
import { riseFromPress } from "@/lib/vfx-bus";
import { toast } from "sonner";
import { Check, Copy, Download, FileText, Sparkles, X } from "lucide-react";

export function AccountCheckHandoverModal({
  isOpen,
  onClose,
  result,
}: {
  isOpen: boolean;
  onClose: () => void;
  result: AccountCheckResult;
}) {
  const [activeTab, setActiveTab] = React.useState<"teams" | "email" | "visual">("teams");
  const [copiedFormat, setCopiedFormat] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const summaryData = React.useMemo(() => {
    if (!result || result.totalCount === 0) return null;

    const total = result.totalCount;
    const namo = result.namoCount;
    const nonNamo = result.nonNamoCount;
    const unclassified = result.unclassifiedGroupCount;
    const parents = result.parentCount;
    const children = result.childCount;
    const pms = result.pmsCount;
    const nonPms = result.nonPmsCount;
    const approvals = result.approvalSentCount;
    const mr = result.mrCreatedCount;

    const bothApprovalAndMr = result.allRows.filter((r) => r.isApprovalSent && r.isMrCreated).length;
    const notReturned = result.allRows.filter(
      (r) => r.status === "Not Returned" || r.accountGroup === "Not Returned by SF"
    );

    const statusCounts: Record<string, number> = {};
    for (const r of result.allRows) {
      const s = r.status || "Unknown";
      statusCounts[s] = (statusCounts[s] || 0) + 1;
    }

    const safeToProcess = result.allRows.filter(
      (r) =>
        r.isParent &&
        !r.isChild &&
        !r.isApprovalSent &&
        !r.isLocked &&
        !r.isMrCreated &&
        !isStatusCompletedOrCanceled(r.status).isCompletedOrCanceled &&
        !(r.status || "").toLowerCase().includes("pending approval") &&
        r.status !== "Not Returned"
    ).length;

    const blockedOrActionRequired = total - safeToProcess;

    const now = new Date();
    const dateStr = now.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    const timeStr = now.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
    const timestamp = `${dateStr}, ${timeStr} IST`;

    const teamsMarkdown = [
      `*📋 ACCOUNT CHECK: EXECUTIVE SHIFT HANDOVER REPORT*`,
      `_Generated: ${timestamp} | Meghdoot Operations Playground_`,
      ``,
      `*📊 Executive Summary:*`,
      `• *Total WorkOrders Analyzed:* \`${total}\``,
      `• *Ready to Process (Clean):* \`${safeToProcess}\` (${((safeToProcess / total) * 100).toFixed(1)}%)`,
      `• *Action Required / Blocked:* \`${blockedOrActionRequired}\` (${((blockedOrActionRequired / total) * 100).toFixed(1)}%)`,
      ``,
      `*🏢 Account Group Distribution:*`,
      `• *NAMO Accounts:* \`${namo}\` (${((namo / total) * 100).toFixed(1)}%)`,
      `• *NON-NAMO Accounts:* \`${nonNamo}\` (${((nonNamo / total) * 100).toFixed(1)}%)`,
      unclassified > 0 ? `• *Unclassified / Unknown:* \`${unclassified}\`` : null,
      ``,
      `*🔗 Hierarchy & Bundling:*`,
      `• *Standalone / Parent Tickets:* \`${parents}\` (${((parents / total) * 100).toFixed(1)}%)`,
      `• *Bundled Child Tickets:* \`${children}\` (${((children / total) * 100).toFixed(1)}%) [Must action parent first]`,
      ``,
      `*⚙️ WorkOrder Type:*`,
      `• *Auto PMS ('A' Prefix):* \`${pms}\` (${((pms / total) * 100).toFixed(1)}%)`,
      `• *Non-PMS Tickets:* \`${nonPms}\` (${((nonPms / total) * 100).toFixed(1)}%)`,
      ``,
      `*⚡ Critical Operational Flags & Risks:*`,
      `• *Approval Requests Pending:* \`${approvals}\``,
      `• *Material Requests (MR) Created:* \`${mr}\``,
      bothApprovalAndMr > 0 ? `• ⚠️ *High Risk (Both Approval + MR Active):* \`${bothApprovalAndMr}\`` : null,
      notReturned.length > 0 ? `• ❌ *Unmatched / Missing in SF:* \`${notReturned.length}\`` : null,
      ``,
      `*📈 WorkOrder Lifecycle Status:*`,
      Object.entries(statusCounts)
        .map(([st, cnt]) => `• ${st}: \`${cnt}\``)
        .join("\n"),
      ``,
      `*🎯 Operational Next Actions & Recommendations:*`,
      approvals > 0
        ? `> • *[APPROVALS]*: Escalate \`${approvals}\` approval requests to Team Lead for sign-off.`
        : `> • *[APPROVALS]*: No pending approval blockers.`,
      mr > 0
        ? `> • *[MATERIAL]*: Verify warehouse parts return before canceling \`${mr}\` Material Request tickets.`
        : `> • *[MATERIAL]*: No material request blockers.`,
      children > 0
        ? `> • *[BUNDLING]*: \`${children}\` child tickets must be processed via their parent WorkOrder.`
        : null,
      `> • *[READY]*: \`${safeToProcess}\` clean WorkOrders can proceed directly.`,
    ]
      .filter((line) => line !== null)
      .join("\n");

    const emailPlainText = [
      `================================================================================`,
      `📋 ACCOUNT CHECK: EXECUTIVE SHIFT HANDOVER & ESCALATION REPORT`,
      `Generated: ${timestamp}`,
      `Scope    : Salesforce WorkOrder Classification & Cancellation Audit`,
      `Source   : Meghdoot Operations Playground`,
      `================================================================================`,
      ``,
      `1. EXECUTIVE OVERVIEW`,
      `--------------------------------------------------------------------------------`,
      `• Total WorkOrders Analyzed : ${total}`,
      `• Safe to Process (Clean)   : ${safeToProcess} (${((safeToProcess / total) * 100).toFixed(1)}%)`,
      `• Attention / Action Req'd  : ${blockedOrActionRequired} (${((blockedOrActionRequired / total) * 100).toFixed(1)}%)`,
      ``,
      `2. ACCOUNT GROUP CLASSIFICATION`,
      `--------------------------------------------------------------------------------`,
      `• NAMO Accounts             : ${namo} (${((namo / total) * 100).toFixed(1)}%)`,
      `• NON-NAMO Accounts         : ${nonNamo} (${((nonNamo / total) * 100).toFixed(1)}%)`,
      unclassified > 0 ? `• Unclassified Group        : ${unclassified}` : null,
      ``,
      `3. HIERARCHY & BUNDLING`,
      `--------------------------------------------------------------------------------`,
      `• Standalone / Parent Tickets: ${parents} (${((parents / total) * 100).toFixed(1)}%)`,
      `• Bundled Child Tickets      : ${children} (${((children / total) * 100).toFixed(1)}%)`,
      `  * Note: Child tickets require processing via their parent WorkOrder.`,
      ``,
      `4. WORKORDER TYPE`,
      `--------------------------------------------------------------------------------`,
      `• Auto PMS (Prefix 'A')      : ${pms} (${((pms / total) * 100).toFixed(1)}%)`,
      `• Non-PMS Tickets            : ${nonPms} (${((nonPms / total) * 100).toFixed(1)}%)`,
      ``,
      `5. OPERATIONAL FLAGS & RISKS`,
      `--------------------------------------------------------------------------------`,
      `• Approval Requests Sent    : ${approvals}`,
      `• Material Requests (MR)    : ${mr}`,
      bothApprovalAndMr > 0 ? `• High Risk (Both Flags)    : ${bothApprovalAndMr} [Escalate Immediately]` : null,
      notReturned.length > 0 ? `• Missing / Not in SF       : ${notReturned.length}` : null,
      ``,
      `6. STATUS BREAKDOWN`,
      `--------------------------------------------------------------------------------`,
      ...Object.entries(statusCounts).map(([st, cnt]) => `• ${st.padEnd(26)} : ${cnt}`),
      ``,
      notReturned.length > 0
        ? [
            `7. MISSING TICKETS DETAIL`,
            `--------------------------------------------------------------------------------`,
            `• Not Returned by SF: ${notReturned.map((r) => r.ticket).join(", ")}`,
            `• Action: Verify ticket numbers for typos or check cross-org sandbox context.`,
            ``,
          ].join("\n")
        : null,
      `8. NEXT ACTIONS & ESCALATION DIRECTIVES`,
      `--------------------------------------------------------------------------------`,
      approvals > 0
        ? `• [APPROVALS]: Escalate ${approvals} pending approval tickets to Lead/TL for expedited review.`
        : `• [APPROVALS]: All tickets clear of approval holds.`,
      mr > 0
        ? `• [MATERIAL]: Coordinate with logistics/store to verify ${mr} Material Requests before cancellation.`
        : `• [MATERIAL]: No material request holds detected.`,
      children > 0
        ? `• [HIERARCHY]: ${children} child tickets must be bundled; cancel parent tickets to cascade.`
        : null,
      `• [OPERATIONS]: ${safeToProcess} clean tickets ready for batch processing now.`,
      ``,
      `================================================================================`,
      `Report automatically compiled by Meghdoot Operations Playground`,
      `================================================================================`,
    ]
      .filter((line) => line !== null)
      .join("\n");

    return {
      total,
      safeToProcess,
      blockedOrActionRequired,
      namo,
      nonNamo,
      parents,
      children,
      pms,
      nonPms,
      approvals,
      mr,
      bothApprovalAndMr,
      notReturned,
      statusCounts,
      timestamp,
      teamsMarkdown,
      emailPlainText,
    };
  }, [result]);

  if (!isOpen || !summaryData) return null;

  const handleCopy = (text: string, formatName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedFormat(formatName);
    toast.success(`Copied ${formatName} Handover Summary to clipboard!`);
    setTimeout(() => setCopiedFormat(null), 2500);
  };

  const handleDownload = () => {
    const blob = new Blob([summaryData.emailPlainText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `AccountCheck_Shift_Handover_${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Downloaded Handover Summary .txt file!");
  };

  return (
    <PageOverlay>
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        ref={riseFromPress}
        className="modal-rise w-full max-w-4xl max-h-[90dvh] flex flex-col rounded-3xl border border-slate-200/50 dark:border-white/10 bg-background dark:bg-[#07090e] shadow-[0_25px_70px_rgba(0,0,0,0.6)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 sm:p-6 border-b border-border/70 dark:border-white/[0.08] flex items-center justify-between gap-4 bg-muted/20 dark:bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center shrink-0 shadow-xs">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg sm:text-xl font-black text-foreground tracking-tight">
                  Executive Shift Handover & Escalation Summary
                </h3>
                <Badge
                  variant="outline"
                  className="text-[10px] font-black uppercase tracking-wider bg-blue-500/10 text-blue-300 border-blue-500/25 px-2 py-0.5"
                >
                  Live Report
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Instant operational handover ready for Team Leads, MS Teams, Slack, or Escalation Emails.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-xl border border-border/70 dark:border-white/10 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-4 sm:p-6 pb-2 border-b border-border/40 dark:border-white/[0.05] bg-muted/10 dark:bg-white/[0.01]">
          <div className="p-3 rounded-2xl border border-slate-200/60 dark:border-white/[0.06] bg-white/40 dark:bg-white/[0.02]">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Total Analyzed
            </span>
            <div className="text-xl font-black text-foreground mt-0.5 font-mono">{summaryData.total}</div>
            <span className="text-[10px] text-muted-foreground font-sans">WorkOrders in batch</span>
          </div>
          <div className="p-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/5">
            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Ready to Process
            </span>
            <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5 font-mono">
              {summaryData.safeToProcess}
            </div>
            <span className="text-[10px] text-emerald-600/70 dark:text-emerald-400/70 font-sans">
              {((summaryData.safeToProcess / summaryData.total) * 100).toFixed(0)}% clean tickets
            </span>
          </div>
          <div className="p-3 rounded-2xl border border-amber-500/30 bg-amber-500/5">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Action Required
            </span>
            <div className="text-xl font-black text-amber-600 dark:text-amber-400 mt-0.5 font-mono">
              {summaryData.blockedOrActionRequired}
            </div>
            <span className="text-[10px] text-amber-600/70 dark:text-amber-400/70 font-sans">
              Appr / MR / Children
            </span>
          </div>
          <div className="p-3 rounded-2xl border border-rose-500/30 bg-rose-500/5">
            <span className="text-[10px] font-black uppercase tracking-wider text-rose-600 dark:text-rose-400">
              Missing in SF
            </span>
            <div className="text-xl font-black text-rose-600 dark:text-rose-400 mt-0.5 font-mono">
              {summaryData.notReturned.length}
            </div>
            <span className="text-[10px] text-rose-600/70 dark:text-rose-400/70 font-sans">
              Unmatched tickets
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 pt-3 pb-2">
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.05] border border-slate-200/60 dark:border-white/[0.08]">
            {(
              [
                ["teams", "Teams / Slack Markdown"],
                ["email", "Plain Text / Email"],
                ["visual", "Visual Breakdown"],
              ] as const
            ).map(([tabId, label]) => (
              <button
                key={tabId}
                type="button"
                onClick={() => setActiveTab(tabId)}
                className={cn(
                  "relative px-3 py-1 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0",
                  activeTab === tabId ? "z-10 text-white" : "z-0 text-muted-foreground hover:text-foreground"
                )}
              >
                {activeTab === tabId && (
                  <LiquidPill id="accountCheckHandoverTab" className="absolute inset-0 -z-10 rounded-lg bg-blue-600 shadow-xs" />
                )}
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleCopy(summaryData.teamsMarkdown, "Teams / Slack")}
              className="h-8 gap-1.5 text-xs font-bold border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/20 text-blue-700 dark:text-blue-300 rounded-lg shadow-xs whitespace-nowrap shrink-0"
            >
              {copiedFormat === "Teams / Slack" ? (
                <Check className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>Copy Teams</span>
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleCopy(summaryData.emailPlainText, "Email / Plain Text")}
              className="h-8 gap-1.5 text-xs font-bold border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 rounded-lg shadow-xs whitespace-nowrap shrink-0"
            >
              {copiedFormat === "Email / Plain Text" ? (
                <Check className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>Copy Email</span>
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handleDownload}
              className="h-8 gap-1.5 text-xs font-bold border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 rounded-lg shadow-xs whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>.txt</span>
            </Button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-4 sm:p-6 pt-2">
          {activeTab === "teams" && (
            <div className="relative rounded-2xl border border-slate-200/70 dark:border-white/[0.08] bg-slate-950/80 p-4 font-mono text-xs leading-relaxed text-slate-200 shadow-inner overflow-auto max-h-[380px] whitespace-pre-wrap selection:bg-indigo-500/30">
              {summaryData.teamsMarkdown}
            </div>
          )}

          {activeTab === "email" && (
            <div className="relative rounded-2xl border border-slate-200/70 dark:border-white/[0.08] bg-slate-950/80 p-4 font-mono text-xs leading-relaxed text-slate-200 shadow-inner overflow-auto max-h-[380px] whitespace-pre-wrap selection:bg-indigo-500/30">
              {summaryData.emailPlainText}
            </div>
          )}

          {activeTab === "visual" && (
            <div className="space-y-4 max-h-[380px] overflow-auto pr-1">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-2xl border border-slate-200/60 dark:border-white/[0.08] bg-white/40 dark:bg-white/[0.02]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                      Account Group
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">{summaryData.total} Total</span>
                  </div>
                  <div className="space-y-1.5 text-xs font-sans">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">NAMO</span>
                      <span className="font-mono font-bold">
                        {summaryData.namo} ({((summaryData.namo / summaryData.total) * 100).toFixed(0)}%)
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sky-600 dark:text-sky-400">NON-NAMO</span>
                      <span className="font-mono font-bold">
                        {summaryData.nonNamo} ({((summaryData.nonNamo / summaryData.total) * 100).toFixed(0)}%)
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl border border-slate-200/60 dark:border-white/[0.08] bg-white/40 dark:bg-white/[0.02]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                      Hierarchy
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">{summaryData.total} Total</span>
                  </div>
                  <div className="space-y-1.5 text-xs font-sans">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-indigo-600 dark:text-indigo-400">Parents (Standalone)</span>
                      <span className="font-mono font-bold">
                        {summaryData.parents} ({((summaryData.parents / summaryData.total) * 100).toFixed(0)}%)
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-purple-600 dark:text-purple-400">Bundled Child</span>
                      <span className="font-mono font-bold">
                        {summaryData.children} ({((summaryData.children / summaryData.total) * 100).toFixed(0)}%)
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl border border-slate-200/60 dark:border-white/[0.08] bg-white/40 dark:bg-white/[0.02]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                      Operational Flags
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">
                      {summaryData.approvals + summaryData.mr} Flags
                    </span>
                  </div>
                  <div className="space-y-1.5 text-xs font-sans">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-orange-600 dark:text-orange-400">Approval Requests</span>
                      <span className="font-mono font-bold">{summaryData.approvals}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-rose-600 dark:text-rose-400">Material Requests (MR)</span>
                      <span className="font-mono font-bold">{summaryData.mr}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl border border-indigo-500/30 bg-indigo-500/5 space-y-2">
                <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold text-xs">
                  <Sparkles className="h-4 w-4" />
                  <span>Automated Shift Directives:</span>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 font-sans list-disc list-inside">
                  <li>
                    <strong>Safe to Proceed:</strong> {summaryData.safeToProcess} clean WorkOrders can be
                    processed without risk of cancellation rejection.
                  </li>
                  {summaryData.approvals > 0 && (
                    <li className="text-orange-600 dark:text-orange-300">
                      <strong>Approvals:</strong> {summaryData.approvals} WorkOrders have approval requests
                      active — escalate to Team Lead.
                    </li>
                  )}
                  {summaryData.mr > 0 && (
                    <li className="text-rose-600 dark:text-rose-300">
                      <strong>Material Requests:</strong> {summaryData.mr} WorkOrders have active parts
                      requests — confirm warehouse return.
                    </li>
                  )}
                  {summaryData.children > 0 && (
                    <li className="text-purple-600 dark:text-purple-300">
                      <strong>Bundled Children:</strong> {summaryData.children} child tickets must be
                      processed via their parent WorkOrder.
                    </li>
                  )}
                </ul>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 sm:p-5 border-t border-border/70 dark:border-white/[0.08] flex items-center justify-between gap-3 bg-muted/20 dark:bg-white/[0.02]">
          <span className="text-[11px] text-muted-foreground font-mono">{summaryData.timestamp}</span>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onClose} className="h-8 text-xs font-bold rounded-lg">
              Close
            </Button>
            <Button
              size="sm"
              onClick={() =>
                handleCopy(
                  activeTab === "teams" ? summaryData.teamsMarkdown : summaryData.emailPlainText,
                  activeTab === "teams" ? "Teams / Slack" : "Email"
                )
              }
              className="h-8 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg gap-1.5 shadow-sm"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>Copy Current View</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
    </PageOverlay>
  );
}
