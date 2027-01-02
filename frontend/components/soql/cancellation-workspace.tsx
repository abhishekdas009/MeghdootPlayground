"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SOQLHighlighter } from "@/components/ui/soql-highlighter";
import { Textarea } from "@/components/ui/textarea";
import { AnimatedStepPlaceholder } from "@/components/soql/animated-step-placeholder";
import { cardItemVariants } from "@/components/soql/soql-motion";
import {
  buildCancellationStep5Output,
  isStatusCanceled,
  processAlgo1TicketClassification,
  type AccountCheckResult,
  type AccountCheckRow,
  type CcoAlgoResult,
  type NamoAlgo2Result,
  type NonNamoAlgo3Result,
  type ParsedFailedResult,
} from "@/lib/cancellation-algo";
import {
  inspectCancellationStoredData,
  type CancellationBatchPasteEntry,
  type CancellationBatchSyncStatus,
  type CancellationExecutionRow,
} from "@/lib/soql-generator-utils";
import { cn } from "@/lib/utils";
import { LiquidBar } from "@/components/vfx/liquid-bar";
import { SheetTurn } from "@/components/vfx/sheet-turn";
import { toast } from "sonner";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Database,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  Filter,
  GitCompare,
  Layers,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";

type AccountCheckFilter =
  | "all"
  | "namo"
  | "non-namo"
  | "parent"
  | "child"
  | "approval"
  | "mr"
  | "pms"
  | "non-pms";

