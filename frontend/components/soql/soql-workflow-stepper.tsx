"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";

export interface SOQLWorkflowStep {
  id: string;
  label: string;
  hint?: string;
  status: "completed" | "active" | "pending";
  targetId?: string;
}

export function SOQLWorkflowStepper({
  modeLabel,
  steps,
}: {
  modeLabel: string;
  steps: SOQLWorkflowStep[];
}) {
  if (steps.length === 0) return null;

  const completedCount = steps.filter((s) => s.status === "completed").length;

  const handleJump = (targetId?: string) => {
    if (!targetId || typeof document === "undefined") return;
    const el = document.getElementById(targetId);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  return (
    <div className="rounded-2xl border border-border/70 dark:border-white/[0.08] bg-card/70 dark:bg-[#0b0c10]/60 backdrop-blur-md px-3.5 py-2.5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-black uppercase tracking-[0.16em] text-primary">
            Workflow Pipeline
          </span>
          <span className="h-1 w-1 rounded-full bg-border" />
          <span className="text-[11px] font-bold text-foreground">{modeLabel}</span>
        </div>
        <span className="text-[10px] font-mono font-bold text-muted-foreground">
          {completedCount}/{steps.length} complete
        </span>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
        {steps.map((step, index) => {
          const isCompleted = step.status === "completed";
          const isActive = step.status === "active";
          return (
            <React.Fragment key={step.id}>
              <button
                type="button"
                onClick={() => handleJump(step.targetId)}
                disabled={!step.targetId}
                className={cn(
                  "group flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left transition-all shrink-0",
                  step.targetId ? "cursor-pointer hover:border-primary/40" : "cursor-default",
                  isCompleted
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : isActive
                      ? "border-primary/40 bg-primary/10 text-foreground shadow-xs"
                      : "border-border/60 dark:border-white/[0.06] bg-background/40 dark:bg-white/[0.02] text-muted-foreground"
                )}
              >
                <span
                  data-done={isCompleted}
                  className={cn(
                    "step-badge flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-black transition-colors",
                    isCompleted
                      ? "bg-emerald-500 text-white"
                      : isActive
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                  )}
                >
                  {isCompleted ? <Check className="h-3 w-3 stroke-[3]" /> : index + 1}
                </span>
                <span className="min-w-0">
                  <span className="block text-[11px] font-bold leading-tight whitespace-nowrap">
                    {step.label}
                  </span>
                  {step.hint && (
                    <span className="block text-[9px] font-medium opacity-80 whitespace-nowrap">
                      {step.hint}
                    </span>
                  )}
                </span>
              </button>
              {index < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className="flow-pipe"
                  data-state={isCompleted ? "full" : isActive ? "next" : "empty"}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
