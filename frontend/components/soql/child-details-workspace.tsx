"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { QueryPreviewCard } from "@/components/soql/query-preview-card";
import {
  ChildDetailsDispatchCard,
  type ChildDetailsDispatchTab,
} from "@/components/soql/child-details-dispatch-card";
import { cardItemVariants } from "@/components/soql/soql-motion";
import { type ChildDetailsDispatchStyle } from "@/lib/child-details-dispatch";
import { type Template } from "@/lib/soql-generator-utils";
import { Copy, Trash2 } from "lucide-react";

export function ChildDetailsWorkspace({
  activeTemplate,
  otherPreview,
  otherBatchIndex,
  setOtherBatchIndex,
  childDetailsInput,
  setChildDetailsInput,
  childOutput,
  childDetailsModeTab,
  setChildDetailsModeTab,
  childDetailsListStyle,
  setChildDetailsListStyle,
  childDetailsEmailText,
  defaultChildDetailsEmailHtml,
  childDetailsPostText,
  customChildDetailsEmail,
  setCustomChildDetailsEmail,
  customChildDetailsPost,
  setCustomChildDetailsPost,
  recordCount,
  onCopy,
}: {
  activeTemplate?: Template;
  otherPreview: string[];
  otherBatchIndex: number;
  setOtherBatchIndex: React.Dispatch<React.SetStateAction<number>>;
  childDetailsInput: string;
  setChildDetailsInput: React.Dispatch<React.SetStateAction<string>>;
  childOutput: string;
  childDetailsModeTab: ChildDetailsDispatchTab;
  setChildDetailsModeTab: (tab: ChildDetailsDispatchTab) => void;
  childDetailsListStyle: ChildDetailsDispatchStyle;
  setChildDetailsListStyle: (style: ChildDetailsDispatchStyle) => void;
  childDetailsEmailText: string;
  defaultChildDetailsEmailHtml: string;
  childDetailsPostText: string;
  customChildDetailsEmail: string | null;
  setCustomChildDetailsEmail: (value: string | null) => void;
  customChildDetailsPost: string | null;
  setCustomChildDetailsPost: (value: string | null) => void;
  recordCount: number;
  onCopy: (value: string, htmlContent?: string) => void;
}) {
  return (
    <>
      <motion.div id="soql-step-cd-2" variants={cardItemVariants} className="h-[395px] 2xl:h-full min-h-[360px]">
        <QueryPreviewCard
          step="STEP 2"
          title={activeTemplate?.name ?? "Query Preview"}
          subtitle={`${activeTemplate?.category ?? ""} query preview`}
          batches={otherPreview}
          batchIndex={otherBatchIndex}
          setBatchIndex={setOtherBatchIndex}
          className="h-full"
          onCopy={onCopy}
        />
      </motion.div>

      <motion.div id="soql-step-cd-3" variants={cardItemVariants} className="h-[395px] 2xl:h-full min-h-[360px]">
        <Card className="flex flex-col flex-1 h-full rounded-3xl border border-slate-200/50 bg-white/20 shadow-none backdrop-blur-md dark:border-white/10 dark:bg-slate-950/45 overflow-hidden relative group transition-all duration-300">
          <div className="absolute top-2 left-4 md:top-3 md:left-5 pointer-events-none select-none z-0 opacity-100 transition-all duration-700 ease-out group-hover:translate-x-3 group-hover:scale-105 group-hover:opacity-100 origin-left">
            <span className="insight-table-watermark whitespace-nowrap text-[45px] md:text-[55px] lg:text-[65px] leading-[0.8] font-black tracking-tighter">
              STEP 3
            </span>
          </div>
          <CardHeader className="pb-4 bg-transparent p-6 relative z-10 flex flex-row flex-wrap items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <CardTitle className="mt-5 md:mt-6 text-lg md:text-xl font-black tracking-tight leading-tight text-foreground">
                Paste Salesforce Result
              </CardTitle>
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-5 md:mt-6 shrink-0">
              <Button
                variant="outline"
                size="sm"
                className="h-8 px-3 gap-1.5 text-xs font-bold border-slate-200 dark:border-slate-700 shadow-sm bg-white/80 dark:bg-slate-900/80 backdrop-blur-md whitespace-nowrap shrink-0"
                onClick={() => setChildDetailsInput("")}
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-5 pt-0 space-y-4 relative z-10 flex-1 flex flex-col min-h-0">
            <Textarea
              placeholder={`_\tId\tParent\tParent.AccountId\tParentId\tRecordTypeId\n[Asset]\t02iNy00000CKkhCIAT\t[Asset]\t001Ny00001iPnOgIAK\t02iNy00000CWXGQIA5\t012Ny0000003SvsIAE`}
              className="flex-1 font-mono text-xs leading-relaxed rounded-xl border border-transparent bg-slate-100/40 dark:bg-black/20 dark:border dark:border-white/[0.05] focus-visible:ring-blue-500/40 focus-visible:border-blue-500 shadow-none p-4 resize-none h-full min-h-0"
              value={childDetailsInput}
              onChange={(e) => setChildDetailsInput(e.target.value)}
            />
          </CardContent>
        </Card>
      </motion.div>

      <motion.div id="soql-step-cd-4" variants={cardItemVariants} className="h-[395px] 2xl:h-full min-h-[360px]">
        <Card className="flex flex-col flex-1 h-full rounded-3xl border border-slate-200/50 bg-white/20 shadow-none backdrop-blur-md dark:border-white/10 dark:bg-slate-950/45 overflow-hidden relative group transition-all duration-300">
          <div className="absolute top-2 left-4 md:top-3 md:left-5 pointer-events-none select-none z-0 opacity-100 transition-all duration-700 ease-out group-hover:translate-x-3 group-hover:scale-105 group-hover:opacity-100 origin-left">
            <span className="insight-table-watermark whitespace-nowrap text-[45px] md:text-[55px] lg:text-[65px] leading-[0.8] font-black tracking-tighter">
              STEP 4
            </span>
          </div>
          <CardHeader className="pb-4 bg-transparent p-6 relative z-10 flex flex-row flex-wrap items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <CardTitle className="mt-5 md:mt-6 text-lg md:text-xl font-black tracking-tight leading-tight text-foreground">
                CHILD TO ASSET
              </CardTitle>
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-5 md:mt-6 shrink-0">
              {childOutput && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 gap-2 text-xs font-bold hover:bg-emerald-500/10 hover:text-emerald-600 hover:border-emerald-500/30 transition-all border-slate-200 dark:border-slate-700 rounded-lg shadow-sm whitespace-nowrap shrink-0"
                  onClick={() => onCopy(childOutput)}
                >
                  <Copy className="h-3.5 w-3.5" /> Copy TSV
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="p-5 pt-0 space-y-4 relative z-10 flex-1 flex flex-col min-h-0">
            <Textarea
              readOnly
              value={childOutput}
              placeholder={`_\tId\tAccountId\tParentId\tRecordTypeId\n[Asset]\t02iNy00000CKkhCIAT\t001Ny00001iPnOgIAK\t\t012Ny0000003SvrIAE\n[Asset]\t02iNy00000CLDskIAH\t001Ny00000bp44EIAQ\t\t012Ny0000003SvrIAE`}
              className="flex-1 font-mono text-xs leading-relaxed rounded-xl border border-transparent bg-slate-100/40 dark:bg-black/20 dark:border dark:border-white/[0.05] focus-visible:ring-emerald-500/40 focus-visible:border-emerald-500 shadow-none p-4 resize-none h-full min-h-0"
            />
          </CardContent>
        </Card>
      </motion.div>

      <motion.div variants={cardItemVariants} className="h-[395px] 2xl:h-full min-h-[360px]">
        <ChildDetailsDispatchCard
          modeTab={childDetailsModeTab}
          onModeTabChange={setChildDetailsModeTab}
          listStyle={childDetailsListStyle}
          onListStyleChange={setChildDetailsListStyle}
          emailText={childDetailsEmailText}
          emailHtml={defaultChildDetailsEmailHtml}
          postText={childDetailsPostText}
          isCustomEmail={customChildDetailsEmail !== null}
          isCustomPost={customChildDetailsPost !== null}
          onCustomEmailChange={setCustomChildDetailsEmail}
          onCustomPostChange={setCustomChildDetailsPost}
          recordCount={recordCount}
          onCopy={onCopy}
        />
      </motion.div>
    </>
  );
}