export function CancellationWorkspace({
  cancellationType,
  cancellationQueryBatches,
  cancellationBatchSyncStatus,
  cancellationExecutionBatchIndex,
  setCancellationExecutionBatchIndex,
  cancellationExecutionInput,
  cancellationPastedBatches = [],
  cancellationResultBatchCount,
  cancellationStoredRows,
  parsedTickets,
  ticketDuplicates,
  cancellationUniqueRequestedTickets,
  cancellationExecutionRows,
  uniqueExecutableCancellationRows,
  cancellationMatchedTicketCount,
  cancellationMissingTickets,
  cancellationUnexpectedResultCount,
  cancellationCanceledOutput,
  cancellationFailedInput,
  setCancellationFailedInput,
  cancellationUpdateDebug,
  algo1Result,
  ccoAlgoResult,
  namoAlgo2Result,
  nonNamoAlgo3Result,
  accountCheckResult,
  filteredAccountCheckRows,
  accountCheckFilter,
  setAccountCheckFilter,
  accountCheckSearch,
  setAccountCheckSearch,
  parsedCancellationFailed,
  step5EmailTab,
  setStep5EmailTab,
  step5PostTab,
  setStep5PostTab,
  setShowDiscrepancyModal,
  setShowAccountCheckHandoverModal,
  setShowCancellationHandoverModal,
  handleClearCancellationBatches,
  handleCancellationResultPaste,
  handleMergeCancellationBatchText,
  handleCancellationResultInputChange,
  handleCopyMissingTickets,
  handleGenerateMissingAuditQuery,
  handleDownloadCancellationOutput,
  handleDownloadAccountCheckOutput,
  copySegmentTickets,
  handleCopy,
}: {
  cancellationType: "CCO" | "NAMO" | "NON NAMO" | "Account Check";
  cancellationQueryBatches: string[];
  cancellationBatchSyncStatus: CancellationBatchSyncStatus;
  cancellationExecutionBatchIndex: number;
  setCancellationExecutionBatchIndex: React.Dispatch<React.SetStateAction<number>>;
  cancellationExecutionInput: string;
  cancellationPastedBatches?: CancellationBatchPasteEntry[];
  cancellationResultBatchCount: number;
  cancellationStoredRows: CancellationExecutionRow[];
  parsedTickets: string[];
  ticketDuplicates: string[];
  cancellationUniqueRequestedTickets: string[];
  cancellationExecutionRows: CancellationExecutionRow[];
  uniqueExecutableCancellationRows: CancellationExecutionRow[];
  cancellationMatchedTicketCount: number;
  cancellationMissingTickets: string[];
  cancellationUnexpectedResultCount: number;
  cancellationCanceledOutput: string;
  cancellationFailedInput: string;
  setCancellationFailedInput: React.Dispatch<React.SetStateAction<string>>;
  cancellationUpdateDebug: string;
  algo1Result: ReturnType<typeof processAlgo1TicketClassification>;
  ccoAlgoResult: CcoAlgoResult;
  namoAlgo2Result: NamoAlgo2Result;
  nonNamoAlgo3Result: NonNamoAlgo3Result;
  accountCheckResult: AccountCheckResult;
  filteredAccountCheckRows: AccountCheckRow[];
  accountCheckFilter: AccountCheckFilter;
  setAccountCheckFilter: React.Dispatch<React.SetStateAction<AccountCheckFilter>>;
  accountCheckSearch: string;
  setAccountCheckSearch: React.Dispatch<React.SetStateAction<string>>;
  parsedCancellationFailed: ParsedFailedResult;
  step5EmailTab: "preview" | "text";
  setStep5EmailTab: React.Dispatch<React.SetStateAction<"preview" | "text">>;
  step5PostTab: "preview" | "text";
  setStep5PostTab: React.Dispatch<React.SetStateAction<"preview" | "text">>;
  setShowDiscrepancyModal: React.Dispatch<React.SetStateAction<boolean>>;
  setShowAccountCheckHandoverModal: React.Dispatch<React.SetStateAction<boolean>>;
  setShowCancellationHandoverModal: React.Dispatch<React.SetStateAction<boolean>>;
  handleClearCancellationBatches: () => void;
  handleCancellationResultPaste: (event: React.ClipboardEvent<HTMLTextAreaElement>) => void;
  handleMergeCancellationBatchText?: (pastedText: string) => void;
  handleCancellationResultInputChange: (value: string) => void;
  handleCopyMissingTickets: () => void;
  handleGenerateMissingAuditQuery: () => void;
  handleDownloadCancellationOutput: () => void;
  handleDownloadAccountCheckOutput: () => void;
  copySegmentTickets: (label: string, predicate: (row: AccountCheckRow) => boolean) => void;
  handleCopy: (value: string, htmlContent?: string) => void;
}) {
  const isNamo = cancellationType === "NAMO";
  const isCco = cancellationType === "CCO";
  const [pasteBoxValue, setPasteBoxValue] = React.useState("");
  const [showStoredRawData, setShowStoredRawData] = React.useState(false);
  const pasteTextareaRef = React.useRef<HTMLTextAreaElement>(null);

  const storedDataSummary = React.useMemo(
    () => inspectCancellationStoredData(cancellationExecutionInput),
    [cancellationExecutionInput]
  );

  const currentStep2BatchStatus = cancellationBatchSyncStatus.batches[cancellationExecutionBatchIndex];
  const firstPendingBatchNumber = cancellationBatchSyncStatus.pendingBatchNumbers[0];
  const hasStartedPasting =
    cancellationBatchSyncStatus.pastedBatchCount > 0 || Boolean(cancellationExecutionInput.trim());
  const lastPastedBatchNumber =
    cancellationBatchSyncStatus.pastedBatchNumbers.length > 0
      ? Math.max(...cancellationBatchSyncStatus.pastedBatchNumbers)
      : 0;
  const isCurrentStep2BatchMissing =
    hasStartedPasting && Boolean(currentStep2BatchStatus && !currentStep2BatchStatus.isPasted);
  const batchProgressPercent =
    cancellationBatchSyncStatus.totalBatches > 0
      ? Math.round((cancellationBatchSyncStatus.pastedBatchCount / cancellationBatchSyncStatus.totalBatches) * 100)
      : 0;
  const batchGridClass =
    cancellationBatchSyncStatus.totalBatches === 1
      ? "grid-cols-1"
      : cancellationBatchSyncStatus.totalBatches === 2
        ? "grid-cols-2"
        : cancellationBatchSyncStatus.totalBatches === 3
          ? "grid-cols-3"
          : "grid-cols-2 sm:grid-cols-4";

  const handleJumpToBatch = (batchNumber: number) => {
    setCancellationExecutionBatchIndex(Math.max(0, batchNumber - 1));
    const step2El = document.getElementById("soql-step-cancel-2");
    if (step2El) {
      step2El.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  const copyTicketArray = (tickets: string[], label: string) => {
    const clean = tickets.filter(Boolean);
    if (clean.length === 0) return;
    navigator.clipboard.writeText(clean.join("\n"));
    toast.success(`Copied ${clean.length} ${label}!`);
  };

  const defaultStep2Query =
    cancellationType === "NON NAMO" || cancellationType === "NAMO"
      ? "SELECT Id, Ticket_Number_Read_Only__c, ParentWorkOrderId, ParentWorkOrder.Ticket_Number_Read_Only__c, Is_Approval_Sent__c, Is_MR_Created__c, Account.Group__c, FGR_Approved_Reject_For_CRBF__c, AssetId, Status\nFROM WorkOrder\nWHERE Ticket_Number_Read_Only__c IN (\n  // Paste PMS ('A') tickets in Step 1 to populate batches\n)"
      : cancellationType === "CCO"
        ? "SELECT Id, Ticket_Number_Read_Only__c, ParentWorkOrderId, ParentWorkOrder.Ticket_Number_Read_Only__c, Is_Approval_Sent__c, Is_MR_Created__c, Account.Group__c, FGR_Approved_Reject_For_CRBF__c, AssetId, Status\nFROM WorkOrder\nWHERE Ticket_Number_Read_Only__c IN (\n  // Paste NON-PMS tickets in Step 1 to populate batches\n)"
        : "SELECT Id, Ticket_Number_Read_Only__c, ParentWorkOrderId, ParentWorkOrder.Ticket_Number_Read_Only__c, Is_Approval_Sent__c, Is_MR_Created__c, Account.Group__c, FGR_Approved_Reject_For_CRBF__c, AssetId, Status\nFROM WorkOrder\nWHERE Ticket_Number_Read_Only__c IN (\n  // Paste tickets in Step 1 to populate batches\n)";

  const insightData = React.useMemo(() => {
    const total = isCco
      ? ccoAlgoResult.allRecords.length
      : isNamo
        ? namoAlgo2Result.allRecords.length
        : nonNamoAlgo3Result.allRecords.length;
    const readyList = isCco
      ? ccoAlgoResult.ccoCancellationTickets
      : isNamo
        ? namoAlgo2Result.namoCancellationTickets
        : nonNamoAlgo3Result.nonNamoCancellationTickets;
    const skippedList = isCco
      ? ccoAlgoResult.allSkippedTickets
      : isNamo
        ? namoAlgo2Result.allSkippedTickets
        : nonNamoAlgo3Result.allSkippedTickets;
    const groupMismatchList = isCco
      ? ccoAlgoResult.autoPmsTickets
      : isNamo
        ? namoAlgo2Result.nonNamoTickets
        : nonNamoAlgo3Result.namoTickets;
    const parentList = isCco
      ? ccoAlgoResult.parentWorkOrderTickets
      : isNamo
        ? namoAlgo2Result.parentWorkOrderTickets
        : nonNamoAlgo3Result.parentWorkOrderTickets;
    const completedList = isCco
      ? ccoAlgoResult.completedOrCanceledTickets
      : isNamo
        ? namoAlgo2Result.completedOrCanceledTickets
        : nonNamoAlgo3Result.completedOrCanceledTickets;
    const canceledOnlyList = isCco
      ? ccoAlgoResult.canceledTickets || completedList.filter((t) => isStatusCanceled(t.status))
      : isNamo
        ? namoAlgo2Result.canceledTickets || completedList.filter((t) => isStatusCanceled(t.status))
        : nonNamoAlgo3Result.canceledTickets || completedList.filter((t) => isStatusCanceled(t.status));
    const completedOnlyList = isCco
      ? ccoAlgoResult.completedTickets || completedList.filter((t) => !isStatusCanceled(t.status))
      : isNamo
        ? namoAlgo2Result.completedTickets || completedList.filter((t) => !isStatusCanceled(t.status))
        : nonNamoAlgo3Result.completedTickets || completedList.filter((t) => !isStatusCanceled(t.status));
    const unverifiedList = isCco
      ? []
      : isNamo
        ? namoAlgo2Result.unclassifiedTickets
        : nonNamoAlgo3Result.unclassifiedTickets;
    const nonPmsList = isCco
      ? []
      : isNamo
        ? namoAlgo2Result.nonAutoPmsTickets
        : nonNamoAlgo3Result.nonAutoPmsTickets;
    const approvalPendingList = isCco
      ? ccoAlgoResult.approvalPendingTickets
      : isNamo
        ? namoAlgo2Result.approvalPendingTickets
        : nonNamoAlgo3Result.approvalPendingTickets;
    const mrCreatedList = isCco
      ? ccoAlgoResult.mrCreatedTickets
      : isNamo
        ? namoAlgo2Result.mrCreatedTickets
        : nonNamoAlgo3Result.mrCreatedTickets;

    return {
      total,
      readyList,
      skippedList,
      groupMismatchList,
      parentList,
      canceledOnlyList,
      completedOnlyList,
      unverifiedList,
      nonPmsList,
      approvalPendingList,
      mrCreatedList,
    };
  }, [isCco, isNamo, ccoAlgoResult, namoAlgo2Result, nonNamoAlgo3Result]);

  const cancellationTotalTickets =
    cancellationType === "CCO"
      ? ccoAlgoResult.allRecords.length || parsedTickets.length || cancellationExecutionRows.length
      : cancellationType === "NAMO"
        ? namoAlgo2Result.allRecords.length || parsedTickets.length || cancellationExecutionRows.length
        : cancellationType === "NON NAMO"
          ? nonNamoAlgo3Result.allRecords.length || parsedTickets.length || cancellationExecutionRows.length
          : parsedTickets.length || cancellationExecutionRows.length;

  const ccoApprovalExtra =
    cancellationType === "CCO" && algo1Result.approvalSegmentText ? `\n\n${algo1Result.approvalSegmentText}` : "";

  const step5Outputs = buildCancellationStep5Output({
    cancellationType,
    totalTickets: cancellationTotalTickets,
    executableCount: uniqueExecutableCancellationRows.length,
    parsedFailed: parsedCancellationFailed,
    ccoApprovalExtra,
    namoResult: namoAlgo2Result,
    nonNamoResult: nonNamoAlgo3Result,
    accountCheckResult: accountCheckResult.totalCount > 0 ? accountCheckResult : undefined,
    ccoResult: ccoAlgoResult,
  });

  const { mailText: mailTemplateText, mailHtml: mailHtmlText, postText: postTemplateText, postHtml: postHtmlText } =
    step5Outputs;

  const step5ExcludedList =
    cancellationType === "CCO"
      ? ccoAlgoResult.allSkippedTickets || []
      : cancellationType === "NAMO"
        ? namoAlgo2Result.allSkippedTickets || []
        : nonNamoAlgo3Result.allSkippedTickets || [];
  const totalStep5Excluded = step5ExcludedList.length + (parsedCancellationFailed?.allFailedTickets?.length || 0);

  const handleDownloadStep5Excel = () => {
    void import("@/lib/cancellation-excel").then((m) =>
      m.downloadExcludedInsightsExcel({
        cancellationType,
        ccoResult: ccoAlgoResult,
        namoResult: namoAlgo2Result,
        nonNamoResult: nonNamoAlgo3Result,
        parsedFailed: parsedCancellationFailed,
      })
    );
  };

  const kpiCards = [
    {
      label: "Ready to Cancel",
      toastLabel: "Ready tickets",
      copyTitle: "Copy Ready to Cancel tickets",
      tickets: insightData.readyList.map((t) => t.ticket),
      variant: "blue" as const,
    },
    {
      label: "Approval Pending",
      toastLabel: "Approval Pending tickets",
      copyTitle: "Copy Approval Pending tickets",
      tickets: insightData.approvalPendingList.map((t) => t.ticket),
      variant: "neutral" as const,
    },
    {
      label: "Parent Tickets",
      toastLabel: "Parent Linked tickets",
      copyTitle: "Copy Parent Linked tickets",
      tickets: insightData.parentList.map((t) => t.ticket),
      variant: "neutral" as const,
    },
    {
      label: "MR Raised",
      toastLabel: "MR Raised tickets",
      copyTitle: "Copy MR Raised tickets",
      tickets: insightData.mrCreatedList.map((t) => t.ticket),
      variant: "sky" as const,
    },
    {
      label: isCco ? "AUTO PMS (EXCLUDED)" : isNamo ? "NON-NAMO GROUP" : "NAMO GROUP",
      toastLabel: "tickets",
      copyTitle: isCco ? "Copy Auto PMS tickets" : isNamo ? "Copy Non-Namo tickets" : "Copy NAMO tickets",
      tickets: insightData.groupMismatchList.map((t) => t.ticket),
      variant: "neutral" as const,
    },
  ];

  return (
    <>
      <motion.div id="soql-step-cancel-2" variants={cardItemVariants} className="min-w-0 h-full flex flex-col">
        <Card className="overflow-hidden rounded-3xl border border-slate-200/50 bg-white/20 shadow-none backdrop-blur-md dark:backdrop-blur-sm dark:border-white/[0.1] dark:bg-white/[0.02] dark:shadow-[0_0_50px_-12px_rgba(59,130,246,0.15),inset_0_0_20px_rgba(255,255,255,0.03)] h-full flex flex-col transition-all duration-300 group relative">
          <div className="absolute top-2 left-4 md:top-3 md:left-5 pointer-events-none select-none z-0 overflow-hidden opacity-90 transition-all duration-700 ease-out group-hover:translate-x-3 group-hover:scale-105 group-hover:opacity-100 origin-left">
            <span className="insight-table-watermark whitespace-nowrap text-[45px] md:text-[55px] lg:text-[65px] leading-[0.8] font-black tracking-tighter">
              STEP 2
            </span>
          </div>
          <CardHeader className="pb-3 bg-transparent p-6 relative z-10">
            <div className="flex items-center justify-between gap-3 mt-5 md:mt-6 flex-wrap w-full">
              <CardTitle className="text-lg md:text-xl font-black tracking-tight leading-tight text-foreground">
                {cancellationType === "Account Check" ? "Account Check SOQL Batches" : "Cancellation SOQL Batches"}
              </CardTitle>
              <div className="flex items-center gap-2.5 flex-wrap">
                {currentStep2BatchStatus && (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-black uppercase tracking-wider whitespace-nowrap backdrop-blur-sm transition-colors",
                      currentStep2BatchStatus.state === "complete"
                        ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 shadow-[0_0_12px_-4px_rgba(16,185,129,0.5)]"
                        : currentStep2BatchStatus.state === "partial"
                          ? "border-amber-400/35 bg-amber-500/15 text-amber-700 dark:text-amber-300 shadow-[0_0_12px_-4px_rgba(245,158,11,0.45)]"
                          : isCurrentStep2BatchMissing
                            ? "batch-missing-blink text-rose-700 dark:text-rose-200"
                            : "border-sky-400/25 bg-sky-500/10 text-sky-700 dark:text-sky-300"
                    )}
                    title={
                      currentStep2BatchStatus.isPasted
                        ? `Batch ${currentStep2BatchStatus.batchNumber} verified against Step 2: ${currentStep2BatchStatus.matchedCount}/${currentStep2BatchStatus.uniqueTicketCount} tickets present in Step 3`
                        : isCurrentStep2BatchMissing
                          ? `Batch ${currentStep2BatchStatus.batchNumber} is missing from Step 3 — paste its results to verify`
                          : `Batch ${currentStep2BatchStatus.batchNumber} results have not been pasted into Step 3 yet`
                    }
                  >
                    {currentStep2BatchStatus.state === "complete" ? (
                      <Check className="h-3 w-3 shrink-0 stroke-[3]" />
                    ) : currentStep2BatchStatus.state === "partial" ? (
                      <Check className="h-3 w-3 shrink-0 stroke-[3]" />
                    ) : isCurrentStep2BatchMissing ? (
                      <span className="batch-missing-dot h-1.5 w-1.5 rounded-full bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.95)] shrink-0" />
                    ) : (
                      <span className="h-1.5 w-1.5 rounded-full bg-sky-400 shadow-[0_0_6px_rgba(56,189,248,0.9)] shrink-0" />
                    )}
                    <span className="tabular-nums">
                      {currentStep2BatchStatus.state === "complete"
                        ? `B${currentStep2BatchStatus.batchNumber} Verified`
                        : currentStep2BatchStatus.state === "partial"
                          ? `B${currentStep2BatchStatus.batchNumber} · ${currentStep2BatchStatus.matchedCount}/${currentStep2BatchStatus.uniqueTicketCount}`
                          : isCurrentStep2BatchMissing
                            ? `B${currentStep2BatchStatus.batchNumber} Missing`
                            : `B${currentStep2BatchStatus.batchNumber} Pending`}
                    </span>
                  </span>
                )}
                <span className="font-black uppercase tracking-widest whitespace-nowrap text-[10px] text-slate-500 dark:text-slate-400">
                  {cancellationQueryBatches.length} BATCH{cancellationQueryBatches.length === 1 ? "" : "ES"}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 gap-2 text-xs font-bold hover:bg-rose-500/10 hover:text-rose-600 hover:border-rose-500/30 transition-all border-slate-200 dark:border-slate-700 rounded-lg shadow-sm"
                  onClick={() => {
                    const batchText = cancellationQueryBatches[cancellationExecutionBatchIndex];
                    handleCopy(batchText || defaultStep2Query);
                  }}
                >
                  <Copy className="h-3.5 w-3.5" /> Copy
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6 pt-5 flex-1 flex flex-col min-h-0 relative z-10">
            <SheetTurn index={cancellationExecutionBatchIndex} className="flex flex-col overflow-hidden bg-transparent">
              <SOQLHighlighter
                query={cancellationQueryBatches[cancellationExecutionBatchIndex] || defaultStep2Query}
                className="overflow-auto whitespace-pre-wrap break-words p-0 font-mono text-xs leading-relaxed selection:bg-rose-500/20 selection:text-rose-900 dark:selection:text-rose-100 text-slate-800 dark:text-sky-200 max-h-[320px] min-h-[100px]"
              />
            </SheetTurn>

            {cancellationQueryBatches.length > 1 && (
              <div className="flex items-center justify-between gap-3 mt-4">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 gap-1.5 rounded-xl border-slate-200/80 bg-white/50 px-3 text-xs font-bold text-slate-600 shadow-sm transition-all hover:-translate-y-px hover:border-rose-300/60 hover:bg-rose-50 hover:text-rose-700 hover:shadow-md disabled:translate-y-0 disabled:border-slate-200/50 disabled:bg-slate-50/40 disabled:text-slate-400 disabled:shadow-none dark:border-slate-700/80 dark:bg-white/[0.03] dark:text-slate-300 dark:hover:border-rose-400/40 dark:hover:bg-rose-500/10 dark:hover:text-rose-200 dark:disabled:border-slate-800 dark:disabled:bg-white/[0.02]"
                  onClick={() => setCancellationExecutionBatchIndex((index) => Math.max(0, index - 1))}
                  disabled={cancellationExecutionBatchIndex === 0}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </Button>
                <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
                  {currentStep2BatchStatus?.isPasted && (
                    <span
                      className={cn(
                        "inline-flex h-4 w-4 items-center justify-center rounded-full shrink-0",
                        currentStep2BatchStatus.state === "complete"
                          ? "bg-emerald-500/20 text-emerald-500"
                          : "bg-amber-500/20 text-amber-500"
                      )}
                    >
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                  )}
                  Batch {cancellationExecutionBatchIndex + 1} of {cancellationQueryBatches.length}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 gap-1.5 rounded-xl border-slate-200/80 bg-white/50 px-3 text-xs font-bold text-slate-600 shadow-sm transition-all hover:-translate-y-px hover:border-rose-300/60 hover:bg-rose-50 hover:text-rose-700 hover:shadow-md disabled:translate-y-0 disabled:border-slate-200/50 disabled:bg-slate-50/40 disabled:text-slate-400 disabled:shadow-none dark:border-slate-700/80 dark:bg-white/[0.03] dark:text-slate-300 dark:hover:border-rose-400/40 dark:hover:bg-rose-500/10 dark:hover:text-rose-200 dark:disabled:border-slate-800 dark:disabled:bg-white/[0.02]"
                  onClick={() =>
                    setCancellationExecutionBatchIndex((index) =>
                      Math.min(cancellationQueryBatches.length - 1, index + 1)
                    )
                  }
                  disabled={cancellationExecutionBatchIndex === cancellationQueryBatches.length - 1}
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      <motion.div id="soql-step-cancel-3" variants={cardItemVariants} className="min-w-0 h-full flex flex-col">
        <Card className="overflow-hidden rounded-3xl border border-slate-200/50 bg-white/20 shadow-none backdrop-blur-md dark:border-white/10 dark:bg-slate-950/45 h-full flex flex-col transition-all duration-300 group relative">
          <div className="absolute top-2 left-4 md:top-3 md:left-5 pointer-events-none select-none z-0 opacity-100 transition-all duration-700 ease-out group-hover:translate-x-3 group-hover:scale-105 group-hover:opacity-100 origin-left">
            <span className="insight-table-watermark whitespace-nowrap text-[45px] md:text-[55px] lg:text-[65px] leading-[0.8] font-black tracking-tighter">
              STEP 3
            </span>
          </div>
          <CardHeader className="pb-3 bg-transparent p-4 sm:p-6 sm:pb-4 relative z-10">
            <div className="flex items-center justify-between gap-3 mt-5 md:mt-6 flex-wrap w-full">
              <CardTitle className="text-lg md:text-xl font-black tracking-tight leading-tight text-foreground">
                {cancellationType === "Account Check" ? "Account Check SOQL Results" : "Paste SOQL Result Batch"}
              </CardTitle>
              <div className="flex items-center gap-2 flex-wrap">
                {cancellationBatchSyncStatus.totalBatches > 0 ? (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-black uppercase tracking-widest whitespace-nowrap text-[10px] tabular-nums transition-colors",
                      cancellationBatchSyncStatus.allBatchesPasted && cancellationBatchSyncStatus.allTicketsPresent
                        ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 shadow-[0_0_12px_-4px_rgba(16,185,129,0.5)]"
                        : cancellationBatchSyncStatus.allBatchesPasted
                          ? "border-sky-400/35 bg-sky-500/15 text-sky-700 dark:text-sky-300 shadow-[0_0_12px_-4px_rgba(56,189,248,0.45)]"
                          : hasStartedPasting && cancellationBatchSyncStatus.pendingBatchCount > 0
                            ? "border-rose-400/45 bg-rose-500/15 text-rose-700 dark:text-rose-200 shadow-[0_0_12px_-4px_rgba(244,63,94,0.45)]"
                            : "border-slate-300/70 bg-white/60 text-slate-600 dark:border-white/[0.12] dark:bg-white/[0.04] dark:text-slate-300"
                    )}
                  >
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full shrink-0",
                        cancellationBatchSyncStatus.allBatchesPasted && cancellationBatchSyncStatus.allTicketsPresent
                          ? "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]"
                          : cancellationBatchSyncStatus.allBatchesPasted
                            ? "bg-sky-400 shadow-[0_0_6px_rgba(56,189,248,0.9)]"
                            : hasStartedPasting && cancellationBatchSyncStatus.pendingBatchCount > 0
                              ? "batch-missing-dot bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.95)]"
                              : "bg-slate-400/70"
                      )}
                    />
                    {cancellationBatchSyncStatus.pastedBatchCount}/{cancellationBatchSyncStatus.totalBatches}{" "}
                    {cancellationBatchSyncStatus.allBatchesPasted && cancellationBatchSyncStatus.allTicketsPresent
                      ? "VERIFIED"
                      : "PASTED"}
                  </span>
                ) : (
                  <span className="font-black uppercase tracking-widest whitespace-nowrap text-[10px] text-slate-500 dark:text-slate-400">
                    {cancellationResultBatchCount} BATCH{cancellationResultBatchCount === 1 ? "" : "ES"}
                  </span>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 px-2.5 text-[10px] font-bold border-sky-400/30 hover:border-sky-400 bg-sky-500/10 text-sky-600 dark:text-sky-300 rounded-lg shadow-sm gap-1"
                  onClick={() => setShowDiscrepancyModal(true)}
                  disabled={parsedTickets.length === 0 && uniqueExecutableCancellationRows.length === 0}
                  title="Open Discrepancy Audit Diff Viewer"
                >
                  <GitCompare className="h-3 w-3" /> Audit Diff
                </Button>
                {(cancellationExecutionInput || cancellationStoredRows.length > 0) && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-[10px] font-bold text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors gap-1"
                    onClick={() => {
                      setPasteBoxValue("");
                      setShowStoredRawData(false);
                      handleClearCancellationBatches();
                    }}
                    title="Clear all parsed results and stored batches"
                  >
                    <Trash2 className="h-3 w-3" /> Clear
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-4 pt-3 sm:p-6 sm:pt-4 flex-1 flex flex-col min-h-0 gap-4 relative z-10">
            {cancellationBatchSyncStatus.totalBatches > 0 && (
              <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white/75 dark:border-white/[0.1] dark:bg-[#070c18]/75 dark:bg-gradient-to-b dark:from-white/[0.045] dark:to-transparent shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_12px_32px_-16px_rgba(0,0,0,0.75)] p-3 sm:p-3.5 space-y-3">
                <div
                  className={cn(
                    "pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent to-transparent",
                    cancellationBatchSyncStatus.allBatchesPasted && cancellationBatchSyncStatus.allTicketsPresent
                      ? "via-emerald-400/75"
                      : cancellationBatchSyncStatus.allBatchesPasted
                        ? "via-sky-400/75"
                        : hasStartedPasting
                          ? "via-rose-400/75"
                          : "via-sky-400/55"
                  )}
                />

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border",
                        cancellationBatchSyncStatus.allBatchesPasted && cancellationBatchSyncStatus.allTicketsPresent
                          ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-500 shadow-[0_0_14px_-4px_rgba(16,185,129,0.65)]"
                          : cancellationBatchSyncStatus.allBatchesPasted
                            ? "border-sky-400/35 bg-sky-500/15 text-sky-400 shadow-[0_0_14px_-4px_rgba(56,189,248,0.6)]"
                            : hasStartedPasting
                              ? "border-rose-400/40 bg-rose-500/15 text-rose-500 dark:text-rose-400 shadow-[0_0_14px_-4px_rgba(244,63,94,0.55)]"
                              : "border-sky-400/30 bg-sky-500/15 text-sky-500 dark:text-sky-300"
                      )}
                    >
                      {cancellationBatchSyncStatus.allBatchesPasted ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : hasStartedPasting ? (
                        <span className="batch-missing-dot h-2 w-2 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.95)]" />
                      ) : (
                        <span className="h-2 w-2 rounded-full bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.95)]" />
                      )}
                    </div>
                    <div className="min-w-0 leading-tight">
                      <div className="text-xs font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
                        {hasStartedPasting && cancellationBatchSyncStatus.pastedBatchCount === 0 ? (
                          <>No Step 2 batch matched</>
                        ) : cancellationBatchSyncStatus.pendingBatchCount > 0 ? (
                          <>
                            {cancellationBatchSyncStatus.pendingBatchCount} batch
                            {cancellationBatchSyncStatus.pendingBatchCount === 1 ? "" : "es"} left to paste
                          </>
                        ) : cancellationBatchSyncStatus.allTicketsPresent ? (
                          <>
                            All {cancellationBatchSyncStatus.totalBatches} batch
                            {cancellationBatchSyncStatus.totalBatches === 1 ? "" : "es"} verified
                          </>
                        ) : (
                          <>
                            All {cancellationBatchSyncStatus.totalBatches} batch
                            {cancellationBatchSyncStatus.totalBatches === 1 ? "" : "es"} pasted
                          </>
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1 text-[10px] font-mono text-slate-500 dark:text-slate-300/80 tabular-nums whitespace-nowrap overflow-hidden">
                        <span>
                          {cancellationBatchSyncStatus.totalMatchedUniqueTickets.toLocaleString()}/
                          {cancellationBatchSyncStatus.totalUniqueTicketsInBatches.toLocaleString()}
                          <span className="hidden sm:inline font-sans"> rows</span>
                        </span>
                        {cancellationBatchSyncStatus.allBatchesPasted &&
                          cancellationBatchSyncStatus.totalMissingUniqueTickets > 0 && (
                            <span className="font-sans font-bold text-amber-600 dark:text-amber-300">
                              · {cancellationBatchSyncStatus.totalMissingUniqueTickets.toLocaleString()}{" "}
                              <span className="sm:hidden">miss</span>
                              <span className="hidden sm:inline">missing</span>
                            </span>
                          )}
                        {cancellationBatchSyncStatus.pendingBatchCount > 0 &&
                          cancellationBatchSyncStatus.pastedBatchCount > 0 && (
                            <span className="font-sans font-semibold text-rose-600 dark:text-rose-300">
                              · {batchProgressPercent}%
                            </span>
                          )}
                      </div>
                    </div>
                  </div>

                  {firstPendingBatchNumber !== undefined ? (
                    <button
                      type="button"
                      onClick={() => handleJumpToBatch(firstPendingBatchNumber)}
                      title={`Jump Step 2 to Batch ${firstPendingBatchNumber}`}
                      className={cn(
                        "inline-flex h-7 shrink-0 items-center gap-1 rounded-full border px-2.5 sm:px-3 text-[10px] font-black uppercase tracking-wider transition-all active:scale-95 cursor-pointer whitespace-nowrap",
                        hasStartedPasting
                          ? "border-rose-400/45 bg-rose-500/15 text-rose-700 hover:border-rose-400/75 hover:bg-rose-500/25 dark:bg-rose-500/20 dark:text-rose-200 dark:hover:bg-rose-500/30 shadow-[0_0_16px_-6px_rgba(244,63,94,0.6)]"
                          : "border-sky-400/40 bg-sky-500/15 text-sky-700 hover:border-sky-400/70 hover:bg-sky-500/25 dark:border-sky-400/45 dark:bg-sky-500/20 dark:text-sky-200 dark:hover:bg-sky-500/30 shadow-[0_0_16px_-6px_rgba(56,189,248,0.65)]"
                      )}
                    >
                      <span className="hidden sm:inline">Open Batch {firstPendingBatchNumber}</span>
                      <span className="sm:hidden">Open B{firstPendingBatchNumber}</span>
                      <ChevronRight className="h-3 w-3 shrink-0" />
                    </button>
                  ) : (
                    <span
                      className={cn(
                        "inline-flex h-6 shrink-0 items-center rounded-full border px-2.5 font-mono text-[10px] font-black tabular-nums",
                        cancellationBatchSyncStatus.allTicketsPresent
                          ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "border-sky-400/35 bg-sky-500/15 text-sky-700 dark:text-sky-300"
                      )}
                    >
                      {batchProgressPercent}%
                    </span>
                  )}
                </div>

                {cancellationBatchSyncStatus.totalBatches <= 12 ? (
                  <div className="flex items-center gap-1.5" role="group" aria-label="Batch paste progress">
                    {cancellationBatchSyncStatus.batches.map((batch) => {
                      const isActiveStep2Batch = cancellationExecutionBatchIndex === batch.batchNumber - 1;
                      const isMissingAfterStart = hasStartedPasting && !batch.isPasted;
                      return (
                        <button
                          key={`step3-seg-${batch.batchNumber}`}
                          type="button"
                          onClick={() => handleJumpToBatch(batch.batchNumber)}
                          title={`Batch ${batch.batchNumber}: ${batch.matchedCount}/${batch.uniqueTicketCount} verified`}
                          className={cn(
                            "h-1.5 flex-1 rounded-full transition-all duration-300 cursor-pointer",
                            batch.state === "complete"
                              ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.65)]"
                              : batch.state === "partial"
                                ? "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.6)]"
                                : isMissingAfterStart
                                  ? "batch-missing-segment"
                                  : isActiveStep2Batch
                                    ? "bg-sky-400/55 shadow-[0_0_8px_rgba(56,189,248,0.45)]"
                                    : "bg-slate-200 dark:bg-white/[0.09] hover:bg-sky-400/35"
                          )}
                        />
                      );
                    })}
                  </div>
                ) : (
                  <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-white/[0.08] overflow-hidden">
                    <LiquidBar
                      className={cn(
                        cancellationBatchSyncStatus.allBatchesPasted && cancellationBatchSyncStatus.allTicketsPresent
                          ? "bg-gradient-to-r from-emerald-400 to-teal-400"
                          : "bg-gradient-to-r from-sky-400 to-blue-500"
                      )}
                      percent={batchProgressPercent}
                    />
                  </div>
                )}

                <div className={cn("grid gap-1.5 sm:gap-2 max-h-[168px] overflow-y-auto", batchGridClass)}>
                  {cancellationBatchSyncStatus.batches.map((batch) => {
                    const isActiveStep2Batch = cancellationExecutionBatchIndex === batch.batchNumber - 1;
                    const isMissingAfterStart = hasStartedPasting && !batch.isPasted;
                    const isSkippedMiddle = isMissingAfterStart && batch.batchNumber < lastPastedBatchNumber;
                    const tooltip =
                      batch.state === "complete"
                        ? `Batch ${batch.batchNumber} verified against Step 2: ${batch.matchedCount}/${batch.uniqueTicketCount} tickets found. Click to view in Step 2.`
                        : batch.state === "partial"
                          ? `Batch ${batch.batchNumber} pasted: ${batch.matchedCount}/${batch.uniqueTicketCount} Step 2 tickets found (${batch.missingCount} missing in Step 3). Click to view in Step 2.`
                          : batch.matchedOnlyBySharedTickets
                            ? `Batch ${batch.batchNumber} missing from Step 3: only duplicate tickets shared with another batch matched (${batch.matchedCount}/${batch.uniqueTicketCount}). Click to view in Step 2.`
                            : isSkippedMiddle
                              ? `Batch ${batch.batchNumber} was skipped — results missing from Step 3 (0/${batch.uniqueTicketCount} found). Click to open Batch ${batch.batchNumber} in Step 2.`
                              : `Batch ${batch.batchNumber} left to paste (0/${batch.uniqueTicketCount} Step 2 tickets found in Step 3). Click to view in Step 2.`;

                    return (
                      <button
                        key={`step3-batch-status-${batch.batchNumber}`}
                        type="button"
                        onClick={() => handleJumpToBatch(batch.batchNumber)}
                        title={tooltip}
                        className={cn(
                          "group/tile relative overflow-hidden rounded-xl border px-2 sm:px-2.5 py-2 text-left transition-all duration-200 cursor-pointer select-none active:scale-[0.97]",
                          batch.state === "complete"
                            ? isActiveStep2Batch
                              ? "border-emerald-400/70 bg-emerald-500/[0.14] shadow-[0_0_18px_-8px_rgba(16,185,129,0.75),inset_0_1px_0_rgba(52,211,153,0.28)]"
                              : "border-emerald-500/35 bg-emerald-500/[0.1] hover:border-emerald-400/55 hover:bg-emerald-500/[0.15] shadow-[inset_0_1px_0_rgba(52,211,153,0.18)]"
                            : batch.state === "partial"
                              ? isActiveStep2Batch
                                ? "border-amber-400/70 bg-amber-500/[0.13] shadow-[0_0_18px_-8px_rgba(245,158,11,0.7),inset_0_1px_0_rgba(251,191,36,0.25)]"
                                : "border-amber-400/30 bg-amber-500/[0.07] hover:border-amber-400/50 hover:bg-amber-500/[0.12] shadow-[inset_0_1px_0_rgba(251,191,36,0.14)]"
                              : isMissingAfterStart
                                ? cn(
                                    "batch-missing-blink",
                                    isActiveStep2Batch && "ring-1 ring-inset ring-sky-400/75"
                                  )
                                : isActiveStep2Batch
                                  ? "border-sky-400/65 bg-sky-500/[0.11] shadow-[0_0_18px_-8px_rgba(56,189,248,0.8),inset_0_1px_0_rgba(56,189,248,0.3)]"
                                  : "border-slate-200/80 bg-white/65 hover:border-sky-400/40 hover:bg-sky-500/[0.06] dark:border-white/[0.08] dark:bg-white/[0.025] dark:hover:border-sky-400/35 dark:hover:bg-sky-500/[0.07]"
                        )}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={cn(
                              "text-[10px] sm:text-[11px] font-extrabold tracking-tight whitespace-nowrap truncate",
                              batch.state === "complete"
                                ? "text-emerald-700 dark:text-emerald-200"
                                : batch.state === "partial"
                                  ? "text-amber-700 dark:text-amber-200"
                                  : isMissingAfterStart
                                    ? "text-rose-700 dark:text-rose-100"
                                    : isActiveStep2Batch
                                      ? "text-sky-700 dark:text-sky-200"
                                      : "text-slate-700 dark:text-slate-200"
                            )}
                          >
                            Batch {batch.batchNumber}
                          </span>
                          {batch.state === "complete" ? (
                            <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white shadow-[0_0_8px_rgba(16,185,129,0.65)]">
                              <Check className="h-2.5 w-2.5 stroke-[3]" />
                            </span>
                          ) : batch.state === "partial" ? (
                            <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-amber-400 text-slate-950 shadow-[0_0_8px_rgba(251,191,36,0.55)]">
                              <Check className="h-2.5 w-2.5 stroke-[3]" />
                            </span>
                          ) : isMissingAfterStart ? (
                            <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-rose-400/75 bg-rose-500/20">
                              <span className="batch-missing-dot h-1.5 w-1.5 rounded-full bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.95)]" />
                            </span>
                          ) : isActiveStep2Batch ? (
                            <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-sky-400/70 bg-sky-500/20">
                              <span className="h-1.5 w-1.5 rounded-full bg-sky-400 shadow-[0_0_6px_rgba(56,189,248,0.9)]" />
                            </span>
                          ) : (
                            <span className="inline-flex h-4 w-4 shrink-0 rounded-full border border-slate-300 dark:border-white/20 group-hover/tile:border-sky-400/60 transition-colors" />
                          )}
                        </div>

                        <div className="mt-1.5 flex items-baseline justify-between gap-1">
                          <div className="font-mono leading-none tabular-nums truncate">
                            <span
                              className={cn(
                                "text-[11px] sm:text-xs font-black",
                                batch.state === "complete"
                                  ? "text-emerald-700 dark:text-emerald-300"
                                  : batch.state === "partial"
                                    ? "text-amber-700 dark:text-amber-300"
                                    : isMissingAfterStart
                                      ? "text-rose-700 dark:text-rose-200"
                                      : isActiveStep2Batch
                                        ? "text-sky-700 dark:text-sky-200"
                                        : "text-slate-600 dark:text-slate-300"
                              )}
                            >
                              {batch.isPasted ? batch.matchedCount : 0}
                            </span>
                            <span
                              className={cn(
                                "text-[9px] sm:text-[10px] font-semibold",
                                isMissingAfterStart
                                  ? "text-rose-500/80 dark:text-rose-300/70"
                                  : "text-slate-400 dark:text-slate-500"
                              )}
                            >
                              /{batch.uniqueTicketCount}
                            </span>
                          </div>
                          {batch.matchedOnlyBySharedTickets ? (
                            <span className="text-[9px] font-bold uppercase tracking-wide text-rose-600 dark:text-rose-300 shrink-0">
                              dup
                            </span>
                          ) : batch.state === "partial" ? (
                            <span className="hidden sm:inline text-[9px] font-bold text-amber-600 dark:text-amber-400 shrink-0 tabular-nums">
                              -{batch.missingCount}
                            </span>
                          ) : batch.state === "complete" ? (
                            <span className="hidden sm:inline text-[9px] font-bold uppercase tracking-wide text-emerald-600 dark:text-emerald-300 shrink-0">
                              Verified
                            </span>
                          ) : isMissingAfterStart ? (
                            <span className="hidden sm:inline text-[9px] font-bold uppercase tracking-wide text-rose-600 dark:text-rose-300 shrink-0">
                              {isSkippedMiddle ? "Missed" : isActiveStep2Batch ? "Open" : "Left"}
                            </span>
                          ) : isActiveStep2Batch ? (
                            <span className="hidden sm:inline text-[9px] font-bold uppercase tracking-wide text-sky-600 dark:text-sky-300 shrink-0">
                              View
                            </span>
                          ) : null}
                        </div>

                        {batch.isPasted && (
                          <div className="absolute inset-x-0 bottom-0 h-[2px] bg-black/5 dark:bg-white/[0.06]">
                            <LiquidBar
                              className={cn(
                                batch.state === "complete" ? "bg-emerald-400" : "bg-amber-400"
                              )}
                              percent={batch.coveragePercent}
                            />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <label
                  htmlFor="step3-inspector-data-paste"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-200 tracking-tight cursor-pointer"
                >
                  Data
                </label>
                <span className="text-[11px] font-medium text-muted-foreground">
                  {storedDataSummary.recordCount === 0
                    ? cancellationQueryBatches.length > 1
                      ? `Click rectangle & Ctrl+V Batch 1 of ${cancellationQueryBatches.length}`
                      : "Click rectangle & Ctrl+V Salesforce Inspector export"
                    : `Click rectangle again to append Batch ${cancellationPastedBatches.length + 1} (header kept once)`}
                </span>
              </div>

              <div
                onClick={() => pasteTextareaRef.current?.focus()}
                className="relative group/paste cursor-text"
              >
                <Textarea
                  id="step3-inspector-data-paste"
                  ref={pasteTextareaRef}
                  placeholder="Paste data here"
                  value={pasteBoxValue}
                  onPaste={(event) => {
                    setPasteBoxValue("");
                    handleCancellationResultPaste(event);
                  }}
                  onChange={(event) => {
                    const nextVal = event.target.value;
                    if (!nextVal) {
                      setPasteBoxValue("");
                      return;
                    }
                    if (nextVal.includes("\n") || nextVal.includes("\t")) {
                      if (handleMergeCancellationBatchText) {
                        handleMergeCancellationBatchText(nextVal);
                      } else {
                        handleCancellationResultInputChange(nextVal);
                      }
                      setPasteBoxValue("");
                      return;
                    }
                    setPasteBoxValue(nextVal);
                  }}
                  className="min-h-[96px] w-full rounded-xl border border-slate-400/75 dark:border-white/25 bg-white/85 dark:bg-black/30 px-4 py-3 text-sm font-sans text-foreground placeholder:text-slate-500 dark:placeholder:text-slate-400 focus-visible:border-sky-500 focus-visible:ring-2 focus-visible:ring-sky-500/20 shadow-xs resize-y transition-all"
                />
              </div>
            </div>

            {/* Stored Multi-Batch Backend Merge Summary & Optional Raw Inspector */}
            {cancellationExecutionInput.trim().length > 0 && (
              <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.1] bg-slate-50/75 dark:bg-black/25 p-3 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 text-[10px] font-bold">
                      <Database className="h-3 w-3" />
                      {storedDataSummary.headerLine ? "1 Header Stored" : "Headerless Rows"}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-500/12 text-sky-700 dark:text-sky-300 border border-sky-500/25 text-[10px] font-bold font-mono">
                      <Layers className="h-3 w-3" />
                      {storedDataSummary.recordCount} Records Combined
                    </span>
                    {cancellationPastedBatches.map((batch) => (
                      <span
                        key={batch.batchNumber}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/80 dark:bg-white/[0.06] border border-border/70 text-[10px] font-semibold text-muted-foreground"
                        title={`Batch ${batch.batchNumber} pasted at ${batch.timestamp}${batch.headerRemoved ? " (repeated header skipped)" : ""}`}
                      >
                        B{batch.batchNumber}: +{batch.addedCount}
                        {batch.headerRemoved ? " (header skipped)" : ""}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        handleCopy(cancellationExecutionInput);
                      }}
                      className="h-7 px-2.5 text-[10px] font-bold rounded-lg gap-1"
                      title="Copy combined backend TSV (1 header + all merged batches)"
                    >
                      <Copy className="h-3 w-3" />
                      Copy Stored ({storedDataSummary.recordCount})
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setShowStoredRawData((prev) => !prev)}
                      className="h-7 px-2.5 text-[10px] font-bold rounded-lg gap-1"
                      title="Inspect or manually edit the combined backend data"
                    >
                      {showStoredRawData ? (
                        <>
                          <EyeOff className="h-3 w-3" />
                          Hide Stored
                        </>
                      ) : (
                        <>
                          <Eye className="h-3 w-3" />
                          View Stored
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {showStoredRawData && (
                  <Textarea
                    value={cancellationExecutionInput}
                    onChange={(event) => handleCancellationResultInputChange(event.target.value)}
                    className="min-h-[160px] max-h-[260px] w-full rounded-xl border border-border/80 dark:border-white/10 bg-white dark:bg-[#05070c] p-3 font-mono text-[11px] leading-relaxed text-foreground resize-y"
                    aria-label="Stored merged cancellation data"
                  />
                )}
              </div>
            )}

            {((isNamo && namoAlgo2Result.allRecords.length > 0) ||
              (cancellationType === "NON NAMO" && nonNamoAlgo3Result.allRecords.length > 0) ||
              (isCco && ccoAlgoResult.allRecords.length > 0) ||
              (cancellationType === "Account Check" && accountCheckResult.totalCount > 0)) && (
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-sky-500/10 border border-sky-500/25 text-xs text-sky-900 dark:text-sky-200 shadow-sm">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span className="font-bold">
                    Successfully parsed{" "}
                    {isNamo
                      ? namoAlgo2Result.allRecords.length
                      : cancellationType === "NON NAMO"
                        ? nonNamoAlgo3Result.allRecords.length
                        : isCco
                          ? ccoAlgoResult.allRecords.length
                          : accountCheckResult.totalCount}{" "}
                    WorkOrders from SOQL results
                  </span>
                </div>
                <span className="text-[11px] font-bold text-sky-600 dark:text-sky-300">
                  See Multiple Insights in the card below ↓
                </span>
              </div>
            )}

            {cancellationMissingTickets.length > 0 && uniqueExecutableCancellationRows.length > 0 && (
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 text-xs text-amber-700 dark:text-amber-300 shadow-sm">
                <div className="flex items-center gap-2 min-w-0">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
                  <span className="font-semibold text-[11px] leading-tight">
                    <strong>
                      {cancellationMissingTickets.length} ticket{cancellationMissingTickets.length === 1 ? "" : "s"}
                    </strong>{" "}
                    not returned by Salesforce (already Canceled, Completed, or Child WorkOrders).
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowDiscrepancyModal(true)}
                    className="h-7 px-2.5 text-[11px] font-bold border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 text-amber-900 dark:text-amber-200 rounded-lg shrink-0 gap-1.5"
                    title="Open side-by-side reconciliation diff viewer"
                  >
                    <GitCompare className="h-3 w-3" /> View Diff
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCopyMissingTickets}
                    className="h-7 px-2.5 text-[11px] font-bold border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-200 rounded-lg shrink-0 gap-1.5"
                    title="Copy list of tickets that were not found in Salesforce result"
                  >
                    <Copy className="h-3 w-3" /> Copy {cancellationMissingTickets.length} Missing
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleGenerateMissingAuditQuery}
                    className="h-7 px-2.5 text-[11px] font-bold border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-200 rounded-lg shrink-0 gap-1.5"
                    title="Copy audit SOQL query to check why these tickets weren't returned"
                  >
                    Audit SOQL
                  </Button>
                </div>
              </div>
            )}

            {cancellationType !== "NON NAMO" && !isNamo && !isCco && (
              <div className="flex flex-wrap items-center gap-2.5 pt-2 text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
                <span>
                  Pasted: {parsedTickets.length}
                  {ticketDuplicates.length > 0 ? ` (${cancellationUniqueRequestedTickets.length} unique)` : ""}
                </span>
                <span className="h-1 w-1 rounded-full bg-slate-300 dark:bg-slate-700" />
                <span>Parsed: {cancellationExecutionRows.length}</span>
                <span className="h-1 w-1 rounded-full bg-slate-300 dark:bg-slate-700" />
                <span>Ready to cancel: {uniqueExecutableCancellationRows.length}</span>
                <span className="h-1 w-1 rounded-full bg-slate-300 dark:bg-slate-700" />
                <span>Matched: {cancellationMatchedTicketCount}</span>
                {cancellationMissingTickets.length > 0 && (
                  <>
                    <span className="h-1 w-1 rounded-full bg-slate-300 dark:bg-slate-700" />
                    <span className="text-amber-500 font-extrabold">
                      Missing from SF: {cancellationMissingTickets.length}
                    </span>
                  </>
                )}
                {cancellationUnexpectedResultCount > 0 && (
                  <>
                    <span className="h-1 w-1 rounded-full bg-slate-300 dark:bg-slate-700" />
                    <span>Outside: {cancellationUnexpectedResultCount}</span>
                  </>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {(isNamo || cancellationType === "NON NAMO" || isCco) && (
        <motion.div variants={cardItemVariants} className="col-span-full h-full flex flex-col">
          <Card className="overflow-hidden rounded-3xl border border-slate-200/50 bg-white/20 shadow-none backdrop-blur-md dark:border-white/10 dark:bg-slate-950/45 h-full flex flex-col transition-all duration-300 group relative">
            <div className="absolute top-2 left-4 md:top-3 md:left-5 pointer-events-none select-none z-0 overflow-hidden opacity-90 transition-all duration-700 ease-out group-hover:translate-x-3 group-hover:scale-105 group-hover:opacity-100 origin-left">
              <span className="insight-table-watermark whitespace-nowrap text-[36px] md:text-[46px] lg:text-[54px] leading-[0.8] font-black tracking-tighter">
                INSIGHT TABLE
              </span>
            </div>

            <CardHeader className="pb-3 bg-transparent p-5 sm:p-6 relative z-10">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-6 md:mt-7 w-full">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <CardTitle className="text-lg md:text-xl font-black tracking-tight leading-tight text-foreground">
                    {isNamo
                      ? "NAMO Operational Insights & Segregation"
                      : cancellationType === "NON NAMO"
                        ? "NON-NAMO Operational Insights & Segregation"
                        : "CCO Operational Insights & Segregation"}
                  </CardTitle>
                  {insightData.total > 0 && (
                    <Badge
                      variant="outline"
                      className="text-[10px] font-black uppercase tracking-wider bg-sky-500/10 text-sky-600 dark:text-sky-300 border-sky-500/25 px-2 py-0.5"
                    >
                      {insightData.total} Analyzed WorkOrders
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 gap-1.5 text-xs font-bold border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/20 text-blue-700 dark:text-blue-300 rounded-lg shadow-sm whitespace-nowrap shrink-0"
                    onClick={() => setShowCancellationHandoverModal(true)}
                    title="Open Executive Shift Handover & Segregation Audit"
                  >
                    <FileText className="h-3.5 w-3.5" /> Handover Report
                  </Button>
                  {insightData.readyList.length > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5 text-xs font-bold border-blue-400/40 bg-blue-500/15 hover:bg-blue-500/25 text-blue-700 dark:text-blue-200 rounded-lg shadow-sm whitespace-nowrap shrink-0"
                      onClick={() =>
                        copyTicketArray(
                          insightData.readyList.map((t) => t.ticket),
                          "Ready to Cancel tickets"
                        )
                      }
                    >
                      <Copy className="h-3.5 w-3.5" /> Copy Ready ({insightData.readyList.length})
                    </Button>
                  )}
                  {insightData.skippedList.length > 0 && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 gap-1.5 text-xs font-bold border-slate-300/60 dark:border-white/15 bg-slate-100/70 dark:bg-white/[0.05] hover:bg-slate-200/70 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 rounded-lg shadow-sm whitespace-nowrap shrink-0"
                        onClick={() =>
                          copyTicketArray(
                            insightData.skippedList.map((t) => t.ticket),
                            "excluded tickets"
                          )
                        }
                      >
                        <Copy className="h-3.5 w-3.5" /> Copy All Excluded ({insightData.skippedList.length})
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 gap-1.5 text-xs font-bold border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/20 text-blue-700 dark:text-blue-300 rounded-lg shadow-sm whitespace-nowrap shrink-0"
                        onClick={() => {
                          void import("@/lib/cancellation-excel").then((m) =>
                            m.downloadExcludedInsightsExcel({
                              cancellationType,
                              ccoResult: ccoAlgoResult,
                              namoResult: namoAlgo2Result,
                              nonNamoResult: nonNamoAlgo3Result,
                            })
                          );
                        }}
                        title="Download Multi-Sheet Excluded Tickets Excel (.xlsx)"
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" /> Excluded Sheet (
                        {insightData.skippedList.length})
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-3.5 sm:p-4 pt-1 space-y-3 relative z-10">
              {insightData.total === 0 ? (
                <div className="flex flex-col items-center justify-center p-8 sm:p-12 text-center rounded-2xl border border-dashed border-slate-200/80 dark:border-white/[0.08] bg-slate-50/40 dark:bg-black/15">
                  <Sparkles className="h-8 w-8 text-sky-400 mb-3 opacity-80 animate-pulse" />
                  <h4 className="text-sm font-bold text-foreground">No SOQL Results Parsed Yet</h4>
                  <p className="text-xs text-muted-foreground max-w-md mt-1 leading-relaxed">
                    Paste your Salesforce SOQL query results into the card above to view multiple operational
                    insights, segregation metrics, and the excluded workorders breakdown.
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                    {kpiCards.map((card) => {
                      const pct = insightData.total > 0 ? ((card.tickets.length / insightData.total) * 100).toFixed(0) : "0";
                      const wrapperStyle =
                        card.variant === "blue"
                          ? "border-blue-500/30 bg-blue-500/[0.08] hover:border-blue-400/50 hover:bg-blue-500/15 hover:shadow-[0_4px_16px_rgba(59,130,246,0.15)]"
                          : card.variant === "sky"
                            ? "border-blue-400/25 bg-blue-500/[0.05] hover:border-blue-400/40 hover:bg-blue-500/10 hover:shadow-[0_4px_16px_rgba(59,130,246,0.1)]"
                            : "border-white/10 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.06] hover:shadow-[0_4px_16px_rgba(255,255,255,0.05)]";

                      return (
                        <div
                          key={card.label}
                          onClick={() => copyTicketArray(card.tickets, card.toastLabel)}
                          className={cn(
                            "relative rounded-xl border p-2.5 flex flex-col justify-between cursor-pointer transition-all duration-200 group select-none active:scale-[0.98]",
                            wrapperStyle
                          )}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span
                              className={cn(
                                "text-[10px] font-bold uppercase tracking-wider leading-none truncate",
                                card.variant === "blue"
                                  ? "text-blue-400 dark:text-blue-300"
                                  : card.variant === "sky"
                                    ? "text-blue-700 dark:text-sky-300"
                                    : "text-slate-700 dark:text-slate-200"
                              )}
                            >
                              {card.label}
                            </span>
                            <span
                              className={cn(
                                "inline-flex h-2 w-2 rounded-full shrink-0",
                                card.variant === "blue"
                                  ? "bg-blue-400 shadow-[0_0_8px_rgba(96,165,250,0.8)]"
                                  : card.variant === "sky"
                                    ? "bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.7)]"
                                    : "bg-slate-400 dark:bg-white/70 shadow-[0_0_6px_rgba(255,255,255,0.4)]"
                              )}
                            />
                          </div>
                          <div className="flex items-baseline justify-between mt-2 gap-1">
                            <div className="flex items-baseline gap-1 min-w-0">
                              <span
                                className={cn(
                                  "text-xl font-black font-mono tracking-tight leading-none",
                                  card.variant === "blue"
                                    ? "text-slate-900 dark:text-blue-100"
                                    : card.variant === "sky"
                                      ? "text-slate-900 dark:text-sky-100"
                                      : "text-slate-900 dark:text-white"
                                )}
                              >
                                {card.tickets.length.toLocaleString()}
                              </span>
                              <span className="text-[8px] font-bold text-slate-400 uppercase">WOs</span>
                              <span className="text-[9px] font-mono font-bold text-slate-400/70 ml-1">{pct}%</span>
                            </div>
                            <button
                              disabled={card.tickets.length === 0}
                              className={cn(
                                "h-6 w-6 rounded-md border flex items-center justify-center transition-all shrink-0 disabled:opacity-30 disabled:cursor-not-allowed active:scale-90",
                                card.variant === "blue"
                                  ? "bg-blue-500/20 border-blue-500/30 text-blue-300 hover:bg-blue-500/30"
                                  : card.variant === "sky"
                                    ? "bg-blue-500/15 border-blue-500/25 text-blue-300 hover:bg-blue-500/25"
                                    : "bg-white/10 border-white/15 text-slate-200 hover:bg-white/20"
                              )}
                              onClick={(e) => {
                                e.stopPropagation();
                                copyTicketArray(card.tickets, card.toastLabel);
                              }}
                              title={card.copyTitle}
                            >
                              <Copy className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap pt-0.5">
                    {isCco ? (
                      <div
                        onClick={() =>
                          copyTicketArray(
                            insightData.groupMismatchList.map((t) => t.ticket),
                            "Auto PMS tickets"
                          )
                        }
                        className={cn(
                          "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold select-none transition-all duration-200",
                          insightData.groupMismatchList.length > 0
                            ? "border-blue-500/30 bg-blue-500/10 text-blue-300 hover:bg-blue-500/20 cursor-pointer active:scale-95 shadow-xs"
                            : "border-slate-200/50 dark:border-white/10 opacity-40 cursor-not-allowed text-muted-foreground"
                        )}
                        title={
                          insightData.groupMismatchList.length > 0 ? "Click to copy Auto PMS tickets" : "No Auto PMS tickets"
                        }
                      >
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full shrink-0",
                            insightData.groupMismatchList.length > 0
                              ? "bg-blue-400 shadow-[0_0_6px_rgba(96,165,250,0.8)]"
                              : "bg-slate-400"
                          )}
                        />
                        <span>
                          Auto PMS: <strong>{insightData.groupMismatchList.length}</strong>
                        </span>
                        <Copy className="h-3 w-3 opacity-70 ml-0.5" />
                      </div>
                    ) : (
                      <div
                        onClick={() => copyTicketArray(insightData.nonPmsList, "NON PMS tickets")}
                        className={cn(
                          "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold select-none transition-all duration-200",
                          insightData.nonPmsList.length > 0
                            ? "border-white/20 bg-white/10 text-white hover:bg-white/15 cursor-pointer active:scale-95 shadow-xs"
                            : "border-slate-200/50 dark:border-white/10 opacity-40 cursor-not-allowed text-muted-foreground"
                        )}
                        title={insightData.nonPmsList.length > 0 ? "Click to copy NON PMS tickets" : "No NON PMS tickets"}
                      >
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full shrink-0",
                            insightData.nonPmsList.length > 0 ? "bg-white shadow-[0_0_6px_rgba(255,255,255,0.6)]" : "bg-slate-400"
                          )}
                        />
                        <span>
                          NON PMS: <strong>{insightData.nonPmsList.length}</strong>
                        </span>
                        <Copy className="h-3 w-3 opacity-70 ml-0.5" />
                      </div>
                    )}

                    {[
                      {
                        label: "Completed",
                        tickets: insightData.completedOnlyList.map((t) => t.ticket),
                        toastLabel: "Completed tickets",
                        emptyTitle: "No Already Completed tickets",
                        fillTitle: "Click to copy Already Completed tickets",
                        dotClass: "bg-white shadow-[0_0_6px_rgba(255,255,255,0.6)]",
                      },
                      {
                        label: "Canceled",
                        tickets: insightData.canceledOnlyList.map((t) => t.ticket),
                        toastLabel: "Canceled tickets",
                        emptyTitle: "No Already Canceled tickets",
                        fillTitle: "Click to copy Already Canceled tickets",
                        dotClass: "bg-blue-400 shadow-[0_0_8px_rgba(96,165,250,0.8)]",
                      },
                      {
                        label: "Unverified",
                        tickets: insightData.unverifiedList.map((t) => t.ticket),
                        toastLabel: "Unverified tickets",
                        emptyTitle: "No Unverified tickets",
                        fillTitle: "Click to copy Unverified tickets",
                        dotClass: "bg-white shadow-[0_0_6px_rgba(255,255,255,0.6)]",
                      },
                    ].map((badge) => (
                      <div
                        key={badge.label}
                        onClick={() => copyTicketArray(badge.tickets, badge.toastLabel)}
                        className={cn(
                          "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold select-none transition-all duration-200",
                          badge.tickets.length > 0
                            ? "border-white/20 bg-white/10 text-white hover:bg-white/15 cursor-pointer active:scale-95 shadow-xs"
                            : "border-slate-200/50 dark:border-white/10 opacity-40 cursor-not-allowed text-muted-foreground"
                        )}
                        title={badge.tickets.length > 0 ? badge.fillTitle : badge.emptyTitle}
                      >
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full shrink-0",
                            badge.tickets.length > 0 ? badge.dotClass : "bg-slate-400"
                          )}
                        />
                        <span>
                          {badge.label}: <strong>{badge.tickets.length}</strong>
                        </span>
                        <Copy className="h-3 w-3 opacity-70 ml-0.5" />
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between p-2.5 px-3 rounded-xl bg-blue-500/[0.05] border border-blue-500/20 text-xs gap-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="h-6 w-6 rounded-lg bg-blue-500/15 border border-blue-500/25 flex items-center justify-center text-blue-400 shrink-0">
                        <FileText className="h-3 w-3" />
                      </div>
                      <span className="text-[11px] font-semibold text-muted-foreground truncate">
                        Explore all {insightData.total} WorkOrders — Segregation Audit &amp; Handover
                      </span>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 px-3 text-[10px] font-bold border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 rounded-lg gap-1 shadow-xs shrink-0"
                      onClick={() => setShowCancellationHandoverModal(true)}
                    >
                      <FileText className="h-3 w-3" />
                      <span>Open Report →</span>
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {cancellationType === "Account Check" && (
        <motion.div id="soql-step-cancel-4" variants={cardItemVariants} className="col-span-full h-full flex flex-col">
          <Card className="overflow-hidden rounded-3xl border border-slate-200/50 bg-white/20 shadow-none backdrop-blur-md dark:border-white/10 dark:bg-slate-950/45 h-full flex flex-col transition-all duration-300 group relative">
            <div className="absolute top-2 left-4 md:top-3 md:left-5 pointer-events-none select-none z-0 overflow-hidden opacity-90 transition-all duration-700 ease-out group-hover:translate-x-3 group-hover:scale-105 group-hover:opacity-100 origin-left">
              <span className="insight-table-watermark whitespace-nowrap text-[36px] md:text-[46px] lg:text-[54px] leading-[0.8] font-black tracking-tighter">
                INSIGHT TABLE
              </span>
            </div>

            <CardHeader className="pb-3 bg-transparent p-5 sm:p-6 relative z-10">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-6 md:mt-7 w-full">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <CardTitle className="text-lg md:text-xl font-black tracking-tight leading-tight text-foreground">
                    Operational Insights &amp; Classification
                  </CardTitle>
                  {accountCheckResult.totalCount > 0 && (
                    <Badge
                      variant="outline"
                      className="text-[10px] font-black uppercase tracking-wider bg-sky-500/10 text-sky-600 dark:text-sky-300 border-sky-500/25 px-2 py-0.5"
                    >
                      {accountCheckResult.totalCount} Analyzed
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {accountCheckResult.totalCount > 0 && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 gap-1.5 text-xs font-bold border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 rounded-lg shadow-sm"
                        onClick={() => setShowAccountCheckHandoverModal(true)}
                        title="Open Executive Shift Handover & Escalation Summary"
                      >
                        <FileText className="h-3.5 w-3.5" /> Handover Report
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 gap-1.5 text-xs font-bold border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20 text-sky-700 dark:text-sky-300 rounded-lg shadow-sm"
                        onClick={() =>
                          copyTicketArray(
                            accountCheckResult.allRows.map((r) => r.ticket),
                            "tickets"
                          )
                        }
                      >
                        <Copy className="h-3.5 w-3.5" /> Copy All ({accountCheckResult.totalCount})
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 gap-1.5 text-xs font-bold border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 rounded-lg shadow-sm"
                        onClick={handleDownloadAccountCheckOutput}
                      >
                        <Download className="h-3.5 w-3.5" /> TSV
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-5 sm:p-6 pt-2 flex-1 flex flex-col min-h-0 gap-4 relative z-10">
              {accountCheckResult.totalCount === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 px-4 text-center rounded-2xl border border-dashed border-slate-200/80 dark:border-white/[0.08] bg-white/20 dark:bg-white/[0.01]">
                  <div className="h-12 w-12 rounded-2xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-500 mb-3 shadow-inner">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <h4 className="text-sm font-bold text-foreground">Awaiting SOQL Results</h4>
                  <p className="text-xs text-muted-foreground max-w-md mt-1 leading-relaxed">
                    Paste your Salesforce SOQL query results into Step 3 to analyze WorkOrders across Account
                    Group (NAMO vs NON-NAMO), Hierarchy (Parent vs Bundled Child), Approvals, MR, and Lifecycle
                    Status.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 p-3 px-4 rounded-2xl bg-white/40 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/[0.08] backdrop-blur-md shadow-xs">
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-blue-400 shadow-[0_0_8px_rgba(96,165,250,0.8)] shrink-0" />
                        <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1">
                          Group:
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={accountCheckResult.namoCount === 0}
                          onClick={() => copySegmentTickets("NAMO", (r) => r.accountGroupCategory === "NAMO")}
                          className="h-7 px-2.5 text-xs font-bold gap-1.5 text-blue-400 hover:bg-blue-500/10 hover:text-blue-300 rounded-lg disabled:opacity-40"
                          title="Click to copy NAMO tickets"
                        >
                          <Copy className="h-3 w-3" />
                          <span>NAMO ({accountCheckResult.namoCount})</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={accountCheckResult.nonNamoCount === 0}
                          onClick={() => copySegmentTickets("NON-NAMO", (r) => r.accountGroupCategory === "NON-NAMO")}
                          className="h-7 px-2.5 text-xs font-bold gap-1.5 text-slate-300 hover:bg-white/10 hover:text-white rounded-lg disabled:opacity-40"
                          title="Click to copy NON-NAMO tickets"
                        >
                          <Copy className="h-3 w-3" />
                          <span>NON-NAMO ({accountCheckResult.nonNamoCount})</span>
                        </Button>
                      </div>

                      <div className="hidden lg:block h-4 w-px bg-slate-200 dark:bg-white/10" />

                      <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-slate-400 shrink-0" />
                        <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1">
                          Hierarchy:
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={accountCheckResult.parentCount === 0}
                          onClick={() => copySegmentTickets("Parent", (r) => r.isParent)}
                          className="h-7 px-2.5 text-xs font-bold gap-1.5 text-blue-300 hover:bg-blue-500/10 hover:text-blue-200 rounded-lg disabled:opacity-40"
                          title="Click to copy Parent tickets"
                        >
                          <Copy className="h-3 w-3" />
                          <span>Parents ({accountCheckResult.parentCount})</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={accountCheckResult.childCount === 0}
                          onClick={() => copySegmentTickets("Child", (r) => r.isChild)}
                          className="h-7 px-2.5 text-xs font-bold gap-1.5 text-slate-300 hover:bg-white/10 hover:text-white rounded-lg disabled:opacity-40"
                          title="Click to copy Child tickets"
                        >
                          <Copy className="h-3 w-3" />
                          <span>Child ({accountCheckResult.childCount})</span>
                        </Button>
                      </div>

                      <div className="hidden lg:block h-4 w-px bg-slate-200 dark:bg-white/10" />

                      <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-blue-400 shadow-[0_0_8px_rgba(96,165,250,0.8)] shrink-0" />
                        <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1">
                          Flags:
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={accountCheckResult.approvalSentCount === 0}
                          onClick={() => copySegmentTickets("Approval Request", (r) => r.isApprovalSent)}
                          className="h-7 px-2.5 text-xs font-bold gap-1.5 text-slate-300 hover:bg-white/10 hover:text-white rounded-lg disabled:opacity-40"
                          title="Click to copy Approval Request tickets"
                        >
                          <Copy className="h-3 w-3" />
                          <span>Approval Request ({accountCheckResult.approvalSentCount})</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={accountCheckResult.mrCreatedCount === 0}
                          onClick={() => copySegmentTickets("MR Created", (r) => r.isMrCreated)}
                          className="h-7 px-2.5 text-xs font-bold gap-1.5 text-blue-300 hover:bg-blue-500/10 hover:text-blue-200 rounded-lg disabled:opacity-40"
                          title="Click to copy MR Created tickets"
                        >
                          <Copy className="h-3 w-3" />
                          <span>MR ({accountCheckResult.mrCreatedCount})</span>
                        </Button>
                      </div>

                      <div className="hidden lg:block h-4 w-px bg-slate-200 dark:bg-white/10" />

                      <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-slate-400 shrink-0" />
                        <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1">
                          Type:
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={accountCheckResult.pmsCount === 0}
                          onClick={() => copySegmentTickets("Auto PMS", (r) => r.isPms)}
                          className="h-7 px-2.5 text-xs font-bold gap-1.5 text-blue-400 hover:bg-blue-500/10 hover:text-blue-300 rounded-lg disabled:opacity-40"
                          title="Click to copy Auto PMS tickets"
                        >
                          <Copy className="h-3 w-3" />
                          <span>Auto PMS ({accountCheckResult.pmsCount})</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={accountCheckResult.nonPmsCount === 0}
                          onClick={() => copySegmentTickets("Non-PMS", (r) => !r.isPms)}
                          className="h-7 px-2.5 text-xs font-bold gap-1.5 text-slate-600 dark:text-slate-400 hover:bg-slate-500/10 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg disabled:opacity-40"
                          title="Click to copy Non-PMS tickets"
                        >
                          <Copy className="h-3 w-3" />
                          <span>Non-PMS ({accountCheckResult.nonPmsCount})</span>
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-1">
                    <div className="flex items-center gap-1 flex-wrap">
                      {(
                        [
                          { id: "all", label: "All", count: accountCheckResult.totalCount },
                          { id: "namo", label: "NAMO", count: accountCheckResult.namoCount },
                          { id: "non-namo", label: "NON-NAMO", count: accountCheckResult.nonNamoCount },
                          { id: "parent", label: "Parents", count: accountCheckResult.parentCount },
                          { id: "child", label: "Child", count: accountCheckResult.childCount },
                          { id: "approval", label: "Approval Request", count: accountCheckResult.approvalSentCount },
                          { id: "mr", label: "MR Created", count: accountCheckResult.mrCreatedCount },
                          { id: "pms", label: "Auto PMS", count: accountCheckResult.pmsCount },
                          { id: "non-pms", label: "Non-PMS", count: accountCheckResult.nonPmsCount },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setAccountCheckFilter(tab.id)}
                          className={cn(
                            "px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider transition-all flex items-center gap-1 whitespace-nowrap shrink-0",
                            accountCheckFilter === tab.id
                              ? "bg-sky-500 text-white shadow-sm"
                              : "bg-slate-100/80 dark:bg-white/[0.05] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                          )}
                        >
                          {tab.label}
                          <span
                            className={cn(
                              "px-1 py-0.5 rounded text-[9px] font-mono",
                              accountCheckFilter === tab.id ? "bg-white/20 text-white" : "bg-black/10 dark:bg-white/10"
                            )}
                          >
                            {tab.count}
                          </span>
                        </button>
                      ))}
                    </div>

                    <div className="relative sm:w-56">
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search ticket, group..."
                        value={accountCheckSearch}
                        onChange={(e) => setAccountCheckSearch(e.target.value)}
                        className="w-full pl-8 pr-3 py-1 text-xs rounded-lg border border-slate-200/80 dark:border-white/[0.1] bg-white/60 dark:bg-black/30 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-sky-500/50"
                      />
                    </div>
                  </div>

                  <div className="overflow-hidden">
                    <div className="max-h-[420px] overflow-auto">
                      <table className="w-full text-left text-xs font-mono border-collapse">
                        <thead className="sticky top-0 bg-slate-100/70 dark:bg-slate-950/60 backdrop-blur-md border-b border-slate-200/50 dark:border-white/[0.08] text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 z-10">
                          <tr>
                            <th className="py-2.5 px-3">Ticket Number</th>
                            <th className="py-2.5 px-3">Account Group</th>
                            <th className="py-2.5 px-3">Hierarchy</th>
                            <th className="py-2.5 px-3">Approvals &amp; MR</th>
                            <th className="py-2.5 px-3">PMS Type</th>
                            <th className="py-2.5 px-3">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/40 dark:divide-white/[0.05]">
                          {filteredAccountCheckRows.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="py-8 text-center text-slate-400 text-xs font-sans">
                                No matching WorkOrders found.
                              </td>
                            </tr>
                          ) : (
                            filteredAccountCheckRows.map((row, idx) => (
                              <tr
                                key={`acct-row-${row.ticket || row.id}-${idx}`}
                                className="hover:bg-white/[0.03] transition-colors group/row"
                              >
                                <td className="py-2.5 px-3 font-bold text-slate-800 dark:text-slate-200">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      navigator.clipboard.writeText(row.ticket);
                                      toast.success(`Copied ticket: ${row.ticket}`);
                                    }}
                                    className="flex items-center gap-1.5 hover:text-sky-400 transition-colors group-hover/row:underline text-left"
                                    title="Click to copy ticket"
                                  >
                                    <span
                                      className={cn(
                                        "h-1.5 w-1.5 rounded-full shrink-0",
                                        row.accountGroupCategory === "NAMO"
                                          ? "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]"
                                          : "bg-sky-400 shadow-[0_0_6px_rgba(56,189,248,0.8)]"
                                      )}
                                    />
                                    <span className="font-mono tracking-tight text-slate-800 dark:text-slate-200 font-bold">
                                      {row.ticket || "—"}
                                    </span>
                                    <Copy className="h-3 w-3 opacity-0 group-hover/row:opacity-60 transition-opacity text-slate-400 ml-0.5" />
                                  </button>
                                </td>
                                <td className="py-2.5 px-3">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span
                                      className={cn(
                                        "text-xs font-bold uppercase tracking-wider",
                                        row.accountGroupCategory === "NAMO"
                                          ? "text-emerald-500 dark:text-emerald-400"
                                          : row.accountGroupCategory === "NON-NAMO"
                                            ? "text-sky-500 dark:text-sky-400"
                                            : "text-slate-400"
                                      )}
                                    >
                                      {row.accountGroupCategory}
                                    </span>
                                    {row.accountGroup && (
                                      <span
                                        className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[140px]"
                                        title={row.accountGroup}
                                      >
                                        {row.accountGroup}
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="py-2.5 px-3">
                                  {row.isChild ? (
                                    <button
                                      type="button"
                                      className="inline-flex items-center gap-1 text-xs font-bold text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 hover:underline transition-colors text-left"
                                      onClick={() => {
                                        if (row.parentTicket) {
                                          navigator.clipboard.writeText(row.parentTicket);
                                          toast.success(`Copied parent ticket: ${row.parentTicket}`);
                                        }
                                      }}
                                      title={`Click to copy parent ticket: ${row.parentTicket || row.parentId}`}
                                    >
                                      <span className="text-purple-400/80">↳</span>
                                      <span>
                                        {row.parentTicket || (row.parentId ? `...${row.parentId.slice(-8)}` : "Child")}
                                      </span>
                                    </button>
                                  ) : (
                                    <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                                      Parent
                                    </span>
                                  )}
                                </td>
                                <td className="py-2.5 px-3">
                                  <div className="flex items-center gap-2 flex-wrap text-xs">
                                    {row.isApprovalSent && (
                                      <span className="font-bold text-orange-600 dark:text-orange-400">
                                        Approval Request
                                      </span>
                                    )}
                                    {row.isMrCreated && (
                                      <span className="font-bold text-rose-600 dark:text-rose-400">
                                        MR Created
                                      </span>
                                    )}
                                    {row.fgr && (
                                      <span className="font-semibold text-amber-600 dark:text-amber-400">
                                        FGR: {row.fgr}
                                      </span>
                                    )}
                                    {!row.isApprovalSent && !row.isMrCreated && !row.fgr && (
                                      <span className="text-slate-400 text-xs">—</span>
                                    )}
                                  </div>
                                </td>
                                <td className="py-2.5 px-3">
                                  <span
                                    className={cn(
                                      "text-xs font-bold uppercase tracking-wider",
                                      row.isPms ? "text-amber-600 dark:text-amber-400" : "text-slate-500 dark:text-slate-400"
                                    )}
                                  >
                                    {row.isPms ? "Auto PMS" : "Non-PMS"}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3">
                                  <span
                                    className={cn(
                                      "text-xs font-bold inline-flex items-center gap-1.5",
                                      row.status === "In Progress"
                                        ? "text-blue-600 dark:text-blue-400"
                                        : row.status === "Bundled"
                                          ? "text-purple-600 dark:text-purple-400"
                                          : row.status === "On Hold"
                                            ? "text-amber-600 dark:text-amber-400"
                                            : row.status === "Canceled" || row.status === "Cancelled"
                                              ? "text-rose-600 dark:text-rose-400"
                                              : "text-slate-600 dark:text-slate-400"
                                    )}
                                  >
                                    <span
                                      className={cn(
                                        "h-1.5 w-1.5 rounded-full shrink-0",
                                        row.status === "In Progress"
                                          ? "bg-blue-400 shadow-[0_0_6px_rgba(96,165,250,0.8)]"
                                          : row.status === "Bundled"
                                            ? "bg-purple-400 shadow-[0_0_6px_rgba(192,132,252,0.8)]"
                                            : row.status === "On Hold"
                                              ? "bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.8)]"
                                              : row.status === "Canceled" || row.status === "Cancelled"
                                                ? "bg-rose-400 shadow-[0_0_6px_rgba(251,113,133,0.8)]"
                                                : "bg-slate-400"
                                      )}
                                    />
                                    {row.status || "—"}
                                  </span>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {cancellationType !== "Account Check" && (
        <>
          <motion.div id="soql-step-cancel-4" variants={cardItemVariants} className="h-full flex flex-col 2xl:col-span-1">
            <Card className="overflow-hidden rounded-3xl border border-slate-200/50 bg-white/20 shadow-none backdrop-blur-md dark:border-white/10 dark:bg-slate-950/45 h-full flex flex-col transition-all duration-300 group relative">
              <div className="absolute top-2 left-4 md:top-3 md:left-5 pointer-events-none select-none z-0 opacity-100 transition-all duration-700 ease-out group-hover:translate-x-3 group-hover:scale-105 group-hover:opacity-100 origin-left">
                <span className="insight-table-watermark whitespace-nowrap text-[45px] md:text-[55px] lg:text-[65px] leading-[0.8] font-black tracking-tighter">
                  STEP 4
                </span>
              </div>
              <CardHeader className="pb-4 bg-transparent p-6 relative z-10">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mt-5 md:mt-6 w-full">
                  <div className="flex flex-wrap items-center gap-3">
                    <CardTitle className="text-lg md:text-xl font-black tracking-tight leading-tight text-foreground">
                      All Records
                    </CardTitle>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 px-2.5 text-[11px] font-bold border-sky-400/30 hover:border-sky-400 bg-sky-500/10 text-sky-600 dark:text-sky-300 rounded-lg shadow-sm gap-1 whitespace-nowrap shrink-0"
                      onClick={() => setShowDiscrepancyModal(true)}
                      disabled={parsedTickets.length === 0 && uniqueExecutableCancellationRows.length === 0}
                      title="Open Discrepancy Audit Diff Viewer"
                    >
                      <GitCompare className="h-3 w-3" /> Audit Diff
                    </Button>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {cancellationMissingTickets.length > 0 && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 gap-1.5 text-xs font-bold border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 rounded-lg shadow-sm"
                        onClick={handleCopyMissingTickets}
                        title="Copy list of tickets that were requested in Step 1 but not returned by Salesforce"
                      >
                        <Copy className="h-3.5 w-3.5" /> Copy Missing ({cancellationMissingTickets.length})
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 gap-2 text-xs font-bold hover:bg-blue-500/10 hover:text-blue-600 hover:border-blue-500/30 transition-all border-slate-200 dark:border-slate-700 rounded-lg shadow-sm"
                      onClick={() => handleCopy(cancellationCanceledOutput)}
                      disabled={uniqueExecutableCancellationRows.length === 0}
                    >
                      <Copy className="h-3.5 w-3.5" /> Copy All ({uniqueExecutableCancellationRows.length})
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 gap-2 text-xs font-bold hover:bg-emerald-500/10 hover:text-emerald-600 hover:border-emerald-500/30 transition-all border-slate-200 dark:border-slate-700 rounded-lg shadow-sm"
                      onClick={handleDownloadCancellationOutput}
                      disabled={uniqueExecutableCancellationRows.length === 0}
                    >
                      <Download className="h-3.5 w-3.5" /> TSV
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6 pt-5 flex-1 flex flex-col min-h-0 gap-4 relative z-10">
                <div className="flex flex-wrap items-center gap-2.5 text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
                  <span>
                    Pasted: {parsedTickets.length}
                    {ticketDuplicates.length > 0 ? ` (${cancellationUniqueRequestedTickets.length} unique)` : ""}
                  </span>
                  <span className="h-1 w-1 rounded-full bg-slate-300 dark:bg-slate-700" />
                  <span>Ready Rows: {uniqueExecutableCancellationRows.length}</span>
                  <span className="h-1 w-1 rounded-full bg-slate-300 dark:bg-slate-700" />
                  <span>Status: --</span>
                  {cancellationMissingTickets.length > 0 && (
                    <>
                      <span className="h-1 w-1 rounded-full bg-slate-300 dark:bg-slate-700" />
                      <span className="text-amber-500 font-extrabold">
                        {cancellationMissingTickets.length} not returned by SF
                      </span>
                    </>
                  )}
                </div>
                <div className="relative rounded-xl bg-transparent text-foreground flex flex-col min-h-[180px] flex-1 overflow-hidden border-transparent shadow-none">
                  {cancellationCanceledOutput ? (
                    <SOQLHighlighter
                      query={cancellationCanceledOutput}
                      className="overflow-auto whitespace-pre-wrap break-words p-0 font-mono text-xs leading-relaxed text-slate-800 dark:text-sky-200 min-h-[180px] max-h-[320px] selection:bg-blue-500/20 selection:text-blue-900 dark:selection:text-blue-100"
                    />
                  ) : (
                    <AnimatedStepPlaceholder
                      text="Output will be generated here based on your custom algorithm"
                      visible={true}
                    />
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div id="soql-step-cancel-5" variants={cardItemVariants} className="h-full flex flex-col 2xl:col-span-1">
            <Card className="overflow-hidden rounded-3xl border border-border/80 dark:border-white/[0.08] bg-card/50 dark:bg-[#0b0c10]/45 shadow-xl dark:shadow-[0_20px_50px_rgba(0,0,0,0.4)] backdrop-blur-md h-full flex flex-col transition-all duration-300 group relative">
              <div className="absolute top-2 left-4 md:top-3 md:left-5 pointer-events-none select-none z-0 opacity-100 transition-all duration-700 ease-out group-hover:translate-x-3 group-hover:scale-105 group-hover:opacity-100 origin-left">
                <span className="insight-table-watermark whitespace-nowrap text-[45px] md:text-[55px] lg:text-[65px] leading-[0.8] font-black tracking-tighter">
                  STEP 5
                </span>
              </div>
              <CardHeader className="pb-4 bg-transparent p-6 relative z-10">
                <div className="flex flex-1 items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="flex items-center gap-4">
                        <CardTitle className="mt-5 md:mt-6 text-lg md:text-xl font-black tracking-tight leading-tight text-foreground">
                          Paste Failed Results
                        </CardTitle>
                      </div>
                    </div>
                  </div>
                  <span className="font-black uppercase tracking-widest mt-1 shrink-0 text-[10px] text-muted-foreground">
                    OPTIONAL
                  </span>
                </div>
              </CardHeader>
              <CardContent className="p-6 pt-5 flex-1 flex flex-col min-h-0 gap-4 relative z-10">
                <div className="relative flex-1 flex flex-col min-h-[180px] rounded-2xl border border-border/70 dark:border-white/[0.08] bg-surface-recessed/60 dark:bg-black/25 backdrop-blur-sm overflow-hidden">
                  <AnimatedStepPlaceholder
                    text="Paste Salesforce SOQL result of FAILED tickets here..."
                    visible={!cancellationFailedInput}
                  />
                  <Textarea
                    placeholder=""
                    className="relative z-20 flex-1 min-h-[180px] font-mono text-xs leading-relaxed rounded-2xl border-transparent bg-transparent focus-visible:ring-0 focus-visible:border-transparent shadow-none p-4 resize-y text-foreground"
                    value={cancellationFailedInput}
                    onChange={(event) => setCancellationFailedInput(event.target.value)}
                  />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={cardItemVariants} className="col-span-full">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 sm:px-5 rounded-2xl border border-blue-500/30 bg-blue-500/[0.06] backdrop-blur-md">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0">
                  <FileSpreadsheet className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-xs sm:text-sm font-black text-foreground">
                      Excluded Tickets Insights Sheet (.xlsx)
                    </h4>
                    {totalStep5Excluded > 20 && (
                      <Badge className="bg-blue-600/20 text-blue-300 border-blue-400/40 text-[10px] font-black uppercase tracking-wider">
                        High Volume ({totalStep5Excluded} &gt; 20)
                      </Badge>
                    )}
                    <Badge variant="outline" className="text-[10px] font-bold border-blue-500/25 text-blue-400">
                      {totalStep5Excluded} Excluded
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
                    Multi-page Excel workbook with separate sheets for MR RAISED, Approval Pending,{" "}
                    {isNamo
                      ? "NON Namo tickets Found"
                      : cancellationType === "NON NAMO"
                        ? "NAMO tickets Found"
                        : "Auto PMS (Excluded)"}
                    , Child WorkOrders, and All Excluded. Common sheet for Email attachment &amp; Teams Post.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                onClick={handleDownloadStep5Excel}
                disabled={totalStep5Excluded === 0}
                size="sm"
                className="h-8 sm:h-9 px-4 text-xs font-bold gap-2 bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-500/20 rounded-xl whitespace-nowrap cursor-pointer shrink-0"
              >
                <FileSpreadsheet className="h-4 w-4" />
                <span>Download Excluded Sheet (.xlsx)</span>
              </Button>
            </div>
          </motion.div>

          <motion.div variants={cardItemVariants} className="min-w-0 h-full flex flex-col">
            <Card className="overflow-hidden rounded-3xl border border-border/80 dark:border-white/[0.08] bg-card/50 dark:bg-[#0b0c10]/45 shadow-xl dark:shadow-[0_20px_50px_rgba(0,0,0,0.4)] backdrop-blur-md h-full flex flex-col transition-all duration-300 group relative">
              <div className="absolute top-3 left-4 md:top-4 md:left-6 pointer-events-none select-none z-0 opacity-100 transition-all duration-700 ease-out group-hover:translate-x-3 group-hover:scale-105 group-hover:opacity-100 origin-left">
                <span className="insight-table-watermark whitespace-nowrap text-[40px] md:text-[50px] lg:text-[60px] leading-none font-black tracking-tighter">
                  FOR EMAIL
                </span>
              </div>
              <CardHeader className="pb-3 bg-transparent p-5 sm:p-6 relative z-10">
                <div className="flex flex-col gap-3 mt-6 md:mt-7 w-full min-w-0">
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <CardTitle className="text-lg md:text-xl font-black tracking-tight leading-tight text-foreground truncate">
                      Email Template Output
                    </CardTitle>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 w-full min-w-0">
                    <div className="inline-flex items-center p-0.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/[0.04] max-w-full">
                      {(
                        [
                          ["preview", "HTML Preview"],
                          ["text", "Plain Text"],
                        ] as const
                      ).map(([tabKey, label]) => (
                        <button
                          key={tabKey}
                          type="button"
                          onClick={() => setStep5EmailTab(tabKey)}
                          className={cn(
                            "px-2.5 py-1 text-xs font-bold rounded-md transition-all cursor-pointer whitespace-nowrap",
                            step5EmailTab === tabKey
                              ? "bg-white dark:bg-slate-800 text-sky-600 dark:text-sky-400 shadow-xs"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 ml-auto">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 px-2.5 gap-1.5 text-xs font-bold border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/20 text-blue-700 dark:text-blue-300 rounded-lg shadow-sm cursor-pointer whitespace-nowrap"
                        onClick={handleDownloadStep5Excel}
                        disabled={totalStep5Excluded === 0}
                        title="Download Multi-Sheet Excluded Tickets Excel (.xlsx) for Email Attachment"
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                        <span>Sheet (.xlsx)</span>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 px-3 gap-1.5 text-xs font-bold hover:bg-primary/10 hover:text-primary transition-all border-border/80 dark:border-white/[0.08] bg-card/80 dark:bg-[#06070a]/80 rounded-lg shadow-sm cursor-pointer whitespace-nowrap"
                        onClick={() => handleCopy(mailTemplateText, mailHtmlText)}
                        disabled={!mailTemplateText}
                      >
                        <Copy className="h-3.5 w-3.5 shrink-0" />
                        <span>Copy</span>
                      </Button>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-5 pt-3 sm:p-6 sm:pt-3 flex-1 flex flex-col min-h-0 relative z-10">
                <div className="rounded-xl bg-transparent text-foreground flex flex-col min-h-0 flex-1 overflow-hidden border-transparent shadow-none">
                  {step5EmailTab === "preview" && mailHtmlText ? (
                    <div className="step5-glass-preview overflow-auto bg-transparent text-slate-900 dark:text-slate-100 min-h-[160px] max-h-[360px] pr-1 select-text">
                      <div dangerouslySetInnerHTML={{ __html: mailHtmlText }} />
                    </div>
                  ) : (
                    <SOQLHighlighter
                      query={
                        mailTemplateText ||
                        "// Email template output will appear here after defining your custom algorithm"
                      }
                      className="overflow-auto whitespace-pre-wrap break-words p-0 font-mono text-xs leading-relaxed text-slate-800 dark:text-slate-200 min-h-[160px] max-h-[320px] selection:bg-blue-500/20 selection:text-blue-900 dark:selection:text-blue-100"
                    />
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={cardItemVariants} className="min-w-0 h-full flex flex-col">
            <Card className="overflow-hidden rounded-3xl border border-border/80 dark:border-white/[0.08] bg-card/50 dark:bg-[#0b0c10]/45 shadow-xl dark:shadow-[0_20px_50px_rgba(0,0,0,0.4)] backdrop-blur-md h-full flex flex-col transition-all duration-300 group relative">
              <div className="absolute top-3 left-4 md:top-4 md:left-6 pointer-events-none select-none z-0 opacity-100 transition-all duration-700 ease-out group-hover:translate-x-3 group-hover:scale-105 group-hover:opacity-100 origin-left">
                <span className="insight-table-watermark whitespace-nowrap text-[40px] md:text-[50px] lg:text-[60px] leading-none font-black tracking-tighter">
                  FOR POST
                </span>
              </div>
              <CardHeader className="pb-3 bg-transparent p-5 sm:p-6 relative z-10">
                <div className="flex flex-col gap-3 mt-6 md:mt-7 w-full min-w-0">
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <CardTitle className="text-lg md:text-xl font-black tracking-tight leading-tight text-foreground truncate">
                      Post Template Output
                    </CardTitle>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 w-full min-w-0">
                    <div className="inline-flex items-center p-0.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/[0.04] max-w-full">
                      {(
                        [
                          ["preview", "HTML Preview"],
                          ["text", "Plain Text"],
                        ] as const
                      ).map(([tabKey, label]) => (
                        <button
                          key={tabKey}
                          type="button"
                          onClick={() => setStep5PostTab(tabKey)}
                          className={cn(
                            "px-2.5 py-1 text-xs font-bold rounded-md transition-all cursor-pointer whitespace-nowrap",
                            step5PostTab === tabKey
                              ? "bg-white dark:bg-slate-800 text-sky-600 dark:text-sky-400 shadow-xs"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 ml-auto">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 px-2.5 gap-1.5 text-xs font-bold border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/20 text-blue-700 dark:text-blue-300 rounded-lg shadow-sm cursor-pointer whitespace-nowrap"
                        onClick={handleDownloadStep5Excel}
                        disabled={totalStep5Excluded === 0}
                        title="Download Multi-Sheet Excluded Tickets Excel (.xlsx) for Teams Post"
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                        <span>Sheet (.xlsx)</span>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 px-3 gap-1.5 text-xs font-bold hover:bg-primary/10 hover:text-primary transition-all border-border/80 dark:border-white/[0.08] bg-card/80 dark:bg-[#06070a]/80 rounded-lg shadow-sm cursor-pointer whitespace-nowrap"
                        onClick={() => handleCopy(postTemplateText, step5PostTab === "text" ? undefined : postHtmlText)}
                        disabled={!postTemplateText}
                      >
                        <Copy className="h-3.5 w-3.5 shrink-0" />
                        <span>Copy</span>
                      </Button>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-5 pt-3 sm:p-6 sm:pt-3 flex-1 flex flex-col min-h-0 relative z-10">
                <div className="rounded-xl bg-transparent text-foreground flex flex-col min-h-0 flex-1 overflow-hidden border-transparent shadow-none">
                  {step5PostTab === "preview" && postHtmlText ? (
                    <div className="step5-glass-preview overflow-auto bg-transparent text-slate-900 dark:text-slate-100 min-h-[160px] max-h-[360px] pr-1 select-text text-sm leading-relaxed [&_p]:mb-2.5 [&_p:last-child]:mb-0">
                      <div dangerouslySetInnerHTML={{ __html: postHtmlText }} />
                    </div>
                  ) : (
                    <SOQLHighlighter
                      query={
                        postTemplateText ||
                        "// Post template output will appear here after defining your custom algorithm"
                      }
                      className="overflow-auto whitespace-pre-wrap break-words p-0 font-mono text-xs leading-relaxed text-slate-800 dark:text-slate-200 min-h-[160px] max-h-[320px] selection:bg-indigo-500/20 selection:text-indigo-900 dark:selection:text-indigo-100"
                    />
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {cancellationUpdateDebug && (
            <motion.div variants={cardItemVariants} className="min-w-0 h-full flex flex-col col-span-full">
              <Card className="overflow-hidden rounded-3xl border border-border/80 dark:border-white/[0.08] bg-card/50 dark:bg-[#0b0c10]/45 shadow-xl dark:shadow-[0_20px_50px_rgba(0,0,0,0.4)] backdrop-blur-md h-full flex flex-col transition-all duration-300 group relative">
                <CardHeader className="pb-4 bg-transparent p-6 relative z-10">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-500/10 text-muted-foreground shadow-inner">
                        <Filter className="h-5 w-5" />
                      </div>
                      <CardTitle className="text-base font-black tracking-tight text-foreground">
                        Cancellation Execution Summary
                      </CardTitle>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 gap-2 text-xs font-bold hover:bg-surface-elevated transition-all border-border/80 dark:border-white/[0.08] bg-card/80 dark:bg-[#06070a]/80 rounded-lg shadow-sm shrink-0 whitespace-nowrap"
                      onClick={() => handleCopy(cancellationUpdateDebug)}
                    >
                      <Copy className="h-3.5 w-3.5" /> Copy
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="p-6 pt-5 flex-1 flex flex-col min-h-0 relative z-10">
                  <div className="rounded-xl bg-transparent text-foreground flex flex-col min-h-0 flex-1 overflow-hidden border-transparent shadow-none">
                    <SOQLHighlighter
                      query={cancellationUpdateDebug}
                      className="overflow-auto whitespace-pre-wrap break-words p-0 font-mono text-xs leading-relaxed text-slate-800 dark:text-slate-200 max-h-[280px] min-h-0 selection:bg-slate-500/20 selection:text-slate-900 dark:selection:text-slate-100"
                    />
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </>
      )}
    </>
  );
}
