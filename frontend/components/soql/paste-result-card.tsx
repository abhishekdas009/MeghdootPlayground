"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MagneticButton } from "@/components/ui/magnetic-button";
import { SOQLHighlighter } from "@/components/ui/soql-highlighter";
import { cn } from "@/lib/utils";
import { Copy, Trash2 } from "lucide-react";

export function PasteResultCard({
  title,
  subtitle,
  value,
  onChange,
  transformedValue,
  onCopy,
  className,
  step,
}: {
  className?: string;
  title: string;
  subtitle: string;
  value: string;
  onChange: (val: string) => void;
  transformedValue: string;
  onCopy: (val: string) => void;
  step?: string;
}) {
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
            <Button
              variant="outline"
              size="sm"
              className="h-8 px-3 gap-1.5 text-xs font-bold border-border/70 dark:border-white/[0.08] shadow-sm bg-card/80 dark:bg-[#06070a]/80 hover:bg-surface-elevated"
              onClick={() => {
                onChange("");
              }}
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear
            </Button>
            <MagneticButton
              className="h-8 px-3 gap-2 text-xs font-bold bg-emerald-50 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:hover:text-emerald-300 border border-emerald-500/20 hover:border-emerald-500/40 rounded-lg shadow-sm backdrop-blur-md"
              onClick={() => onCopy(transformedValue)}
              glowColor="rgba(16, 185, 129, 0.15)"
            >
              <Copy className="h-3.5 w-3.5" /> Copy Output
            </MagneticButton>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6 pt-2 flex-1 flex flex-col min-h-0 gap-3 relative z-10 overflow-hidden">
        <textarea
          className="flex-1 min-h-0 w-full rounded-2xl border border-border/70 bg-surface-recessed/60 dark:bg-black/25 dark:border-white/[0.08] p-4 text-[13px] font-mono leading-relaxed text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1 focus:ring-primary/50 resize-none transition-all shadow-inner custom-scrollbar backdrop-blur-sm"
          placeholder="Paste CSV from Salesforce Inspector here..."
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        {value.trim() && (
          <div className="flex-1 min-h-0 w-full rounded-2xl border border-primary/20 bg-primary/5 dark:bg-black/25 dark:border-primary/30 p-4 overflow-auto shadow-inner relative backdrop-blur-sm">
            <div className="absolute top-2 right-3">
              <span className="text-[10px] font-black uppercase tracking-widest text-primary/70">
                OUTPUT
              </span>
            </div>
            <SOQLHighlighter
              query={transformedValue}
              className="font-mono text-[13px] leading-relaxed text-foreground dark:text-sky-200/90 custom-scrollbar whitespace-pre-wrap break-words"
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
