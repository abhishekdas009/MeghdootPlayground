"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { step1CardVariants } from "@/components/soql/soql-motion";
import { type UploadSummaryInfo } from "@/components/soql/soql-step1-card";
import { parseAssetTransferPairs, type AssetTransferPair } from "@/lib/parsers";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { CheckCircle2, Pencil, PlayCircle, RotateCcw, Trash2, Upload } from "lucide-react";

export function AssetTransferStep1Card({
  assetTransferInputMode,
  changeAssetTransferInputMode,
  assetTransferInput,
  setAssetTransferInput,
  assetPairs,
  uploadState,
  setUploadState,
  isDragging,
  uploadSummary,
  setUploadSummary,
  handleDragOver,
  handleDragEnter,
  handleDragLeave,
  handleFileUpload,
  handleClear,
  triggerGenerate,
}: {
  assetTransferInputMode: "manual" | "upload";
  changeAssetTransferInputMode: (mode: "manual" | "upload") => void;
  assetTransferInput: string;
  setAssetTransferInput: React.Dispatch<React.SetStateAction<string>>;
  assetPairs: AssetTransferPair[];
  uploadState: "idle" | "reading" | "scanning" | "validating" | "success" | "error";
  setUploadState: React.Dispatch<
    React.SetStateAction<"idle" | "reading" | "scanning" | "validating" | "success" | "error">
  >;
  isDragging: boolean;
  uploadSummary: UploadSummaryInfo | null;
  setUploadSummary: React.Dispatch<React.SetStateAction<UploadSummaryInfo | null>>;
  handleDragOver: (event: React.DragEvent<HTMLDivElement>) => void;
  handleDragEnter: (event: React.DragEvent<HTMLDivElement>) => void;
  handleDragLeave: (event: React.DragEvent<HTMLDivElement>) => void;
  handleFileUpload: (
    event: React.ChangeEvent<HTMLInputElement> | React.DragEvent<HTMLDivElement>
  ) => void;
  handleClear: () => void;
  triggerGenerate: () => void;
}) {
  return (
    <motion.div
      id="soql-step-1"
      key="step1-asset-transfer"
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

      <div className="p-4 sm:p-5 pb-2 relative z-10 flex flex-wrap items-center justify-between gap-2 mt-6 md:mt-7">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-2.5 h-2.5 rounded-full bg-sky-400 shadow-[0_0_10px_#38bdf8] mr-0.5 inline-block shrink-0" />
          <h3 className="text-sm sm:text-base font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
            {assetTransferInputMode === "manual" ? "Asset Transfer Data" : "Upload Asset Transfer File"}
          </h3>
        </div>
        <div className="flex items-center p-0.5 rounded-xl bg-slate-200/60 dark:bg-black/50 border border-slate-300/60 dark:border-white/[0.08] backdrop-blur-md relative shrink-0">
          <button
            type="button"
            onClick={() => changeAssetTransferInputMode("manual")}
            className={cn(
              "relative z-10 flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-lg transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0",
              assetTransferInputMode === "manual"
                ? "text-slate-900 dark:text-white"
                : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            )}
          >
            {assetTransferInputMode === "manual" && (
              <motion.div
                layoutId="assetTransferModeIndicator"
                className="absolute inset-0 bg-white dark:bg-white/15 rounded-lg shadow-sm -z-10"
                transition={{ type: "spring", stiffness: 450, damping: 32 }}
              />
            )}
            <Pencil className="w-3.5 h-3.5 text-sky-400" />
            <span>Type / Paste</span>
          </button>
          <button
            type="button"
            onClick={() => changeAssetTransferInputMode("upload")}
            className={cn(
              "relative z-10 flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-lg transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0",
              assetTransferInputMode === "upload"
                ? "text-slate-900 dark:text-white"
                : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            )}
          >
            {assetTransferInputMode === "upload" && (
              <motion.div
                layoutId="assetTransferModeIndicator"
                className="absolute inset-0 bg-white dark:bg-white/15 rounded-lg shadow-sm -z-10"
                transition={{ type: "spring", stiffness: 450, damping: 32 }}
              />
            )}
            <Upload className="w-3.5 h-3.5 text-sky-400" />
            <span>Upload File</span>
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-5 pt-2 space-y-4 flex-1 flex flex-col min-h-0 relative z-10">
        <AnimatePresence mode="wait" initial={false}>
          {assetTransferInputMode === "upload" ? (
            <motion.div
              key="asset-transfer-upload"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="flex flex-col space-y-4 flex-1 min-h-0 h-full"
            >
              <div
                tabIndex={0}
                onDragOver={handleDragOver}
                onDragEnter={handleDragEnter}
                onDragLeave={handleDragLeave}
                onDrop={handleFileUpload}
                onPaste={(e) => {
                  const text = e.clipboardData.getData("text");
                  if (text && text.trim()) {
                    const pairs = parseAssetTransferPairs(text);
                    if (pairs.length > 0) {
                      setAssetTransferInput(pairs.map((p) => `${p.componentId}\t${p.newCid}`).join("\n"));
                      toast.success(`Pasted ${pairs.length} Component & CID pairs successfully!`);
                      setUploadState("success");
                      setUploadSummary({
                        file: "Clipboard Paste",
                        scannedLines: text.split(/\r\n|\n|\r/).length,
                        total: pairs.length,
                        unique: pairs.length,
                        valid: pairs.length,
                        missing: 0,
                      });
                    }
                  }
                }}
                className={cn(
                  "relative flex flex-col flex-1 items-center justify-center rounded-2xl p-8 md:p-12 min-h-[280px] text-center transition-all duration-200 overflow-hidden w-full mx-auto group bg-transparent focus:outline-none",
                  uploadState === "reading" || uploadState === "scanning"
                    ? "bg-blue-50/50 dark:bg-blue-900/10"
                    : isDragging
                      ? "bg-[#0176d3]/10 scale-[1.02] shadow-sm"
                      : "hover:bg-slate-50/50 dark:hover:bg-white/[0.02]"
                )}
              >
                <svg
                  className={cn(
                    "absolute inset-[1px] h-[calc(100%-2px)] w-[calc(100%-2px)] pointer-events-none rounded-2xl transition-all duration-300 z-10",
                    uploadState === "reading" || uploadState === "scanning"
                      ? "text-blue-400/80 animate-[dash_1s_linear_infinite]"
                      : isDragging
                        ? "text-sky-500 dark:text-sky-400 animate-[dash_0.5s_linear_infinite]"
                        : "text-slate-300/80 dark:text-slate-700 group-hover:text-sky-400 group-focus-within:text-sky-400"
                  )}
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    <linearGradient id="shimmerGradientAsset" x1="0%" y1="0%" x2="100%" y2="100%">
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
                    stroke={isDragging ? "url(#shimmerGradientAsset)" : "currentColor"}
                    strokeWidth="2.5"
                    strokeDasharray="10 10"
                    className="transition-all duration-300 group-hover:animate-[dash_1.2s_linear_infinite] group-focus-within:animate-[dash_1.2s_linear_infinite] group-hover:drop-shadow-[0_0_10px_rgba(56,189,248,0.85)] group-focus-within:drop-shadow-[0_0_10px_rgba(56,189,248,0.85)]"
                  />
                </svg>
                {isDragging && <div className="absolute inset-0 z-50 pointer-events-none" />}
                {uploadState === "reading" || uploadState === "scanning" ? (
                  <div className="flex flex-col items-center z-10 pointer-events-none">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900/50 mb-3 animate-pulse">
                      <RotateCcw className="h-5 w-5 text-blue-600 dark:text-blue-400 animate-spin" />
                    </div>
                    <p className="text-sm font-bold text-blue-600 dark:text-blue-400">
                      {uploadState === "reading" ? "Reading file..." : "Scanning Component & CID pairs..."}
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
                      {isDragging ? "Drop your file here!" : "Drag & Drop your Component & CID file here"}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1 mb-6 z-10 pointer-events-none">
                      Supports CSV, XLSX, XLS, TXT, TSV
                    </p>
                    <div className="z-10">
                      <input
                        type="file"
                        id="asset-transfer-upload"
                        className="sr-only"
                        onChange={handleFileUpload}
                        accept=".csv,.txt,.xlsx,.xls,.tsv"
                      />
                      <label
                        htmlFor="asset-transfer-upload"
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
                        setAssetTransferInput("");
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
                      <span className="text-muted-foreground font-medium">Pairs Detected</span>
                      <span className="font-bold">{uploadSummary.total.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">Valid Pairs</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        {uploadSummary.valid.toLocaleString()}
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 pt-2 border-t border-emerald-100/60 dark:border-emerald-800/20 flex justify-end">
                    <button
                      type="button"
                      onClick={() => changeAssetTransferInputMode("manual")}
                      className="text-xs text-sky-500 hover:text-sky-400 font-bold underline underline-offset-2 cursor-pointer flex items-center gap-1"
                    >
                      <Pencil className="w-3 h-3" />
                      Edit extracted pairs in Type/Paste view
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="asset-transfer-manual"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="flex-1 flex flex-col space-y-2 min-h-0"
            >
              <label className="text-xs font-black text-slate-500 block uppercase tracking-widest pl-1">
                Component &amp; New CID Pairs
              </label>
              <div
                onDragOver={handleDragOver}
                onDragEnter={handleDragEnter}
                onDragLeave={handleDragLeave}
                onDrop={handleFileUpload}
                className="relative flex-1 flex flex-col group min-h-[220px] rounded-2xl overflow-hidden bg-transparent"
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
                <Textarea
                  placeholder={`COMPONENT        NEW CID\nBSL34933847      CID-2025004\nBSL29709797      CID-4206214\nBSL22295338      CID-6074821`}
                  className="flex-1 min-h-[220px] font-mono text-xs leading-relaxed rounded-xl border-transparent bg-transparent focus-visible:ring-0 focus-visible:border-transparent shadow-none p-4 resize-y relative z-20 text-foreground"
                  value={assetTransferInput}
                  onChange={(event) => setAssetTransferInput(event.target.value)}
                />
              </div>
              <p className="border-l-2 border-blue-400/40 py-1 pl-3 text-xs font-medium leading-relaxed text-muted-foreground flex items-center justify-between">
                <span>
                  Paste component ID and new CID pairs. Tab or space separated. You can also drag &amp; drop
                  files directly here.
                </span>
                <button
                  type="button"
                  onClick={() => changeAssetTransferInputMode("upload")}
                  className="text-sky-500 hover:text-sky-400 font-bold ml-2 underline underline-offset-2 shrink-0 cursor-pointer"
                >
                  Switch to Upload
                </button>
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-200/80 dark:border-white/[0.08]">
          <span className="font-black uppercase tracking-widest text-[10px] text-slate-500 dark:text-slate-400">
            {assetPairs.length} pair{assetPairs.length === 1 ? "" : "s"}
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
            className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold gap-2 h-10 px-5 rounded-xl text-xs shadow-md shadow-blue-500/20 transition-all hover:-translate-y-0.5 cursor-pointer"
          >
            <PlayCircle className="h-4 w-4 fill-white/20" /> Generate Queries
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
