"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { cardItemVariants } from "@/components/soql/soql-motion";
import {
  type CaseAssignMode,
  type CaseAssignmentResult,
  type CaseAssignmentRow,
  type CaseOwner,
  type CumulativeLoadMap,
  type QuantityOwnerConfig,
  type RoundRobinHistoryEntry,
} from "@/lib/soql-generator-utils";
import { cn } from "@/lib/utils";
import { CloudLoader } from "@/components/vfx/cloud-loader";
import {
  BarChart3,
  CheckCircle2,
  Copy,
  Download,
  History,
  Pencil,
  Power,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  UserMinus,
  UserPlus,
  Users,
} from "lucide-react";

export function CaseAssignWorkspace({
  caseAssignMode,
  setCaseAssignMode,
  caseAssignmentRows,
  parsedCaseIds,
  caseOwners,
  activeCaseOwners,
  caseOwnerLoadState,
  caseOwnerAction,
  selectedOwnerIds,
  setSelectedOwnerIds,
  selectedOwnerObjects,
  quantityOwnerConfigs,
  setQuantityOwnerConfigs,
  quantitySelectedTotal,
  ticketsInput,
  setTicketsInput,
  setGeneratedAtLeastOnce,
  caseAssignOutput,
  caseAssignmentResult,
  roundRobinHistory,
  cumulativeLoad,
  ownerForm,
  setOwnerForm,
  editingOwnerRecordId,
  handleRunCaseAssignment,
  handleRevertAssignment,
  handleDownloadCaseAssignment,
  handleCopy,
  handleClear,
  refreshCaseOwners,
  handleExportOwners,
  handleImportOwners,
  handleResetOwners,
  handleAddOrUpdateOwner,
  clearCaseOwnerForm,
  handleEditOwner,
  handleToggleOwnerStatus,
  handleDeleteOwner,
}: {
  caseAssignMode: CaseAssignMode;
  setCaseAssignMode: React.Dispatch<React.SetStateAction<CaseAssignMode>>;
  caseAssignmentRows: CaseAssignmentRow[];
  parsedCaseIds: string[];
  caseOwners: CaseOwner[];
  activeCaseOwners: CaseOwner[];
  caseOwnerLoadState: "idle" | "loading" | "ready" | "error";
  caseOwnerAction: string | null;
  selectedOwnerIds: string[];
  setSelectedOwnerIds: React.Dispatch<React.SetStateAction<string[]>>;
  selectedOwnerObjects: CaseOwner[];
  quantityOwnerConfigs: QuantityOwnerConfig[];
  setQuantityOwnerConfigs: React.Dispatch<React.SetStateAction<QuantityOwnerConfig[]>>;
  quantitySelectedTotal: number;
  ticketsInput: string;
  setTicketsInput: React.Dispatch<React.SetStateAction<string>>;
  setGeneratedAtLeastOnce: React.Dispatch<React.SetStateAction<boolean>>;
  caseAssignOutput: string;
  caseAssignmentResult: CaseAssignmentResult | null;
  roundRobinHistory: RoundRobinHistoryEntry[];
  cumulativeLoad: CumulativeLoadMap;
  ownerForm: { name: string; ownerId: string };
  setOwnerForm: React.Dispatch<React.SetStateAction<{ name: string; ownerId: string }>>;
  editingOwnerRecordId: string | null;
  handleRunCaseAssignment: () => void;
  handleRevertAssignment: () => void;
  handleDownloadCaseAssignment: () => void;
  handleCopy: (value: string, htmlContent?: string) => void;
  handleClear: () => void;
  refreshCaseOwners: () => void;
  handleExportOwners: () => void;
  handleImportOwners: (event: React.ChangeEvent<HTMLInputElement>) => void;
  handleResetOwners: () => void;
  handleAddOrUpdateOwner: () => void;
  clearCaseOwnerForm: () => void;
  handleEditOwner: (owner: CaseOwner) => void;
  handleToggleOwnerStatus: (ownerIdRecord: string) => void;
  handleDeleteOwner: (ownerIdRecord: string) => void;
}) {
  const loads = activeCaseOwners.map((o) => (cumulativeLoad[o.ownerId] || { total: 0 }).total);
  const maxLoad = loads.length ? Math.max(...loads) : 0;
  const minLoad = loads.length ? Math.min(...loads) : 0;
  const spread = maxLoad - minLoad;

  return (
    <>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch w-full flex-1 min-h-0">
        <div className="space-y-4 flex flex-col h-full min-h-0">
          <motion.div id="soql-step-case-2" variants={cardItemVariants}>
            <Card className="overflow-hidden rounded-3xl border border-border/80 dark:border-white/[0.08] bg-card/50 dark:bg-[#0b0c10]/45 shadow-xl dark:shadow-[0_20px_50px_rgba(0,0,0,0.4)] backdrop-blur-md flex flex-col transition-all duration-300 relative group">
              <div className="absolute top-2 left-4 md:top-3 md:left-5 pointer-events-none select-none z-0 overflow-hidden opacity-90 transition-all duration-700 ease-out group-hover:translate-x-3 group-hover:scale-105 group-hover:opacity-100 origin-left">
                <span className="insight-table-watermark whitespace-nowrap text-[45px] md:text-[55px] lg:text-[65px] leading-[0.8] font-black tracking-tighter">
                  STEP 2
                </span>
              </div>
              <CardHeader className="pb-3 bg-transparent p-4 md:p-5 relative z-10">
                <div className="flex items-center gap-3 flex-wrap relative z-10 w-full pr-2 mt-5 md:mt-6">
                  <div className="flex flex-col gap-1 w-full relative">
                    <div className="flex flex-wrap items-start justify-between gap-2 w-full">
                      <CardTitle className="text-lg md:text-xl font-black tracking-tight leading-tight text-foreground">
                        Assignment Mode &amp; Execution
                      </CardTitle>
                      <span className="text-[10px] font-black text-purple-500 uppercase tracking-widest bg-purple-500/10 px-2 py-1 rounded-md border border-purple-500/20 shadow-sm shrink-0 whitespace-nowrap">
                        Randomized
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2.5 text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                      <span>{caseAssignmentRows.length} valid IDs</span>
                      <span className="h-1 w-1 rounded-full bg-border/80 dark:bg-white/[0.1]" />
                      <span>Open status</span>
                      <span className="h-1 w-1 rounded-full bg-border/80 dark:bg-white/[0.1]" />
                      <span className={caseOwnerLoadState === "error" ? "text-rose-500" : ""}>
                        {caseOwnerLoadState === "loading"
                          ? "Roster syncing"
                          : caseOwnerLoadState === "error"
                            ? "Roster offline"
                            : activeCaseOwners.length + " active owners"}
                      </span>
                    </div>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-5 space-y-4 relative z-10">
                <div className="grid grid-cols-3 gap-2 bg-muted/60 dark:bg-[#06070a] p-1.5 rounded-xl border border-border/70 dark:border-white/[0.08] shadow-inner">
                  {(
                    [
                      ["equal", "Equally"],
                      ["owner-wise", "Owner Wise"],
                      ["quantity-wise", "Qty Wise"],
                    ] as const
                  ).map(([modeKey, label]) => (
                    <Button
                      key={modeKey}
                      size="sm"
                      variant={caseAssignMode === modeKey ? "primary" : "ghost"}
                      onClick={() => setCaseAssignMode(modeKey)}
                      className={cn(
                        "text-xs h-9 font-bold rounded-lg transition-all",
                        caseAssignMode === modeKey
                          ? "bg-purple-600 hover:bg-purple-500 text-white shadow-md shadow-purple-500/20"
                          : "text-muted-foreground hover:text-purple-600"
                      )}
                    >
                      {label}
                    </Button>
                  ))}
                </div>

                {caseAssignMode === "equal" && (
                  <div className="p-4 rounded-2xl bg-surface-recessed/60 dark:bg-[#06070a] border border-border/70 dark:border-white/[0.08] text-xs font-semibold text-muted-foreground flex items-start gap-3 shadow-inner">
                    <CheckCircle2 className="h-4.5 w-4.5 text-purple-500 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">
                      Prioritizes oldest cases first based on opened date, then gives every active owner
                      exactly {activeCaseOwners.length ? Math.floor(caseAssignmentRows.length / activeCaseOwners.length) : 0}{" "}
                      case
                      {activeCaseOwners.length &&
                      Math.floor(caseAssignmentRows.length / activeCaseOwners.length) === 1
                        ? ""
                        : "s"}
                      . {activeCaseOwners.length ? caseAssignmentRows.length % activeCaseOwners.length : caseAssignmentRows.length}{" "}
                      remainder case
                      {(activeCaseOwners.length
                        ? caseAssignmentRows.length % activeCaseOwners.length
                        : caseAssignmentRows.length) === 1
                        ? " is"
                        : "s are"}{" "}
                      left unassigned.
                    </span>
                  </div>
                )}

                {caseAssignMode === "owner-wise" && (
                  <div className="p-4 rounded-2xl bg-surface-recessed/60 dark:bg-[#06070a] border border-border/70 dark:border-white/[0.08] space-y-3 shadow-inner">
                    <div className="text-[11px] font-black uppercase tracking-widest text-muted-foreground flex items-center justify-between">
                      <span>Target Owners</span>
                      <span className="bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 px-2 py-0.5 rounded-md">
                        {selectedOwnerIds.length} selected
                      </span>
                    </div>
                    <p className="text-[11px] leading-relaxed font-medium text-muted-foreground">
                      Selected owners receive an equal whole-number share. Any remainders are distributed 1-by-1 to
                      ensure no cases are unassigned.
                    </p>
                    <div className="grid grid-cols-2 gap-2 max-h-[120px] overflow-y-auto pr-1">
                      {activeCaseOwners.map((owner) => {
                        const checked = selectedOwnerIds.includes(owner.ownerId);
                        return (
                          <label
                            key={owner.id}
                            className={cn(
                              "flex items-center gap-2.5 rounded-xl border p-2 cursor-pointer transition-all",
                              checked
                                ? "bg-purple-500/10 border-purple-500/30 shadow-sm"
                                : "bg-card dark:bg-[#0b0c10] border-border/70 dark:border-white/[0.08] hover:border-purple-500/30"
                            )}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(event) => {
                                setSelectedOwnerIds((prev) =>
                                  event.target.checked
                                    ? [...prev, owner.ownerId]
                                    : prev.filter((id) => id !== owner.ownerId)
                                );
                              }}
                              className="rounded text-purple-600 focus:ring-purple-500"
                            />
                            <span
                              className={cn(
                                "text-xs font-bold truncate",
                                checked ? "text-purple-700 dark:text-purple-300" : "text-foreground"
                              )}
                            >
                              {owner.name}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                {caseAssignMode === "quantity-wise" && (
                  <div className="p-4 rounded-2xl bg-surface-recessed/60 dark:bg-[#06070a] border border-border/70 dark:border-white/[0.08] space-y-3 shadow-inner">
                    <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-widest text-muted-foreground">
                      <span>Set Quantities</span>
                      <span className="bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 px-2 py-0.5 rounded-md">
                        Total: {quantitySelectedTotal} / {caseAssignmentRows.length}
                      </span>
                    </div>
                    <p className="text-[11px] leading-relaxed font-medium text-muted-foreground">
                      Set any whole-number quantity per owner. Older cases are assigned first; any unallocated new IDs
                      remain unassigned.
                    </p>
                    <div className="grid grid-cols-1 gap-2 max-h-[120px] overflow-y-auto pr-1">
                      {quantityOwnerConfigs.map((owner, index) => (
                        <div
                          key={owner.id}
                          className={cn(
                            "flex items-center justify-between gap-3 rounded-xl border p-2 transition-all",
                            owner.selected
                              ? "bg-purple-500/10 border-purple-500/30 shadow-sm"
                              : "bg-card dark:bg-[#0b0c10] border-border/70 dark:border-white/[0.08]"
                          )}
                        >
                          <label className="flex items-center gap-2.5 cursor-pointer min-w-0">
                            <input
                              type="checkbox"
                              checked={owner.selected}
                              onChange={(event) => {
                                setQuantityOwnerConfigs((prev) =>
                                  prev.map((item, itemIndex) =>
                                    itemIndex === index ? { ...item, selected: event.target.checked } : item
                                  )
                                );
                              }}
                              className="rounded text-purple-600 focus:ring-purple-500"
                            />
                            <span
                              className={cn(
                                "text-xs font-bold truncate",
                                owner.selected ? "text-purple-700 dark:text-purple-300" : "text-foreground"
                              )}
                            >
                              {owner.name}
                            </span>
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={owner.quantity}
                            disabled={!owner.selected}
                            onChange={(event) => {
                              const value = event.target.value;
                              setQuantityOwnerConfigs((prev) =>
                                prev.map((item, itemIndex) =>
                                  itemIndex === index ? { ...item, quantity: value } : item
                                )
                              );
                            }}
                            className="w-16 h-7 rounded-lg border border-border/70 dark:border-white/[0.08] bg-card dark:bg-[#06070a] px-2 text-xs text-center font-mono font-bold disabled:opacity-40 outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500 shadow-inner text-foreground"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-4 flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-3 flex-[2] min-w-[280px]">
                    <Button
                      size="sm"
                      className="bg-purple-600 hover:bg-purple-500 text-white font-extrabold text-xs gap-2 h-10 px-4 sm:px-5 flex-1 whitespace-nowrap shadow-md shadow-purple-500/20 rounded-xl transition-all hover:-translate-y-0.5"
                      onClick={handleRunCaseAssignment}
                    >
                      <CheckCircle2 className="h-4.5 w-4.5" /> Generate Assignment
                    </Button>
                    <Button
                      size="sm"
                      className="bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs gap-2 h-10 px-4 sm:px-5 shadow-md shadow-rose-500/20 rounded-xl transition-all hover:-translate-y-0.5"
                      onClick={handleRevertAssignment}
                    >
                      <RotateCcw className="h-4.5 w-4.5" /> Revert
                    </Button>
                  </div>
                  <div className="flex items-center gap-3 ml-auto">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-10 px-3 sm:px-4 text-xs gap-2 font-bold rounded-xl border-border/80 dark:border-white/[0.08] bg-card/80 dark:bg-[#06070a]/80 hover:bg-surface-elevated shadow-sm"
                      onClick={() => handleCopy(caseAssignOutput)}
                      disabled={!caseAssignOutput}
                      title="Copy result"
                    >
                      <Copy className="h-4 w-4 text-muted-foreground" />{" "}
                      <span className="hidden sm:inline">Copy</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-10 px-3 sm:px-4 text-xs gap-2 font-bold rounded-xl border-border/80 dark:border-white/[0.08] bg-card/80 dark:bg-[#06070a]/80 hover:bg-surface-elevated shadow-sm"
                      onClick={handleDownloadCaseAssignment}
                      disabled={!caseAssignOutput}
                      title="Download CSV"
                    >
                      <Download className="h-4 w-4 text-muted-foreground" />{" "}
                      <span className="hidden sm:inline">CSV</span>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={cardItemVariants} className="flex flex-col flex-1 min-h-0">
            <Card className="overflow-hidden rounded-3xl border border-border/80 dark:border-white/[0.08] bg-card/50 dark:bg-[#0b0c10]/45 shadow-xl dark:shadow-[0_20px_50px_rgba(0,0,0,0.4)] backdrop-blur-md flex flex-col flex-1 min-h-0 transition-all duration-300 relative group">
              <div className="absolute top-2 left-4 md:top-3 md:left-5 pointer-events-none select-none z-0 overflow-hidden opacity-90 transition-all duration-700 ease-out group-hover:translate-x-3 group-hover:scale-105 group-hover:opacity-100 origin-left">
                <span className="text-[25px] md:text-[35px] lg:text-[45px] leading-[0.9] font-black tracking-tighter bg-gradient-to-b from-slate-400/40 to-transparent dark:from-white/30 dark:to-transparent bg-clip-text text-transparent flex flex-col">
                  <span>ADD</span>
                  <span>MANUALLY</span>
                </span>
              </div>
              <CardHeader className="pb-4 bg-transparent p-5 relative z-10">
                <div className="flex items-center gap-3 w-full mt-8 md:mt-12">
                  <CardTitle className="text-sm font-black tracking-tight text-foreground flex-1">
                    Or Paste Manually
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="p-5 pt-0 space-y-4 relative z-10 flex-1 flex flex-col min-h-[100px]">
                <div className="flex-1 flex flex-col space-y-2 h-full">
                  <Textarea
                    placeholder={`Paste Case IDs here...\n1\n500Ny00001RnGoS\n2\n500Ny00001RnTVV`}
                    className="flex-1 font-mono text-xs leading-relaxed rounded-2xl border border-border/70 dark:border-white/[0.08] bg-surface-recessed/60 dark:bg-[#06070a] p-4 resize-none min-h-[100px] text-foreground"
                    value={ticketsInput}
                    onChange={(event) => {
                      setTicketsInput(event.target.value);
                      setGeneratedAtLeastOnce(false);
                    }}
                  />
                  <p className="border-l-2 border-primary/50 py-1 pl-3 text-[11px] font-medium leading-relaxed text-muted-foreground">
                    Paste raw text, spreadsheet rows, or CSV. Only valid 15- or 18-character Case IDs beginning with
                    500 are extracted.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-border/60 dark:border-white/[0.08]">
                  <span className="font-black uppercase tracking-widest text-[10px] text-muted-foreground">
                    {parsedCaseIds.length === 0
                      ? "No case ids"
                      : `${parsedCaseIds.length} case id${parsedCaseIds.length === 1 ? "" : "s"}`}
                  </span>
                  <span className="font-black uppercase tracking-widest text-[10px] text-muted-foreground">
                    Open by default
                  </span>
                  <div className="flex-1" />
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2 h-10 px-4 rounded-xl text-xs hover:bg-rose-500/10 hover:text-rose-500 hover:border-rose-500/30 transition-all font-bold border-border/80 dark:border-white/[0.08] bg-card/80 dark:bg-[#06070a]/80"
                    onClick={handleClear}
                  >
                    <Trash2 className="h-4 w-4" /> Clear
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        <div className="space-y-4 flex flex-col h-full min-h-0">
          <motion.div id="soql-step-case-3" variants={cardItemVariants} className="shrink-0">
            <Card className="overflow-hidden rounded-3xl border border-border/80 dark:border-white/[0.08] bg-card/50 dark:bg-[#0b0c10]/45 shadow-xl dark:shadow-[0_20px_50px_rgba(0,0,0,0.4)] backdrop-blur-md flex flex-col transition-all duration-300 relative group shrink-0">
              <div className="absolute top-2 left-4 md:top-3 md:left-5 pointer-events-none select-none z-0 overflow-hidden opacity-90 transition-all duration-700 ease-out group-hover:translate-x-3 group-hover:scale-105 group-hover:opacity-100 origin-left">
                <span className="insight-table-watermark whitespace-nowrap text-[45px] md:text-[55px] lg:text-[65px] leading-[0.8] font-black tracking-tighter">
                  STEP 3
                </span>
              </div>
              <CardHeader className="pb-3 bg-transparent p-4 md:p-5 relative z-10">
                <div className="flex items-center gap-3 flex-wrap relative z-10 w-full pr-2 mt-5 md:mt-6">
                  <div className="flex flex-col gap-1 w-full relative">
                    <div className="flex flex-wrap items-start justify-between gap-3 w-full">
                      <CardTitle className="text-lg md:text-xl font-black tracking-tight leading-tight text-foreground">
                        Final Assignment Output
                      </CardTitle>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 gap-2 text-xs font-bold hover:bg-emerald-500/10 hover:text-emerald-600 hover:border-emerald-500/30 transition-all border-border/80 dark:border-white/[0.08] bg-card/80 dark:bg-[#06070a]/80 rounded-lg shadow-sm whitespace-nowrap shrink-0"
                          onClick={() => handleCopy(caseAssignOutput)}
                          disabled={!caseAssignOutput}
                        >
                          <Copy className="h-3.5 w-3.5" /> Copy
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 gap-2 text-xs font-bold hover:bg-emerald-500/10 hover:text-emerald-600 hover:border-emerald-500/30 transition-all border-border/80 dark:border-white/[0.08] bg-card/80 dark:bg-[#06070a]/80 rounded-lg shadow-sm whitespace-nowrap shrink-0"
                          onClick={handleDownloadCaseAssignment}
                          disabled={!caseAssignOutput}
                        >
                          <Download className="h-3.5 w-3.5" /> CSV
                        </Button>
                      </div>
                    </div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-1.5">
                      Ready for Data Loader
                    </p>
                    {caseAssignmentResult && (
                      <div className="mt-2 flex flex-wrap items-center gap-2.5 text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                        <span>{caseAssignmentResult.assignedCount} assigned</span>
                        <span className="h-1 w-1 rounded-full bg-border/80 dark:bg-white/[0.1]" />
                        <span className={caseAssignmentResult.unassignedCaseIds.length ? "text-amber-500" : ""}>
                          {caseAssignmentResult.unassignedCaseIds.length} unassigned
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-5 pt-0 relative z-10 flex flex-col">
                <div className="flex flex-col overflow-hidden bg-transparent">
                  <Textarea
                    readOnly
                    value={caseAssignOutput}
                    placeholder="Click Generate to assign owners..."
                    className={`flex-1 min-h-[100px] w-full resize-none border-0 bg-transparent p-5 font-mono text-xs focus-visible:ring-0 ${!caseAssignOutput ? "text-slate-400/60 font-medium dark:text-slate-500/50" : "text-slate-800 dark:text-sky-200"}`}
                  />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={cardItemVariants} className="flex flex-col flex-1 min-h-0">
            <Card className="overflow-hidden rounded-3xl border border-slate-200/50 bg-white/20 shadow-none backdrop-blur-md dark:backdrop-blur-sm dark:border-white/[0.1] dark:bg-white/[0.02] dark:shadow-[0_0_50px_-12px_rgba(59,130,246,0.15),inset_0_0_20px_rgba(255,255,255,0.03)] flex flex-col transition-all duration-300 relative group flex-1 min-h-0">
              <div className="absolute top-2 left-4 md:top-3 md:left-5 pointer-events-none select-none z-0 overflow-hidden opacity-90 transition-all duration-700 ease-out group-hover:translate-x-3 group-hover:scale-105 group-hover:opacity-100 origin-left">
                <span className="text-[25px] md:text-[35px] lg:text-[45px] leading-[0.9] font-black tracking-tighter bg-gradient-to-b from-slate-400/50 to-transparent dark:from-white/50 dark:to-white/10 bg-clip-text text-transparent flex flex-col">
                  <span>OWNER</span>
                  <span>LIST</span>
                </span>
              </div>
              <CardHeader className="pb-4 bg-transparent p-5 relative z-10">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-3 flex-1 mt-8 md:mt-12">
                    <CardTitle className="text-sm font-black tracking-tight text-foreground flex-1">
                      Owner Management ({caseOwners.length})
                    </CardTitle>
                  </div>
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-1 bg-muted/60 dark:bg-[#06070a] p-1 rounded-xl border border-border/70 dark:border-white/[0.08] shadow-inner shrink-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 p-0 gap-0 font-bold text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg transition-colors"
                      onClick={refreshCaseOwners}
                      disabled={caseOwnerAction !== null}
                      title="Refresh DB"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 p-0 gap-0 font-bold text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg transition-colors"
                      onClick={handleExportOwners}
                      title="Export JSON"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </Button>
                    <label className="inline-flex cursor-pointer group">
                      <input
                        type="file"
                        accept="application/json"
                        className="hidden"
                        onChange={handleImportOwners}
                        disabled={caseOwnerAction !== null}
                      />
                      <span
                        className="flex items-center justify-center h-7 w-7 text-muted-foreground group-hover:text-primary group-hover:bg-primary/10 rounded-lg transition-colors"
                        title="Import JSON"
                      >
                        <Upload className="h-3.5 w-3.5" />
                      </span>
                    </label>
                    <div className="h-4 w-px bg-border/80 dark:bg-white/[0.1] mx-0.5" />
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 p-0 gap-0 font-bold text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors"
                      onClick={handleResetOwners}
                      disabled={caseOwnerAction !== null}
                      title="Reset default roster"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-5 space-y-4 relative z-10 flex-1 flex flex-col min-h-0">
                <div className="flex flex-col sm:grid sm:grid-cols-[1fr_1fr_auto_auto] gap-2">
                  <input
                    type="text"
                    placeholder="Employee name..."
                    value={ownerForm.name}
                    onChange={(event) => setOwnerForm((prev) => ({ ...prev, name: event.target.value }))}
                    disabled={caseOwnerAction !== null}
                    className="w-full h-10 rounded-xl border border-border/70 dark:border-white/[0.08] bg-card dark:bg-[#06070a] px-3 text-xs font-semibold outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary shadow-inner transition-all text-foreground"
                  />
                  <input
                    type="text"
                    placeholder="005Ny00000..."
                    value={ownerForm.ownerId}
                    onChange={(event) => setOwnerForm((prev) => ({ ...prev, ownerId: event.target.value }))}
                    disabled={caseOwnerAction !== null}
                    className="w-full h-10 rounded-xl border border-border/70 dark:border-white/[0.08] bg-card dark:bg-[#06070a] px-3 text-xs font-mono outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary shadow-inner transition-all text-foreground"
                  />
                  <Button
                    size="sm"
                    className="h-10 px-4 gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs rounded-xl shadow-md shadow-primary/20 transition-all"
                    onClick={handleAddOrUpdateOwner}
                    disabled={caseOwnerAction !== null}
                  >
                    {editingOwnerRecordId ? <Save className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                    {editingOwnerRecordId ? "Save" : "Add"}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-10 w-10 p-0 text-muted-foreground hover:text-rose-500 hover:border-rose-500/30 hover:bg-rose-500/10 rounded-xl border-border/80 dark:border-white/[0.08] transition-all shadow-sm"
                    onClick={clearCaseOwnerForm}
                    disabled={caseOwnerAction !== null}
                    title="Clear inputs"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                <div className="flex-1 relative min-h-[200px] w-full">
                  <div className="absolute inset-0 overflow-y-auto no-scrollbar space-y-2 pr-1 pb-4">
                    {caseOwnerLoadState === "loading" && (
                      <div className="p-8 flex flex-col items-center justify-center text-muted-foreground border border-dashed border-border/70 dark:border-white/[0.08] rounded-2xl bg-surface-recessed/40 dark:bg-white/[0.02]">
                        <CloudLoader className="mb-2" />
                        <span className="text-xs font-black uppercase tracking-widest">Syncing roster...</span>
                      </div>
                    )}
                    {caseOwnerLoadState !== "loading" && caseOwners.length === 0 && (
                      <div className="p-8 text-center border border-dashed border-border/70 dark:border-white/[0.08] rounded-2xl bg-surface-recessed/40 dark:bg-white/[0.02]">
                        <Users className="h-8 w-8 mx-auto text-muted-foreground/60 mb-3" />
                        <p className="text-xs font-black uppercase tracking-widest text-muted-foreground">
                          No employees saved
                        </p>
                      </div>
                    )}
                    {caseOwners.map((owner) => (
                      <div
                        key={owner.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl border border-border/70 dark:border-white/[0.08] bg-card/60 dark:bg-[#0b0c10]/60 hover:bg-card dark:hover:bg-[#12141a] hover:border-primary/30 hover:shadow-md transition-all group shadow-inner"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div
                            className={cn(
                              "flex h-8 w-8 items-center justify-center rounded-lg shadow-inner",
                              owner.isActive
                                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                : "bg-muted dark:bg-[#06070a] text-muted-foreground"
                            )}
                          >
                            <span
                              className={cn(
                                "h-2 w-2 rounded-full",
                                owner.isActive
                                  ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"
                                  : "bg-muted-foreground/50"
                              )}
                            />
                          </div>
                          <div className="flex flex-col">
                            <span className="text-xs font-black text-foreground whitespace-normal break-words">
                              {owner.name}
                            </span>
                            <span className="text-[10px] font-mono text-muted-foreground break-all">
                              {owner.ownerId}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 opacity-100 sm:opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg transition-colors"
                            onClick={() => handleEditOwner(owner)}
                            title="Edit Employee"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-muted-foreground hover:bg-muted dark:hover:bg-white/10 rounded-lg transition-colors"
                            onClick={() => handleToggleOwnerStatus(owner.id)}
                            title={owner.isActive ? "Disable Employee" : "Enable Employee"}
                          >
                            <Power className={cn("h-4 w-4", owner.isActive ? "text-emerald-500" : "text-amber-500")} />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-muted-foreground hover:text-rose-600 hover:bg-rose-500/10 rounded-lg transition-colors"
                            onClick={() => handleDeleteOwner(owner.id)}
                            title="Delete Employee"
                          >
                            <UserMinus className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>

      {caseAssignmentResult && (caseAssignMode === "equal" || caseAssignMode === "owner-wise") && (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 mt-6 items-start w-full">
          <motion.div variants={cardItemVariants}>
            <Card className="overflow-hidden rounded-3xl border border-border/80 dark:border-white/[0.08] bg-card/50 dark:bg-[#0b0c10]/45 shadow-xl dark:shadow-[0_20px_50px_rgba(0,0,0,0.4)] backdrop-blur-md flex flex-col transition-all duration-300 relative group">
              <CardHeader className="pb-4 bg-transparent p-5 relative z-10">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 shadow-inner">
                    <RefreshCw className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <CardTitle className="text-sm font-black tracking-tight text-foreground">
                      Round Robin Status
                    </CardTitle>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-0.5">
                      Current Batch
                    </p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-5 space-y-4 relative z-10 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-muted/50 dark:bg-white/[0.03] border border-border/50 dark:border-white/[0.06] p-2 rounded-lg">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground">
                      {caseAssignMode === "owner-wise" ? "Selected Owners" : "Active Owners"}
                    </span>
                    <div className="font-black text-sm text-foreground">
                      {caseAssignMode === "owner-wise" ? selectedOwnerObjects.length : activeCaseOwners.length}
                    </div>
                  </div>
                  <div className="bg-muted/50 dark:bg-white/[0.03] border border-border/50 dark:border-white/[0.06] p-2 rounded-lg">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground">Base Cases / Owner</span>
                    <div className="font-black text-sm text-foreground">{caseAssignmentResult.casesPerOwner}</div>
                  </div>
                  <div className="bg-muted/50 dark:bg-white/[0.03] border border-border/50 dark:border-white/[0.06] p-2 rounded-lg">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground">Extra Cases</span>
                    <div className="font-black text-sm text-foreground">{caseAssignmentResult.remainder}</div>
                  </div>
                  <div className="bg-muted/50 dark:bg-white/[0.03] border border-border/50 dark:border-white/[0.06] p-2 rounded-lg">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground">Total Assigned</span>
                    <div className="font-black text-sm text-foreground">{caseAssignmentResult.assignedCount}</div>
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between items-center text-[10px] font-bold uppercase text-muted-foreground border-b border-border/60 dark:border-white/[0.08] pb-1">
                    <span>Starting Owner</span>
                    <span className="text-foreground font-black">{caseAssignmentResult.startOwner?.name}</span>
                  </div>
                  <div className="flex justify-between items-center text-[10px] font-bold uppercase text-muted-foreground border-b border-border/60 dark:border-white/[0.08] pb-1">
                    <span>Next Start</span>
                    <span className="text-foreground font-black">{caseAssignmentResult.nextStartOwner?.name}</span>
                  </div>
                  {caseAssignmentResult.extraOwners && caseAssignmentResult.extraOwners.length > 0 && (
                    <div className="pt-2">
                      <span className="text-[10px] font-bold uppercase text-muted-foreground">
                        Extra Case Owners:
                      </span>
                      <div className="flex flex-wrap gap-1 mt-1 text-[10px] font-black text-muted-foreground">
                        {caseAssignmentResult.extraOwners.map((o) => o.name).join(", ")}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={cardItemVariants}>
            <Card className="overflow-hidden rounded-3xl border border-border/80 dark:border-white/[0.08] bg-card/50 dark:bg-[#0b0c10]/45 shadow-xl dark:shadow-[0_20px_50px_rgba(0,0,0,0.4)] backdrop-blur-md flex flex-col transition-all duration-300 relative group">
              <CardHeader className="pb-4 bg-transparent p-5 relative z-10">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary shadow-inner">
                    <History className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <CardTitle className="text-sm font-black tracking-tight text-foreground">
                      Round Robin History
                    </CardTitle>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-0.5">
                      Recent Batches
                    </p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0 relative z-10 text-xs">
                <div className="max-h-[220px] overflow-y-auto no-scrollbar space-y-3 px-5 pb-5">
                  {roundRobinHistory.length === 0 && (
                    <div className="text-muted-foreground text-center py-4 text-[10px] font-bold uppercase tracking-widest">
                      No history yet
                    </div>
                  )}
                  {roundRobinHistory.map((entry, idx) => (
                    <div
                      key={idx}
                      className="border-b border-border/60 dark:border-white/[0.06] pb-3 last:border-0 last:pb-0"
                    >
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-black text-foreground">Batch #{entry.batchId}</span>
                        <span className="text-[10px] font-bold text-muted-foreground">{entry.totalCases} cases</span>
                      </div>
                      <div className="text-[10px] space-y-1">
                        <div className="flex gap-2">
                          <span className="font-bold text-muted-foreground uppercase w-10">Extra:</span>
                          <span className="text-foreground truncate flex-1">
                            {entry.extraOwners.map((o) => o.name).join(", ") || "None"}
                          </span>
                        </div>
                        <div className="flex gap-2">
                          <span className="font-bold text-muted-foreground uppercase w-10">Next:</span>
                          <span className="text-foreground font-medium">{entry.nextStartOwner?.name || "N/A"}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={cardItemVariants}>
            <Card className="overflow-hidden rounded-3xl border border-border/80 dark:border-white/[0.08] bg-card/50 dark:bg-[#0b0c10]/45 shadow-xl dark:shadow-[0_20px_50px_rgba(0,0,0,0.4)] backdrop-blur-md flex flex-col transition-all duration-300 relative group">
              <CardHeader className="pb-4 bg-transparent p-5 relative z-10">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shadow-inner">
                    <BarChart3 className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <CardTitle className="text-sm font-black tracking-tight text-foreground">
                      Cumulative Load
                    </CardTitle>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-0.5">
                      Fairness Tracker
                    </p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0 relative z-10 text-xs">
                <div className="px-5 pb-2 grid grid-cols-2 gap-2 border-b border-border/60 dark:border-white/[0.06] mb-2">
                  <div className="text-[10px] uppercase font-bold text-muted-foreground text-center bg-muted/50 dark:bg-white/[0.03] border border-border/50 dark:border-white/[0.06] rounded-lg p-1.5">
                    <span className="block text-muted-foreground/60 text-[8px]">Spread</span>
                    {spread} cases
                  </div>
                  <div className="text-[10px] uppercase font-bold text-muted-foreground text-center bg-muted/50 dark:bg-white/[0.03] border border-border/50 dark:border-white/[0.06] rounded-lg p-1.5">
                    <span className="block text-muted-foreground/60 text-[8px]">Max Load</span>
                    {maxLoad} cases
                  </div>
                </div>
                <div className="max-h-[170px] overflow-y-auto no-scrollbar px-5 pb-5">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="text-[9px] font-black uppercase text-muted-foreground border-b border-border/60 dark:border-white/[0.08]">
                        <th className="pb-1.5">Owner</th>
                        <th className="pb-1.5 text-right">Total</th>
                        <th className="pb-1.5 text-right">Extra</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60 dark:divide-white/[0.06]">
                      {activeCaseOwners.map((owner) => {
                        const load = cumulativeLoad[owner.ownerId] || { total: 0, extra: 0 };
                        return (
                          <tr key={owner.id} className="text-[11px] group">
                            <td className="py-1.5 font-medium truncate max-w-[100px] text-foreground/90 group-hover:text-foreground">
                              {owner.name}
                            </td>
                            <td className="py-1.5 text-right font-black tabular-nums text-foreground">
                              {load.total}
                            </td>
                            <td className="py-1.5 text-right font-mono text-[10px] text-muted-foreground">
                              {load.extra}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      )}
    </>
  );
}
