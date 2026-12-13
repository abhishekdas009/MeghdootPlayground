"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { step1CardVariants } from "@/components/soql/soql-motion";
import { processAlgo1TicketClassification } from "@/lib/cancellation-algo";
import { parseCaseIds } from "@/lib/parsers";
import { cleanTicket, type Template } from "@/lib/soql-generator-utils";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Filter,
  Pencil,
  PlayCircle,
  RotateCcw,
  Trash2,
  Upload,
} from "lucide-react";

export interface UploadSummaryInfo {
  file: string;
  scannedLines: number;
  total: number;
  unique: number;
  valid: number;
  missing: number;
}

export function SOQLStep1Card({
  isCaseAssign,
  isCancellation,
  cancellationType,
  activeTemplate,
  ticketsInput,
  setTicketsInput,
  setGeneratedAtLeastOnce,
  parsedTickets,
  ticketDuplicates,
  cancellationUniqueRequestedTickets,
  inputBatchCount,
  inputBatchSize,
  step1TargetPlaceholder,
  placeholderSubIndex,
  placeholderBlink,
  uploadState,
  setUploadState,
  isDragging,
  uploadSummary,
  setUploadSummary,
  missingCases,
  handleDragOver,
  handleDragEnter,
  handleDragLeave,
  handleFileUpload,
  handleCopy,
  handleClear,
  triggerGenerate,
  changeCancellationInputMode,
  algo1Result,
}: {
  isCaseAssign: boolean;
  isCancellation: boolean;
  cancellationType: "CCO" | "NAMO" | "NON NAMO" | "Account Check";
  activeTemplate?: Template;
  ticketsInput: string;
  setTicketsInput: React.Dispatch<React.SetStateAction<string>>;
  setGeneratedAtLeastOnce: React.Dispatch<React.SetStateAction<boolean>>;
  parsedTickets: string[];
  ticketDuplicates: string[];
  cancellationUniqueRequestedTickets: string[];
  inputBatchCount: number;
  inputBatchSize: number;
  step1TargetPlaceholder: string;
  placeholderSubIndex: number;
  placeholderBlink: boolean;
  uploadState: "idle" | "reading" | "scanning" | "validating" | "success" | "error";
  setUploadState: React.Dispatch<
    React.SetStateAction<"idle" | "reading" | "scanning" | "validating" | "success" | "error">
  >;
  isDragging: boolean;
  uploadSummary: UploadSummaryInfo | null;
  setUploadSummary: React.Dispatch<React.SetStateAction<UploadSummaryInfo | null>>;
  missingCases: string[];
  handleDragOver: (event: React.DragEvent<HTMLDivElement>) => void;
  handleDragEnter: (event: React.DragEvent<HTMLDivElement>) => void;
  handleDragLeave: (event: React.DragEvent<HTMLDivElement>) => void;
  handleFileUpload: (
    event: React.ChangeEvent<HTMLInputElement> | React.DragEvent<HTMLDivElement>
  ) => void;
  handleCopy: (value: string, htmlContent?: string) => void;
  handleClear: () => void;
  triggerGenerate: () => void;
  changeCancellationInputMode: (mode: "manual" | "upload") => void;
  algo1Result: ReturnType<typeof processAlgo1TicketClassification>;
}) {
  const parseTicketsLocal = (input: string) =>
    input.trim()
      ? input
          .split(/[\n\r,\t]+/)
          .map((t) => cleanTicket(t))
          .filter((t) => t.length > 0)
      : [];

  return (
    <motion.div
      id="soql-step-1"
      key={`step1-${isCancellation ? "cancellation" : isCaseAssign ? "caseassign" : "standard"}`}
      variants={step1CardVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      className="flex flex-col flex-1 min-h-0 rounded-2xl border border-slate-200/80 dark:border-white/[0.12] bg-white/50 dark:bg-[#0b0c10]/45 backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.06),inset_0_1px_0_0_rgba(255,255,255,0.7)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.7),inset_0_1px_0_0_rgba(255,255,255,0.12)] overflow-hidden relative group transition-all duration-300"
    >
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/50 dark:via-white/25 to-transparent pointer-events-none" />
      <div className="absolute top-2 left-4 md:top-3 md:left-5 pointer-events-none select-none z-0 overflow-hidden opacity-90 transition-all duration-700 ease-out group-hover:translate-x-3 group-hover:scale-105 group-hover:opacity-100 origin-left">
        <span className="insight-table-watermark whitespace-nowrap text-[45px] md:text-[55px] lg:text-[65px] leading-[0.8] font-black tracking-tighter">
          STEP 1
        </span>
      </div>

      <div className="p-4 sm:p-5 pb-2 relative z-10 flex items-center justify-between gap-3 mt-6 md:mt-7">
        <div className="flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-sky-400 shadow-[0_0_10px_#38bdf8] mr-0.5 inline-block shrink-0" />
          <h3 className="text-sm sm:text-base font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
            {isCaseAssign
              ? "Upload or Paste Case IDs"
              : isCancellation
                ? cancellationType === "NAMO"
                  ? "Paste Auto PMS Tickets for NAMO"
                  : cancellationType === "NON NAMO"
                    ? "Paste Auto PMS Tickets for NON-NAMO"
                    : cancellationType === "Account Check"
                      ? "Paste Tickets (PMS & NON-PMS) for Account Check"
                      : "Paste Tickets for CCO Cancellation"
                : activeTemplate?.category === "Asset"
                  ? "Paste Component IDs"
                  : "Paste Ticket Numbers"}
          </h3>
        </div>
      </div>

      <div className="p-4 sm:p-5 pt-2 space-y-4 flex-1 flex flex-col min-h-0 relative z-10">
        {isCaseAssign ? (
          <div className="flex flex-col space-y-4 flex-1 min-h-0 h-full">
            <div
              tabIndex={0}
              onDragOver={handleDragOver}
              onDragEnter={handleDragEnter}
              onDragLeave={handleDragLeave}
              onDrop={handleFileUpload}
              onPaste={(e) => {
                const text = e.clipboardData.getData("text");
                if (text && text.trim()) {
                  const extractedCaseIds = parseCaseIds(text);
                  const extractedTickets = isCancellation ? parseTicketsLocal(text) : [];
                  const ids = Array.from(new Set([...extractedCaseIds, ...extractedTickets]));
                  if (ids.length > 0) {
                    setTicketsInput(ids.join("\n"));
                    toast.success(`Pasted ${ids.length} ticket${ids.length === 1 ? "" : "s"} successfully!`);
                    setUploadState("success");
                    setUploadSummary({
                      file: "Clipboard Paste",
                      scannedLines: text.split(/\r\n|\n|\r/).length,
                      total: ids.length,
                      unique: ids.length,
                      valid: ids.length,
                      missing: 0,
                    });
                  }
                }
              }}
              className={cn(
                "relative flex flex-col flex-1 items-center justify-center rounded-2xl p-8 md:p-12 min-h-[280px] text-center transition-all duration-200 overflow-hidden w-full mx-auto group bg-transparent focus:outline-none",
                uploadState === "reading" || uploadState === "scanning" || uploadState === "validating"
                  ? "bg-blue-50/50 dark:bg-blue-900/10"
                  : isDragging
                    ? "bg-[#0176d3]/10 scale-[1.02] shadow-sm"
                    : "hover:bg-slate-50/50 dark:hover:bg-white/[0.02]"
              )}
            >
              <svg
                className={cn(
                  "absolute inset-[1px] h-[calc(100%-2px)] w-[calc(100%-2px)] pointer-events-none rounded-2xl transition-all duration-300 z-10",
                  uploadState === "reading" || uploadState === "scanning" || uploadState === "validating"
                    ? "text-blue-400/80 animate-[dash_1s_linear_infinite]"
                    : isDragging
                      ? "text-sky-500 dark:text-sky-400 animate-[dash_0.5s_linear_infinite]"
                      : "text-slate-300/80 dark:text-slate-700 group-hover:text-sky-400 group-focus-within:text-sky-400"
                )}
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <linearGradient id="shimmerGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#0176d3" />
                    <stop offset="50%" stopColor="#8b5cf6" />
                    <stop offset="100%" stopColor="#0176d3" />
                  </linearGradient>
                </defs>
                <rect
                  width="100%"
                  height="100%"
                  fill="none"
                  rx="15"
                  ry="15"
                  stroke={isDragging ? "url(#shimmerGradient)" : "currentColor"}
                  strokeWidth="2.5"
                  strokeDasharray="10 10"
                  className="transition-all duration-300 group-hover:animate-[dash_1.2s_linear_infinite] group-focus-within:animate-[dash_1.2s_linear_infinite] group-hover:drop-shadow-[0_0_10px_rgba(56,189,248,0.85)] group-focus-within:drop-shadow-[0_0_10px_rgba(56,189,248,0.85)]"
                />
              </svg>
              {isDragging && <div className="absolute inset-0 z-50 pointer-events-none" />}
              {uploadState === "reading" || uploadState === "scanning" || uploadState === "validating" ? (
                <div className="flex flex-col items-center z-10 pointer-events-none">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900/50 mb-3 animate-pulse">
                    <RotateCcw className="h-5 w-5 text-blue-600 dark:text-blue-400 animate-spin" />
                  </div>
                  <p className="text-sm font-bold text-blue-600 dark:text-blue-400">
                    {uploadState === "reading"
                      ? "Reading file..."
                      : uploadState === "scanning"
                        ? "Scanning for Case IDs..."
                        : "Validating Cases..."}
                  </p>
                </div>
              ) : (
                <>
                  <div
                    className={cn(
                      "flex h-14 w-14 items-center justify-center rounded-full mb-4 shadow-sm z-10 transition-transform duration-200 group-hover:scale-105 pointer-events-none",
                      isDragging
                        ? "bg-primary/10 ring-2 ring-primary/30"
                        : "bg-slate-100 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.08]"
                    )}
                  >
                    <Upload className={cn("h-6 w-6 transition-colors", isDragging ? "text-primary" : "text-slate-500 dark:text-slate-300")} />
                  </div>
                  <p
                    className={cn(
                      "text-base font-black z-10 transition-colors pointer-events-none text-slate-900 dark:text-white tracking-tight",
                      isDragging && "text-primary"
                    )}
                  >
                    {isDragging ? "Drop your file here!" : "Drag & Drop your Case ID report here"}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1 mb-6 z-10 pointer-events-none">
                    Supports CSV, XLSX, XLS, TXT
                  </p>
                  <div className="z-10">
                    <input
                      type="file"
                      id="case-upload"
                      className="sr-only"
                      onChange={handleFileUpload}
                      accept=".csv,.txt,.xlsx,.xls,.tsv"
                    />
                    <label
                      htmlFor="case-upload"
                      className="cursor-pointer inline-flex items-center justify-center rounded-full bg-slate-900 text-white dark:bg-black/60 dark:text-white px-6 py-2.5 text-xs font-bold border border-slate-800 dark:border-white/[0.12] shadow-sm hover:bg-slate-800 dark:hover:bg-white/[0.1] hover:border-sky-500/40 transition-all duration-200"
                    >
                      Browse File
                    </label>
                  </div>
                </>
              )}
            </div>

            {uploadSummary && uploadState === "success" && (
              <div className="rounded-xl border border-emerald-200/50 bg-emerald-50/50 dark:border-emerald-900/30 dark:bg-emerald-900/10 p-4">
                <div className="flex items-center justify-between gap-2 mb-3 border-b border-emerald-100 dark:border-emerald-800/30 pb-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    <h4 className="text-sm font-bold text-emerald-800 dark:text-emerald-300">Upload Complete</h4>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 text-[10px] text-muted-foreground hover:text-foreground cursor-pointer"
                    onClick={() => {
                      setUploadState("idle");
                      setUploadSummary(null);
                      setTicketsInput("");
                    }}
                  >
                    <RotateCcw className="h-3 w-3 mr-1" /> Re-upload
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground font-medium">File</span>
                    <span className="font-bold truncate max-w-[120px]" title={uploadSummary.file}>
                      {uploadSummary.file}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground font-medium">Records Scanned</span>
                    <span className="font-bold">{uploadSummary.scannedLines.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground font-medium">Case IDs / Tickets</span>
                    <span className="font-bold">{uploadSummary.total.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground font-medium">Unique IDs</span>
                    <span className="font-bold">{uploadSummary.unique.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">Valid</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      {uploadSummary.valid.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-rose-500 font-bold">Not Found</span>
                    <span className="font-bold text-rose-500">{uploadSummary.missing.toLocaleString()}</span>
                  </div>
                </div>
                {missingCases.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-emerald-100 dark:border-emerald-800/30">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-rose-600 dark:text-rose-400">
                        {missingCases.length} Cases Not Found
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 text-[10px] text-rose-600 hover:text-rose-700 hover:bg-rose-100/50"
                        onClick={() => handleCopy(missingCases.join("\n"))}
                      >
                        <Copy className="h-3 w-3 mr-1" /> Copy Missing
                      </Button>
                    </div>
                    <div className="max-h-24 overflow-y-auto rounded bg-white/60 dark:bg-black/40 p-2 text-[10px] font-mono text-muted-foreground">
                      {missingCases.slice(0, 50).join("\n")}
                      {missingCases.length > 50 && `\n...and ${missingCases.length - 50} more`}
                    </div>
                  </div>
                )}
                {isCancellation && (
                  <div className="mt-3 pt-2 border-t border-emerald-100/60 dark:border-emerald-800/20 flex justify-end">
                    <button
                      type="button"
                      onClick={() => changeCancellationInputMode("manual")}
                      className="text-xs text-sky-500 hover:text-sky-400 font-bold underline underline-offset-2 cursor-pointer flex items-center gap-1"
                    >
                      <Pencil className="w-3 h-3" />
                      Edit extracted tickets in Type/Paste view
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="flex-1 flex flex-col space-y-2">
              <div
                onDragOver={handleDragOver}
                onDragEnter={handleDragEnter}
                onDragLeave={handleDragLeave}
                onDrop={handleFileUpload}
                className="relative flex-1 flex flex-col group rounded-2xl overflow-hidden bg-transparent min-h-[250px]"
              >
                <svg
                  className="absolute inset-[1px] h-[calc(100%-2px)] w-[calc(100%-2px)] pointer-events-none rounded-2xl transition-all duration-300 z-10 text-slate-300 dark:text-slate-600/90 group-hover:text-sky-400 group-focus-within:text-sky-400"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <rect
                    width="100%"
                    height="100%"
                    fill="none"
                    rx="15"
                    ry="15"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeDasharray="10 10"
                    className="transition-all duration-300 group-hover:animate-[dash_1.2s_linear_infinite] group-focus-within:animate-[dash_1.2s_linear_infinite] group-hover:drop-shadow-[0_0_10px_rgba(56,189,248,0.85)] group-focus-within:drop-shadow-[0_0_10px_rgba(56,189,248,0.85)]"
                  />
                </svg>

                {!ticketsInput && (
                  <div className="absolute top-4 left-4 right-4 pointer-events-none z-10 font-mono text-xs leading-relaxed select-none flex items-center">
                    <span className="font-light text-slate-400/80 dark:text-slate-400/70 tracking-normal transition-opacity duration-300">
                      {step1TargetPlaceholder.substring(0, placeholderSubIndex)}
                    </span>
                    <span
                      className={cn(
                        "inline-block w-[1.5px] h-3.5 bg-sky-400 dark:bg-sky-400 rounded-full ml-0.5 transition-opacity duration-300 ease-in-out",
                        placeholderBlink ? "opacity-100 shadow-[0_0_6px_rgba(56,189,248,0.7)]" : "opacity-0"
                      )}
                    />
                  </div>
                )}

                <Textarea
                  placeholder=""
                  className="flex-1 font-mono text-xs leading-relaxed rounded-xl border-transparent bg-transparent focus-visible:ring-0 focus-visible:border-transparent shadow-none p-4 resize-y relative z-20 text-foreground caret-sky-400"
                  value={ticketsInput}
                  onChange={(event) => {
                    setTicketsInput(event.target.value);
                    setGeneratedAtLeastOnce(false);
                  }}
                />
              </div>
              <p className="border-l-2 border-primary/50 py-1 pl-3 text-xs font-medium leading-relaxed text-muted-foreground">
                {isCancellation
                  ? cancellationType === "NAMO"
                    ? "Paste Auto PMS ('A' prefix) ticket numbers for NAMO Cancellation. Account Group Type (NAMO vs NON-NAMO) and Account Name will be classified in Step 3. Supports spaces, commas, tabs, or newlines."
                    : cancellationType === "NON NAMO"
                      ? "Paste Auto PMS ('A' prefix) ticket numbers for NON-NAMO Cancellation. Account Group Type (NON-NAMO vs NAMO) and Account Name will be classified in Step 3. Supports spaces, commas, tabs, or newlines."
                      : cancellationType === "Account Check"
                        ? "Put all tickets that can be PMS and NON PMS. Account Group Type and Account Name details will be verified for all ticket types. Supports spaces, commas, tabs, or newlines."
                        : "Paste NON-PMS ticket numbers for CCO Cancellation. Auto PMS ('A' prefix) tickets are automatically skipped from CCO cancellation if present, but remain safely preserved in master records for approvals, Email Template, and Post outputs. Supports spaces, commas, tabs, or newlines."
                  : "Supports spaces, commas, tabs, or newlines. Drag & drop files directly here anytime."}
              </p>
            </div>

            {isCancellation && cancellationType === "CCO" && parsedTickets.length > 0 && (
              <div className="rounded-2xl border border-slate-200/90 dark:border-white/[0.1] bg-slate-50/80 dark:bg-black/30 p-4 space-y-3.5 shadow-sm">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <Filter className="h-4 w-4 text-sky-500" />
                    <span className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
                      ALGO 1: Ticket Classification &amp; CCO Filtering
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                    Master: {algo1Result.allTickets.length} tickets
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {algo1Result.typeCounts.Breakdown > 0 && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                      B: {algo1Result.typeCounts.Breakdown} Breakdown
                    </span>
                  )}
                  {algo1Result.typeCounts.Service > 0 && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20">
                      S: {algo1Result.typeCounts.Service} Service
                    </span>
                  )}
                  {algo1Result.typeCounts.Commissioning > 0 && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                      C: {algo1Result.typeCounts.Commissioning} Commissioning
                    </span>
                  )}
                  {algo1Result.typeCounts.Demo > 0 && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                      D: {algo1Result.typeCounts.Demo} Demo
                    </span>
                  )}
                  {algo1Result.typeCounts["Stock Defective"] > 0 && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-violet-500/10 text-violet-600 dark:text-violet-400 border border-violet-500/20">
                      X: {algo1Result.typeCounts["Stock Defective"]} Stock Defective
                    </span>
                  )}
                  {algo1Result.typeCounts.Installation > 0 && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20">
                      I: {algo1Result.typeCounts.Installation} Installation
                    </span>
                  )}
                  {algo1Result.typeCounts["Auto PMS"] > 0 && (
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                      A: {algo1Result.typeCounts["Auto PMS"]} Auto PMS (Excluded from CCO)
                    </span>
                  )}
                  {algo1Result.typeCounts.Other > 0 && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-500/10 text-slate-600 dark:text-slate-400 border border-slate-500/20">
                      Other: {algo1Result.typeCounts.Other}
                    </span>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-xl bg-white/60 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/[0.06] text-xs">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      Eligible for CCO Cancellation:{" "}
                      <strong className="text-emerald-600 dark:text-emerald-400 font-black">
                        {algo1Result.ccoCancellationTickets.length}
                      </strong>{" "}
                      tickets
                    </span>
                  </div>
                  {algo1Result.autoPmsTickets.length > 0 ? (
                    <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-bold text-[11px]">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      <span>
                        {algo1Result.autoPmsTickets.length} Auto PMS ticket
                        {algo1Result.autoPmsTickets.length === 1 ? "" : "s"} skipped from CCO
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 text-[11px] font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>All tickets eligible for CCO cancellation</span>
                    </div>
                  )}
                </div>

                {algo1Result.ccoCancellationTickets.length === 0 && algo1Result.autoPmsTickets.length > 0 && (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2.5">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500 mt-0.5" />
                    <div className="space-y-1">
                      <span className="font-bold text-[12px]">
                        All pasted tickets are Auto PMS (&apos;A&apos; prefix)
                      </span>
                      <p className="text-[11px] leading-relaxed text-slate-700 dark:text-slate-300">
                        None of these {algo1Result.autoPmsTickets.length} ticket(s) are eligible for CCO
                        cancellation. They have all been automatically skipped from CCO processing and routed
                        for department approval below. All tickets remain preserved in master records.
                      </p>
                    </div>
                  </div>
                )}

                {algo1Result.autoPmsTickets.length > 0 && (
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 dark:bg-amber-950/20 p-3 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 font-extrabold text-xs">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
                        <span>Auto PMS Approval Required</span>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        type="button"
                        className="h-6 px-2 text-[10px] font-bold border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 rounded-md gap-1"
                        onClick={() => {
                          navigator.clipboard.writeText(algo1Result.approvalSegmentText);
                          toast.success("Copied Auto PMS approval notice to clipboard!");
                        }}
                      >
                        <Copy className="h-3 w-3" /> Copy Notice
                      </Button>
                    </div>

                    <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                      Note: The following Auto PMS ticket(s) cannot be processed for cancellation through CCO.
                      They are preserved in the master collection (
                      <strong className="font-mono text-slate-800 dark:text-slate-200">ALL_TICKETS</strong>)
                      for Email and Post outputs:
                    </p>

                    <div className="flex flex-wrap gap-1 font-mono text-[10px] text-amber-700 dark:text-amber-300 bg-amber-500/10 p-1.5 rounded-lg border border-amber-500/20">
                      {algo1Result.autoPmsTickets.map((t) => (
                        <span key={t} className="px-1.5 py-0.5 rounded bg-white/70 dark:bg-black/30 font-bold">
                          {t}
                        </span>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      {algo1Result.ucpgTickets.length > 0 && (
                        <div className="p-2 rounded-lg bg-white/70 dark:bg-white/[0.04] border border-amber-500/20 space-y-1">
                          <div className="flex items-center justify-between gap-1 text-[11px] font-black text-slate-800 dark:text-slate-200">
                            <span>UCPG – Suraj Sir</span>
                            <span className="text-[9px] text-slate-400 font-medium">(Dept 52, 43, 58, Blank)</span>
                          </div>
                          <div className="space-y-0.5 text-[10px] font-mono text-slate-600 dark:text-slate-300">
                            {algo1Result.ucpgTickets.map((item) => (
                              <div key={`ucpg-${item.ticket}`} className="flex items-center justify-between">
                                <span>• {item.ticket}</span>
                                <span className="text-[9px] text-slate-400">
                                  {item.isBlankDept ? "Dept unavailable" : `Dept ${item.deptCode}`}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {algo1Result.cpsdTickets.length > 0 && (
                        <div className="p-2 rounded-lg bg-white/70 dark:bg-white/[0.04] border border-amber-500/20 space-y-1">
                          <div className="flex items-center justify-between gap-1 text-[11px] font-black text-slate-800 dark:text-slate-200">
                            <span>CPSD – Vishal Sir</span>
                            <span className="text-[9px] text-slate-400 font-medium">(Other Depts, Blank)</span>
                          </div>
                          <div className="space-y-0.5 text-[10px] font-mono text-slate-600 dark:text-slate-300">
                            {algo1Result.cpsdTickets.map((item) => (
                              <div key={`cpsd-${item.ticket}`} className="flex items-center justify-between">
                                <span>• {item.ticket}</span>
                                <span className="text-[9px] text-slate-400">
                                  {item.isBlankDept ? "Dept unavailable" : `Dept ${item.deptCode}`}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <p className="text-[10px] text-slate-500 italic">
                      * All {algo1Result.allTickets.length} original tickets remain preserved in master data for
                      Email Template Output and Post Output.
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-200/80 dark:border-white/[0.08]">
              <span className="font-black uppercase tracking-widest text-[10px] text-muted-foreground">
                {parsedTickets.length === 0
                  ? "No tickets"
                  : `${parsedTickets.length} ticket${parsedTickets.length === 1 ? "" : "s"}`}
              </span>
              {ticketDuplicates.length > 0 && (
                <span
                  className="font-black uppercase tracking-widest text-[10px] text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20"
                  title={`${ticketDuplicates.length} duplicate tickets in input`}
                >
                  {cancellationUniqueRequestedTickets.length} unique ({ticketDuplicates.length} dupe
                  {ticketDuplicates.length === 1 ? "" : "s"})
                </span>
              )}
              <span className="font-black uppercase tracking-widest text-[10px] text-muted-foreground">
                {inputBatchCount === 0 ? "0 batches" : `${inputBatchCount} batch${inputBatchCount === 1 ? "" : "es"}`}
              </span>
              <span className="font-black uppercase tracking-widest text-[10px] text-muted-foreground">
                Max {inputBatchSize} / block
              </span>
              <div className="flex-1" />
              <Button
                variant="outline"
                size="sm"
                className="gap-2 h-10 px-4 rounded-xl text-xs hover:bg-rose-500/10 hover:text-rose-500 hover:border-rose-500/30 transition-all font-bold border-slate-900/[0.08] dark:border-white/[0.08] bg-white/40 dark:bg-white/[0.03] cursor-pointer"
                onClick={handleClear}
              >
                <Trash2 className="h-4 w-4" /> Clear
              </Button>
              <Button
                onClick={triggerGenerate}
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold gap-2 h-10 px-5 rounded-xl text-xs shadow-md shadow-primary/20 transition-all hover:-translate-y-0.5 cursor-pointer"
              >
                <PlayCircle className="h-4 w-4 fill-primary-foreground/20" /> Generate
              </Button>
            </div>
          </>
        )}
      </div>
    </motion.div>
  );
}
