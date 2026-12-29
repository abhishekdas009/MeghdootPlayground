"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { PasteResultCard } from "@/components/soql/paste-result-card";
import { QueryPreviewCard } from "@/components/soql/query-preview-card";
import { SOQLStep1Card, type UploadSummaryInfo } from "@/components/soql/soql-step1-card";
import { AssetTransferStep1Card } from "@/components/soql/asset-transfer-step1-card";
import { SOQLWorkflowStepper, type SOQLWorkflowStep } from "@/components/soql/soql-workflow-stepper";
import { StatPill } from "@/components/soql/stat-pill";
import { TemplatePicker } from "@/components/soql/template-picker";
import { cardContainerVariants, cardItemVariants } from "@/components/soql/soql-motion";
import { type ChildDetailsDispatchTab } from "@/components/soql/child-details-dispatch-card";
import {
  buildChildDetailsEmailHtml,
  buildChildDetailsEmailText,
  buildChildDetailsPostText,
  cleanChildDetailsCell,
  resolveChildDetailsDispatchRecords,
  type ChildDetailsDispatchRecord,
  type ChildDetailsDispatchStyle,
} from "@/lib/child-details-dispatch";
import {
  processAccountCheckClassification,
  processAlgo1CcoStep3Classification,
  processAlgo1TicketClassification,
  processAlgo2NamoClassification,
  processAlgo3NonNamoClassification,
  parseCancellationFailedResults,
  type AccountCheckResult,
  type AccountCheckRow,
  type CcoAlgoResult,
  type NamoAlgo2Result,
  type NonNamoAlgo3Result,
} from "@/lib/cancellation-algo";
import {
  buildTSVRow,
  hasOneSeriesSapCustomerId,
  parseAccountResult,
  parseAssetResult,
  parseAssetTransferPairs,
  parseCaseIds,
  parseComponentIds,
  SALESFORCE_ID_REGEX,
} from "@/lib/parsers";
import {
  buildBalancedAssignments,
  buildCancellationSOQLBatchDescriptors,
  buildCaseAssignmentOutput,
  buildCaseAssignmentRows,
  buildPendingAsciiTable,
  buildPendingHtmlTable,
  buildQuantityConfig,
  buildQuantityWiseAssignments,
  cleanTicket,
  computeCancellationBatchSyncStatus,
  defaultTemplates,
  downloadTextFile,
  formatSOQLValues,
  getDefaultCaseOwners,
  getTicketStats,
  isValidOwnerRecord,
  mergeCancellationBatchPaste,
  requestJson,
  transformStatus,
  type CancellationBatchPasteEntry,
  type CancellationBatchDescriptor,
  type CancellationBatchSyncStatus,
  type CancellationExecutionRow,
  type CaseAssignmentResult,
  type CaseAssignMode,
  type CaseOwner,
  type CumulativeLoadMap,
  type DiscrepancyDiffItem,
  type PendingTransferException,
  type QuantityOwnerConfig,
  type RoundRobinHistoryEntry,
  type Template,
} from "@/lib/soql-generator-utils";
import { dashboardStore } from "@/lib/dashboard-store";
import { trackDashboardEvent } from "@/lib/dashboard-tracker";
import { useUIStore } from "@/store/ui-store";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  ArrowRightLeft,
  CalendarClock,
  CheckCircle2,
  CornerRightUp,
  Database,
  FileWarning,
  PlayCircle,
  Star,
  Terminal,
  Trash2,
  Users,
  Wrench,
} from "lucide-react";

// Temporarily disable only the Asset Transfer workflow while maintenance is underway.
// Flip to `false` once the fix is deployed to restore normal Asset Transfer behavior.
const ASSET_TRANSFER_MAINTENANCE = true;

const ChildDetailsWorkspace = dynamic(() =>
  import("@/components/soql/child-details-workspace").then((m) => m.ChildDetailsWorkspace)
);
const AssetTransferWorkspace = dynamic(() =>
  import("@/components/soql/asset-transfer-workspace").then((m) => m.AssetTransferWorkspace)
);
const CancellationWorkspace = dynamic(() =>
  import("@/components/soql/cancellation-workspace").then((m) => m.CancellationWorkspace)
);
const CaseAssignWorkspace = dynamic(() =>
  import("@/components/soql/case-assign-workspace").then((m) => m.CaseAssignWorkspace)
);
const DiscrepancyAuditDiffModal = dynamic(() =>
  import("@/components/soql/discrepancy-audit-diff-modal").then((m) => m.DiscrepancyAuditDiffModal)
);
const AccountCheckHandoverModal = dynamic(() =>
  import("@/components/soql/account-check-handover-modal").then((m) => m.AccountCheckHandoverModal)
);
const CancellationHandoverModal = dynamic(() =>
  import("@/components/soql/cancellation-handover-modal").then((m) => m.CancellationHandoverModal)
);

const EMPTY_CCO_RESULT: CcoAlgoResult = {
  allTickets: [],
  ccoCancellationTickets: [],
  autoPmsTickets: [],
  parentWorkOrderTickets: [],
  completedOrCanceledTickets: [],
  canceledTickets: [],
  completedTickets: [],
  approvalPendingTickets: [],
  mrCreatedTickets: [],
  allRecords: [],
  allSkippedTickets: [],
  ccoMailOutputText: "",
  ccoMailOutputHtml: "",
  ccoPostOutputText: "",
  ccoPostOutputHtml: "",
  excludedSegmentText: "",
  excludedSegmentHtml: "",
};

const EMPTY_NAMO_RESULT: NamoAlgo2Result = {
  allAutoPmsTickets: [],
  namoCancellationTickets: [],
  nonNamoTickets: [],
  parentWorkOrderTickets: [],
  completedOrCanceledTickets: [],
  canceledTickets: [],
  completedTickets: [],
  unclassifiedTickets: [],
  approvalPendingTickets: [],
  mrCreatedTickets: [],
  nonAutoPmsTickets: [],
  allRecords: [],
  allSkippedTickets: [],
  nonNamoMailSegmentText: "",
  nonNamoMailSegmentHtml: "",
  nonNamoPostSegmentText: "",
  nonNamoPostSegmentHtml: "",
  excludedSegmentText: "",
  excludedSegmentHtml: "",
  namoMailOutputText: "",
  namoMailOutputHtml: "",
  namoPostOutputText: "",
  namoPostOutputHtml: "",
};

const EMPTY_NON_NAMO_RESULT: NonNamoAlgo3Result = {
  allAutoPmsTickets: [],
  nonNamoCancellationTickets: [],
  namoTickets: [],
  parentWorkOrderTickets: [],
  completedOrCanceledTickets: [],
  canceledTickets: [],
  completedTickets: [],
  unclassifiedTickets: [],
  approvalPendingTickets: [],
  mrCreatedTickets: [],
  nonAutoPmsTickets: [],
  allRecords: [],
  allSkippedTickets: [],
  namoMailSegmentText: "",
  namoMailSegmentHtml: "",
  namoPostSegmentText: "",
  namoPostSegmentHtml: "",
  excludedSegmentText: "",
  excludedSegmentHtml: "",
  nonNamoMailOutputText: "",
  nonNamoMailOutputHtml: "",
  nonNamoPostOutputText: "",
  nonNamoPostOutputHtml: "",
};

const EMPTY_ACCOUNT_CHECK_RESULT: AccountCheckResult = {
  totalCount: 0,
  allRows: [],
  namoCount: 0,
  nonNamoCount: 0,
  unclassifiedGroupCount: 0,
  parentCount: 0,
  childCount: 0,
  pmsCount: 0,
  nonPmsCount: 0,
  approvalSentCount: 0,
  mrCreatedCount: 0,
};

