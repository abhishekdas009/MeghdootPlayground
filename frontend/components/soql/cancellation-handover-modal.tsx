"use client";

import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageOverlay } from "@/components/ui/page-overlay";
import {
  classifyTicketPrefix,
  isStatusCanceled,
  type CcoAlgoResult,
  type NamoAlgo2Result,
  type NonNamoAlgo3Result,
} from "@/lib/cancellation-algo";
import { LiquidPill } from "@/components/vfx/liquid-pill";
import { cn } from "@/lib/utils";
import { riseFromPress } from "@/lib/vfx-bus";
import { toast } from "sonner";
import {
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Mail,
  MessageSquare,
  Search,
  Users,
  X,
} from "lucide-react";

export function CancellationHandoverModal({
  isOpen,
  onClose,
  type,
  namoResult,
  nonNamoResult,
  ccoResult,
}: {
  isOpen: boolean;
  onClose: () => void;
  type: "NAMO" | "NON NAMO" | "CCO";
  namoResult?: NamoAlgo2Result;
  nonNamoResult?: NonNamoAlgo3Result;
  ccoResult?: CcoAlgoResult;
}) {
  const [activeTab, setActiveTab] = React.useState<"tickets" | "teams" | "email">("tickets");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedCategory, setSelectedCategory] = React.useState<string>("all");
  const [copiedFormat, setCopiedFormat] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const isNamo = type === "NAMO";
  const isCco = type === "CCO";
  const result = isCco ? ccoResult : isNamo ? namoResult : nonNamoResult;

  const summaryData = React.useMemo(() => {
    if (!result || result.allRecords.length === 0) return null;

    const total = result.allRecords.length;
    const readyList = isCco
      ? ccoResult?.ccoCancellationTickets || []
      : isNamo
        ? namoResult?.namoCancellationTickets || []
        : nonNamoResult?.nonNamoCancellationTickets || [];
    const approvalList = isCco
      ? ccoResult?.approvalPendingTickets || []
      : isNamo
        ? namoResult?.approvalPendingTickets || []
        : nonNamoResult?.approvalPendingTickets || [];
    const parentList = isCco
      ? ccoResult?.parentWorkOrderTickets || []
      : isNamo
        ? namoResult?.parentWorkOrderTickets || []
        : nonNamoResult?.parentWorkOrderTickets || [];
    const mrList = isCco
      ? ccoResult?.mrCreatedTickets || []
      : isNamo
        ? namoResult?.mrCreatedTickets || []
        : nonNamoResult?.mrCreatedTickets || [];
    const groupMismatchList = isCco
      ? ccoResult?.autoPmsTickets || []
      : isNamo
        ? namoResult?.nonNamoTickets || []
        : nonNamoResult?.namoTickets || [];
    const completedList = isCco
      ? ccoResult?.completedOrCanceledTickets || []
      : isNamo
        ? namoResult?.completedOrCanceledTickets || []
        : nonNamoResult?.completedOrCanceledTickets || [];
    const canceledList = completedList.filter((t) => isStatusCanceled(t.status));
    const completedOnlyList = completedList.filter((t) => !isStatusCanceled(t.status));
    const unverifiedList = isCco
      ? []
      : isNamo
        ? namoResult?.unclassifiedTickets || []
        : nonNamoResult?.unclassifiedTickets || [];
    const skippedList = isCco
      ? ccoResult?.allSkippedTickets || []
      : isNamo
        ? namoResult?.allSkippedTickets || []
        : nonNamoResult?.allSkippedTickets || [];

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
      `*📋 ${type} CANCELLATION: EXECUTIVE SHIFT HANDOVER REPORT*`,
      `_Generated: ${timestamp} | Meghdoot Operations Playground_`,
      ``,
      `*📊 Executive Summary:*`,
      `• *Total WorkOrders Analyzed:* \`${total}\``,
      `• *Ready to Cancel (Clean Payload):* \`${readyList.length}\` (${((readyList.length / total) * 100).toFixed(1)}%)`,
      `• *Total Excluded / Segregated:* \`${skippedList.length}\` (${((skippedList.length / total) * 100).toFixed(1)}%)`,
      ``,
      `*⚡ Critical Segregation & Operational Flags:*`,
      `• *Approval Requests Pending (Locked in SF):* \`${approvalList.length}\``,
      `• *Material Requests (MR) Created:* \`${mrList.length}\``,
      `• *Parent-Linked WorkOrders (Child WOs):* \`${parentList.length}\``,
      isCco
        ? groupMismatchList.length > 0
          ? `• *Auto PMS Tickets (Skipped from CCO):* \`${groupMismatchList.length}\``
          : null
        : `• *Account Group Mismatch (${isNamo ? "NON-NAMO" : "NAMO"}):* \`${groupMismatchList.length}\``,
      completedOnlyList.length > 0 ? `• *Already Completed:* \`${completedOnlyList.length}\`` : null,
      canceledList.length > 0 ? `• *Already Canceled:* \`${canceledList.length}\`` : null,
      unverifiedList.length > 0 ? `• *Unverified / Blank Group:* \`${unverifiedList.length}\`` : null,
      ``,
      `*🎯 Operational Next Actions & Directives:*`,
      readyList.length > 0
        ? `> • *[EXECUTION]*: \`${readyList.length}\` clean WorkOrders are ready for cancellation upload.`
        : `> • *[EXECUTION]*: No clean tickets eligible for cancellation.`,
      approvalList.length > 0
        ? `> • *[APPROVALS]*: Escalate \`${approvalList.length}\` approval requests to Team Lead for sign-off.`
        : `> • *[APPROVALS]*: No pending approval blockers.`,
      mrList.length > 0
        ? `> • *[MATERIAL]*: Verify warehouse parts return before canceling \`${mrList.length}\` MR tickets.`
        : `> • *[MATERIAL]*: No material request blockers.`,
      parentList.length > 0
        ? `> • *[HIERARCHY]*: \`${parentList.length}\` parent tickets must be processed before child tickets.`
        : null,
      groupMismatchList.length > 0
        ? isCco
          ? `> • *[APPROVALS / ROUTING]*: \`${groupMismatchList.length}\` Auto PMS tickets require departmental approval (Suraj Sir - UCPG / Vishal Sir - CPSD) and must not be cancelled via CCO.`
          : `> • *[APPROVALS / ROUTING]*: \`${groupMismatchList.length}\` ${isNamo ? "NON-NAMO" : "NAMO"} tickets require ${isNamo ? "RM Approval" : "RM + CPSD/UCPG Approval"} and must not be cancelled.`
        : null,
    ]
      .filter(Boolean)
      .join("\n");

    const emailPlainText = [
      `================================================================================`,
      `📋 ${type} CANCELLATION: EXECUTIVE SHIFT HANDOVER REPORT`,
      `Generated: ${timestamp}`,
      `Scope    : Salesforce Non-PMS / Auto PMS WorkOrder Segregation & Cancellation Audit`,
      `Source   : Meghdoot Operations Playground`,
      `================================================================================`,
      ``,
      `1. EXECUTIVE OVERVIEW`,
      `--------------------------------------------------------------------------------`,
      `• Total WorkOrders Analyzed : ${total}`,
      `• Ready to Cancel (Clean)   : ${readyList.length} (${((readyList.length / total) * 100).toFixed(1)}%)`,
      `• Total Excluded WorkOrders : ${skippedList.length} (${((skippedList.length / total) * 100).toFixed(1)}%)`,
      ``,
      `2. OPERATIONAL SEGREGATION BREAKDOWN`,
      `--------------------------------------------------------------------------------`,
      `• Approval Pending          : ${approvalList.length}`,
      `• Material Request (MR)     : ${mrList.length}`,
      `• Parent-Linked Tickets     : ${parentList.length}`,
      isCco
        ? `• Auto PMS Tickets          : ${groupMismatchList.length} (Skipped from CCO - requires approval)`
        : `• Account Group Mismatch    : ${groupMismatchList.length} (${isNamo ? "NON-NAMO" : "NAMO"} Group - ${isNamo ? "Requires RM Approval" : "Requires RM + CPSD/UCPG Approval"})`,
      completedOnlyList.length > 0 ? `• Already Completed         : ${completedOnlyList.length}` : null,
      canceledList.length > 0 ? `• Already Canceled          : ${canceledList.length}` : null,
      `• Unverified / Blank Group  : ${unverifiedList.length}`,
      ``,
      `3. NEXT ACTION DIRECTIVES`,
      `--------------------------------------------------------------------------------`,
      `• Cancellation Payload : ${readyList.length} tickets can be submitted directly.`,
      approvalList.length > 0
        ? `• Approvals Escalation : ${approvalList.length} tickets pending approval clearance.`
        : `• Approvals Escalation : Clean (0 pending).`,
      mrList.length > 0
        ? `• Material Check       : ${mrList.length} tickets require warehouse clearance.`
        : `• Material Check       : Clean (0 MR).`,
      groupMismatchList.length > 0
        ? isCco
          ? `• Group Re-routing     : ${groupMismatchList.length} Auto PMS tickets routed to CPSD/UCPG approval.`
          : `• Group Re-routing     : ${groupMismatchList.length} tickets routed to ${isNamo ? "NON-NAMO" : "NAMO"} team (${isNamo ? "Requires RM Approval" : "Requires RM + CPSD/UCPG Approval"}).`
        : null,
    ]
      .filter(Boolean)
      .join("\n");

    return {
      total,
      readyList,
      approvalList,
      parentList,
      mrList,
      groupMismatchList,
      completedList,
      completedOnlyList,
      canceledList,
      unverifiedList,
      skippedList,
      timestamp,
      teamsMarkdown,
      emailPlainText,
    };
  }, [result, isNamo, isCco, type, namoResult, nonNamoResult, ccoResult]);

  const allTicketsWithCategory = React.useMemo(() => {
    if (!summaryData || !result) return [];

    const readySet = new Set(summaryData.readyList.map((t) => t.ticket));
    const approvalSet = new Set(summaryData.approvalList.map((t) => t.ticket));
    const parentSet = new Set(summaryData.parentList.map((t) => t.ticket));
    const mrSet = new Set(summaryData.mrList.map((t) => t.ticket));
    const groupSet = new Set(summaryData.groupMismatchList.map((t) => t.ticket));
    const canceledSet = new Set(summaryData.canceledList.map((t) => t.ticket));
    const completedOnlySet = new Set(summaryData.completedOnlyList.map((t) => t.ticket));
    const unverifiedSet = new Set(summaryData.unverifiedList.map((t) => t.ticket));

    return result.allRecords.map((item) => {
      let category = "Excluded";
      let badgeColor = "rose";
      let reason = item.skipReason || "Excluded";

      if (readySet.has(item.ticket)) {
        category = "Ready to Cancel";
        badgeColor = "emerald";
        reason = "Eligible for Cancellation";
      } else if (approvalSet.has(item.ticket)) {
        category = "Approval Pending";
        badgeColor = "amber";
        reason = "Approval Pending";
      } else if (parentSet.has(item.ticket)) {
        category = "Parent Tickets";
        badgeColor = "purple";
        const parentRef = item.parentTicket || item.parentWorkOrderId;
        reason = parentRef
          ? `Child WorkOrder linked to Parent / BLK (${parentRef})`
          : "Child WorkOrder linked to Parent / BLK";
      } else if (mrSet.has(item.ticket)) {
        category = "MR Raised";
        badgeColor = "rose";
        reason = "Material Request (MR) Created";
      } else if (groupSet.has(item.ticket)) {
        category = isCco ? "Auto PMS (Excluded)" : isNamo ? "NON-NAMO Group" : "NAMO Group";
        badgeColor = "sky";
        reason = isCco
          ? "Auto PMS ticket (Excluded from CCO Cancellation - requires approval)"
          : `Account Group Mismatch (${item.accountGroupName || "Opposite Group"})`;
      } else if (canceledSet.has(item.ticket)) {
        category = "Canceled";
        badgeColor = "rose";
        const parentRef = item.isChild ? item.parentTicket || item.parentWorkOrderId : undefined;
        reason = parentRef
          ? `Already Canceled in Salesforce (Parent / BLK: ${parentRef})`
          : "Already Canceled in Salesforce";
      } else if (completedOnlySet.has(item.ticket)) {
        category = "Completed";
        badgeColor = "slate";
        const parentRef = item.isChild ? item.parentTicket || item.parentWorkOrderId : undefined;
        reason = parentRef
          ? `Already ${item.status || "Completed"} in Salesforce (Parent / BLK: ${parentRef})`
          : `Already ${item.status || "Completed"} in Salesforce`;
      } else if (unverifiedSet.has(item.ticket)) {
        category = "Unverified";
        badgeColor = "slate";
        reason = "Unverified / Blank Account Group";
      }

      return {
        ticket: item.ticket,
        accountName: item.accountName || "—",
        accountGroup: item.accountGroupName || "—",
        status: item.status || "—",
        type: classifyTicketPrefix(item.ticket).type,
        category,
        badgeColor,
        reason,
      };
    });
  }, [summaryData, result, isNamo, isCco]);

  const filteredTickets = React.useMemo(() => {
    return allTicketsWithCategory.filter((row) => {
      if (selectedCategory !== "all") {
        if (selectedCategory === "ready" && row.category !== "Ready to Cancel") return false;
        if (selectedCategory === "approval" && row.category !== "Approval Pending") return false;
        if (selectedCategory === "parent" && row.category !== "Parent Tickets") return false;
        if (selectedCategory === "mr" && row.category !== "MR Raised") return false;
        if (selectedCategory === "group" && !row.category.includes("Group") && !row.category.includes("Auto PMS")) {
          return false;
        }
        if (selectedCategory === "canceled" && row.category !== "Canceled") return false;
        if (selectedCategory === "completed" && row.category !== "Completed") return false;
        if (selectedCategory === "unverified" && row.category !== "Unverified") return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        return (
          row.ticket.toLowerCase().includes(q) ||
          row.accountName.toLowerCase().includes(q) ||
          row.accountGroup.toLowerCase().includes(q) ||
          row.reason.toLowerCase().includes(q) ||
          row.type.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allTicketsWithCategory, selectedCategory, searchQuery]);

  if (!isOpen || !summaryData) return null;

  const handleCopy = (text: string, formatName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedFormat(formatName);
    toast.success(`Copied ${formatName} Handover Summary to clipboard!`);
    setTimeout(() => setCopiedFormat(null), 2500);
  };

  const handleCopyFilteredTickets = () => {
    const tkts = filteredTickets.map((t) => t.ticket).filter(Boolean);
    if (tkts.length === 0) return;
    navigator.clipboard.writeText(tkts.join("\n"));
    toast.success(`Copied ${tkts.length} tickets to clipboard!`);
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([summaryData.emailPlainText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${type}_Cancellation_Handover_${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Downloaded Handover Summary .txt file!");
  };

  return (
    <PageOverlay>
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        ref={riseFromPress}
        className="modal-rise relative w-full max-w-5xl rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-slate-950 shadow-2xl flex flex-col max-h-[92dvh] overflow-hidden"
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
                  Executive Shift Handover & Segregation Audit
                </h3>
                <Badge
                  variant="outline"
                  className="text-[10px] font-black uppercase tracking-wider bg-blue-500/10 text-blue-300 border-blue-500/25 px-2 py-0.5"
                >
                  {type} Live Audit
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Explore all parsed WorkOrders, operational flags, and instant shift reports ready for Team Leads & MS Teams.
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

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 p-4 sm:p-5 pb-2 border-b border-border/40 dark:border-white/[0.05] bg-muted/10 dark:bg-white/[0.01]">
          <div className="p-2.5 rounded-xl border border-slate-200/60 dark:border-white/[0.06] bg-white/40 dark:bg-white/[0.02]">
            <span className="text-[9px] font-black uppercase tracking-wider text-slate-400">Total Analyzed</span>
            <div className="text-lg font-black text-foreground mt-0.5 font-mono">{summaryData.total}</div>
            <span className="text-[9px] text-muted-foreground">WorkOrders parsed</span>
          </div>
          <div className="p-2.5 rounded-xl border border-blue-500/30 bg-blue-500/5">
            <span className="text-[9px] font-black uppercase tracking-wider text-blue-400">Ready to Cancel</span>
            <div className="text-lg font-black text-blue-400 mt-0.5 font-mono">{summaryData.readyList.length}</div>
            <span className="text-[9px] text-blue-400/70">Clean payload</span>
          </div>
          <div className="p-2.5 rounded-xl border border-white/10 bg-white/[0.02]">
            <span className="text-[9px] font-black uppercase tracking-wider text-slate-400">Canceled</span>
            <div className="text-lg font-black text-slate-200 mt-0.5 font-mono">{summaryData.canceledList.length}</div>
            <span className="text-[9px] text-slate-400/70">Already in SF</span>
          </div>
          <div className="p-2.5 rounded-xl border border-blue-400/25 bg-blue-500/5">
            <span className="text-[9px] font-black uppercase tracking-wider text-blue-300">MR Raised</span>
            <div className="text-lg font-black text-blue-300 mt-0.5 font-mono">{summaryData.mrList.length}</div>
            <span className="text-[9px] text-blue-300/70">Material Request</span>
          </div>
          <div className="p-2.5 rounded-xl border border-white/10 bg-white/[0.02]">
            <span className="text-[9px] font-black uppercase tracking-wider text-slate-400">Approval Pending</span>
            <div className="text-lg font-black text-slate-200 mt-0.5 font-mono">{summaryData.approvalList.length}</div>
            <span className="text-[9px] text-slate-400/70">Locked in SF</span>
          </div>
          <div className="p-2.5 rounded-xl border border-white/10 bg-white/[0.02]">
            <span className="text-[9px] font-black uppercase tracking-wider text-slate-400">Parent Tickets</span>
            <div className="text-lg font-black text-slate-200 mt-0.5 font-mono">{summaryData.parentList.length}</div>
            <span className="text-[9px] text-slate-400/70">Parent Linked</span>
          </div>
          <div className="p-2.5 rounded-xl border border-blue-500/25 bg-blue-500/5">
            <span className="text-[9px] font-black uppercase tracking-wider text-blue-300">
              {isCco ? "Auto PMS (Excluded)" : isNamo ? "NON-NAMO Group" : "NAMO Group"}
            </span>
            <div className="text-lg font-black text-blue-300 mt-0.5 font-mono">
              {summaryData.groupMismatchList.length}
            </div>
            <span className="text-[9px] text-blue-300/70">
              {isCco ? "Requires Approval" : "Account Mismatch"}
            </span>
          </div>
          {summaryData.completedOnlyList.length > 0 && (
            <div className="p-2.5 rounded-xl border border-slate-500/30 bg-slate-500/5">
              <span className="text-[9px] font-black uppercase tracking-wider text-slate-400">Completed</span>
              <div className="text-lg font-black text-slate-300 mt-0.5 font-mono">
                {summaryData.completedOnlyList.length}
              </div>
              <span className="text-[9px] text-muted-foreground">Already in SF</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 pt-3 pb-2 border-b border-border/40 dark:border-white/[0.05]">
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.05] border border-slate-200/60 dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => setActiveTab("tickets")}
              className={cn(
                "relative px-3 py-1 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0",
                activeTab === "tickets" ? "z-10 text-white" : "z-0 text-muted-foreground hover:text-foreground"
              )}
            >
              {activeTab === "tickets" && (
                <LiquidPill id="cancellationHandoverTab" className="absolute inset-0 -z-10 rounded-lg bg-blue-600 shadow-xs" />
              )}
              <Users className="h-3.5 w-3.5 shrink-0" />
              <span>All Tickets Explorer ({allTicketsWithCategory.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("teams")}
              className={cn(
                "relative px-3 py-1 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0",
                activeTab === "teams" ? "z-10 text-white" : "z-0 text-muted-foreground hover:text-foreground"
              )}
            >
              {activeTab === "teams" && (
                <LiquidPill id="cancellationHandoverTab" className="absolute inset-0 -z-10 rounded-lg bg-blue-600 shadow-xs" />
              )}
              <MessageSquare className="h-3.5 w-3.5 shrink-0" />
              <span>Teams / Slack</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("email")}
              className={cn(
                "relative px-3 py-1 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0",
                activeTab === "email" ? "z-10 text-white" : "z-0 text-muted-foreground hover:text-foreground"
              )}
            >
              {activeTab === "email" && (
                <LiquidPill id="cancellationHandoverTab" className="absolute inset-0 -z-10 rounded-lg bg-blue-600 shadow-xs" />
              )}
              <Mail className="h-3.5 w-3.5 shrink-0" />
              <span>Email Report</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {activeTab === "tickets" ? (
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopyFilteredTickets}
                className="h-8 text-xs font-bold border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/20 text-blue-700 dark:text-blue-300 rounded-lg gap-1.5 shadow-sm whitespace-nowrap shrink-0"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy Visible Tickets ({filteredTickets.length})</span>
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  handleCopy(
                    activeTab === "teams" ? summaryData.teamsMarkdown : summaryData.emailPlainText,
                    activeTab === "teams" ? "Teams / Slack" : "Email"
                  )
                }
                className="h-8 text-xs font-bold border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/20 text-blue-700 dark:text-blue-300 rounded-lg gap-1.5 shadow-sm whitespace-nowrap shrink-0"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>{copiedFormat ? "Copied!" : `Copy ${activeTab === "teams" ? "Teams Markdown" : "Email Text"}`}</span>
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadTxt}
              className="h-8 text-xs font-bold rounded-lg gap-1.5 shadow-sm whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download .txt</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void import("@/lib/cancellation-excel").then((m) =>
                  m.downloadExcludedInsightsExcel({
                    cancellationType: type,
                    namoResult,
                    nonNamoResult,
                    ccoResult,
                  })
                );
              }}
              className="h-8 text-xs font-bold rounded-lg gap-1.5 shadow-sm border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/20 text-blue-300"
              title="Download multi-sheet Excluded Tickets Excel (.xlsx)"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>Download .xlsx</span>
            </Button>
          </div>
        </div>

        <div className="p-4 sm:p-6 overflow-hidden flex-1 flex flex-col min-h-0">
          {activeTab === "tickets" && (
            <div className="flex-1 flex flex-col min-h-0 space-y-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[
                    { id: "all", label: "All", count: summaryData.total },
                    { id: "ready", label: "Ready to Cancel", count: summaryData.readyList.length },
                    { id: "approval", label: "Approval Pending", count: summaryData.approvalList.length },
                    { id: "parent", label: "Parent Tickets", count: summaryData.parentList.length },
                    { id: "mr", label: "MR Raised", count: summaryData.mrList.length },
                    ...(isCco
                      ? [{ id: "group", label: "Auto PMS (Excluded)", count: summaryData.groupMismatchList.length }]
                      : [{ id: "group", label: isNamo ? "NON-NAMO Group" : "NAMO Group", count: summaryData.groupMismatchList.length }]),
                    ...(summaryData.canceledList.length > 0
                      ? [{ id: "canceled", label: "Canceled", count: summaryData.canceledList.length }]
                      : []),
                    ...(summaryData.completedOnlyList.length > 0
                      ? [{ id: "completed", label: "Completed", count: summaryData.completedOnlyList.length }]
                      : []),
                    ...(isCco ? [] : [{ id: "unverified", label: "Unverified", count: summaryData.unverifiedList.length }]),
                  ]
                    .filter((chip) => chip.id === "all" || chip.count > 0)
                    .map((chip) => (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => setSelectedCategory(chip.id)}
                        className={cn(
                          "px-2.5 py-1 rounded-lg text-xs font-bold transition-all border",
                          selectedCategory === chip.id
                            ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                            : "bg-slate-100 dark:bg-white/[0.04] text-slate-600 dark:text-slate-300 border-slate-200/60 dark:border-white/[0.08] hover:bg-slate-200 dark:hover:bg-white/[0.08]"
                        )}
                      >
                        {chip.label} <span className="font-mono text-[10px] opacity-80">({chip.count})</span>
                      </button>
                    ))}
                </div>

                <div className="relative w-full md:w-64 shrink-0">
                  <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search ticket, account, reason..."
                    className="w-full h-8 pl-8 pr-3 text-xs rounded-xl bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/10 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground text-xs"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex-1 overflow-auto rounded-2xl border border-slate-200/70 dark:border-white/[0.08] bg-slate-950/60 shadow-inner max-h-[420px]">
                <table className="w-full text-left font-mono text-xs border-collapse">
                  <thead className="sticky top-0 z-10 bg-slate-900/95 backdrop-blur-md border-b border-white/[0.08]">
                    <tr className="text-[10px] uppercase font-black text-slate-400 tracking-wider">
                      <th className="py-2.5 px-3">Ticket Number</th>
                      <th className="py-2.5 px-3">Type</th>
                      <th className="py-2.5 px-3">Account Name</th>
                      <th className="py-2.5 px-3">Account Group</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Segregation / Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.04]">
                    {filteredTickets.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-xs text-muted-foreground font-sans">
                          No WorkOrders matching current filter or search criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredTickets.map((row) => (
                        <tr key={row.ticket} className="hover:bg-white/[0.03] transition-colors">
                          <td className="py-2 px-3 font-bold text-slate-200">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={cn(
                                  "h-1.5 w-1.5 rounded-full shrink-0",
                                  row.badgeColor === "emerald"
                                    ? "bg-blue-400 shadow-[0_0_8px_rgba(96,165,250,0.8)]"
                                    : "bg-slate-400 shadow-[0_0_6px_rgba(255,255,255,0.4)]"
                                )}
                              />
                              <span className="font-mono">{row.ticket}</span>
                            </div>
                          </td>
                          <td className="py-2 px-3">
                            <span
                              className={cn(
                                "font-bold text-xs font-sans",
                                row.type === "Auto PMS" ? "text-blue-300" : "text-slate-300"
                              )}
                            >
                              {row.type}
                            </span>
                          </td>
                          <td className="py-2 px-3 font-sans text-slate-300 truncate max-w-[140px]" title={row.accountName}>
                            {row.accountName}
                          </td>
                          <td className="py-2 px-3">
                            <span className="font-bold text-xs text-sky-400">{row.accountGroup}</span>
                          </td>
                          <td className="py-2 px-3 font-sans text-slate-400 text-[11px]">{row.status}</td>
                          <td className="py-2 px-3">
                            <span
                              className={cn(
                                "text-[11px] font-sans font-semibold",
                                row.badgeColor === "emerald" ? "text-blue-300" : "text-slate-400"
                              )}
                            >
                              {row.reason}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "teams" && (
            <div className="relative rounded-2xl border border-slate-200/70 dark:border-white/[0.08] bg-slate-950/80 p-4 font-mono text-xs leading-relaxed text-slate-200 shadow-inner overflow-auto max-h-[420px] whitespace-pre-wrap selection:bg-indigo-500/30">
              {summaryData.teamsMarkdown}
            </div>
          )}

          {activeTab === "email" && (
            <div className="relative rounded-2xl border border-slate-200/70 dark:border-white/[0.08] bg-slate-950/80 p-4 font-mono text-xs leading-relaxed text-slate-200 shadow-inner overflow-auto max-h-[420px] whitespace-pre-wrap selection:bg-indigo-500/30">
              {summaryData.emailPlainText}
            </div>
          )}
        </div>

        <div className="p-4 sm:p-5 border-t border-border/70 dark:border-white/[0.08] flex items-center justify-between gap-3 bg-muted/20 dark:bg-white/[0.02]">
          <span className="text-[11px] text-muted-foreground font-mono">{summaryData.timestamp}</span>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onClose} className="h-8 text-xs font-bold rounded-lg">
              Close
            </Button>
            {activeTab === "tickets" ? (
              <Button
                size="sm"
                onClick={handleCopyFilteredTickets}
                className="h-8 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg gap-1.5 shadow-sm"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy Filtered Tickets ({filteredTickets.length})</span>
              </Button>
            ) : (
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
            )}
          </div>
        </div>
      </div>
    </div>
    </PageOverlay>
  );
}
