"use client";

import * as React from "react";
import { Copy, ExternalLink, Mail, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  CHILD_DETAILS_EMAIL_SUBJECT,
  ChildDetailsDispatchStyle,
} from "@/lib/child-details-dispatch";
import { cn } from "@/lib/utils";

export type ChildDetailsDispatchTab = "email" | "post";

interface ChildDetailsDispatchCardProps {
  modeTab: ChildDetailsDispatchTab;
  onModeTabChange: (tab: ChildDetailsDispatchTab) => void;
  listStyle: ChildDetailsDispatchStyle;
  onListStyleChange: (style: ChildDetailsDispatchStyle) => void;
  emailText: string;
  emailHtml: string;
  postText: string;
  isCustomEmail: boolean;
  isCustomPost: boolean;
  onCustomEmailChange: (value: string | null) => void;
  onCustomPostChange: (value: string | null) => void;
  recordCount: number;
  onCopy: (text: string, html?: string) => void;
}

const TAB_CONFIG: Array<{
  id: ChildDetailsDispatchTab;
  label: string;
  icon: typeof Mail;
  activeClass: string;
}> = [
  {
    id: "email",
    label: "Email",
    icon: Mail,
    activeClass: "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm shadow-blue-500/25",
  },
  {
    id: "post",
    label: "Post",
    icon: MessageSquare,
    activeClass: "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm shadow-emerald-500/25",
  },
];

const EMAIL_FORMAT_OPTIONS: Array<{
  id: ChildDetailsDispatchStyle;
  label: string;
}> = [
  { id: "tabular", label: "⊞ Tabular" },
  { id: "numbered", label: "1. Numbered" },
  { id: "bullets", label: "• Bullets" },
];

const POST_FORMAT_OPTIONS: Array<{
  id: Exclude<ChildDetailsDispatchStyle, "tabular">;
  label: string;
}> = [
  { id: "bullets", label: "• Bullets" },
  { id: "numbered", label: "1. Numbered" },
];

/**
 * Interactive Email & Feed Post dispatcher card for the Child to Parent Updated workflow.
 */