export default function SOQLGeneratorPage() {
  const [tsResultPaste, setTsResultPaste] = React.useState("");
  const [saResultPaste, setSaResultPaste] = React.useState("");
  const [templates, setTemplates] = React.useState<Template[]>(defaultTemplates);
  const [selectedTemplate, setSelectedTemplate] = React.useState<string>("13");
  const [libraryLoadState, setLibraryLoadState] = React.useState<"idle" | "loading" | "ready" | "error">("idle");
  const [ticketsInput, setTicketsInput] = React.useState("");
  const [favourites, setFavourites] = React.useState<Set<string>>(new Set(["1"]));
  const [tsBatchIndex, setTsBatchIndex] = React.useState(0);
  const [saBatchIndex, setSaBatchIndex] = React.useState(0);
  const [otherBatchIndex, setOtherBatchIndex] = React.useState(0);
  const [generatedAtLeastOnce, setGeneratedAtLeastOnce] = React.useState(false);

  const [assetTransferInput, setAssetTransferInput] = React.useState("");
  const [, setCancellationInputMode] = React.useState<"manual" | "upload">(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("soql_input_mode_cancellation");
      if (saved === "manual" || saved === "upload") return saved;
    }
    return "manual";
  });
  const [assetTransferInputMode, setAssetTransferInputMode] = React.useState<"manual" | "upload">(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("soql_input_mode_asset_transfer");
      if (saved === "manual" || saved === "upload") return saved;
    }
    return "manual";
  });

  const changeCancellationInputMode = React.useCallback((mode: "manual" | "upload") => {
    setCancellationInputMode(mode);
    if (typeof window !== "undefined") {
      localStorage.setItem("soql_input_mode_cancellation", mode);
    }
  }, []);

  const changeAssetTransferInputMode = React.useCallback((mode: "manual" | "upload") => {
    setAssetTransferInputMode(mode);
    if (typeof window !== "undefined") {
      localStorage.setItem("soql_input_mode_asset_transfer", mode);
    }
  }, []);

  const [assetSOQLResult, setAssetSOQLResult] = React.useState("");
  const [accountSOQLResult, setAccountSOQLResult] = React.useState("");
  const [childDetailsInput, setChildDetailsInput] = React.useState("");

  const customChildDetailsProcessor = React.useMemo(() => {
    if (!childDetailsInput.trim()) {
      return { output: "", count: 0, skipped: 0, records: [] as ChildDetailsDispatchRecord[] };
    }

    const lines = childDetailsInput.trim().split("\n");
    const outputLines: string[] = [`"_"\t"Id"\t"AccountId"\t"ParentId"\t"RecordTypeId"`];
    const headerCols = (lines[0] || "").split("\t").map((col) => cleanChildDetailsCell(col).toLowerCase());
    const componentColIdx = headerCols.findIndex((col) => col === "component_id__c" || col === "component id");
    const accountColIdx = headerCols.findIndex(
      (col) => col === "parent.accountid" || col === "accountid" || col === "account id"
    );
    let count = 0;
    let skipped = 0;
    const records: ChildDetailsDispatchRecord[] = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      if (!line || !line.trim()) continue;
      const cols = line.split("\t");
      if (cols.length < 6) {
        skipped++;
        continue;
      }
      const underscore = cols[0] || "";
      const id = cols[1] || "";
      const accountId = cols[4] || "";
      if (underscore.includes("_") && id.includes("Id")) continue;
      if (!underscore.toLowerCase().includes("asset")) {
        skipped++;
        continue;
      }
      const parentId = '""';
      const recordTypeId = '"012Ny0000003SvrIAE"';
      outputLines.push(`${underscore}\t${id}\t${accountId}\t${parentId}\t${recordTypeId}`);
      count++;
      records.push({
        componentId: componentColIdx >= 0 ? cleanChildDetailsCell(cols[componentColIdx] || "") : "",
        assetId: cleanChildDetailsCell(id),
        accountId: cleanChildDetailsCell((accountColIdx >= 0 ? cols[accountColIdx] : accountId) || ""),
      });
    }

    return { output: outputLines.join("\n"), count, skipped, records };
  }, [childDetailsInput]);

  const [transferOutput, setTransferOutput] = React.useState("");
  const [transferDebug, setTransferDebug] = React.useState("");
  const [transferModeTab, setTransferModeTab] = React.useState<"email" | "post" | "debug">("email");
  const [transferSuccessfulPairs, setTransferSuccessfulPairs] = React.useState<
    Array<{ componentId: string; newCid: string }>
  >([]);
  const [transferPendingExceptions, setTransferPendingExceptions] = React.useState<PendingTransferException[]>([]);
  const [customTransferEmail, setCustomTransferEmail] = React.useState<string | null>(null);
  const [customTransferPost, setCustomTransferPost] = React.useState<string | null>(null);
  const [transferListStyle, setTransferListStyle] = React.useState<"tabular" | "numbered" | "bullets">("tabular");

  const [childDetailsModeTab, setChildDetailsModeTab] = React.useState<ChildDetailsDispatchTab>("email");
  const [childDetailsListStyle, setChildDetailsListStyle] = React.useState<ChildDetailsDispatchStyle>("tabular");
  const [customChildDetailsEmail, setCustomChildDetailsEmail] = React.useState<string | null>(null);
  const [customChildDetailsPost, setCustomChildDetailsPost] = React.useState<string | null>(null);

  const [cancellationExecutionInput, setCancellationExecutionInput] = React.useState("");
  const cancellationExecutionInputRef = React.useRef("");
  React.useEffect(() => {
    cancellationExecutionInputRef.current = cancellationExecutionInput;
  }, [cancellationExecutionInput]);
  const [cancellationPastedBatches, setCancellationPastedBatches] = React.useState<CancellationBatchPasteEntry[]>([]);
  const [cancellationFailedInput, setCancellationFailedInput] = React.useState("");
  const [cancellationType, setCancellationType] = React.useState<"CCO" | "NAMO" | "NON NAMO" | "Account Check">("CCO");
  const [accountCheckFilter, setAccountCheckFilter] = React.useState<
    "all" | "namo" | "non-namo" | "parent" | "child" | "approval" | "mr" | "pms" | "non-pms"
  >("all");
  const [accountCheckSearch, setAccountCheckSearch] = React.useState("");
  const [batchSize, setBatchSize] = React.useState(400);
  const [cancellationStoredRows, setCancellationStoredRows] = React.useState<CancellationExecutionRow[]>([]);
  const [cancellationExecutionBatchIndex, setCancellationExecutionBatchIndex] = React.useState(0);
  const [showDiscrepancyModal, setShowDiscrepancyModal] = React.useState(false);
  const [showAccountCheckHandoverModal, setShowAccountCheckHandoverModal] = React.useState(false);
  const [showCancellationHandoverModal, setShowCancellationHandoverModal] = React.useState(false);
  const [step5EmailTab, setStep5EmailTab] = React.useState<"preview" | "text">("preview");
  const [step5PostTab, setStep5PostTab] = React.useState<"preview" | "text">("preview");

  const [caseAssignOutput, setCaseAssignOutput] = React.useState("");
  const [caseAssignmentResult, setCaseAssignmentResult] = React.useState<CaseAssignmentResult | null>(null);
  const [caseAssignMode, setCaseAssignMode] = React.useState<CaseAssignMode>("equal");
  const [roundRobinPointer, setRoundRobinPointer] = React.useState<number>(0);
  const [roundRobinHistory, setRoundRobinHistory] = React.useState<RoundRobinHistoryEntry[]>([]);
  const [cumulativeLoad, setCumulativeLoad] = React.useState<CumulativeLoadMap>({});
  const [caseOwners, setCaseOwners] = React.useState<CaseOwner[]>([]);
  const [caseOwnerLoadState, setCaseOwnerLoadState] = React.useState<"idle" | "loading" | "ready" | "error">("idle");
  const [caseOwnerAction, setCaseOwnerAction] = React.useState<string | null>(null);
  const [selectedOwnerIds, setSelectedOwnerIds] = React.useState<string[]>([]);
  const [quantityOwnerConfigs, setQuantityOwnerConfigs] = React.useState<QuantityOwnerConfig[]>([]);
  const [ownerForm, setOwnerForm] = React.useState({ name: "", ownerId: "" });
  const [editingOwnerRecordId, setEditingOwnerRecordId] = React.useState<string | null>(null);

  const [uploadState, setUploadState] = React.useState<
    "idle" | "reading" | "scanning" | "validating" | "success" | "error"
  >("idle");
  const [isDragging, setIsDragging] = React.useState(false);
  const [uploadSummary, setUploadSummary] = React.useState<UploadSummaryInfo | null>(null);
  const [missingCases, setMissingCases] = React.useState<string[]>([]);
  const [autoRunPending, setAutoRunPending] = React.useState(false);

  const dragCounterRef = React.useRef(0);

  const activeTemplate = templates.find((template) => template.id === selectedTemplate);
  const defaultTemplateCount = React.useMemo(
    () => templates.filter((template) => template.source !== "library").length,
    [templates]
  );
  const libraryTemplateCount = React.useMemo(
    () => templates.filter((template) => template.source === "library").length,
    [templates]
  );

  const isTS = selectedTemplate === "1";
  const isSA = selectedTemplate === "2";
  const isAssetTransfer =
    selectedTemplate === "3" ||
    (activeTemplate?.source !== "library" && (activeTemplate?.name?.toLowerCase()?.includes("transfer") ?? false)) ||
    activeTemplate?.type === "asset-transfer";
  const isChildDetailsToParent = selectedTemplate === "20" || activeTemplate?.type === "child-details-to-parent";
  const isCaseAssign = selectedTemplate === "4";
  const isCancellation =
    selectedTemplate === "13" ||
    selectedTemplate === "14" ||
    selectedTemplate === "19" ||
    (activeTemplate?.name?.toLowerCase()?.includes("cancellation") ?? false) ||
    (activeTemplate?.name?.toLowerCase()?.includes("cancel") ?? false);
  const isUpdateAcceptedAndNone =
    selectedTemplate === "1" || (activeTemplate?.name?.toLowerCase()?.includes("update accepted and none") ?? false);

  const step1TargetPlaceholder = React.useMemo(() => {
    if (isCancellation) {
      if (cancellationType === "NON NAMO") return "Paste Auto PMS ticket numbers for NON PMS cancelation only";
      if (cancellationType === "NAMO") return "Paste Auto PMS ticket numbers for NAMO cancellation only";
      if (cancellationType === "Account Check") return "Paste all ticket numbers for Account Check (PMS & NON-PMS)";
      return "Paste all ticket numbers for CCO cancellation";
    }
    if (activeTemplate?.category === "Asset") return "Paste component IDs here...";
    return "Paste ticket numbers here...";
  }, [isCancellation, cancellationType, activeTemplate?.category]);

  const [placeholderSubIndex, setPlaceholderSubIndex] = React.useState(0);
  const [placeholderIsDeleting, setPlaceholderIsDeleting] = React.useState(false);
  const [placeholderBlink, setPlaceholderBlink] = React.useState(true);

  React.useEffect(() => {
    const timer = setInterval(() => setPlaceholderBlink((prev) => !prev), 500);
    return () => clearInterval(timer);
  }, []);

  React.useEffect(() => {
    setPlaceholderSubIndex(0);
    setPlaceholderIsDeleting(false);
  }, [step1TargetPlaceholder]);

  React.useEffect(() => {
    if (placeholderSubIndex === step1TargetPlaceholder.length && !placeholderIsDeleting) {
      const timeout = setTimeout(() => setPlaceholderIsDeleting(true), 4000);
      return () => clearTimeout(timeout);
    }
    if (placeholderSubIndex === 0 && placeholderIsDeleting) {
      setPlaceholderIsDeleting(false);
      const timeout = setTimeout(() => setPlaceholderSubIndex(1), 400);
      return () => clearTimeout(timeout);
    }
    const timer = setTimeout(
      () => setPlaceholderSubIndex((prev) => prev + (placeholderIsDeleting ? -1 : 1)),
      placeholderIsDeleting ? 25 : 55
    );
    return () => clearTimeout(timer);
  }, [placeholderSubIndex, placeholderIsDeleting, step1TargetPlaceholder]);

  const refreshCaseOwners = React.useCallback(async () => {
    setCaseOwnerLoadState("loading");
    try {
      const data = await requestJson<{ owners: unknown[] }>("/api/case-owners");
      const owners = Array.isArray(data.owners) ? data.owners.filter(isValidOwnerRecord) : [];
      setCaseOwners(owners);
      setCaseOwnerLoadState("ready");
    } catch (error) {
      setCaseOwnerLoadState("error");
      toast.error(error instanceof Error ? error.message : "Unable to load employee master");
    }
  }, []);

  const syncCaseOwnersFromTable = useUIStore((s) => s.syncCaseOwnersFromTable);

  React.useEffect(() => {
    refreshCaseOwners();
  }, [refreshCaseOwners]);

  React.useEffect(() => {
    if (caseOwnerLoadState !== "ready") return;
    syncCaseOwnersFromTable(caseOwners);
  }, [caseOwners, caseOwnerLoadState, syncCaseOwnersFromTable]);

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const storedPointer = localStorage.getItem("caseAssignmentRoundRobin");
        if (storedPointer) setRoundRobinPointer(parseInt(storedPointer, 10) || 0);
        const storedHistory = localStorage.getItem("caseAssignmentHistory");
        if (storedHistory) setRoundRobinHistory(JSON.parse(storedHistory));
        const storedLoad = localStorage.getItem("caseAssignmentCumulativeLoad");
        if (storedLoad) setCumulativeLoad(JSON.parse(storedLoad));
      } catch (e) {
        console.error("Failed to parse round robin localStorage state", e);
      }
    }
  }, []);

  const refreshSOQLLibrary = React.useCallback(async () => {
    setLibraryLoadState("loading");
    try {
      const data = await requestJson<{
        queries: Array<{
          id: string;
          label: string;
          category: string;
          soql: string;
          favourite: boolean;
          usageCount: number;
        }>;
      }>("/api/soql-library");

      const defaultNames = new Set(defaultTemplates.map((t) => t.name.toLowerCase()));
      const libraryTemplates = data.queries
        .filter((query) => query.label && query.category && query.soql)
        .filter((query) => !defaultNames.has(query.label.toLowerCase()))
        .map((query) => ({
          id: `library:${query.id}`,
          name: query.label,
          category: query.category,
          soql: query.soql,
          favourite: query.favourite,
          source: "library" as const,
          usageCount: query.usageCount,
        }));

      setTemplates([...defaultTemplates, ...libraryTemplates]);
      setLibraryLoadState("ready");
    } catch (error) {
      setTemplates(defaultTemplates);
      setLibraryLoadState("error");
      toast.error(error instanceof Error ? error.message : "Unable to load SOQL library");
    }
  }, []);

  React.useEffect(() => {
    refreshSOQLLibrary();
  }, [refreshSOQLLibrary]);

  const activeCaseOwners = React.useMemo(() => {
    const ownerIds = new Set<string>();
    return caseOwners.filter((owner) => {
      const normalizedOwnerId = owner.ownerId.trim();
      if (!owner.isActive || !normalizedOwnerId || ownerIds.has(normalizedOwnerId)) return false;
      ownerIds.add(normalizedOwnerId);
      return true;
    });
  }, [caseOwners]);

  React.useEffect(() => {
    setSelectedOwnerIds(activeCaseOwners.map((owner) => owner.ownerId));
    setQuantityOwnerConfigs((previous) => {
      const previousMap = new Map(previous.map((item) => [item.ownerId, item]));
      return activeCaseOwners.map((owner) => {
        const existing = previousMap.get(owner.ownerId);
        return {
          id: owner.id,
          name: owner.name,
          ownerId: owner.ownerId,
          selected: existing?.selected ?? true,
          quantity: existing?.quantity ?? "",
        };
      });
    });
  }, [activeCaseOwners]);

  const parseTickets = React.useCallback((input: string): string[] => {
    if (!input.trim()) return [];
    return input
      .split(/[\n\r,\t]+/)
      .map((ticket) => cleanTicket(ticket))
      .filter((ticket) => ticket.length > 0);
  }, []);

  const formatTicketsForSOQL = React.useCallback((tickets: string[]): string => formatSOQLValues(tickets), []);

  const parsedCaseIds = React.useMemo(() => parseCaseIds(ticketsInput), [ticketsInput]);
  const parsedTickets = React.useMemo(
    () => (isCaseAssign ? parsedCaseIds : parseTickets(ticketsInput)),
    [isCaseAssign, parseTickets, parsedCaseIds, ticketsInput]
  );

  const cancellationUniqueRequestedTickets = React.useMemo(
    () => Array.from(new Set(parsedTickets.map(cleanTicket).filter(Boolean))),
    [parsedTickets]
  );

  const ticketDuplicates = React.useMemo(() => {
    const counts = new Map<string, number>();
    parsedTickets.forEach((t) => {
      const k = cleanTicket(t);
      counts.set(k, (counts.get(k) || 0) + 1);
    });
    const dupes: string[] = [];
    counts.forEach((count, t) => {
      if (count > 1) dupes.push(t);
    });
    return dupes;
  }, [parsedTickets]);

  const inputBatchSize = batchSize;
  const inputBatchCount = parsedTickets.length > 0 ? Math.ceil(parsedTickets.length / inputBatchSize) : 0;
  const ticketStats = React.useMemo(() => getTicketStats(parsedTickets), [parsedTickets]);
  const assetPairs = React.useMemo(() => parseAssetTransferPairs(assetTransferInput), [assetTransferInput]);

  const activeTransferPairs = React.useMemo(
    () => (transferSuccessfulPairs.length > 0 ? transferSuccessfulPairs : assetPairs),
    [transferSuccessfulPairs, assetPairs]
  );

  const defaultTransferEmail = React.useMemo(() => {
    if (activeTransferPairs.length === 0 && transferPendingExceptions.length === 0) return "";
    const hasCompleted = activeTransferPairs.length > 0;
    const hasPending = transferPendingExceptions.length > 0;
    const lines: string[] = ["Hi Team,", ""];

    if (transferListStyle === "tabular") {
      if (hasCompleted && hasPending) {
        lines.push("Please find below the asset transfer status:", "", "1. Asset Transfer Completed", "");
        activeTransferPairs.forEach((pair) => {
          lines.push(`Component ID ${pair.componentId} has been successfully transferred to Customer ID ${pair.newCid}.`);
        });
        lines.push(
          "",
          "Please find below the asset transfer status for the respective Component IDs:",
          "",
          buildPendingAsciiTable(transferPendingExceptions),
          "",
          "Please take the necessary action for the pending cases accordingly."
        );
      } else if (hasPending && !hasCompleted) {
        lines.push(
          "Please find below the asset transfer status for the respective Component IDs:",
          "",
          buildPendingAsciiTable(transferPendingExceptions),
          "",
          "Please take the necessary action for the pending cases accordingly."
        );
      } else {
        lines.push("Please find below the asset transfer status:", "", "1. Asset Transfer Completed", "");
        activeTransferPairs.forEach((pair) => {
          lines.push(`Component ID ${pair.componentId} has been successfully transferred to Customer ID ${pair.newCid}.`);
        });
        lines.push("", "Please consider the above updates and take the necessary action accordingly.");
      }
      return lines.join("\n");
    }

    if (transferListStyle === "numbered") {
      lines.push("Please find below the asset transfer status:", "");
      let sectionNumber = 1;
      if (hasCompleted) {
        lines.push(`${sectionNumber}. Asset Transfer Completed`, "");
        activeTransferPairs.forEach((pair) => {
          lines.push(`Component ID ${pair.componentId} has been successfully transferred to Customer ID ${pair.newCid}.`);
        });
        lines.push("");
        sectionNumber++;
      }
      const draftItems = transferPendingExceptions.filter((e) => e.status === "Draft");
      if (draftItems.length > 0) {
        lines.push(`${sectionNumber}. Draft – Asset Registration Pending`, "");
        draftItems.forEach((item) => {
          lines.push(
            `Component ID ${item.componentId} – Kindly coordinate with the SSG Team to complete the asset registration before proceeding with the asset transfer.`
          );
        });
        lines.push("");
        sectionNumber++;
      }
      const amcItems = transferPendingExceptions.filter((e) => e.status === "AMC");
      if (amcItems.length > 0) {
        lines.push(`${sectionNumber}. AMC – Asset Transfer Pending`, "");
        amcItems.forEach((item) => {
          lines.push(
            `Component ID ${item.componentId} – Kindly coordinate with the CBO Team to complete the asset transfer.`
          );
        });
        lines.push("");
      }
      lines.push("Please consider the above updates and take the necessary action accordingly.");
      return lines.join("\n");
    }

    lines.push("Please find below the asset transfer status:", "");
    if (hasCompleted) {
      lines.push("• Asset Transfer Completed:");
      activeTransferPairs.forEach((pair) => {
        lines.push(`  - Component ID ${pair.componentId} has been successfully transferred to Customer ID ${pair.newCid}.`);
      });
      lines.push("");
    }
    const draftItems = transferPendingExceptions.filter((e) => e.status === "Draft");
    if (draftItems.length > 0) {
      lines.push("• Draft – Asset Registration Pending:");
      draftItems.forEach((item) => {
        lines.push(
          `  - Component ID ${item.componentId} – Kindly coordinate with the SSG Team to complete the asset registration before proceeding with the asset transfer.`
        );
      });
      lines.push("");
    }
    const amcItems = transferPendingExceptions.filter((e) => e.status === "AMC");
    if (amcItems.length > 0) {
      lines.push("• AMC – Asset Transfer Pending:");
      amcItems.forEach((item) => {
        lines.push(
          `  - Component ID ${item.componentId} – Kindly coordinate with the CBO Team to complete the asset transfer.`
        );
      });
      lines.push("");
    }
    lines.push("Please consider the above updates and take the necessary action accordingly.");
    return lines.join("\n");
  }, [activeTransferPairs, transferPendingExceptions, transferListStyle]);

  const defaultTransferPost = React.useMemo(() => {
    if (activeTransferPairs.length === 0 && transferPendingExceptions.length === 0) return "";
    const lines: string[] = ["Hi Team,", ""];
    if (activeTransferPairs.length > 0) {
      lines.push("Asset Transfer Completed:");
      activeTransferPairs.forEach((pair) => {
        lines.push(`- Component ID ${pair.componentId} transferred to Customer ID ${pair.newCid}`);
      });
      lines.push("");
    }
    if (transferPendingExceptions.length > 0) {
      lines.push(
        "Pending Asset Cases:",
        buildPendingAsciiTable(transferPendingExceptions),
        "",
        "Please take the necessary action for the pending cases accordingly."
      );
    } else {
      lines.push("Please consider the asset transfer activity completed.");
    }
    return lines.join("\n");
  }, [activeTransferPairs, transferPendingExceptions]);

  const transferEmailText = customTransferEmail !== null ? customTransferEmail : defaultTransferEmail;
  const transferPostText = customTransferPost !== null ? customTransferPost : defaultTransferPost;

  const handleCopy = async (value: string, htmlContent?: string) => {
    if (!value.trim()) return;
    try {
      if (htmlContent && typeof ClipboardItem !== "undefined") {
        const textBlob = new Blob([value], { type: "text/plain" });
        const htmlBlob = new Blob([htmlContent], { type: "text/html" });
        await navigator.clipboard.write([
          new ClipboardItem({ "text/plain": textBlob, "text/html": htmlBlob }),
        ]);
        toast.success("Copied to clipboard");
        return;
      }
    } catch {
      // Fallback to plain writeText below
    }
    await navigator.clipboard.writeText(value);
    toast.success("Copied to clipboard");
  };

  const handleCopyTransferEmail = () => {
    const hasCompleted = activeTransferPairs.length > 0;
    const hasPending = transferPendingExceptions.length > 0;
    let html = `<p>Hi Team,</p>`;

    if (transferListStyle === "tabular") {
      if (hasCompleted && hasPending) {
        html += `<p>Please find below the asset transfer status:</p><p><b>1. Asset Transfer Completed</b></p>`;
        html += `<p>${activeTransferPairs.map((p) => `Component ID <b>${p.componentId}</b> has been successfully transferred to Customer ID <b>${p.newCid}</b>.`).join("<br/>")}</p>`;
        html += `<p>Please find below the asset transfer status for the respective Component IDs:</p>${buildPendingHtmlTable(transferPendingExceptions)}`;
        html += `<p>Please take the necessary action for the pending cases accordingly.</p>`;
      } else if (hasPending && !hasCompleted) {
        html += `<p>Please find below the asset transfer status for the respective Component IDs:</p>${buildPendingHtmlTable(transferPendingExceptions)}`;
        html += `<p>Please take the necessary action for the pending cases accordingly.</p>`;
      } else {
        html += `<p>Please find below the asset transfer status:</p><p><b>1. Asset Transfer Completed</b></p>`;
        html += `<p>${activeTransferPairs.map((p) => `Component ID <b>${p.componentId}</b> has been successfully transferred to Customer ID <b>${p.newCid}</b>.`).join("<br/>")}</p>`;
        html += `<p>Please consider the above updates and take the necessary action accordingly.</p>`;
      }
    } else if (transferListStyle === "numbered") {
      html += `<p>Please find below the asset transfer status:</p>`;
      let sNum = 1;
      if (hasCompleted) {
        html += `<p><b>${sNum}. Asset Transfer Completed</b></p><ol style="margin: 8px 0; padding-left: 20px;">${activeTransferPairs.map((p) => `<li>Component ID <b>${p.componentId}</b> has been successfully transferred to Customer ID <b>${p.newCid}</b>.</li>`).join("")}</ol>`;
        sNum++;
      }
      const draftItems = transferPendingExceptions.filter((e) => e.status === "Draft");
      if (draftItems.length > 0) {
        html += `<p><b>${sNum}. Draft – Asset Registration Pending</b></p><ul style="margin: 8px 0; padding-left: 20px;">${draftItems.map((i) => `<li>Component ID <b>${i.componentId}</b> – Kindly coordinate with the SSG Team to complete the asset registration before proceeding with the asset transfer.</li>`).join("")}</ul>`;
        sNum++;
      }
      const amcItems = transferPendingExceptions.filter((e) => e.status === "AMC");
      if (amcItems.length > 0) {
        html += `<p><b>${sNum}. AMC – Asset Transfer Pending</b></p><ul style="margin: 8px 0; padding-left: 20px;">${amcItems.map((i) => `<li>Component ID <b>${i.componentId}</b> – Kindly coordinate with the CBO Team to complete the asset transfer.</li>`).join("")}</ul>`;
      }
      html += `<p>Please consider the above updates and take the necessary action accordingly.</p>`;
    } else {
      html += `<p>Please find below the asset transfer status:</p>`;
      if (hasCompleted) {
        html += `<p><b>• Asset Transfer Completed</b></p><ul style="margin: 8px 0; padding-left: 20px;">${activeTransferPairs.map((p) => `<li>Component ID <b>${p.componentId}</b> has been successfully transferred to Customer ID <b>${p.newCid}</b>.</li>`).join("")}</ul>`;
      }
      const draftItems = transferPendingExceptions.filter((e) => e.status === "Draft");
      if (draftItems.length > 0) {
        html += `<p><b>• Draft – Asset Registration Pending</b></p><ul style="margin: 8px 0; padding-left: 20px;">${draftItems.map((i) => `<li>Component ID <b>${i.componentId}</b> – Kindly coordinate with the SSG Team to complete the asset registration before proceeding with the asset transfer.</li>`).join("")}</ul>`;
      }
      const amcItems = transferPendingExceptions.filter((e) => e.status === "AMC");
      if (amcItems.length > 0) {
        html += `<p><b>• AMC – Asset Transfer Pending</b></p><ul style="margin: 8px 0; padding-left: 20px;">${amcItems.map((i) => `<li>Component ID <b>${i.componentId}</b> – Kindly coordinate with the CBO Team to complete the asset transfer.</li>`).join("")}</ul>`;
      }
      html += `<p>Please consider the above updates and take the necessary action accordingly.</p>`;
    }

    handleCopy(transferEmailText, html);
    toast.success("Asset transfer email copied to clipboard!");
  };

  const handleCopyTransferPost = () => {
    handleCopy(transferPostText);
    toast.success("Asset transfer post copied to clipboard!");
  };

  const handleCopyTransferTab = () => {
    if (transferModeTab === "email") handleCopyTransferEmail();
    else if (transferModeTab === "post") handleCopyTransferPost();
    else {
      handleCopy(transferDebug);
      toast.success("Transfer debug logs copied to clipboard!");
    }
  };

  const handleCopySubject = () => {
    handleCopy("Confirmation of Asset Transfer Completion");
    toast.success("Email subject copied to clipboard!");
  };

  const childDetailsDispatchRecords = React.useMemo(
    () => resolveChildDetailsDispatchRecords(customChildDetailsProcessor.records, parsedTickets),
    [customChildDetailsProcessor.records, parsedTickets]
  );
  const defaultChildDetailsEmail = React.useMemo(
    () => buildChildDetailsEmailText(childDetailsDispatchRecords, childDetailsListStyle),
    [childDetailsDispatchRecords, childDetailsListStyle]
  );
  const defaultChildDetailsEmailHtml = React.useMemo(
    () => buildChildDetailsEmailHtml(childDetailsDispatchRecords, childDetailsListStyle),
    [childDetailsDispatchRecords, childDetailsListStyle]
  );
  const defaultChildDetailsPost = React.useMemo(
    () => buildChildDetailsPostText(childDetailsDispatchRecords, childDetailsListStyle),
    [childDetailsDispatchRecords, childDetailsListStyle]
  );
  const childDetailsEmailText = customChildDetailsEmail !== null ? customChildDetailsEmail : defaultChildDetailsEmail;
  const childDetailsPostText = customChildDetailsPost !== null ? customChildDetailsPost : defaultChildDetailsPost;

  const childDetailsComponentIds = React.useMemo(
    () => parseComponentIds(ticketsInput).componentIds,
    [ticketsInput]
  );

  const algo1Result = React.useMemo(
    () => processAlgo1TicketClassification(ticketsInput || parsedTickets),
    [ticketsInput, parsedTickets]
  );

  const ccoAlgoResult = React.useMemo<CcoAlgoResult>(
    () => (cancellationType === "CCO" ? processAlgo1CcoStep3Classification(cancellationExecutionInput) : EMPTY_CCO_RESULT),
    [cancellationType, cancellationExecutionInput]
  );

  const namoAlgo2Result = React.useMemo<NamoAlgo2Result>(
    () => (cancellationType === "NAMO" ? processAlgo2NamoClassification(cancellationExecutionInput) : EMPTY_NAMO_RESULT),
    [cancellationType, cancellationExecutionInput]
  );

  const nonNamoAlgo3Result = React.useMemo<NonNamoAlgo3Result>(
    () =>
      cancellationType === "NON NAMO"
        ? processAlgo3NonNamoClassification(cancellationExecutionInput)
        : EMPTY_NON_NAMO_RESULT,
    [cancellationType, cancellationExecutionInput]
  );

  const accountCheckResult = React.useMemo<AccountCheckResult>(
    () =>
      cancellationType === "Account Check" || cancellationType === "NON NAMO" || cancellationType === "NAMO"
        ? processAccountCheckClassification(cancellationExecutionInput)
        : EMPTY_ACCOUNT_CHECK_RESULT,
    [cancellationType, cancellationExecutionInput]
  );

  const filteredAccountCheckRows = React.useMemo(() => {
    let rows = accountCheckResult.allRows;
    if (accountCheckFilter === "namo") rows = rows.filter((r) => r.accountGroupCategory === "NAMO");
    else if (accountCheckFilter === "non-namo") rows = rows.filter((r) => r.accountGroupCategory === "NON-NAMO");
    else if (accountCheckFilter === "parent") rows = rows.filter((r) => r.isParent);
    else if (accountCheckFilter === "child") rows = rows.filter((r) => r.isChild);
    else if (accountCheckFilter === "approval") rows = rows.filter((r) => r.isApprovalSent);
    else if (accountCheckFilter === "mr") rows = rows.filter((r) => r.isMrCreated);
    else if (accountCheckFilter === "pms") rows = rows.filter((r) => r.isPms);
    else if (accountCheckFilter === "non-pms") rows = rows.filter((r) => !r.isPms);

    if (accountCheckSearch.trim()) {
      const q = accountCheckSearch.trim().toLowerCase();
      rows = rows.filter(
        (r) =>
          r.ticket.toLowerCase().includes(q) ||
          r.accountGroup.toLowerCase().includes(q) ||
          r.status.toLowerCase().includes(q) ||
          (r.parentTicket && r.parentTicket.toLowerCase().includes(q)) ||
          (r.fgr && r.fgr.toLowerCase().includes(q))
      );
    }
    return rows;
  }, [accountCheckResult.allRows, accountCheckFilter, accountCheckSearch]);

  const handleDownloadAccountCheckOutput = React.useCallback(() => {
    if (accountCheckResult.allRows.length === 0) {
      toast.error("No account check records available to export");
      return;
    }
    const headers = [
      "Ticket Number",
      "Account Group Category",
      "Account Group",
      "Hierarchy",
      "Parent Ticket",
      "Approval Sent",
      "MR Created",
      "FGR Status",
      "PMS Type",
      "Status",
      "Salesforce Record ID",
    ];
    const rows = accountCheckResult.allRows.map((r) => [
      r.ticket || "",
      r.accountGroupCategory || "",
      r.accountGroup || "",
      r.isParent ? "Parent" : r.isChild ? "Child" : "Individual",
      r.parentTicket || r.parentId || "",
      r.isApprovalSent ? "Yes" : "No",
      r.isMrCreated ? "Yes" : "No",
      r.fgr || "",
      r.isPms ? "Auto PMS" : "Non-PMS",
      r.status || "",
      r.id || "",
    ]);
    const tsvContent = [headers.join("\t"), ...rows.map((row) => row.join("\t"))].join("\n");
    downloadTextFile(`account-check-analysis-${Date.now()}.tsv`, tsvContent, "text/tab-separated-values;charset=utf-8;");
    toast.success(`Exported ${accountCheckResult.allRows.length} records to TSV!`);
  }, [accountCheckResult.allRows]);

  const copySegmentTickets = React.useCallback(
    (label: string, predicate: (row: AccountCheckRow) => boolean) => {
      const matching = accountCheckResult.allRows.filter(predicate);
      const tkts = matching.map((r) => r.ticket).filter(Boolean).join("\n");
      if (!tkts) {
        toast.error(`No ${label} tickets found to copy`);
        return;
      }
      navigator.clipboard.writeText(tkts);
      toast.success(`Copied ${matching.length} ${label} tickets!`);
    },
    [accountCheckResult.allRows]
  );

  const cancellationExecutionRows = React.useMemo<CancellationExecutionRow[]>(() => {
    if (cancellationType === "NAMO") {
      return namoAlgo2Result.namoCancellationTickets.map((item) => ({
        id: item.id || "",
        ticket: item.ticket,
        status: "Canceled",
      }));
    }
    if (cancellationType === "NON NAMO") {
      return nonNamoAlgo3Result.nonNamoCancellationTickets.map((item) => ({
        id: item.id || "",
        ticket: item.ticket,
        status: "Canceled",
      }));
    }
    if (cancellationType === "CCO") {
      return ccoAlgoResult.ccoCancellationTickets.map((item) => ({
        id: item.id || "",
        ticket: item.ticket,
        status: "Canceled",
      }));
    }
    return [];
  }, [
    cancellationType,
    namoAlgo2Result.namoCancellationTickets,
    nonNamoAlgo3Result.nonNamoCancellationTickets,
    ccoAlgoResult.ccoCancellationTickets,
  ]);

  const executableCancellationRows = React.useMemo<CancellationExecutionRow[]>(
    () =>
      cancellationType === "NAMO" || cancellationType === "NON NAMO" || cancellationType === "CCO"
        ? cancellationExecutionRows
        : [],
    [cancellationType, cancellationExecutionRows]
  );

  const skippedCancellationRows = React.useMemo(
    () => cancellationExecutionRows.filter((row) => !SALESFORCE_ID_REGEX.test(row.id)),
    [cancellationExecutionRows]
  );

  const uniqueExecutableCancellationRows = React.useMemo(() => {
    const seen = new Set<string>();
    return executableCancellationRows.filter((row) => {
      const k = (row.id?.trim() ? row.id.trim().toLowerCase() : "") || (row.ticket ? row.ticket.trim().toLowerCase() : "");
      if (!k || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }, [executableCancellationRows]);

  const cancellationCanceledOutput = React.useMemo<string>(() => {
    const source =
      cancellationType === "NAMO"
        ? namoAlgo2Result.namoCancellationTickets
        : cancellationType === "NON NAMO"
          ? nonNamoAlgo3Result.nonNamoCancellationTickets
          : cancellationType === "CCO"
            ? ccoAlgoResult.ccoCancellationTickets
            : [];
    if (source.length === 0) return "";
    const rows = [buildTSVRow(["_", "Id", "Ticket_Number_Read_Only__c", "Status"])];
    for (const item of source) {
      rows.push(buildTSVRow(["[WorkOrder]", item.id || "", item.ticket, "Canceled"]));
    }
    return rows.join("\n");
  }, [
    cancellationType,
    namoAlgo2Result.namoCancellationTickets,
    nonNamoAlgo3Result.nonNamoCancellationTickets,
    ccoAlgoResult.ccoCancellationTickets,
  ]);

  const cancellationStoredTicketKeys = React.useMemo(() => {
    const keys: string[] = [];
    if (cancellationType === "NAMO") namoAlgo2Result.allRecords.forEach((r) => keys.push(cleanTicket(r.ticket)));
    else if (cancellationType === "NON NAMO") nonNamoAlgo3Result.allRecords.forEach((r) => keys.push(cleanTicket(r.ticket)));
    else if (cancellationType === "CCO") ccoAlgoResult.allRecords.forEach((r) => keys.push(cleanTicket(r.ticket)));
    else if (cancellationType === "Account Check") accountCheckResult.allRows.forEach((r) => keys.push(cleanTicket(r.ticket)));
    else uniqueExecutableCancellationRows.forEach((r) => keys.push(cleanTicket(r.ticket)));
    return new Set(keys.filter(Boolean));
  }, [
    cancellationType,
    namoAlgo2Result.allRecords,
    nonNamoAlgo3Result.allRecords,
    ccoAlgoResult.allRecords,
    accountCheckResult.allRows,
    uniqueExecutableCancellationRows,
  ]);

  const cancellationIdToTicketMap = React.useMemo(() => {
    const map = new Map<string, string>();
    const add = (id?: string | null, ticket?: string | null) => {
      if (!id || !ticket) return;
      const cleanId = id.trim();
      const cleanTkt = cleanTicket(ticket);
      if (!cleanId || !cleanTkt) return;
      map.set(cleanId.toLowerCase(), cleanTkt);
      map.set(cleanId, cleanTkt);
      if (cleanId.length === 18) {
        map.set(cleanId.substring(0, 15).toLowerCase(), cleanTkt);
        map.set(cleanId.substring(0, 15), cleanTkt);
      }
    };
    for (const row of cancellationExecutionRows) add(row.id, row.ticket);
    for (const rec of namoAlgo2Result.allRecords) add(rec.id, rec.ticket);
    for (const rec of nonNamoAlgo3Result.allRecords) add(rec.id, rec.ticket);
    for (const rec of ccoAlgoResult.allRecords) add(rec.id, rec.ticket);
    for (const row of accountCheckResult.allRows) add(row.id, row.ticket);
    for (const row of uniqueExecutableCancellationRows) add(row.id, row.ticket);
    return map;
  }, [
    cancellationExecutionRows,
    namoAlgo2Result.allRecords,
    nonNamoAlgo3Result.allRecords,
    ccoAlgoResult.allRecords,
    accountCheckResult.allRows,
    uniqueExecutableCancellationRows,
  ]);

  const parsedCancellationFailed = React.useMemo(
    () => parseCancellationFailedResults(cancellationFailedInput, cancellationIdToTicketMap),
    [cancellationFailedInput, cancellationIdToTicketMap]
  );

  const cancellationMissingTickets = React.useMemo(
    () => cancellationUniqueRequestedTickets.filter((ticket) => !cancellationStoredTicketKeys.has(ticket)),
    [cancellationUniqueRequestedTickets, cancellationStoredTicketKeys]
  );

  const cancellationMatchedTicketCount = React.useMemo(
    () => cancellationUniqueRequestedTickets.filter((ticket) => cancellationStoredTicketKeys.has(ticket)).length,
    [cancellationUniqueRequestedTickets, cancellationStoredTicketKeys]
  );

  const cancellationUnexpectedResultCount = React.useMemo(() => {
    const reqSet = new Set(cancellationUniqueRequestedTickets);
    let count = 0;
    cancellationStoredTicketKeys.forEach((ticket) => {
      if (!reqSet.has(ticket)) count += 1;
    });
    return count;
  }, [cancellationUniqueRequestedTickets, cancellationStoredTicketKeys]);

  const discrepancyDiffItems = React.useMemo<DiscrepancyDiffItem[]>(() => {
    const sfRowMap = new Map<string, CancellationExecutionRow>();
    uniqueExecutableCancellationRows.forEach((r) => {
      const k = cleanTicket(r.ticket);
      if (k) sfRowMap.set(k, r);
    });

    const step1TicketCounts = new Map<string, number>();
    parsedTickets.forEach((t) => {
      const k = cleanTicket(t);
      if (k) step1TicketCounts.set(k, (step1TicketCounts.get(k) || 0) + 1);
    });

    const items: DiscrepancyDiffItem[] = [];
    const processedKeys = new Set<string>();

    step1TicketCounts.forEach((count, ticket) => {
      processedKeys.add(ticket);
      const sfRow = sfRowMap.get(ticket);
      const isMatched = !!sfRow;
      const isDupe = count > 1;
      const diagnosis = isMatched
        ? isDupe
          ? `Matched (WorkOrder: ${sfRow.id}) · Pasted ${count}x in Step 1`
          : `Ready to cancel (WorkOrder: ${sfRow.id})`
        : isDupe
          ? `Missing from SF · Duplicate ${count}x in Step 1`
          : `Missing from SF · Excluded by WHERE filter (Already Canceled, Completed, or Child WorkOrder)`;

      items.push({
        ticket,
        step1Count: count,
        isRequested: true,
        isDuplicateInStep1: isDupe,
        salesforceRow: sfRow,
        status: isMatched ? "matched" : "missing",
        diagnosis,
      });
    });

    sfRowMap.forEach((sfRow, ticket) => {
      if (!processedKeys.has(ticket)) {
        items.push({
          ticket,
          step1Count: 0,
          isRequested: false,
          isDuplicateInStep1: false,
          salesforceRow: sfRow,
          status: "unexpected",
          diagnosis: `Returned in Step 3 but was NOT requested in Step 1 (WorkOrder: ${sfRow.id})`,
        });
      }
    });

    return items;
  }, [parsedTickets, uniqueExecutableCancellationRows]);

  const cancellationResultBatchCount =
    uniqueExecutableCancellationRows.length > 0 ? Math.ceil(uniqueExecutableCancellationRows.length / batchSize) : 0;

  const cancellationUpdateDebug = React.useMemo(() => {
    if (!cancellationExecutionRows.length) return "";
    const lines: string[] = [
      `Total parsed rows: ${cancellationExecutionRows.length}`,
      `Ready for cancel execution: ${uniqueExecutableCancellationRows.length}`,
      ...(cancellationType === "CCO" ? [`PMS tickets (skipped from cancel): 0`] : []),
      `Skipped rows: ${skippedCancellationRows.length}`,
    ];
    if (skippedCancellationRows.length > 0) {
      lines.push("", "Skipped rows because the WorkOrder Id is missing or invalid:");
      skippedCancellationRows.slice(0, 100).forEach((row) => lines.push(`${row.ticket} | ${row.id} | ${row.status}`));
      if (skippedCancellationRows.length > 100) {
        lines.push(`...and ${skippedCancellationRows.length - 100} more`);
      }
    }
    return lines.join("\n");
  }, [cancellationExecutionRows, uniqueExecutableCancellationRows, skippedCancellationRows, cancellationType]);

  const caseAssignmentRows = React.useMemo(() => buildCaseAssignmentRows(ticketsInput), [ticketsInput]);

  React.useEffect(() => {
    if (autoRunPending && ticketsInput && caseAssignmentRows.length > 0) {
      setAutoRunPending(false);
      setTimeout(() => handleRunCaseAssignment(), 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRunPending, ticketsInput, caseAssignmentRows]);

  const selectedOwnerObjects = React.useMemo(
    () => activeCaseOwners.filter((owner) => selectedOwnerIds.includes(owner.ownerId)),
    [activeCaseOwners, selectedOwnerIds]
  );

  const quantitySelectedTotal = React.useMemo(
    () =>
      quantityOwnerConfigs
        .filter((owner) => owner.selected)
        .reduce((sum, owner) => sum + Number(owner.quantity || 0), 0),
    [quantityOwnerConfigs]
  );

  React.useEffect(() => {
    setCaseAssignOutput("");
    setCaseAssignmentResult(null);
  }, [caseAssignmentRows, caseAssignMode, activeCaseOwners, selectedOwnerIds, quantityOwnerConfigs]);

  const buildPreviewBatches = React.useCallback(
    (templateId: string) => {
      let templateSoql = "";
      if (templateId === "2") {
        templateSoql = `SELECT Id, Status
FROM ServiceAppointment
WHERE Work_Order__r.Status NOT IN ('Completed','Canceled','Cancellation Requested')
AND Work_Order__r.ParentWorkOrderId = null
AND Ticket_Numbers__c IN (
{{tickets}}
)`;
      } else {
        const template = templates.find((item) => item.id === templateId);
        if (!template) return [];
        templateSoql = template.soql;
        if (templateId === "1") templateSoql = templateSoql.replace(/\r?\n{2,}/g, "\n");
      }

      if (parsedTickets.length === 0) {
        return [templateSoql.replace("{{tickets}}", "  // Paste tickets in Step 1 to populate batches")];
      }

      const batches: string[] = [];
      for (let index = 0; index < parsedTickets.length; index += batchSize) {
        const chunk = parsedTickets.slice(index, index + batchSize);
        batches.push(templateSoql.replace("{{tickets}}", formatTicketsForSOQL(chunk)));
      }
      return batches;
    },
    [formatTicketsForSOQL, parsedTickets, templates, batchSize]
  );

  const workOrderPreview = React.useMemo(() => buildPreviewBatches("1"), [buildPreviewBatches]);
  const serviceAppointmentPreview = React.useMemo(() => buildPreviewBatches("2"), [buildPreviewBatches]);
  const otherPreview = React.useMemo(() => buildPreviewBatches(selectedTemplate), [buildPreviewBatches, selectedTemplate]);

  const cancellationBatchDescriptors = React.useMemo<CancellationBatchDescriptor[]>(() => {
    if (parsedTickets.length === 0) return [];
    const cleaned = parsedTickets.map(cleanTicket).filter(Boolean);
    if (cancellationType === "CCO") {
      return buildCancellationSOQLBatchDescriptors(
        cleaned.filter((t) => !t.toUpperCase().startsWith("A")),
        batchSize
      );
    }
    if (cancellationType === "NON NAMO") {
      return buildCancellationSOQLBatchDescriptors(
        cleaned.filter((t) => t.toUpperCase().startsWith("A")),
        batchSize
      );
    }
    if (cancellationType === "Account Check") {
      return buildCancellationSOQLBatchDescriptors(cleaned, batchSize);
    }
    if (cancellationType === "NAMO") {
      return buildCancellationSOQLBatchDescriptors(
        cleaned.filter((t) => t.toUpperCase().startsWith("A")),
        batchSize,
        true
      );
    }
    return [];
  }, [cancellationType, parsedTickets, batchSize]);

  const cancellationQueryBatches = React.useMemo<string[]>(
    () => cancellationBatchDescriptors.map((batch) => batch.query),
    [cancellationBatchDescriptors]
  );

  const cancellationBatchSyncStatus = React.useMemo<CancellationBatchSyncStatus>(
    () => computeCancellationBatchSyncStatus(cancellationBatchDescriptors, cancellationStoredTicketKeys),
    [cancellationBatchDescriptors, cancellationStoredTicketKeys]
  );

  const assetTransferComponentSOQL = React.useMemo(() => {
    if (assetPairs.length === 0) return "";
    const formatted = formatTicketsForSOQL(assetPairs.map((pair) => pair.componentId));
    return `SELECT Component_Id__c, Id, status, Asset_Obligation__c, Account.Customer_ID__c, Record_Type__c, Parent.Id, Parent.Account.Id\nFROM Asset\nWHERE Component_Id__c IN (\n${formatted}\n)`;
  }, [assetPairs, formatTicketsForSOQL]);

  const assetTransferAccountSOQL = React.useMemo(() => {
    if (assetPairs.length === 0) return "";
    const formatted = formatTicketsForSOQL([...new Set(assetPairs.map((pair) => pair.newCid))]);
    const accountFilterField = hasOneSeriesSapCustomerId(assetPairs) ? "SAP_Customer_Id__c" : "Customer_ID__c";
    return `SELECT Customer_ID__c, Id\nFROM Account\nWHERE ${accountFilterField} IN (\n${formatted}\n)`;
  }, [assetPairs, formatTicketsForSOQL]);

  const handleProcessTransfer = () => {
    const assetData = parseAssetResult(assetSOQLResult);
    const accountData = parseAccountResult(accountSOQLResult);
    if (Object.keys(assetData).length === 0) {
      toast.error("Paste Asset SOQL result first");
      return;
    }
    if (Object.keys(accountData).length === 0) {
      toast.error("Paste Account SOQL result first");
      return;
    }

    const rows: string[] = ['"_","Id","AccountId"'];
    const debugLines: string[] = [];
    const missingAssets: string[] = [];
    const missingCids: string[] = [];
    const successfulPairsList: Array<{ componentId: string; newCid: string }> = [];
    const pendingExceptionsList: PendingTransferException[] = [];

    for (const pair of assetPairs) {
      const assetRow = assetData[pair.componentId];
      if (!assetRow) {
        missingAssets.push(pair.componentId);
        debugLines.push(`❌ ${pair.componentId} → Asset not found in Component SOQL result`);
        continue;
      }

      const status = (assetRow.status || "").trim();
      const obligation = (assetRow.asset_obligation__c || assetRow.obligation || assetRow.asset_obligation || "").trim();
      if (status.toLowerCase() === "draft") {
        pendingExceptionsList.push({
          componentId: pair.componentId,
          newCid: pair.newCid,
          status: "Draft",
          remark:
            "Kindly coordinate with the SSG Team to complete the asset registration before proceeding with the asset transfer.",
        });
        debugLines.push(`⚠️ ${pair.componentId} → Skipped (Draft: Asset registration pending with SSG Team)`);
        continue;
      }

      if (
        obligation.toUpperCase() === "AMC" ||
        obligation.toLowerCase().includes("amc") ||
        status.toUpperCase() === "AMC"
      ) {
        pendingExceptionsList.push({
          componentId: pair.componentId,
          newCid: pair.newCid,
          status: "AMC",
          remark: "Kindly coordinate with the CBO Team to complete the asset transfer.",
        });
        debugLines.push(`⚠️ ${pair.componentId} → Skipped (AMC: Asset transfer pending with CBO Team)`);
        continue;
      }

      const accountId = accountData[pair.newCid];
      if (!accountId) {
        missingCids.push(pair.newCid);
        debugLines.push(`❌ ${pair.componentId} → CID ${pair.newCid} not found in Account SOQL result`);
        continue;
      }

      const recordType = assetRow.record_type__c || assetRow.recordtype || "";
      if (recordType.toLowerCase().includes("component")) {
        const childAssetId = assetRow.id;
        const parentAssetId = assetRow["parent.id"] || assetRow.parentid || assetRow.parent_id;
        let added = false;
        const addedIds: string[] = [];

        if (parentAssetId) {
          rows.push(`"[Asset]","${parentAssetId}","${accountId}"`);
          addedIds.push(`${parentAssetId} (Parent.Id)`);
          added = true;
        }
        if (childAssetId && childAssetId !== parentAssetId) {
          rows.push(`"[Asset]","${childAssetId}","${accountId}"`);
          addedIds.push(`${childAssetId} (Child.Id)`);
          added = true;
        }
        if (!added) {
          debugLines.push(`❌ ${pair.componentId} → No valid asset ID found`);
          continue;
        }
        successfulPairsList.push(pair);
        debugLines.push(`✅ ${pair.componentId} → ${addedIds.join(" & ")} | CID ${pair.newCid} → ${accountId}`);
      } else {
        const assetId = assetRow.id;
        if (!assetId) {
          debugLines.push(`❌ ${pair.componentId} → No valid asset ID found`);
          continue;
        }
        rows.push(`"[Asset]","${assetId}","${accountId}"`);
        successfulPairsList.push(pair);
        debugLines.push(`✅ ${pair.componentId} → ${assetId} (Asset.Id) | CID ${pair.newCid} → ${accountId}`);
      }
    }

    setTransferSuccessfulPairs(successfulPairsList);
    setTransferPendingExceptions(pendingExceptionsList);
    setCustomTransferEmail(null);
    setCustomTransferPost(null);
    setTransferOutput(rows.length > 1 ? rows.join("\n") : "");
    setTransferDebug(debugLines.join("\n"));

    if (rows.length === 1 && pendingExceptionsList.length === 0) {
      toast.error(`No records generated. Missing: ${missingAssets.length} assets, ${missingCids.length} CIDs`);
    } else {
      const summaryMsg: string[] = [];
      if (rows.length > 1) summaryMsg.push(`${rows.length - 1} transfer rows`);
      if (pendingExceptionsList.length > 0) summaryMsg.push(`${pendingExceptionsList.length} pending exceptions (Draft/AMC)`);
      toast.success(`Processed: ${summaryMsg.join(", ")}`);
    }
  };

  const handleDownloadTransfer = () => {
    if (!transferOutput.trim()) {
      toast.error("Generate transfer output first");
      return;
    }
    downloadTextFile(`asset-transfer-${Date.now()}.csv`, transferOutput, "text/csv;charset=utf-8;");
    toast.success("Transfer CSV downloaded");
  };

  const handleClearCancellationBatches = React.useCallback(() => {
    cancellationExecutionInputRef.current = "";
    setCancellationExecutionInput("");
    setCancellationPastedBatches([]);
    setCancellationStoredRows([]);
    toast.info("Cleared Step 3 SOQL results and stored batches");
  }, []);

  const handleCopyMissingTickets = React.useCallback(() => {
    if (cancellationMissingTickets.length === 0) return;
    navigator.clipboard.writeText(cancellationMissingTickets.join("\n"));
    toast.success(
      `Copied ${cancellationMissingTickets.length} missing ticket${cancellationMissingTickets.length === 1 ? "" : "s"} to clipboard!`
    );
  }, [cancellationMissingTickets]);

  const handleGenerateMissingAuditQuery = React.useCallback(() => {
    if (cancellationMissingTickets.length === 0) return;
    const formatted = formatTicketsForSOQL(cancellationMissingTickets);
    const auditQuery = `SELECT Id, Ticket_Number_Read_Only__c, Status, ParentWorkOrderId\nFROM WorkOrder\nWHERE Ticket_Number_Read_Only__c IN (\n${formatted}\n)`;
    navigator.clipboard.writeText(auditQuery);
    toast.success(`Copied SOQL audit query for ${cancellationMissingTickets.length} missing tickets to clipboard!`);
  }, [cancellationMissingTickets, formatTicketsForSOQL]);

  const handleMergeCancellationBatchText = React.useCallback((pastedText: string) => {
    if (!pastedText.trim()) return;
    const merged = mergeCancellationBatchPaste(cancellationExecutionInputRef.current, pastedText);
    cancellationExecutionInputRef.current = merged.mergedText;
    setCancellationExecutionInput(merged.mergedText);
    setCancellationPastedBatches((batches) => [
      ...batches,
      {
        batchNumber: batches.length + 1,
        addedCount: merged.addedRecordCount,
        duplicateCount: merged.duplicateRecordCount,
        headerRemoved: merged.headerRepeatedAndRemoved,
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      },
    ]);

    if (merged.addedRecordCount > 0) {
      toast.success(
        merged.headerRepeatedAndRemoved
          ? `Added +${merged.addedRecordCount} records (${merged.totalRecordCount} total · duplicate header skipped)`
          : `Stored ${merged.addedRecordCount} records (${merged.headerLine ? "header saved once" : "no header"})`
      );
    } else if (merged.duplicateRecordCount > 0) {
      toast.info(
        `All ${merged.duplicateRecordCount} records from this paste were already stored (${merged.totalRecordCount} total).`
      );
    }
  }, []);

  const handleCancellationResultInputChange = React.useCallback((value: string) => {
    cancellationExecutionInputRef.current = value;
    setCancellationExecutionInput(value);
    if (!value.trim()) {
      setCancellationPastedBatches([]);
    }
  }, []);

  const handleCancellationResultPaste = (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const pastedText = event.clipboardData.getData("text");
    if (!pastedText.trim()) return;
    event.preventDefault();
    handleMergeCancellationBatchText(pastedText);
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  };

  const handleDragEnter = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    dragCounterRef.current += 1;
    if (dragCounterRef.current === 1) setIsDragging(true);
  };

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    dragCounterRef.current -= 1;
    if (dragCounterRef.current <= 0) {
      dragCounterRef.current = 0;
      setIsDragging(false);
    }
  };

  const handleFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement> | React.DragEvent<HTMLDivElement>
  ) => {
    dragCounterRef.current = 0;
    setIsDragging(false);
    let file: File | null = null;

    if ("dataTransfer" in event) {
      event.preventDefault();
      if (event.dataTransfer.items) {
        const item = event.dataTransfer.items[0];
        if (item?.kind === "file") file = item.getAsFile();
      } else {
        file = event.dataTransfer.files[0] ?? null;
      }
    } else {
      file = (event.target as HTMLInputElement).files?.[0] ?? null;
    }

    if (!file) return;
    if (file.size === 0) {
      toast.error("The uploaded file is empty.");
      setUploadState("error");
      return;
    }

    const name = file.name.toLowerCase();
    if (!name.endsWith(".csv") && !name.endsWith(".txt") && !name.endsWith(".xlsx") && !name.endsWith(".xls") && !name.endsWith(".tsv")) {
      toast.error("Unsupported file type. Please upload CSV, XLSX, XLS, or TXT.");
      setUploadState("error");
      return;
    }

    setUploadState("reading");
    try {
      const buffer = await file.arrayBuffer();
      let textContent = "";

      if (name.endsWith(".xlsx") || name.endsWith(".xls")) {
        try {
          const xlsx = await import("xlsx");
          const workbook = xlsx.read(buffer, { type: "array" });
          workbook.SheetNames.forEach((sheetName) => {
            const sheet = workbook.Sheets[sheetName];
            if (sheet) textContent += xlsx.utils.sheet_to_csv(sheet) + "\n";
          });
        } catch (error) {
          console.warn("Excel parsing failed, falling back to raw text extraction:", error);
          textContent = await file.text();
        }
      } else {
        textContent = await file.text();
      }

      setUploadState("scanning");
      if (isAssetTransfer) {
        if (ASSET_TRANSFER_MAINTENANCE) {
          toast.info("Asset Transfer is under maintenance. Kindly wait until the fix is deployed.");
          setUploadState("idle");
          return;
        }
        const pairs = parseAssetTransferPairs(textContent);
        const scannedLines = textContent.split(/\r\n|\n|\r/).length;
        if (pairs.length === 0) {
          toast.error("No valid Component ID and CID pairs were found in this file.");
          setUploadState("error");
          return;
        }
        setAssetTransferInput(pairs.map((p) => `${p.componentId}\t${p.newCid}`).join("\n"));
        setMissingCases([]);
        setUploadSummary({
          file: file.name,
          scannedLines,
          total: pairs.length,
          unique: pairs.length,
          valid: pairs.length,
          missing: 0,
        });
        setUploadState("success");
        toast.success(`Loaded ${pairs.length} Component & CID pairs from ${file.name}`);
        return;
      }

      const extractedCaseIds = parseCaseIds(textContent);
      const extractedTickets = isCancellation ? parseTickets(textContent) : [];
      const extractedIds = Array.from(new Set([...extractedCaseIds, ...extractedTickets]));
      const scannedLines = textContent.split(/\r\n|\n|\r/).length;

      if (extractedIds.length === 0) {
        toast.error("No valid Salesforce Case IDs or Ticket Numbers were detected. Other text/data was ignored.");
        setUploadState("error");
        return;
      }

      if (!isCaseAssign) {
        setTicketsInput(extractedIds.join("\n"));
        setMissingCases([]);
        setUploadSummary({
          file: file.name,
          scannedLines,
          total: extractedIds.length,
          unique: extractedIds.length,
          valid: extractedIds.length,
          missing: 0,
        });
        setUploadState("success");
        toast.success(`Loaded ${extractedIds.length} tickets from ${file.name}`);
        return;
      }

      setUploadState("validating");
      const validCases: string[] = [];
      const missingCaseIds: string[] = [];
      for (let i = 0; i < extractedIds.length; i += 400) {
        const batch = extractedIds.slice(i, i + 400);
        try {
          const res = await requestJson<{ valid: string[]; missing: string[] }>("/api/cases/validate", {
            method: "POST",
            body: JSON.stringify({ caseIds: batch }),
          });
          if (res.valid) validCases.push(...res.valid);
          if (res.missing) missingCaseIds.push(...res.missing);
        } catch {
          toast.error("Unable to validate Case records. Please try again.");
          setUploadState("error");
          return;
        }
      }

      if (validCases.length === 0) {
        toast.error("No matching Salesforce Case records were found.");
        setUploadState("error");
        setMissingCases(missingCaseIds);
        return;
      }

      setTicketsInput(validCases.join("\n"));
      setMissingCases(missingCaseIds);
      setUploadSummary({
        file: file.name,
        scannedLines,
        total: extractedIds.length,
        unique: validCases.length + missingCaseIds.length,
        valid: validCases.length,
        missing: missingCaseIds.length,
      });
      setUploadState("success");
      setAutoRunPending(true);
    } catch {
      toast.error("Unable to read this file.");
      setUploadState("error");
    }
  };

  const handleRunCaseAssignment = () => {
    if (!ticketsInput.trim()) {
      toast.error("Paste one or more Case IDs first");
      return;
    }
    if (caseAssignmentRows.length === 0) {
      toast.error("No valid Case IDs found. Paste 15- or 18-character Salesforce Case IDs beginning with 500.");
      return;
    }
    if (activeCaseOwners.length === 0) {
      toast.error("Add at least one active owner");
      return;
    }

    let result: CaseAssignmentResult;
    if (caseAssignMode === "equal") {
      result = buildBalancedAssignments(caseAssignmentRows, activeCaseOwners, roundRobinPointer);
      if (result.nextPointer !== undefined && result.startOwner && result.nextStartOwner && result.extraOwners) {
        setRoundRobinPointer(result.nextPointer);
        localStorage.setItem("caseAssignmentRoundRobin", result.nextPointer.toString());
        const newHistoryEntry: RoundRobinHistoryEntry = {
          batchId: roundRobinHistory.length > 0 ? roundRobinHistory[0]!.batchId + 1 : 1,
          totalCases: caseAssignmentRows.length,
          baseCases: result.casesPerOwner,
          extraCases: result.remainder ?? 0,
          extraOwners: result.extraOwners,
          startOwner: result.startOwner,
          nextStartOwner: result.nextStartOwner,
          timestamp: new Date().toISOString(),
        };
        const updatedHistory = [newHistoryEntry, ...roundRobinHistory].slice(0, 10);
        setRoundRobinHistory(updatedHistory);
        localStorage.setItem("caseAssignmentHistory", JSON.stringify(updatedHistory));

        const updatedLoad = { ...cumulativeLoad };
        activeCaseOwners.forEach((owner) => {
          if (!updatedLoad[owner.ownerId]) updatedLoad[owner.ownerId] = { total: 0, extra: 0 };
          updatedLoad[owner.ownerId]!.total += result.casesPerOwner;
        });
        result.extraOwners.forEach((owner) => {
          updatedLoad[owner.ownerId]!.total += 1;
          updatedLoad[owner.ownerId]!.extra += 1;
        });
        setCumulativeLoad(updatedLoad);
        localStorage.setItem("caseAssignmentCumulativeLoad", JSON.stringify(updatedLoad));
      }
    } else if (caseAssignMode === "owner-wise") {
      if (!selectedOwnerObjects.length) {
        toast.error("Select at least one owner");
        return;
      }
      result = buildBalancedAssignments(caseAssignmentRows, selectedOwnerObjects);
    } else {
      const quantityResult = buildQuantityWiseAssignments(caseAssignmentRows, quantityOwnerConfigs);
      if (quantityResult.error || !quantityResult.result) {
        toast.error(quantityResult.error ?? "Unable to build the quantity-wise assignment");
        return;
      }
      result = quantityResult.result;
    }

    setCaseAssignOutput(result.output);
    setCaseAssignmentResult(result);
    if (result.assignedCount > 0) {
      dashboardStore.recordSOQL("Case assignment", result.assignedCount);
      trackDashboardEvent({
        metricKey: "case_assignment",
        incrementBy: result.assignedCount,
        event: {
          type: "case-assignment",
          label: `Case assignment · ${result.assignedCount} cases assigned`,
          meta: `${result.unassignedCaseIds.length} left unassigned · ${caseAssignMode}`,
          module: "soql-generator",
        },
      });
    }

    const remainderMessage = result.unassignedCaseIds.length
      ? ` ${result.unassignedCaseIds.length} case${result.unassignedCaseIds.length === 1 ? " was" : "s were"} left unassigned.`
      : "";
    toast.success(
      `Assigned ${result.assignedCount} case${result.assignedCount === 1 ? "" : "s"} across ${result.ownerCount} owner${result.ownerCount === 1 ? "" : "s"}.${remainderMessage}`
    );
  };

  const handleRevertAssignment = () => {
    if (!ticketsInput.trim()) {
      toast.error("Paste one or more Case IDs first");
      return;
    }
    if (caseAssignmentRows.length === 0) {
      toast.error("No valid Case IDs found. Paste 15- or 18-character Salesforce Case IDs beginning with 500.");
      return;
    }
    const assignments = caseAssignmentRows.map((row) => ({
      row,
      owner: { ownerId: "00GNy000009qbJFMAY" },
    }));
    const output = buildCaseAssignmentOutput(assignments);
    setCaseAssignOutput(output);
    setCaseAssignmentResult({
      output,
      assignedCount: caseAssignmentRows.length,
      unassignedCaseIds: [],
      ownerCount: 1,
      casesPerOwner: caseAssignmentRows.length,
    });
    toast.success(
      `Generated revert assignment for ${caseAssignmentRows.length} case${caseAssignmentRows.length === 1 ? "" : "s"}`
    );
  };

  const handleDownloadCaseAssignment = () => {
    if (!caseAssignOutput.trim()) {
      toast.error("Generate case assignment output first");
      return;
    }
    downloadTextFile(`case-assignment-${Date.now()}.csv`, caseAssignOutput, "text/csv;charset=utf-8;");
    toast.success("Case assignment CSV downloaded");
  };

  const handleDownloadCancellationOutput = () => {
    if (!cancellationCanceledOutput.trim() || uniqueExecutableCancellationRows.length === 0) {
      toast.error("No cancellation update output available");
      return;
    }
    downloadTextFile(
      `iis-cancellation-all-${Date.now()}.tsv`,
      cancellationCanceledOutput,
      "text/tab-separated-values;charset=utf-8;"
    );
    trackDashboardEvent({
      metricKey: "ticket_cancellation",
      incrementBy: uniqueExecutableCancellationRows.length,
      event: {
        type: "ticket-cancellation",
        label: "IIS Cancellation Output Downloaded",
        meta: `${uniqueExecutableCancellationRows.length} ticket${uniqueExecutableCancellationRows.length === 1 ? "" : "s"}`,
        module: "soql-generator",
      },
    });
    toast.success("Cancellation output downloaded");
  };

  const resetCaseOwnerSelectionState = React.useCallback(() => {
    setSelectedOwnerIds(activeCaseOwners.map((owner) => owner.ownerId));
    setQuantityOwnerConfigs(buildQuantityConfig(activeCaseOwners));
  }, [activeCaseOwners]);

  const clearCaseOwnerForm = () => {
    setOwnerForm({ name: "", ownerId: "" });
    setEditingOwnerRecordId(null);
  };

  const replaceCaseOwners = async (owners: CaseOwner[], successMessage: string) => {
    setCaseOwnerAction("replace");
    try {
      const data = await requestJson<{ owners: unknown[] }>("/api/case-owners", {
        method: "PUT",
        body: JSON.stringify({ owners }),
      });
      const savedOwners = Array.isArray(data.owners) ? data.owners.filter(isValidOwnerRecord) : [];
      setCaseOwners(savedOwners);
      clearCaseOwnerForm();
      toast.success(successMessage);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save employee master");
    } finally {
      setCaseOwnerAction(null);
    }
  };

  const handleAddOrUpdateOwner = async () => {
    const name = ownerForm.name.trim();
    const ownerId = ownerForm.ownerId.trim();
    if (!name || !ownerId) {
      toast.error("Enter employee name and owner id");
      return;
    }

    const duplicateOwnerId = caseOwners.some(
      (owner) => owner.ownerId.toLowerCase() === ownerId.toLowerCase() && owner.id !== editingOwnerRecordId
    );
    if (duplicateOwnerId) {
      toast.error("Owner id already exists");
      return;
    }

    if (editingOwnerRecordId) {
      setCaseOwnerAction("save");
      try {
        const data = await requestJson<{ owner: unknown }>(`/api/case-owners/${editingOwnerRecordId}`, {
          method: "PATCH",
          body: JSON.stringify({ name, ownerId }),
        });
        if (!isValidOwnerRecord(data.owner)) throw new Error("Invalid employee response");
        const savedOwner = data.owner;
        setCaseOwners((prev) => prev.map((owner) => (owner.id === editingOwnerRecordId ? savedOwner : owner)));
        toast.success("Employee updated");
        clearCaseOwnerForm();
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Unable to update employee");
      } finally {
        setCaseOwnerAction(null);
      }
      return;
    }

    setCaseOwnerAction("save");
    try {
      const data = await requestJson<{ owner: unknown }>("/api/case-owners", {
        method: "POST",
        body: JSON.stringify({ name, ownerId }),
      });
      if (!isValidOwnerRecord(data.owner)) throw new Error("Invalid employee response");
      setCaseOwners((prev) => [...prev, data.owner as CaseOwner].sort((a, b) => a.name.localeCompare(b.name)));
      setOwnerForm({ name: "", ownerId: "" });
      toast.success("Employee added");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to add employee");
    } finally {
      setCaseOwnerAction(null);
    }
  };

  const handleEditOwner = (owner: CaseOwner) => {
    setEditingOwnerRecordId(owner.id);
    setOwnerForm({ name: owner.name, ownerId: owner.ownerId });
  };

  const handleDeleteOwner = async (ownerIdRecord: string) => {
    setCaseOwnerAction(ownerIdRecord);
    try {
      await requestJson<{ owner: unknown }>(`/api/case-owners/${ownerIdRecord}`, { method: "DELETE" });
      setCaseOwners((prev) => prev.filter((owner) => owner.id !== ownerIdRecord));
      if (editingOwnerRecordId === ownerIdRecord) clearCaseOwnerForm();
      toast.success("Employee deleted");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to delete employee");
    } finally {
      setCaseOwnerAction(null);
    }
  };

  const handleToggleOwnerStatus = async (ownerIdRecord: string) => {
    const targetOwner = caseOwners.find((owner) => owner.id === ownerIdRecord);
    if (!targetOwner) return;
    setCaseOwnerAction(ownerIdRecord);
    try {
      const data = await requestJson<{ owner: unknown }>(`/api/case-owners/${ownerIdRecord}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !targetOwner.isActive }),
      });
      if (!isValidOwnerRecord(data.owner)) throw new Error("Invalid employee response");
      const savedOwner = data.owner;
      setCaseOwners((prev) => prev.map((owner) => (owner.id === ownerIdRecord ? savedOwner : owner)));
      toast.success("Employee status updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update employee status");
    } finally {
      setCaseOwnerAction(null);
    }
  };

  const handleResetOwners = async () => {
    await replaceCaseOwners(getDefaultCaseOwners(), "Default employee list restored");
  };

  const handleExportOwners = () => {
    if (!caseOwners.length) {
      toast.error("No employee records available");
      return;
    }
    downloadTextFile(
      `case-owner-master-${Date.now()}.json`,
      JSON.stringify(caseOwners, null, 2),
      "application/json;charset=utf-8;"
    );
    toast.success("Employee master exported");
  };

  const handleImportOwners = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result ?? "[]"));
        if (!Array.isArray(parsed)) {
          toast.error("Invalid import file");
          return;
        }
        const validOwners = parsed.filter(isValidOwnerRecord);
        if (!validOwners.length) {
          toast.error("No valid employee records found in file");
          return;
        }
        replaceCaseOwners(validOwners, "Employee master imported");
      } catch {
        toast.error("Unable to import file");
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  };

  React.useEffect(() => {
    setTsBatchIndex(0);
    setSaBatchIndex(0);
    setOtherBatchIndex(0);
  }, [ticketsInput]);

  React.useEffect(() => {
    setCustomChildDetailsEmail(null);
    setCustomChildDetailsPost(null);
  }, [childDetailsInput, ticketsInput]);

  React.useEffect(() => {
    setCancellationExecutionBatchIndex(0);
  }, [cancellationQueryBatches.length]);

  const handleTemplateChange = (value: string) => {
    setTicketsInput("");
    setAssetTransferInput("");
    setAssetSOQLResult("");
    setAccountSOQLResult("");
    setTransferOutput("");
    setTransferDebug("");
    setTransferSuccessfulPairs([]);
    setTransferPendingExceptions([]);
    setCustomTransferEmail(null);
    setCustomTransferPost(null);
    setChildDetailsInput("");
    setCustomChildDetailsEmail(null);
    setCustomChildDetailsPost(null);
    cancellationExecutionInputRef.current = "";
    setCancellationExecutionInput("");
    setCancellationPastedBatches([]);
    setCancellationStoredRows([]);
    setCaseAssignOutput("");
    setCaseAssignmentResult(null);
    setCaseAssignMode("equal");
    resetCaseOwnerSelectionState();
    setSelectedTemplate(value);

    const selected = templates.find((template) => template.id === value);
    if (selected?.source === "library") {
      void requestJson<{ query: { usageCount: number } }>(`/api/soql-library/${value.replace("library:", "")}/use`, {
        method: "POST",
      })
        .then((data) => {
          setTemplates((current) =>
            current.map((template) =>
              template.id === value ? { ...template, usageCount: data.query.usageCount } : template
            )
          );
        })
        .catch(() => undefined);
    }
  };

  const handleClear = () => {
    setTicketsInput("");
    setAssetTransferInput("");
    setAssetSOQLResult("");
    setAccountSOQLResult("");
    setTransferOutput("");
    setTransferDebug("");
    setChildDetailsInput("");
    setCustomChildDetailsEmail(null);
    setCustomChildDetailsPost(null);
    cancellationExecutionInputRef.current = "";
    setCancellationExecutionInput("");
    setCancellationPastedBatches([]);
    setCancellationFailedInput("");
    setCancellationType("CCO");
    setCancellationStoredRows([]);
    setCaseAssignOutput("");
    setCaseAssignmentResult(null);
    setCaseAssignMode("equal");
    setUploadState("idle");
    setUploadSummary(null);
    setMissingCases([]);
    resetCaseOwnerSelectionState();
  };

  const toggleFav = (id: string) => {
    const template = templates.find((item) => item.id === id);
    const isAdding = !favourites.has(id);

    if (template?.source === "library") {
      void requestJson<{ query: { favourite: boolean } }>(`/api/soql-library/${id.replace("library:", "")}`, {
        method: "PATCH",
        body: JSON.stringify({ favourite: !template.favourite }),
      })
        .then((data) => {
          setTemplates((current) =>
            current.map((item) => (item.id === id ? { ...item, favourite: data.query.favourite } : item))
          );
          if (data.query.favourite) dashboardStore.recordFavourite(template.name);
          else dashboardStore.removeFavourite(template.name);
        })
        .catch((error) => {
          toast.error(error instanceof Error ? error.message : "Unable to update favourite");
        });
      return;
    }

    setFavourites((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

    if (!template) return;
    if (isAdding) dashboardStore.recordFavourite(template.name);
    else dashboardStore.removeFavourite(template.name);
  };

  const triggerGenerate = () => {
    if (isChildDetailsToParent) {
      if (childDetailsComponentIds.length === 0) {
        toast.error("Paste at least one valid Component ID");
        return;
      }
      setGeneratedAtLeastOnce(true);
      const templateName = activeTemplate?.name ?? "Child Details to Parent";
      dashboardStore.recordSOQL(templateName, childDetailsComponentIds.length);
      trackDashboardEvent({
        metricKey: "soql_generated",
        incrementBy: 1,
        event: {
          type: "soql-generated",
          label: "SOQL generated · " + templateName,
          meta: childDetailsComponentIds.length + " Component ID" + (childDetailsComponentIds.length === 1 ? "" : "s"),
          module: "soql-generator",
        },
      });
      toast.success(
        `Generated ${otherPreview.length} Asset query batch${otherPreview.length === 1 ? "" : "es"}`
      );
      return;
    }

    if (isAssetTransfer) {
      if (ASSET_TRANSFER_MAINTENANCE) {
        toast.info("Asset Transfer is under maintenance. Kindly wait until the fix is deployed.");
        return;
      }
      if (assetPairs.length === 0) {
        toast.error("Paste at least one Component ID & New CID pair");
        return;
      }
      setGeneratedAtLeastOnce(true);
      const templateName = activeTemplate?.name ?? "Asset Transfer";
      dashboardStore.recordSOQL(templateName, assetPairs.length);
      trackDashboardEvent({
        metricKey: "soql_generated",
        incrementBy: 1,
        event: {
          type: "soql-generated",
          label: `SOQL generated · ${templateName}`,
          meta: `${assetPairs.length} pair${assetPairs.length === 1 ? "" : "s"}`,
          module: "soql-generator",
        },
      });
      trackDashboardEvent({
        metricKey: "asset_transfer",
        incrementBy: assetPairs.length,
        event: {
          type: "asset-transfer",
          label: `Asset transfer · ${assetPairs.length} pairs`,
          meta: `${assetPairs.length} pair${assetPairs.length === 1 ? "" : "s"}`,
          module: "soql-generator",
        },
      });
      toast.success(`Generated Asset Transfer queries for ${assetPairs.length} pair${assetPairs.length === 1 ? "" : "s"}`);
      return;
    }

    if (isCaseAssign) {
      handleRunCaseAssignment();
      return;
    }

    const needsTickets = activeTemplate?.soql?.includes("{{tickets}}");
    if (needsTickets && parsedTickets.length === 0) {
      toast.error("Paste at least one ticket number");
      return;
    }

    setGeneratedAtLeastOnce(true);
    const templateName = activeTemplate?.name ?? "Unknown";
    const usageCount = parsedTickets.length || 1;
    dashboardStore.recordSOQL(templateName, usageCount);
    trackDashboardEvent({
      metricKey: "soql_generated",
      incrementBy: 1,
      event: {
        type: "soql-generated",
        label: `SOQL generated · ${templateName}`,
        meta: `${usageCount} ticket${usageCount === 1 ? "" : "s"}`,
        module: "soql-generator",
      },
    });

    if (isCancellation) {
      trackDashboardEvent({
        metricKey: "ticket_cancellation",
        incrementBy: parsedTickets.length,
        event: {
          type: "ticket-cancellation",
          label: `Ticket cancellation · ${templateName}`,
          meta: `${parsedTickets.length} ticket${parsedTickets.length === 1 ? "" : "s"}`,
          module: "soql-generator",
        },
      });
    }

    toast.success(`Generated SOQL for ${usageCount} ticket${usageCount === 1 ? "" : "s"}`);
  };

  const shortcuts = React.useMemo(() => {
    const baseShortcuts = [
      { id: "19", name: "CANCELLATION REQUESTED", icon: "FileWarning", iconColor: "text-rose-500" },
      { id: "3", name: "ASSET TRANSFER", icon: "ArrowRightLeft", iconColor: "text-sky-500" },
      { id: "4", name: "CASE ASSIGN", icon: "Users", iconColor: "text-purple-500" },
      { id: "20", name: "CHILD TO PARENT UPDATED", icon: "CornerRightUp", iconColor: "text-indigo-500" },
      { id: "1", name: "UPDATE ACCEPTED & NONE", icon: "CheckCircle2", iconColor: "text-emerald-500" },
    ];
    const dynamicShortcuts = [...baseShortcuts];
    for (const favId of Array.from(favourites)) {
      if (!dynamicShortcuts.some((s) => s.id === favId)) {
        const t = templates.find((temp) => temp.id === favId);
        if (t) {
          dynamicShortcuts.push({
            id: t.id,
            name: t.name.toUpperCase(),
            icon: "Star",
            iconColor: "text-amber-400",
          });
        }
      }
    }
    return dynamicShortcuts;
  }, [favourites, templates]);

  const workflowStepperConfig = React.useMemo<{ modeLabel: string; steps: SOQLWorkflowStep[] }>(() => {
    if (isAssetTransfer) {
      const hasPairs = assetPairs.length > 0;
      const hasAssetResult = Boolean(assetSOQLResult.trim());
      const hasAccountResult = Boolean(accountSOQLResult.trim());
      return {
        modeLabel: hasOneSeriesSapCustomerId(assetPairs)
          ? "Asset Transfer (1-Series SAP ID)"
          : "Asset Transfer",
        steps: [
          {
            id: "at-1",
            label: "Input Pairs",
            hint: `${assetPairs.length} pair${assetPairs.length === 1 ? "" : "s"}`,
            status: hasPairs ? "completed" : "active",
            targetId: "soql-step-1",
          },
          {
            id: "at-2",
            label: "Asset SOQL",
            status: hasAssetResult ? "completed" : hasPairs ? "active" : "pending",
            targetId: "soql-step-at-2",
          },
          {
            id: "at-3",
            label: "Asset Result",
            status: hasAssetResult ? "completed" : hasPairs ? "active" : "pending",
            targetId: "soql-step-at-3",
          },
          {
            id: "at-4",
            label: "Account SOQL",
            hint: hasOneSeriesSapCustomerId(assetPairs) ? "SAP_Customer_Id__c" : "Customer_ID__c",
            status: hasAccountResult ? "completed" : hasAssetResult ? "active" : "pending",
            targetId: "soql-step-at-4",
          },
          {
            id: "at-5",
            label: "Account Result",
            status: hasAccountResult ? "completed" : hasAssetResult ? "active" : "pending",
            targetId: "soql-step-at-5",
          },
          {
            id: "at-6",
            label: "Output & Mail",
            status: transferOutput ? "completed" : hasAssetResult && hasAccountResult ? "active" : "pending",
            targetId: transferOutput ? "soql-step-at-6" : "soql-step-at-5",
          },
        ],
      };
    }

    if (isChildDetailsToParent) {
      const hasInputs = parsedTickets.length > 0 || childDetailsComponentIds.length > 0;
      const hasResult = Boolean(childDetailsInput.trim());
      return {
        modeLabel: "CHILD TO PARENT UPDATED",
        steps: [
          {
            id: "cd-1",
            label: "Component IDs",
            hint: `${parsedTickets.length} IDs`,
            status: hasInputs ? "completed" : "active",
            targetId: "soql-step-1",
          },
          {
            id: "cd-2",
            label: "Asset SOQL",
            hint: `${otherPreview.length} batch${otherPreview.length === 1 ? "" : "es"}`,
            status: hasResult ? "completed" : hasInputs ? "active" : "pending",
            targetId: "soql-step-cd-2",
          },
          {
            id: "cd-3",
            label: "Paste Result",
            status: hasResult ? "completed" : hasInputs ? "active" : "pending",
            targetId: "soql-step-cd-3",
          },
          {
            id: "cd-4",
            label: "Output & Mail",
            hint: `${customChildDetailsProcessor.count} rows`,
            status: customChildDetailsProcessor.output ? "completed" : hasResult ? "active" : "pending",
            targetId: "soql-step-cd-4",
          },
        ],
      };
    }

    if (isCancellation) {
      const hasInputs = parsedTickets.length > 0;
      const hasResult = Boolean(cancellationExecutionInput.trim());
      const readyInsights =
        cancellationType === "Account Check"
          ? accountCheckResult.totalCount > 0
          : Boolean(cancellationCanceledOutput);
      const steps: SOQLWorkflowStep[] = [
        {
          id: "cn-1",
          label: "Tickets Input",
          hint: `${parsedTickets.length} parsed`,
          status: hasInputs ? "completed" : "active",
          targetId: "soql-step-1",
        },
        {
          id: "cn-2",
          label: `${cancellationType} SOQL`,
          hint: `${cancellationQueryBatches.length} batch${cancellationQueryBatches.length === 1 ? "" : "es"}`,
          status: hasResult ? "completed" : cancellationQueryBatches.length > 0 ? "active" : "pending",
          targetId: "soql-step-cancel-2",
        },
        {
          id: "cn-3",
          label: "Paste SF Result",
          hint:
            cancellationBatchSyncStatus.totalBatches > 0
              ? `${cancellationBatchSyncStatus.pastedBatchCount}/${cancellationBatchSyncStatus.totalBatches} pasted`
              : undefined,
          status:
            cancellationBatchSyncStatus.totalBatches > 0
              ? cancellationBatchSyncStatus.allBatchesPasted
                ? "completed"
                : hasResult || cancellationQueryBatches.length > 0
                  ? "active"
                  : "pending"
              : hasResult
                ? "completed"
                : cancellationQueryBatches.length > 0
                  ? "active"
                  : "pending",
          targetId: "soql-step-cancel-3",
        },
        {
          id: "cn-4",
          label: cancellationType === "Account Check" ? "Insights" : "All Records",
          status: readyInsights ? "completed" : hasResult ? "active" : "pending",
          targetId: "soql-step-cancel-4",
        },
      ];
      if (cancellationType !== "Account Check") {
        steps.push({
          id: "cn-5",
          label: "Failed / Mail & Post",
          status: hasResult ? "completed" : "pending",
          targetId: "soql-step-cancel-5",
        });
      }
      return {
        modeLabel: `Cancellation · ${cancellationType}`,
        steps,
      };
    }

    if (isCaseAssign) {
      const hasCases = caseAssignmentRows.length > 0;
      return {
        modeLabel: "Case Assign",
        steps: [
          {
            id: "ca-1",
            label: "Case IDs",
            hint: `${caseAssignmentRows.length} IDs`,
            status: hasCases ? "completed" : "active",
            targetId: "soql-step-1",
          },
          {
            id: "ca-2",
            label: "Mode & Execute",
            hint: caseAssignMode,
            status: caseAssignOutput ? "completed" : hasCases ? "active" : "pending",
            targetId: "soql-step-case-2",
          },
          {
            id: "ca-3",
            label: "Output CSV",
            hint: caseAssignmentResult ? `${caseAssignmentResult.assignedCount} assigned` : undefined,
            status: caseAssignOutput ? "completed" : "pending",
            targetId: "soql-step-case-3",
          },
        ],
      };
    }

    if (isTS) {
      return {
        modeLabel: "Update Accepted & None",
        steps: [
          {
            id: "ts-1",
            label: "Tickets Input",
            hint: `${parsedTickets.length} parsed`,
            status: parsedTickets.length > 0 ? "completed" : "active",
            targetId: "soql-step-1",
          },
          {
            id: "ts-2",
            label: "WorkOrder (Accepted)",
            status: tsResultPaste.trim() ? "completed" : parsedTickets.length > 0 ? "active" : "pending",
            targetId: "soql-step-ts-2",
          },
          {
            id: "ts-3",
            label: "Service Appt (None)",
            status: saResultPaste.trim() ? "completed" : tsResultPaste.trim() ? "active" : "pending",
            targetId: "soql-step-sa-3",
          },
        ],
      };
    }

    return {
      modeLabel: activeTemplate?.name ?? "SOQL Generator",
      steps: [
        {
          id: "def-1",
          label: "Inputs",
          hint: `${parsedTickets.length} item${parsedTickets.length === 1 ? "" : "s"}`,
          status: parsedTickets.length > 0 ? "completed" : "active",
          targetId: "soql-step-1",
        },
        {
          id: "def-2",
          label: "Generated SOQL",
          hint: `${otherPreview.length} batch${otherPreview.length === 1 ? "" : "es"}`,
          status: generatedAtLeastOnce || parsedTickets.length > 0 ? "completed" : "pending",
          targetId: "soql-step-default-2",
        },
      ],
    };
  }, [
    isAssetTransfer,
    isChildDetailsToParent,
    isCancellation,
    isCaseAssign,
    isTS,
    assetPairs,
    assetSOQLResult,
    accountSOQLResult,
    transferOutput,
    parsedTickets.length,
    childDetailsComponentIds.length,
    childDetailsInput,
    otherPreview.length,
    customChildDetailsProcessor.count,
    customChildDetailsProcessor.output,
    cancellationExecutionInput,
    cancellationType,
    accountCheckResult.totalCount,
    cancellationCanceledOutput,
    cancellationQueryBatches.length,
    cancellationBatchSyncStatus,
    caseAssignmentRows.length,
    caseAssignMode,
    caseAssignOutput,
    caseAssignmentResult,
    tsResultPaste,
    saResultPaste,
    activeTemplate?.name,
    generatedAtLeastOnce,
  ]);

  const showStats = parsedTickets.length > 0;
  const statEntries = Object.entries(ticketStats.breakdown).sort((a, b) => b[1] - a[1]);

  return (
    <div className="workspace-page mx-auto w-full max-w-[1600px] space-y-4 pb-14 p-3 sm:p-5 lg:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 relative z-10 pt-1">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 dark:bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-200 dark:border-sky-500/20 shadow-xs">
            <Terminal className="h-4 w-4" />
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            SOQL Generator Presets
          </span>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={handleClear}
            className="gap-2 h-9 px-3.5 rounded-xl border-slate-200/80 dark:border-white/[0.1] hover:bg-rose-500/10 hover:text-rose-500 hover:border-rose-500/30 text-slate-600 dark:text-slate-300 font-bold transition-all bg-white/70 dark:bg-white/[0.04] backdrop-blur-md shadow-sm text-xs"
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear All
          </Button>
          <Button
            size="sm"
            onClick={triggerGenerate}
            disabled={isAssetTransfer && ASSET_TRANSFER_MAINTENANCE}
            className="bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-bold shadow-md shadow-sky-500/20 h-9 px-5 rounded-xl transition-all hover:-translate-y-0.5 disabled:hover:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed gap-2 text-xs border border-sky-400/30"
          >
            <PlayCircle className="h-4 w-4 fill-white/20" /> Generate SOQL
          </Button>
        </div>
      </div>

      {showStats && !isAssetTransfer && !isCaseAssign && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-slate-200/80 dark:border-white/[0.12] bg-white/55 dark:bg-[#0b0c10]/45 backdrop-blur-md p-3 sm:p-3.5 shadow-[0_8px_24px_rgba(0,0,0,0.06)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.5)]"
        >
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2.5 pr-3 border-r border-slate-200 dark:border-white/[0.08]">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Total Parsed
              </span>
              <span className="font-extrabold text-xs text-slate-900 dark:text-white">{ticketStats.total}</span>
            </div>
            {statEntries.map(([code, count]) => (
              <StatPill key={code} code={code} count={count} />
            ))}
            {ticketStats.unknown > 0 && (
              <div className="group flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 dark:bg-[#06070a] dark:border-white/[0.08] px-3 py-1.5 shadow-xs">
                <span className="inline-block h-2 w-2 rounded-full bg-slate-400 ring-2 ring-white dark:ring-[#030305]" />
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Other: <strong className="text-slate-900 dark:text-white font-bold tabular-nums ml-1">{ticketStats.unknown}</strong>
                </span>
              </div>
            )}
          </div>
        </motion.div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-2 mb-3 relative z-10">
        {shortcuts.map((shortcut) => {
          const isActive = selectedTemplate === shortcut.id;
          return (
            <motion.button
              key={shortcut.id}
              onClick={() => handleTemplateChange(shortcut.id)}
              whileHover={{ scale: 1.025, y: -1 }}
              whileTap={{ scale: 0.95 }}
              className={cn(
                "group p-2.5 rounded-xl flex items-center justify-center gap-2 border relative overflow-hidden cursor-pointer transition-all duration-200 min-w-0",
                isActive
                  ? "z-10 border-transparent text-white shadow-lg shadow-blue-500/30"
                  : "z-0 border-slate-200/90 bg-gradient-to-b from-white via-slate-50/90 to-slate-100/70 hover:from-white hover:to-slate-100/90 hover:border-slate-300 dark:border-white/[0.08] dark:bg-gradient-to-b dark:from-white/[0.07] dark:via-white/[0.03] dark:to-transparent dark:hover:from-white/[0.12] dark:hover:via-white/[0.05] dark:hover:border-white/[0.18] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              )}
            >
              {isActive && (
                <>
                  <motion.div
                    layoutId="activePresetGlow"
                    className="absolute -inset-1 rounded-xl bg-gradient-to-r from-sky-400/40 via-blue-600/35 to-blue-700/40 blur-md pointer-events-none opacity-60 dark:opacity-75 z-0"
                    transition={{ type: "spring", stiffness: 420, damping: 28 }}
                  />
                  <motion.div
                    layoutId="activePresetIndicator"
                    className="absolute inset-0 rounded-xl z-0 pointer-events-none bg-gradient-to-r from-sky-400 via-blue-600 to-blue-700 shadow-md"
                    transition={{ type: "spring", stiffness: 420, damping: 28 }}
                  />
                  <motion.div
                    layoutId="activePresetRim"
                    className="absolute inset-x-3 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/80 to-transparent pointer-events-none z-10"
                    transition={{ type: "spring", stiffness: 420, damping: 28 }}
                  />
                </>
              )}

              <div className="relative z-10 flex items-center justify-center gap-2.5 min-w-0">
                <motion.div
                  animate={isActive ? { scale: [1, 1.25, 1], rotate: [0, -8, 0] } : { scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 450, damping: 18 }}
                  className="shrink-0 flex items-center justify-center"
                >
                  {shortcut.icon === "FileWarning" && (
                    <FileWarning className={cn("h-4.5 w-4.5 shrink-0 transition-colors", isActive ? "text-white" : shortcut.iconColor)} />
                  )}
                  {shortcut.icon === "ArrowRightLeft" && (
                    <ArrowRightLeft className={cn("h-4.5 w-4.5 shrink-0 transition-colors", isActive ? "text-white" : shortcut.iconColor)} />
                  )}
                  {shortcut.icon === "CalendarClock" && (
                    <CalendarClock className={cn("h-4.5 w-4.5 shrink-0 transition-colors", isActive ? "text-white" : shortcut.iconColor)} />
                  )}
                  {shortcut.icon === "Users" && (
                    <Users className={cn("h-4.5 w-4.5 shrink-0 transition-colors", isActive ? "text-white" : shortcut.iconColor)} />
                  )}
                  {shortcut.icon === "CornerRightUp" && (
                    <CornerRightUp className={cn("h-4.5 w-4.5 shrink-0 transition-colors", isActive ? "text-white" : shortcut.iconColor)} />
                  )}
                  {shortcut.icon === "CheckCircle2" && (
                    <CheckCircle2 className={cn("h-4.5 w-4.5 shrink-0 transition-colors", isActive ? "text-white" : shortcut.iconColor)} />
                  )}
                  {shortcut.icon === "Star" && (
                    <Star
                      className={cn(
                        "h-4.5 w-4.5 shrink-0 transition-colors",
                        isActive ? "text-white fill-white/20" : "text-amber-400 fill-amber-400/20"
                      )}
                    />
                  )}
                </motion.div>
                <span
                  className={cn(
                    "text-[10px] uppercase tracking-wider text-center leading-tight line-clamp-2 transition-colors duration-200",
                    isActive
                      ? "text-white font-black drop-shadow-xs"
                      : "text-slate-600 dark:text-slate-400 font-bold group-hover:text-slate-900 dark:group-hover:text-white"
                  )}
                >
                  {shortcut.name}
                </span>
              </div>
            </motion.button>
          );
        })}
      </div>

      {!(isAssetTransfer && ASSET_TRANSFER_MAINTENANCE) && (
        <SOQLWorkflowStepper modeLabel={workflowStepperConfig.modeLabel} steps={workflowStepperConfig.steps} />
      )}

      <div className="grid gap-5 grid-cols-1 xl:grid-cols-12 lg:gap-6">
        <motion.div
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.25 }}
          className="2xl:col-span-4 xl:col-span-4 space-y-4 min-w-0 flex flex-col h-full min-h-0"
        >
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.12] bg-white/50 dark:bg-[#0b0c10]/45 backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.06),inset_0_1px_0_0_rgba(255,255,255,0.7)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.7),inset_0_1px_0_0_rgba(255,255,255,0.12)] overflow-hidden relative group transition-all duration-300">
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/50 dark:via-white/25 to-transparent pointer-events-none" />
            <div className="absolute -top-16 -right-16 w-44 h-44 rounded-full bg-sky-500/10 dark:bg-sky-400/[0.08] blur-3xl pointer-events-none" />
            <div className="absolute -bottom-16 -left-16 w-44 h-44 rounded-full bg-indigo-500/10 dark:bg-indigo-400/[0.06] blur-3xl pointer-events-none" />

            <div className="p-4 sm:p-5 pb-2 relative z-10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-2 h-2 rounded-full bg-sky-500 dark:bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.8)]" />
                <h3 className="text-sm sm:text-base font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
                  Query Template
                </h3>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="font-bold uppercase tracking-wider text-[10px] text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded-full bg-slate-900/[0.04] dark:bg-white/[0.06] border border-slate-900/[0.05] dark:border-white/[0.06]">
                  {defaultTemplateCount} Built-in
                </span>
                <span className="text-slate-300 dark:text-slate-700">•</span>
                <span
                  className={cn(
                    "text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-900/[0.04] dark:bg-white/[0.06] border border-slate-900/[0.05] dark:border-white/[0.06]",
                    libraryLoadState === "error" ? "text-rose-500 border-rose-500/20" : "text-slate-500 dark:text-slate-400"
                  )}
                >
                  {libraryLoadState === "loading" ? "Loading..." : `${libraryTemplateCount} Saved`}
                </span>
              </div>
            </div>

            <div className="p-4 sm:p-5 pt-2 space-y-4 relative z-10">
              <div className="flex items-center gap-2 w-full">
                <div className="flex-1 min-w-0">
                  <TemplatePicker templates={templates} value={selectedTemplate} onChange={handleTemplateChange} />
                </div>
                <button
                  type="button"
                  onClick={() => toggleFav(selectedTemplate)}
                  className={cn(
                    "flex-shrink-0 flex items-center justify-center h-[46px] w-[46px] rounded-xl transition-all duration-300 backdrop-blur-md border",
                    activeTemplate?.source === "library"
                      ? activeTemplate.favourite
                        ? "bg-amber-500/10 border-amber-500/30 text-amber-500 shadow-[0_0_12px_rgba(251,191,36,0.25)]"
                        : "bg-white/40 dark:bg-white/[0.03] border-slate-900/[0.08] dark:border-white/[0.08] text-slate-400 hover:text-amber-500 hover:border-amber-500/30 hover:bg-white/70 dark:hover:bg-white/[0.06]"
                      : favourites.has(selectedTemplate)
                        ? "bg-amber-500/10 border-amber-500/30 text-amber-500 shadow-[0_0_12px_rgba(251,191,36,0.25)]"
                        : "bg-white/40 dark:bg-white/[0.03] border-slate-900/[0.08] dark:border-white/[0.08] text-slate-400 hover:text-amber-500 hover:border-amber-500/30 hover:bg-white/70 dark:hover:bg-white/[0.06]"
                  )}
                  aria-label={`Toggle favourite for ${activeTemplate?.name ?? ""}`}
                  title={
                    activeTemplate?.favourite || favourites.has(selectedTemplate)
                      ? "Remove Bookmark"
                      : "Bookmark Template"
                  }
                >
                  <Star
                    className={`h-[18px] w-[18px] transition-all duration-500 ease-out hover:scale-125 hover:-rotate-12 ${
                      activeTemplate?.source === "library"
                        ? activeTemplate.favourite
                          ? "fill-amber-400 text-amber-500 drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]"
                          : "text-slate-400 hover:text-amber-500"
                        : favourites.has(selectedTemplate)
                          ? "fill-amber-400 text-amber-500 drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]"
                          : "text-slate-400 hover:text-amber-500"
                    }`}
                  />
                </button>
              </div>

              {isCancellation && (
                <div className="w-full pt-0.5">
                  <div className="grid grid-cols-4 gap-1 p-1.5 rounded-xl bg-slate-100/80 dark:bg-[#070a14]/70 border border-slate-200/80 dark:border-white/[0.10] backdrop-blur-md shadow-inner relative">
                    {(["CCO", "NAMO", "NON NAMO", "Account Check"] as const).map((type) => {
                      const isSelected = cancellationType === type;
                      const label = type === "Account Check" ? "Insight" : type;
                      return (
                        <button
                          key={type}
                          type="button"
                          onClick={() => {
                            if (cancellationType !== type) {
                              setCancellationType(type);
                              setCancellationStoredRows([]);
                            }
                          }}
                          title={type === "Account Check" ? "Insight" : undefined}
                          className={cn(
                            "relative py-2 px-1 text-[10px] sm:text-[11px] font-black uppercase tracking-wider rounded-lg transition-all duration-200 text-center flex items-center justify-center select-none z-10",
                            isSelected
                              ? "text-white"
                              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/40 dark:hover:bg-white/[0.06]"
                          )}
                        >
                          {isSelected && (
                            <motion.div
                              layoutId="activeCancellationTypeBadge"
                              transition={{ type: "spring", stiffness: 450, damping: 32 }}
                              className="absolute inset-0 bg-gradient-to-r from-sky-400 via-blue-600 to-blue-700 rounded-lg shadow-md z-[-1] border border-sky-300/40"
                              style={{
                                boxShadow:
                                  "0 4px 16px rgba(2, 132, 199, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.35)",
                              }}
                            />
                          )}
                          <span className="truncate relative z-10">{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {(isCancellation || isUpdateAcceptedAndNone) && (
                <div className="w-full pt-2 space-y-3">
                  <div className="h-px w-full bg-gradient-to-r from-transparent via-slate-200/80 dark:via-white/[0.08] to-transparent" />
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500 dark:text-slate-400 flex items-center gap-2">
                      <Database className="h-3.5 w-3.5 text-sky-500 dark:text-sky-400" />
                      Batch Size Limit
                    </span>
                    <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-500/10 dark:bg-sky-400/15 border border-sky-500/25 dark:border-sky-400/30 shadow-[0_0_12px_rgba(56,189,248,0.15)]">
                      <span className="font-mono text-xs font-black text-sky-600 dark:text-sky-300">{batchSize}</span>
                      <span className="text-[9px] font-bold uppercase tracking-wider text-sky-600/70 dark:text-sky-400/70">
                        / BLOCK
                      </span>
                    </div>
                  </div>
                  <div className="px-1">
                    <input
                      type="range"
                      min="50"
                      max="2000"
                      step="50"
                      value={batchSize}
                      onChange={(e) => setBatchSize(Number(e.target.value))}
                      className="w-full h-1.5 bg-slate-200 dark:bg-white/[0.08] rounded-full appearance-none cursor-pointer accent-sky-500 transition-all focus:outline-none focus:ring-2 focus:ring-sky-500/30"
                    />
                    <div className="flex justify-between text-[9px] font-mono font-bold text-slate-400 dark:text-slate-500 mt-2 px-0.5">
                      <span>50</span>
                      <span>2000</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {!isAssetTransfer ? (
              <SOQLStep1Card
                isCaseAssign={isCaseAssign}
                isCancellation={isCancellation}
                cancellationType={cancellationType}
                activeTemplate={activeTemplate}
                ticketsInput={ticketsInput}
                setTicketsInput={setTicketsInput}
                setGeneratedAtLeastOnce={setGeneratedAtLeastOnce}
                parsedTickets={parsedTickets}
                ticketDuplicates={ticketDuplicates}
                cancellationUniqueRequestedTickets={cancellationUniqueRequestedTickets}
                inputBatchCount={inputBatchCount}
                inputBatchSize={inputBatchSize}
                step1TargetPlaceholder={step1TargetPlaceholder}
                placeholderSubIndex={placeholderSubIndex}
                placeholderBlink={placeholderBlink}
                uploadState={uploadState}
                setUploadState={setUploadState}
                isDragging={isDragging}
                uploadSummary={uploadSummary}
                setUploadSummary={setUploadSummary}
                missingCases={missingCases}
                handleDragOver={handleDragOver}
                handleDragEnter={handleDragEnter}
                handleDragLeave={handleDragLeave}
                handleFileUpload={handleFileUpload}
                handleCopy={handleCopy}
                handleClear={handleClear}
                triggerGenerate={triggerGenerate}
                changeCancellationInputMode={changeCancellationInputMode}
                algo1Result={algo1Result}
              />
            ) : ASSET_TRANSFER_MAINTENANCE ? (
              <motion.div
                key="asset-transfer-maintenance-left"
                variants={cardItemVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="rounded-3xl border border-amber-500/30 bg-amber-500/[0.06] dark:bg-amber-500/[0.05] backdrop-blur-md p-5 sm:p-6 space-y-3"
              >
                <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/15 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-300">
                  <Wrench className="h-3 w-3" />
                  Temporarily Disabled
                </div>
                <h3 className="text-base font-black tracking-tight text-foreground">
                  Asset Transfer Unavailable
                </h3>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Inputs and SOQL generation for Asset Transfer are paused while maintenance is under process.
                  Please choose any other preset above to continue working.
                </p>
              </motion.div>
            ) : (
              <AssetTransferStep1Card
                assetTransferInputMode={assetTransferInputMode}
                changeAssetTransferInputMode={changeAssetTransferInputMode}
                assetTransferInput={assetTransferInput}
                setAssetTransferInput={setAssetTransferInput}
                assetPairs={assetPairs}
                uploadState={uploadState}
                setUploadState={setUploadState}
                isDragging={isDragging}
                uploadSummary={uploadSummary}
                setUploadSummary={setUploadSummary}
                handleDragOver={handleDragOver}
                handleDragEnter={handleDragEnter}
                handleDragLeave={handleDragLeave}
                handleFileUpload={handleFileUpload}
                handleClear={handleClear}
                triggerGenerate={triggerGenerate}
              />
            )}
          </AnimatePresence>
        </motion.div>

        <div className="2xl:col-span-8 xl:col-span-8 min-w-0 flex flex-col h-full min-h-0 relative">
          <AnimatePresence mode="wait" initial={false}>
            {isTS && (
              <motion.div
                key="right-col-ts"
                variants={cardContainerVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="grid grid-cols-1 lg:grid-cols-2 gap-5 w-full"
              >
                <motion.div id="soql-step-ts-2" variants={cardItemVariants} className="h-[335px] lg:h-[355px]">
                  <QueryPreviewCard
                    step="STEP 2"
                    title="TS (Ticket Status)"
                    subtitle="WorkOrder query preview"
                    batches={workOrderPreview}
                    batchIndex={tsBatchIndex}
                    setBatchIndex={setTsBatchIndex}
                    className="h-full"
                    onCopy={handleCopy}
                  />
                </motion.div>
                <motion.div id="soql-step-ts-paste" variants={cardItemVariants} className="h-[335px] lg:h-[355px]">
                  <PasteResultCard
                    step="PASTE"
                    title="Paste Ticket result"
                    subtitle="Transform Status to Accepted"
                    value={tsResultPaste}
                    onChange={setTsResultPaste}
                    transformedValue={transformStatus(tsResultPaste, "Accepted", "WorkOrder")}
                    className="h-full"
                    onCopy={handleCopy}
                  />
                </motion.div>
                <motion.div id="soql-step-sa-3" variants={cardItemVariants} className="h-[335px] lg:h-[355px]">
                  <QueryPreviewCard
                    step="STEP 3"
                    title="SA (Service Appointment)"
                    subtitle="ServiceAppointment query preview"
                    batches={serviceAppointmentPreview}
                    batchIndex={saBatchIndex}
                    setBatchIndex={setSaBatchIndex}
                    className="h-full"
                    onCopy={handleCopy}
                  />
                </motion.div>
                <motion.div id="soql-step-sa-paste" variants={cardItemVariants} className="h-[335px] lg:h-[355px]">
                  <PasteResultCard
                    step="PASTE"
                    title="Paste Service Appointment result"
                    subtitle="Transform Status to None"
                    value={saResultPaste}
                    onChange={setSaResultPaste}
                    transformedValue={transformStatus(saResultPaste, "None", "ServiceAppointment")}
                    className="h-full"
                    onCopy={handleCopy}
                  />
                </motion.div>
              </motion.div>
            )}

            {isChildDetailsToParent && (
              <motion.div
                key="right-col-child-details"
                variants={cardContainerVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="grid grid-cols-1 lg:grid-cols-2 gap-5 h-full 2xl:relative 2xl:grid-rows-2 w-full"
              >
                <ChildDetailsWorkspace
                  activeTemplate={activeTemplate}
                  otherPreview={otherPreview}
                  otherBatchIndex={otherBatchIndex}
                  setOtherBatchIndex={setOtherBatchIndex}
                  childDetailsInput={childDetailsInput}
                  setChildDetailsInput={setChildDetailsInput}
                  childOutput={customChildDetailsProcessor.output}
                  childDetailsModeTab={childDetailsModeTab}
                  setChildDetailsModeTab={setChildDetailsModeTab}
                  childDetailsListStyle={childDetailsListStyle}
                  setChildDetailsListStyle={setChildDetailsListStyle}
                  childDetailsEmailText={childDetailsEmailText}
                  defaultChildDetailsEmailHtml={defaultChildDetailsEmailHtml}
                  childDetailsPostText={childDetailsPostText}
                  customChildDetailsEmail={customChildDetailsEmail}
                  setCustomChildDetailsEmail={setCustomChildDetailsEmail}
                  customChildDetailsPost={customChildDetailsPost}
                  setCustomChildDetailsPost={setCustomChildDetailsPost}
                  recordCount={childDetailsDispatchRecords.length}
                  onCopy={handleCopy}
                />
              </motion.div>
            )}

            {isAssetTransfer && (
              <motion.div
                key="right-col-asset-transfer"
                variants={cardContainerVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                className={
                  ASSET_TRANSFER_MAINTENANCE
                    ? "w-full flex flex-col"
                    : "grid grid-cols-1 xl:grid-cols-2 gap-6 w-full"
                }
              >
                {ASSET_TRANSFER_MAINTENANCE ? (
                  <div
                    role="status"
                    aria-live="polite"
                    className="rounded-3xl border border-amber-500/30 bg-white/60 dark:bg-[#0b0c10]/65 backdrop-blur-md shadow-xl p-8 sm:p-12 flex flex-col items-center justify-center text-center gap-4 min-h-[340px]"
                  >
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 shadow-inner">
                      <Wrench className="h-8 w-8" />
                    </div>
                    <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/35 bg-amber-500/10 px-3.5 py-1 text-[11px] font-black uppercase tracking-widest text-amber-700 dark:text-amber-300">
                      Temporarily Disabled
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
                      Maintenance Under Process
                    </h2>
                    <p className="max-w-lg text-sm sm:text-base leading-relaxed text-muted-foreground">
                      The <strong className="text-foreground">Asset Transfer</strong> page is temporarily disabled while
                      maintenance is under process. Kindly wait until the fix is deployed.
                    </p>
                    <p className="text-xs text-muted-foreground/80">
                      Only Asset Transfer is affected — all other SOQL Generator workflows remain available.
                    </p>
                  </div>
                ) : (
                  <AssetTransferWorkspace
                    assetTransferComponentSOQL={assetTransferComponentSOQL}
                    assetTransferAccountSOQL={assetTransferAccountSOQL}
                    assetSOQLResult={assetSOQLResult}
                    setAssetSOQLResult={setAssetSOQLResult}
                    accountSOQLResult={accountSOQLResult}
                    setAccountSOQLResult={setAccountSOQLResult}
                    transferOutput={transferOutput}
                    setTransferOutput={setTransferOutput}
                    transferDebug={transferDebug}
                    setTransferDebug={setTransferDebug}
                    transferModeTab={transferModeTab}
                    setTransferModeTab={setTransferModeTab}
                    transferEmailText={transferEmailText}
                    transferPostText={transferPostText}
                    customTransferEmail={customTransferEmail}
                    setCustomTransferEmail={setCustomTransferEmail}
                    customTransferPost={customTransferPost}
                    setCustomTransferPost={setCustomTransferPost}
                    transferListStyle={transferListStyle}
                    setTransferListStyle={setTransferListStyle}
                    activeTransferPairs={activeTransferPairs}
                    transferPendingExceptions={transferPendingExceptions}
                    handleProcessTransfer={handleProcessTransfer}
                    handleDownloadTransfer={handleDownloadTransfer}
                    handleCopy={handleCopy}
                    handleCopyTransferEmail={handleCopyTransferEmail}
                    handleCopyTransferPost={handleCopyTransferPost}
                    handleCopyTransferTab={handleCopyTransferTab}
                    handleCopySubject={handleCopySubject}
                  />
                )}
              </motion.div>
            )}

            {isCancellation && (
              <motion.div
                key="right-col-cancellation"
                variants={cardContainerVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="grid grid-cols-1 2xl:grid-cols-2 gap-6 w-full"
              >
                <CancellationWorkspace
                  cancellationType={cancellationType}
                  cancellationQueryBatches={cancellationQueryBatches}
                  cancellationBatchSyncStatus={cancellationBatchSyncStatus}
                  cancellationExecutionBatchIndex={cancellationExecutionBatchIndex}
                  setCancellationExecutionBatchIndex={setCancellationExecutionBatchIndex}
                  cancellationExecutionInput={cancellationExecutionInput}
                  cancellationPastedBatches={cancellationPastedBatches}
                  cancellationResultBatchCount={cancellationResultBatchCount}
                  cancellationStoredRows={cancellationStoredRows}
                  parsedTickets={parsedTickets}
                  ticketDuplicates={ticketDuplicates}
                  cancellationUniqueRequestedTickets={cancellationUniqueRequestedTickets}
                  cancellationExecutionRows={cancellationExecutionRows}
                  uniqueExecutableCancellationRows={uniqueExecutableCancellationRows}
                  cancellationMatchedTicketCount={cancellationMatchedTicketCount}
                  cancellationMissingTickets={cancellationMissingTickets}
                  cancellationUnexpectedResultCount={cancellationUnexpectedResultCount}
                  cancellationCanceledOutput={cancellationCanceledOutput}
                  cancellationFailedInput={cancellationFailedInput}
                  setCancellationFailedInput={setCancellationFailedInput}
                  cancellationUpdateDebug={cancellationUpdateDebug}
                  algo1Result={algo1Result}
                  ccoAlgoResult={ccoAlgoResult}
                  namoAlgo2Result={namoAlgo2Result}
                  nonNamoAlgo3Result={nonNamoAlgo3Result}
                  accountCheckResult={accountCheckResult}
                  filteredAccountCheckRows={filteredAccountCheckRows}
                  accountCheckFilter={accountCheckFilter}
                  setAccountCheckFilter={setAccountCheckFilter}
                  accountCheckSearch={accountCheckSearch}
                  setAccountCheckSearch={setAccountCheckSearch}
                  parsedCancellationFailed={parsedCancellationFailed}
                  step5EmailTab={step5EmailTab}
                  setStep5EmailTab={setStep5EmailTab}
                  step5PostTab={step5PostTab}
                  setStep5PostTab={setStep5PostTab}
                  setShowDiscrepancyModal={setShowDiscrepancyModal}
                  setShowAccountCheckHandoverModal={setShowAccountCheckHandoverModal}
                  setShowCancellationHandoverModal={setShowCancellationHandoverModal}
                  handleClearCancellationBatches={handleClearCancellationBatches}
                  handleCancellationResultPaste={handleCancellationResultPaste}
                  handleMergeCancellationBatchText={handleMergeCancellationBatchText}
                  handleCancellationResultInputChange={handleCancellationResultInputChange}
                  handleCopyMissingTickets={handleCopyMissingTickets}
                  handleGenerateMissingAuditQuery={handleGenerateMissingAuditQuery}
                  handleDownloadCancellationOutput={handleDownloadCancellationOutput}
                  handleDownloadAccountCheckOutput={handleDownloadAccountCheckOutput}
                  copySegmentTickets={copySegmentTickets}
                  handleCopy={handleCopy}
                />
              </motion.div>
            )}

            {isCaseAssign && (
              <motion.div
                key="right-col-case-assign"
                variants={cardContainerVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="space-y-6 w-full flex flex-col h-full min-h-0"
              >
                <CaseAssignWorkspace
                  caseAssignMode={caseAssignMode}
                  setCaseAssignMode={setCaseAssignMode}
                  caseAssignmentRows={caseAssignmentRows}
                  parsedCaseIds={parsedCaseIds}
                  caseOwners={caseOwners}
                  activeCaseOwners={activeCaseOwners}
                  caseOwnerLoadState={caseOwnerLoadState}
                  caseOwnerAction={caseOwnerAction}
                  selectedOwnerIds={selectedOwnerIds}
                  setSelectedOwnerIds={setSelectedOwnerIds}
                  selectedOwnerObjects={selectedOwnerObjects}
                  quantityOwnerConfigs={quantityOwnerConfigs}
                  setQuantityOwnerConfigs={setQuantityOwnerConfigs}
                  quantitySelectedTotal={quantitySelectedTotal}
                  ticketsInput={ticketsInput}
                  setTicketsInput={setTicketsInput}
                  setGeneratedAtLeastOnce={setGeneratedAtLeastOnce}
                  caseAssignOutput={caseAssignOutput}
                  caseAssignmentResult={caseAssignmentResult}
                  roundRobinHistory={roundRobinHistory}
                  cumulativeLoad={cumulativeLoad}
                  ownerForm={ownerForm}
                  setOwnerForm={setOwnerForm}
                  editingOwnerRecordId={editingOwnerRecordId}
                  handleRunCaseAssignment={handleRunCaseAssignment}
                  handleRevertAssignment={handleRevertAssignment}
                  handleDownloadCaseAssignment={handleDownloadCaseAssignment}
                  handleCopy={handleCopy}
                  handleClear={handleClear}
                  refreshCaseOwners={refreshCaseOwners}
                  handleExportOwners={handleExportOwners}
                  handleImportOwners={handleImportOwners}
                  handleResetOwners={handleResetOwners}
                  handleAddOrUpdateOwner={handleAddOrUpdateOwner}
                  clearCaseOwnerForm={clearCaseOwnerForm}
                  handleEditOwner={handleEditOwner}
                  handleToggleOwnerStatus={handleToggleOwnerStatus}
                  handleDeleteOwner={handleDeleteOwner}
                />
              </motion.div>
            )}

            {!isTS && !isSA && !isAssetTransfer && !isChildDetailsToParent && !isCancellation && !isCaseAssign && (
              <motion.div
                id="soql-step-default-2"
                key={`right-col-default-${selectedTemplate}`}
                variants={cardContainerVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="w-full"
              >
                <motion.div variants={cardItemVariants} className="w-full">
                  <QueryPreviewCard
                    title={activeTemplate?.name ?? "Query Preview"}
                    subtitle={`${activeTemplate?.category ?? ""} query preview`}
                    batches={otherPreview}
                    batchIndex={otherBatchIndex}
                    setBatchIndex={setOtherBatchIndex}
                    onCopy={handleCopy}
                  />
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {showDiscrepancyModal && (
        <DiscrepancyAuditDiffModal
          isOpen={showDiscrepancyModal}
          onClose={() => setShowDiscrepancyModal(false)}
          items={discrepancyDiffItems}
          missingTickets={cancellationMissingTickets}
          onCopyMissing={handleCopyMissingTickets}
          onAuditQuery={handleGenerateMissingAuditQuery}
        />
      )}

      {showAccountCheckHandoverModal && (
        <AccountCheckHandoverModal
          isOpen={showAccountCheckHandoverModal}
          onClose={() => setShowAccountCheckHandoverModal(false)}
          result={accountCheckResult}
        />
      )}

      {showCancellationHandoverModal && (
        <CancellationHandoverModal
          isOpen={showCancellationHandoverModal}
          onClose={() => setShowCancellationHandoverModal(false)}
          type={cancellationType === "NAMO" ? "NAMO" : cancellationType === "NON NAMO" ? "NON NAMO" : "CCO"}
          namoResult={namoAlgo2Result}
          nonNamoResult={nonNamoAlgo3Result}
          ccoResult={ccoAlgoResult}
        />
      )}
    </div>
  );
}
