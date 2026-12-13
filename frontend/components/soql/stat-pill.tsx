"use client";

import { CATEGORY_MAP } from "@/lib/soql-generator-utils";

export function StatPill({ code, count }: { code: string; count: number }) {
  const info = CATEGORY_MAP[code];
  if (!info) return null;

  return (
    <div className="group flex items-center gap-2.5 rounded-xl border border-border/70 bg-card/70 dark:bg-[#0b0c10]/80 dark:border-white/[0.08] backdrop-blur-md px-3.5 py-2 shadow-sm transition-all hover:border-primary/40 hover:bg-card dark:hover:bg-[#12141a] hover:shadow-md">
      <span
        className={`inline-block h-2.5 w-2.5 rounded-full ring-2 ring-background dark:ring-[#030305] shadow-sm ${info.color}`}
      />
      <span className="text-xs font-bold text-muted-foreground group-hover:text-foreground transition-colors">
        {info.label}:{" "}
        <strong className="text-foreground font-black tabular-nums ml-1">{count}</strong>
      </span>
    </div>
  );
}