export function ChildDetailsDispatchCard({
  modeTab,
  onModeTabChange,
  listStyle,
  onListStyleChange,
  emailText,
  emailHtml,
  postText,
  isCustomEmail,
  isCustomPost,
  onCustomEmailChange,
  onCustomPostChange,
  recordCount,
  onCopy,
}: ChildDetailsDispatchCardProps) {
  const isEmailTab = modeTab === "email";
  const activeText = isEmailTab ? emailText : postText;

  const handleSelectStyle = (style: ChildDetailsDispatchStyle) => {
    onListStyleChange(style);
    onCustomEmailChange(null);
    onCustomPostChange(null);
  };

  const handleCopyActiveTab = () => {
    if (!activeText.trim()) return;
    if (isEmailTab) {
      onCopy(emailText, !isCustomEmail ? emailHtml : undefined);
      toast.success("Child to parent email copied to clipboard!");
      return;
    }
    onCopy(postText);
    toast.success("Child to parent post copied to clipboard!");
  };

  const handleCopySubject = () => {
    onCopy(CHILD_DETAILS_EMAIL_SUBJECT);
    toast.success("Email subject copied to clipboard!");
  };

  return (
    <Card className="flex flex-col flex-1 h-full rounded-3xl border border-slate-200/50 bg-white/20 shadow-none backdrop-blur-md dark:border-white/10 dark:bg-slate-950/45 overflow-hidden relative group transition-all duration-300">
      <div className="absolute top-2 left-4 md:top-3 md:left-5 pointer-events-none select-none z-0 overflow-hidden opacity-90 transition-all duration-700 ease-out group-hover:translate-x-3 group-hover:scale-105 group-hover:opacity-100 origin-left">
        <span className="insight-table-watermark whitespace-nowrap text-[45px] md:text-[55px] lg:text-[65px] leading-[0.8] font-black tracking-tighter uppercase">
          {isEmailTab ? "EMAIL" : "POST"}
        </span>
      </div>

      <CardHeader className="pb-2.5 bg-transparent p-5 relative z-10">
        <div className="flex flex-col gap-2 w-full mt-5 md:mt-6">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="inline-flex items-center p-1 rounded-xl bg-slate-200/80 dark:bg-black/60 border border-slate-300/80 dark:border-white/[0.1] shadow-inner">
              {TAB_CONFIG.map((tab) => {
                const Icon = tab.icon;
                const isActive = modeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onModeTabChange(tab.id)}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                      isActive
                        ? tab.activeClass
                        : "text-slate-600 dark:text-slate-400 hover:text-foreground hover:bg-white/60 dark:hover:bg-white/[0.06]"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <Button
              variant="outline"
              size="sm"
              disabled={!activeText.trim()}
              className={cn(
                "h-8 gap-2 text-xs font-bold transition-all border-slate-200 dark:border-slate-700 rounded-lg shadow-sm cursor-pointer whitespace-nowrap shrink-0",
                isEmailTab
                  ? "hover:bg-blue-500/10 hover:text-blue-600 hover:border-blue-500/30 text-blue-600 dark:text-blue-400"
                  : "hover:bg-emerald-500/10 hover:text-emerald-600 hover:border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
              )}
              onClick={handleCopyActiveTab}
            >
              <Copy className="h-3.5 w-3.5" />
              <span>{isEmailTab ? "Copy Email" : "Copy Post"}</span>
            </Button>
          </div>

          <div className="flex items-baseline justify-between gap-2 flex-wrap">
            <CardTitle className="text-lg md:text-xl font-black tracking-tight leading-tight text-foreground">
              {isEmailTab ? "Email Dispatch" : "Chatter & Case Post"}
            </CardTitle>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
              {isEmailTab
                ? "Customer / Team Notification"
                : "Salesforce Feed Update"}
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-5 pt-0 flex-1 flex flex-col min-h-0 relative z-10 gap-2.5">
        {isEmailTab ? (
          <>
            <div className="flex items-center justify-between gap-2 p-2 px-3 rounded-xl bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-500/30 text-xs shadow-2xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-extrabold text-blue-600 dark:text-blue-400 text-[10px] uppercase tracking-wider shrink-0">
                  Subject:
                </span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 truncate select-all text-xs">
                  {CHILD_DETAILS_EMAIL_SUBJECT}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 gap-1 rounded-md cursor-pointer"
                  onClick={handleCopySubject}
                  title="Copy Subject Line"
                >
                  <Copy className="h-3 w-3" /> Subject
                </Button>
                <a
                  href={`mailto:?subject=${encodeURIComponent(CHILD_DETAILS_EMAIL_SUBJECT)}&body=${encodeURIComponent(emailText)}`}
                  className="h-6 px-2 text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 rounded-md inline-flex items-center gap-1 transition-colors"
                  title="Open in default email app"
                >
                  <ExternalLink className="h-3 w-3" /> Mail App
                </a>
              </div>
            </div>

            <div className="flex-1 min-h-[120px] flex flex-col relative">
              <textarea
                value={emailText}
                onChange={(e) => onCustomEmailChange(e.target.value)}
                className={cn(
                  "w-full flex-1 min-h-[120px] p-3.5 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-black/30 text-xs leading-relaxed text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 resize-none select-text shadow-inner",
                  listStyle === "tabular" ? "font-mono" : "font-sans"
                )}
                placeholder="Paste Component IDs in Step 1 or Salesforce results in Step 3 to generate email..."
              />
            </div>

            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 px-1 flex-wrap">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Format:
                </span>
                <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/80 dark:bg-black/50 border border-slate-300/80 dark:border-white/[0.1]">
                  {EMAIL_FORMAT_OPTIONS.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => handleSelectStyle(option.id)}
                      className={cn(
                        "px-2 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer",
                        listStyle === option.id
                          ? "bg-blue-600 text-white shadow-xs"
                          : "text-slate-600 dark:text-slate-400 hover:text-foreground"
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-medium">
                  {recordCount > 0
                    ? `${recordCount} ${recordCount === 1 ? "Record" : "Records"} Updated`
                    : "0 Records"}
                </span>
                {isCustomEmail && (
                  <button
                    type="button"
                    onClick={() => onCustomEmailChange(null)}
                    className="text-blue-600 dark:text-blue-400 hover:underline font-bold text-[10px] cursor-pointer"
                  >
                    Reset Default
                  </button>
                )}
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2 p-2 px-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-500/30 text-xs shadow-2xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-extrabold text-emerald-600 dark:text-emerald-400 text-[10px] uppercase tracking-wider shrink-0">
                  Channel:
                </span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 truncate select-all text-xs">
                  Salesforce Chatter / Case Comments
                </span>
              </div>
              <div className="inline-flex items-center p-0.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 shrink-0">
                {POST_FORMAT_OPTIONS.map((option) => {
                  const isActive =
                    option.id === "numbered"
                      ? listStyle === "numbered"
                      : listStyle !== "numbered";
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => handleSelectStyle(option.id)}
                      className={cn(
                        "px-2 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer",
                        isActive
                          ? "bg-emerald-600 text-white shadow-xs"
                          : "text-emerald-600 dark:text-emerald-400 hover:text-emerald-700"
                      )}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1 min-h-[120px] flex flex-col relative">
              <textarea
                value={postText}
                onChange={(e) => onCustomPostChange(e.target.value)}
                className="w-full flex-1 min-h-[120px] p-3.5 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-black/30 font-sans text-xs leading-relaxed text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 resize-none select-text shadow-inner"
                placeholder="Paste Component IDs in Step 1 or Salesforce results in Step 3 to generate post..."
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 px-1">
              <span className="font-medium">
                {recordCount} Record{recordCount === 1 ? "" : "s"} in Feed Post
              </span>
              {isCustomPost && (
                <button
                  type="button"
                  onClick={() => onCustomPostChange(null)}
                  className="text-emerald-600 dark:text-emerald-400 hover:underline font-bold text-[10px] cursor-pointer"
                >
                  Reset Default
                </button>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
