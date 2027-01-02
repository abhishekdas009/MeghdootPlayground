"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MagneticButton } from "@/components/ui/magnetic-button";
import { SOQLHighlighter } from "@/components/ui/soql-highlighter";
import { cn } from "@/lib/utils";
import { SheetTurn } from "@/components/vfx/sheet-turn";
import { ChevronLeft, ChevronRight, Copy } from "lucide-react";

export function QueryPreviewCard({
  title,
  subtitle,
  batches,
  batchIndex,
  setBatchIndex,
  onCopy,
  isExample,
  step,
  className,
}: {
  className?: string;
  title: string;
  subtitle: string;
  batches: string[];
  batchIndex: number;
  setBatchIndex: React.Dispatch<React.SetStateAction<number>>;
  onCopy: (value: string) => void;
  isExample?: boolean;
  step?: string;
}) {
  const currentBatch = batches[batchIndex] ?? "";

  return (
    <Card
      className={cn(
        "overflow-hidden rounded-3xl border border-border/80 dark:border-white/[0.08] bg-card/50 dark:bg-[#0b0c10]/45 shadow-xl dark:shadow-[0_20px_50px_rgba(0,0,0,0.4)] backdrop-blur-md flex flex-col transition-all duration-300 group relative",
        className || "h-[500px] xl:h-[calc(100vh-120px)] min-h-[350px]"
      )}
    >
      {step && (
        <div className="absolute top-2 left-4 md:top-3 md:left-5 pointer-events-none select-none z-0 overflow-hidden opacity-90 transition-all duration-700 ease-out group-hover:translate-x-3 group-hover:scale-105 group-hover:opacity-100 origin-left">
          <span className="insight-table-watermark whitespace-nowrap text-[45px] md:text-[55px] lg:text-[65px] leading-[0.8] font-black tracking-tighter">
            {step}
          </span>
        </div>
      )}
      <CardHeader className="pb-3 bg-transparent p-6 relative z-10">
        <div className="flex flex-row flex-wrap gap-3 items-start justify-between mt-5 md:mt-6">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-lg md:text-xl font-black tracking-tight leading-tight text-foreground">
              {title}
            </CardTitle>
            <p className="text-[11px] text-muted-foreground font-bold mt-1 uppercase tracking-widest">
              {subtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="font-black uppercase tracking-widest text-[10px] text-muted-foreground">
              {batches.length} batch{batches.length === 1 ? "" : "es"}
            </span>

            {batches.length > 1 && (
              <div className="flex items-center gap-0.5 bg-muted/60 dark:bg-white/[0.04] rounded-lg p-0.5 shadow-sm border border-border/70 dark:border-white/[0.08]">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground hover:bg-muted dark:hover:bg-white/10 rounded-md"
                  disabled={batchIndex <= 0}
                  onClick={() => setBatchIndex((value) => Math.max(0, value - 1))}
                  title="Previous Batch"
                >
                  <ChevronLeft className="h-3 w-3" />
                </Button>
                <span className="text-[10px] font-mono font-black px-2 text-foreground">
                  {batchIndex + 1} / {batches.length}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground hover:bg-muted dark:hover:bg-white/10 rounded-md"
                  disabled={batchIndex >= batches.length - 1}
                  onClick={() => setBatchIndex((value) => Math.min(batches.length - 1, value + 1))}
                  title="Next Batch"
                >
                  <ChevronRight className="h-3 w-3" />
                </Button>
              </div>
            )}

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-8 px-3 gap-1.5 text-xs font-bold border-border/70 dark:border-white/[0.08] shadow-sm bg-card/80 dark:bg-[#06070a]/80 hover:bg-surface-elevated"
                onClick={() => onCopy(currentBatch)}
              >
                <Copy className="h-3.5 w-3.5" /> Copy
              </Button>
              {batches.length > 1 && (
                <MagneticButton
                  className="h-8 px-3 gap-2 text-xs font-bold bg-indigo-500/10 text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 border border-indigo-500/20 hover:border-indigo-500/40 rounded-lg shadow-sm"
                  onClick={() => onCopy(batches.join("\n\n"))}
                  glowColor="rgba(99, 102, 241, 0.15)"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy All
                </MagneticButton>
              )}
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6 pt-2 flex-1 flex flex-col min-h-0 relative z-10">
        {batches.length > 0 ? (
          <div className="rounded-2xl text-foreground flex flex-col min-h-0 flex-1 overflow-hidden relative bg-transparent border-transparent shadow-none transition-all duration-300 group/glass">
            <SheetTurn index={batchIndex} className="relative flex-1 min-h-0">
              <SOQLHighlighter
                query={currentBatch}
                className="h-full overflow-auto whitespace-pre-wrap break-words p-0 font-mono text-xs leading-snug text-slate-700 selection:bg-indigo-500/20 selection:text-indigo-900 dark:text-sky-200/90 dark:selection:text-indigo-100 custom-scrollbar"
              />
            </SheetTurn>
          </div>
        ) : (
          <div className="flex flex-1 items-center justify-center rounded-2xl bg-surface-recessed/50 dark:bg-white/[0.02] border border-dashed border-border/60 dark:border-white/[0.06]">
            <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">
              {isExample ? "No valid tickets parsed" : "No queries generated"}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
