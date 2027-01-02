"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { SOQLHighlighter } from "@/components/ui/soql-highlighter";
import { cardItemVariants } from "@/components/soql/soql-motion";
import { type PendingTransferException } from "@/lib/soql-generator-utils";
import { type AssetTransferPair } from "@/lib/parsers";
import { LiquidPill } from "@/components/vfx/liquid-pill";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  ArrowRightLeft,
  Copy,
  Download,
  ExternalLink,
  Mail,
  MessageSquare,
  Terminal,
} from "lucide-react";

export function AssetTransferWorkspace({
  assetTransferComponentSOQL,
  assetTransferAccountSOQL,
  assetSOQLResult,
  setAssetSOQLResult,
  accountSOQLResult,
  setAccountSOQLResult,
  transferOutput,
  setTransferOutput,
  transferDebug,
  setTransferDebug,
  transferModeTab,
  setTransferModeTab,
  transferEmailText,
  transferPostText,
  customTransferEmail,
  setCustomTransferEmail,
  customTransferPost,
  setCustomTransferPost,
  transferListStyle,
  setTransferListStyle,
  activeTransferPairs,
  transferPendingExceptions,
  handleProcessTransfer,
  handleDownloadTransfer,
  handleCopy,
  handleCopyTransferEmail,
  handleCopyTransferPost,
  handleCopyTransferTab,
  handleCopySubject,
}: {
  assetTransferComponentSOQL: string;
  assetTransferAccountSOQL: string;
  assetSOQLResult: string;
  setAssetSOQLResult: React.Dispatch<React.SetStateAction<string>>;
  accountSOQLResult: string;
  setAccountSOQLResult: React.Dispatch<React.SetStateAction<string>>;
  transferOutput: string;
  setTransferOutput: React.Dispatch<React.SetStateAction<string>>;
  transferDebug: string;
  setTransferDebug: React.Dispatch<React.SetStateAction<string>>;
  transferModeTab: "email" | "post" | "debug";
  setTransferModeTab: React.Dispatch<React.SetStateAction<"email" | "post" | "debug">>;
  transferEmailText: string;
  transferPostText: string;
  customTransferEmail: string | null;
  setCustomTransferEmail: React.Dispatch<React.SetStateAction<string | null>>;
  customTransferPost: string | null;
  setCustomTransferPost: React.Dispatch<React.SetStateAction<string | null>>;
  transferListStyle: "tabular" | "numbered" | "bullets";
  setTransferListStyle: React.Dispatch<React.SetStateAction<"tabular" | "numbered" | "bullets">>;
  activeTransferPairs: AssetTransferPair[];
  transferPendingExceptions: PendingTransferException[];
  handleProcessTransfer: () => void;
  handleDownloadTransfer: () => void;
  handleCopy: (value: string, htmlContent?: string) => void;
  handleCopyTransferEmail: () => void;
  handleCopyTransferPost: () => void;
  handleCopyTransferTab: () => void;
  handleCopySubject: () => void;
}) {
  return (
    <>
      <motion.div id="soql-step-at-2" variants={cardItemVariants} className="h-full flex flex-col">
        <Card className="overflow-hidden rounded-3xl border border-slate-200/50 bg-white/20 shadow-none backdrop-blur-md dark:backdrop-blur-sm dark:border-white/[0.1] dark:bg-white/[0.02] dark:shadow-[0_0_50px_-12px_rgba(59,130,246,0.15),inset_0_0_20px_rgba(255,255,255,0.03)] h-full flex flex-col transition-all duration-300 group relative">
          <div className="absolute top-2 left-4 md:top-3 md:left-5 pointer-events-none select-none z-0 overflow-hidden opacity-90 transition-all duration-700 ease-out group-hover:translate-x-3 group-hover:scale-105 group-hover:opacity-100 origin-left">
            <span className="insight-table-watermark whitespace-nowrap text-[45px] md:text-[55px] lg:text-[65px] leading-[0.8] font-black tracking-tighter">
              STEP 2
            </span>
          </div>
          <CardHeader className="pb-3 bg-transparent p-6 relative z-10">
            <div className="flex flex-wrap items-center justify-between gap-3 w-full mt-5 md:mt-6">
              <CardTitle className="text-lg md:text-xl font-black tracking-tight leading-tight text-foreground">
                Asset SOQL Query
              </CardTitle>
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-2 text-xs font-bold hover:bg-blue-500/10 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-500/30 transition-all border-slate-200 dark:border-slate-700 rounded-lg shadow-sm shrink-0 whitespace-nowrap"
                onClick={() => handleCopy(assetTransferComponentSOQL)}
                disabled={!assetTransferComponentSOQL}
              >
                <Copy className="h-3.5 w-3.5" /> Copy
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-6 pt-5 flex-1 flex flex-col min-h-0 relative z-10">
            <div className="flex flex-col overflow-hidden bg-transparent">
              <SOQLHighlighter
                query={assetTransferComponentSOQL || "Paste component pairs to generate Asset SOQL"}
                className={`overflow-auto whitespace-pre-wrap break-words p-0 font-mono text-xs leading-relaxed max-h-[320px] min-h-[100px] selection:bg-blue-500/20 selection:text-blue-900 dark:selection:text-blue-100 ${!assetTransferComponentSOQL ? "text-slate-400/60 dark:text-slate-500/50 font-medium" : "text-slate-800 dark:text-sky-200"}`}
              />
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div id="soql-step-at-3" variants={cardItemVariants} className="h-full flex flex-col">
        <Card className="overflow-hidden rounded-3xl border border-slate-200/50 bg-white/20 shadow-none backdrop-blur-md dark:backdrop-blur-sm dark:border-white/[0.1] dark:bg-white/[0.02] dark:shadow-[0_0_50px_-12px_rgba(59,130,246,0.15),inset_0_0_20px_rgba(255,255,255,0.03)] h-full flex flex-col transition-all duration-300 group relative">
          <div className="absolute top-2 left-4 md:top-3 md:left-5 pointer-events-none select-none z-0 overflow-hidden opacity-90 transition-all duration-700 ease-out group-hover:translate-x-3 group-hover:scale-105 group-hover:opacity-100 origin-left">
            <span className="insight-table-watermark whitespace-nowrap text-[45px] md:text-[55px] lg:text-[65px] leading-[0.8] font-black tracking-tighter">
              STEP 3
            </span>
          </div>
          <CardHeader className="pb-3 bg-transparent p-4 md:p-5 relative z-10">
            <div className="flex items-center gap-3 flex-wrap relative z-10 w-full pr-2 mt-5 md:mt-6">
              <div className="flex flex-col gap-1 w-full relative">
                <CardTitle className="text-lg md:text-xl font-black tracking-tight flex-1 leading-tight text-slate-800 dark:text-white">
                  Asset SOQL Result
                </CardTitle>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">
                  Paste Asset SOQL Result
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6 pt-5 space-y-5 flex-1 flex flex-col min-h-0 relative z-10">
            <Textarea
              placeholder={`Paste Asset SOQL result here...\n"_"\t"Component_Id__c"\t"Id"\t"Status"\t"Asset_Obligation__c"\t"Account.Customer_ID__c"\t"Record_Type__c"\t"Parent.Id"`}
              className="flex-1 min-h-[100px] font-mono text-xs leading-relaxed rounded-xl border border-transparent bg-slate-100/40 dark:bg-black/20 dark:border dark:border-white/[0.05] focus-visible:ring-fuchsia-500/40 focus-visible:border-fuchsia-500 shadow-none p-4 resize-none"
              value={assetSOQLResult}
              onChange={(event) => {
                const val = event.target.value;
                setAssetSOQLResult(val);
                if (!val.trim()) {
                  setAccountSOQLResult("");
                  setTransferOutput("");
                  setTransferDebug("");
                }
              }}
            />
          </CardContent>
        </Card>
      </motion.div>

      <motion.div id="soql-step-at-4" variants={cardItemVariants} className="h-full flex flex-col">
        <Card className="overflow-hidden rounded-3xl border border-slate-200/50 bg-white/20 shadow-none backdrop-blur-md dark:backdrop-blur-sm dark:border-white/[0.1] dark:bg-white/[0.02] dark:shadow-[0_0_50px_-12px_rgba(59,130,246,0.15),inset_0_0_20px_rgba(255,255,255,0.03)] h-full flex flex-col transition-all duration-300 group relative">
          <div className="absolute top-2 left-4 md:top-3 md:left-5 pointer-events-none select-none z-0 overflow-hidden opacity-90 transition-all duration-700 ease-out group-hover:translate-x-3 group-hover:scale-105 group-hover:opacity-100 origin-left">
            <span className="insight-table-watermark whitespace-nowrap text-[45px] md:text-[55px] lg:text-[65px] leading-[0.8] font-black tracking-tighter">
              STEP 4
            </span>
          </div>
          <CardHeader className="pb-3 bg-transparent p-6 relative z-10">
            <div className="flex flex-wrap items-center justify-between gap-3 w-full mt-5 md:mt-6">
              <CardTitle className="text-lg md:text-xl font-black tracking-tight leading-tight text-foreground">
                Account SOQL Query
              </CardTitle>
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-2 text-xs font-bold hover:bg-emerald-500/10 hover:text-emerald-600 hover:border-emerald-500/30 transition-all border-slate-200 dark:border-slate-700 rounded-lg shadow-sm shrink-0 whitespace-nowrap"
                onClick={() => handleCopy(assetTransferAccountSOQL)}
                disabled={!assetTransferAccountSOQL}
              >
                <Copy className="h-3.5 w-3.5" /> Copy
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-6 pt-5 flex-1 flex flex-col min-h-0 relative z-10">
            <div className="flex flex-col overflow-hidden bg-transparent">
              <SOQLHighlighter
                query={assetTransferAccountSOQL || "Paste component pairs to generate Account SOQL"}
                className={`overflow-auto whitespace-pre-wrap break-words p-0 font-mono text-xs leading-relaxed max-h-[320px] min-h-[100px] selection:bg-emerald-500/20 selection:text-emerald-900 dark:selection:text-emerald-100 ${!assetTransferAccountSOQL ? "text-slate-400/60 dark:text-slate-500/50 font-medium" : "text-slate-800 dark:text-sky-200"}`}
              />
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div id="soql-step-at-5" variants={cardItemVariants} className="h-full flex flex-col">
        <Card className="overflow-hidden rounded-3xl border border-slate-200/50 bg-white/20 shadow-none backdrop-blur-md dark:backdrop-blur-sm dark:border-white/[0.1] dark:bg-white/[0.02] dark:shadow-[0_0_50px_-12px_rgba(59,130,246,0.15),inset_0_0_20px_rgba(255,255,255,0.03)] h-full flex flex-col transition-all duration-300 group relative">
          <div className="absolute top-2 left-4 md:top-3 md:left-5 pointer-events-none select-none z-0 overflow-hidden opacity-90 transition-all duration-700 ease-out group-hover:translate-x-3 group-hover:scale-105 group-hover:opacity-100 origin-left">
            <span className="insight-table-watermark whitespace-nowrap text-[45px] md:text-[55px] lg:text-[65px] leading-[0.8] font-black tracking-tighter">
              STEP 5
            </span>
          </div>
          <CardHeader className="pb-3 bg-transparent p-4 md:p-5 relative z-10">
            <div className="flex items-center gap-3 flex-wrap relative z-10 w-full pr-2 mt-5 md:mt-6">
              <div className="flex flex-col gap-1 w-full relative">
                <div className="flex flex-wrap items-start justify-between gap-2 w-full">
                  <CardTitle className="text-lg md:text-xl font-black tracking-tight leading-tight text-slate-800 dark:text-white">
                    Account SOQL Result
                  </CardTitle>
                  <Button
                    className="bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-500 hover:to-purple-500 text-white font-bold gap-2 h-8 px-4 rounded-lg text-[10px] shadow-md shadow-fuchsia-500/20 transition-all hover:-translate-y-0.5 shrink-0 whitespace-nowrap"
                    onClick={handleProcessTransfer}
                    disabled={!assetSOQLResult || !accountSOQLResult}
                  >
                    <ArrowRightLeft className="h-3 w-3" /> Process
                  </Button>
                </div>
                <div className="flex items-center justify-between mt-1">
                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                    Paste Account SOQL Result
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2 h-7 px-3 rounded-lg text-[10px] font-bold border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
                    onClick={handleDownloadTransfer}
                    disabled={!transferOutput}
                  >
                    <Download className="h-3.5 w-3.5 text-slate-400" /> CSV
                  </Button>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6 pt-5 space-y-5 flex-1 flex flex-col min-h-0 relative z-10">
            <Textarea
              placeholder={`Paste Account SOQL result here...\n"_"\t"Customer_ID__c"\t"Id"`}
              className="flex-1 min-h-[100px] font-mono text-xs leading-relaxed rounded-xl border border-transparent bg-slate-100/40 dark:bg-black/20 dark:border dark:border-white/[0.05] focus-visible:ring-fuchsia-500/40 focus-visible:border-fuchsia-500 shadow-none p-4 resize-none"
              value={accountSOQLResult}
              onChange={(event) => {
                const val = event.target.value;
                setAccountSOQLResult(val);
                if (!val.trim()) {
                  setTransferOutput("");
                  setTransferDebug("");
                }
              }}
            />
          </CardContent>
        </Card>
      </motion.div>

      {transferOutput && (
        <motion.div id="soql-step-at-6" variants={cardItemVariants} className="h-full flex flex-col">
          <Card className="overflow-hidden rounded-3xl border border-slate-200/50 bg-white/20 shadow-none backdrop-blur-md dark:backdrop-blur-sm dark:border-white/[0.1] dark:bg-white/[0.02] dark:shadow-[0_0_50px_-12px_rgba(59,130,246,0.15),inset_0_0_20px_rgba(255,255,255,0.03)] h-full flex flex-col transition-all duration-300 group relative">
            <div className="absolute top-2 left-4 md:top-3 md:left-5 pointer-events-none select-none z-0 overflow-hidden opacity-90 transition-all duration-700 ease-out group-hover:translate-x-3 group-hover:scale-105 group-hover:opacity-100 origin-left">
              <span className="insight-table-watermark whitespace-nowrap text-[45px] md:text-[55px] lg:text-[65px] leading-[0.8] font-black tracking-tighter">
                RESULT
              </span>
            </div>
            <CardHeader className="pb-3 bg-transparent p-4 md:p-5 relative z-10">
              <div className="flex flex-col gap-3 w-full mt-5 md:mt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-xl md:text-2xl font-black tracking-tight leading-tight text-slate-800 dark:text-white">
                      Transfer Result
                    </CardTitle>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">
                      Processed Transfer Data
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1 border-t border-slate-200/50 dark:border-white/[0.08] w-full">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 h-8 px-2 gap-1.5 text-xs font-bold hover:bg-emerald-500/10 hover:text-emerald-600 hover:border-emerald-500/30 transition-all border-slate-200 dark:border-slate-700 rounded-lg shadow-xs cursor-pointer justify-center"
                    onClick={() => {
                      handleCopy(transferOutput);
                      toast.success("Transfer CSV copied to clipboard!");
                    }}
                    title="Copy Processed Transfer CSV"
                  >
                    <Copy className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Copy CSV</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 h-8 px-2 gap-1.5 text-xs font-bold hover:bg-blue-500/10 hover:text-blue-600 hover:border-blue-500/30 transition-all border-slate-200 dark:border-slate-700 rounded-lg shadow-xs text-blue-600 dark:text-blue-400 cursor-pointer justify-center"
                    onClick={handleCopyTransferEmail}
                    title="Copy Formatted Email (with table)"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Copy Mail</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 h-8 px-2 gap-1.5 text-xs font-bold hover:bg-emerald-500/10 hover:text-emerald-600 hover:border-emerald-500/30 transition-all border-slate-200 dark:border-slate-700 rounded-lg shadow-xs text-emerald-600 dark:text-emerald-400 cursor-pointer justify-center"
                    onClick={handleCopyTransferPost}
                    title="Copy Chatter / Case Post"
                  >
                    <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Copy Post</span>
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6 pt-5 flex-1 flex flex-col min-h-0 relative z-10">
              <div className="flex flex-col overflow-hidden bg-transparent">
                <SOQLHighlighter
                  query={transferOutput}
                  className="overflow-auto whitespace-pre-wrap break-words p-0 font-mono text-xs leading-relaxed text-slate-800 dark:text-emerald-200 max-h-[320px] min-h-[100px] selection:bg-emerald-500/20 selection:text-emerald-900 dark:selection:text-emerald-100"
                />
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {transferDebug && (
        <motion.div id="soql-step-at-7" variants={cardItemVariants} className="h-full flex flex-col">
          <Card className="overflow-hidden rounded-3xl border border-slate-200/50 bg-white/20 shadow-none backdrop-blur-md dark:backdrop-blur-sm dark:border-white/[0.1] dark:bg-white/[0.02] dark:shadow-[0_0_50px_-12px_rgba(59,130,246,0.15),inset_0_0_20px_rgba(255,255,255,0.03)] h-full flex flex-col transition-all duration-300 group relative">
            <div className="absolute top-2 left-4 md:top-3 md:left-5 pointer-events-none select-none z-0 overflow-hidden opacity-90 transition-all duration-700 ease-out group-hover:translate-x-3 group-hover:scale-105 group-hover:opacity-100 origin-left">
              <span className="insight-table-watermark whitespace-nowrap text-[45px] md:text-[55px] lg:text-[65px] leading-[0.8] font-black tracking-tighter uppercase">
                {transferModeTab === "email" ? "EMAIL" : transferModeTab === "post" ? "POST" : "DEBUG"}
              </span>
            </div>
            <CardHeader className="pb-3 bg-transparent p-4 md:p-5 relative z-10">
              <div className="flex items-center gap-3 flex-wrap relative z-10 w-full pr-2 mt-5 md:mt-6">
                <div className="flex flex-col gap-2 w-full relative">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="inline-flex items-center p-1 rounded-xl bg-slate-200/80 dark:bg-black/60 border border-slate-300/80 dark:border-white/[0.1] shadow-inner">
                      <button
                        type="button"
                        onClick={() => setTransferModeTab("email")}
                        className={cn(
                          "relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer",
                          transferModeTab === "email"
                            ? "z-10 text-white"
                            : "z-0 text-slate-600 dark:text-slate-400 hover:text-foreground hover:bg-white/60 dark:hover:bg-white/[0.06]"
                        )}
                      >
                        {transferModeTab === "email" && (
                          <LiquidPill id="assetTransferOutput" className="absolute inset-0 -z-10 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 shadow-sm shadow-blue-500/25" />
                        )}
                        <Mail className="h-3.5 w-3.5" />
                        <span>Email</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setTransferModeTab("post")}
                        className={cn(
                          "relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer",
                          transferModeTab === "post"
                            ? "z-10 text-white"
                            : "z-0 text-slate-600 dark:text-slate-400 hover:text-foreground hover:bg-white/60 dark:hover:bg-white/[0.06]"
                        )}
                      >
                        {transferModeTab === "post" && (
                          <LiquidPill id="assetTransferOutput" className="absolute inset-0 -z-10 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 shadow-sm shadow-emerald-500/25" />
                        )}
                        <MessageSquare className="h-3.5 w-3.5" />
                        <span>Post</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setTransferModeTab("debug")}
                        className={cn(
                          "relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer",
                          transferModeTab === "debug"
                            ? "z-10 text-white"
                            : "z-0 text-slate-600 dark:text-slate-400 hover:text-foreground hover:bg-white/60 dark:hover:bg-white/[0.06]"
                        )}
                      >
                        {transferModeTab === "debug" && (
                          <LiquidPill id="assetTransferOutput" className="absolute inset-0 -z-10 rounded-lg bg-gradient-to-r from-amber-600 to-orange-600 shadow-sm shadow-amber-500/25" />
                        )}
                        <Terminal className="h-3.5 w-3.5" />
                        <span>Debug</span>
                      </button>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      className={cn(
                        "h-8 gap-2 text-xs font-bold transition-all border-slate-200 dark:border-slate-700 rounded-lg shadow-sm cursor-pointer",
                        transferModeTab === "email"
                          ? "hover:bg-blue-500/10 hover:text-blue-600 hover:border-blue-500/30 text-blue-600 dark:text-blue-400"
                          : transferModeTab === "post"
                            ? "hover:bg-emerald-500/10 hover:text-emerald-600 hover:border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                            : "hover:bg-amber-500/10 hover:text-amber-600 hover:border-amber-500/30 text-amber-600 dark:text-amber-400"
                      )}
                      onClick={handleCopyTransferTab}
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>
                        {transferModeTab === "email"
                          ? "Copy Email"
                          : transferModeTab === "post"
                            ? "Copy Post"
                            : "Copy Debug"}
                      </span>
                    </Button>
                  </div>

                  <div className="mt-1">
                    <CardTitle className="text-xl md:text-2xl font-black tracking-tight flex-1 leading-[1.1] text-slate-800 dark:text-white">
                      {transferModeTab === "email" ? (
                        <>
                          Transfer
                          <br />
                          Email Dispatch
                        </>
                      ) : transferModeTab === "post" ? (
                        <>
                          Transfer
                          <br />
                          Chatter &amp; Case Post
                        </>
                      ) : (
                        <>
                          Transfer
                          <br />
                          Debug Info
                        </>
                      )}
                    </CardTitle>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">
                      {transferModeTab === "email"
                        ? "Formatted Notification for Customer / Team"
                        : transferModeTab === "post"
                          ? "Salesforce Case / Chatter Feed Update"
                          : "Processing Logs & ID Mappings"}
                    </p>
                  </div>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-4 md:p-5 pt-1 flex-1 flex flex-col min-h-0 relative z-10 gap-3">
              {transferModeTab === "email" && (
                <div className="flex-1 flex flex-col min-h-0 gap-3">
                  <div className="flex items-center justify-between gap-2 p-2 px-3 rounded-xl bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-500/30 text-xs shadow-2xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-extrabold text-blue-600 dark:text-blue-400 text-[10px] uppercase tracking-wider shrink-0">
                        Subject:
                      </span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 truncate select-all text-xs">
                        Confirmation of Asset Transfer Completion
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 px-2 text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 gap-1 rounded-md cursor-pointer"
                        onClick={handleCopySubject}
                        title="Copy Subject Line"
                      >
                        <Copy className="h-3 w-3" /> Copy Subject
                      </Button>
                      <a
                        href={`mailto:?subject=${encodeURIComponent("Confirmation of Asset Transfer Completion")}&body=${encodeURIComponent(transferEmailText)}`}
                        className="h-6 px-2 text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 rounded-md inline-flex items-center gap-1 transition-colors"
                        title="Open in default email app"
                      >
                        <ExternalLink className="h-3 w-3" /> Mail App
                      </a>
                    </div>
                  </div>

                  <div className="flex-1 min-h-[140px] flex flex-col relative">
                    <textarea
                      value={transferEmailText}
                      onChange={(e) => setCustomTransferEmail(e.target.value)}
                      className={cn(
                        "w-full flex-1 min-h-[150px] p-3.5 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-black/30 leading-relaxed text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 resize-none select-text shadow-inner",
                        transferListStyle === "tabular"
                          ? "font-mono text-[11px] whitespace-pre overflow-x-auto"
                          : "font-sans text-xs"
                      )}
                      placeholder="Generated email will appear here..."
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 px-1 flex-wrap">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Format:
                      </span>
                      <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/80 dark:bg-black/50 border border-slate-300/80 dark:border-white/[0.1]">
                        {(
                          [
                            ["tabular", "⊞ Tabular"],
                            ["numbered", "1. Numbered"],
                            ["bullets", "• Bullets"],
                          ] as const
                        ).map(([styleKey, label]) => (
                          <button
                            key={styleKey}
                            type="button"
                            onClick={() => {
                              setTransferListStyle(styleKey);
                              setCustomTransferEmail(null);
                              setCustomTransferPost(null);
                            }}
                            className={cn(
                              "relative px-2 py-0.5 rounded text-[10px] font-bold transition-colors cursor-pointer",
                              transferListStyle === styleKey
                                ? "z-10 text-white"
                                : "z-0 text-slate-600 dark:text-slate-400 hover:text-foreground"
                            )}
                          >
                            {transferListStyle === styleKey && (
                              <LiquidPill id="assetTransferListStyle" className="absolute inset-0 -z-10 rounded bg-blue-600 shadow-xs" />
                            )}
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-medium">
                        {activeTransferPairs.length > 0 ? `${activeTransferPairs.length} Transferred` : ""}
                        {activeTransferPairs.length > 0 && transferPendingExceptions.length > 0 ? ", " : ""}
                        {transferPendingExceptions.length > 0
                          ? `${transferPendingExceptions.length} Pending (Draft/AMC)`
                          : ""}
                        {activeTransferPairs.length === 0 && transferPendingExceptions.length === 0
                          ? "0 Components"
                          : ""}
                      </span>
                      {customTransferEmail !== null && (
                        <button
                          type="button"
                          onClick={() => setCustomTransferEmail(null)}
                          className="text-blue-600 dark:text-blue-400 hover:underline font-bold text-[10px] cursor-pointer"
                        >
                          Reset Default
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {transferModeTab === "post" && (
                <div className="flex-1 flex flex-col min-h-0 gap-3">
                  <div className="flex items-center justify-between gap-2 p-2 px-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-500/30 text-xs shadow-2xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-extrabold text-emerald-600 dark:text-emerald-400 text-[10px] uppercase tracking-wider shrink-0">
                        Channel:
                      </span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 truncate select-all text-xs">
                        Salesforce Chatter / Case Comments
                      </span>
                    </div>
                    <div className="inline-flex items-center p-0.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                      {(
                        [
                          ["tabular", "⊞ Tabular"],
                          ["numbered", "1. Numbered"],
                          ["bullets", "• Bullets"],
                        ] as const
                      ).map(([styleKey, label]) => (
                        <button
                          key={styleKey}
                          type="button"
                          onClick={() => {
                            setTransferListStyle(styleKey);
                            setCustomTransferEmail(null);
                            setCustomTransferPost(null);
                          }}
                          className={cn(
                            "px-2 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer",
                            transferListStyle === styleKey
                              ? "bg-emerald-600 text-white shadow-xs"
                              : "text-emerald-600 dark:text-emerald-400 hover:text-emerald-700"
                          )}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex-1 min-h-[140px] flex flex-col relative">
                    <textarea
                      value={transferPostText}
                      onChange={(e) => setCustomTransferPost(e.target.value)}
                      className={cn(
                        "w-full flex-1 min-h-[150px] p-3.5 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-black/30 leading-relaxed text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 resize-none select-text shadow-inner",
                        transferListStyle === "tabular"
                          ? "font-mono text-[11px] whitespace-pre overflow-x-auto"
                          : "font-sans text-xs"
                      )}
                      placeholder="Generated post will appear here..."
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 px-1">
                    <span className="font-medium">
                      {activeTransferPairs.length > 0 ? `${activeTransferPairs.length} Transferred` : ""}
                      {activeTransferPairs.length > 0 && transferPendingExceptions.length > 0 ? ", " : ""}
                      {transferPendingExceptions.length > 0
                        ? `${transferPendingExceptions.length} Pending (Draft/AMC)`
                        : ""}
                      {activeTransferPairs.length === 0 && transferPendingExceptions.length === 0
                        ? "0 Components in Feed Post"
                        : ""}
                    </span>
                    {customTransferPost !== null && (
                      <button
                        type="button"
                        onClick={() => setCustomTransferPost(null)}
                        className="text-emerald-600 dark:text-emerald-400 hover:underline font-bold text-[10px] cursor-pointer"
                      >
                        Reset Default
                      </button>
                    )}
                  </div>
                </div>
              )}

              {transferModeTab === "debug" && (
                <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-transparent">
                  <SOQLHighlighter
                    query={transferDebug}
                    className="overflow-auto whitespace-pre-wrap break-words p-0 font-mono text-xs leading-relaxed text-slate-800 dark:text-amber-200 max-h-[320px] min-h-[100px] selection:bg-amber-500/20 selection:text-amber-900 dark:selection:text-amber-100"
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      )}
    </>
  );
}
