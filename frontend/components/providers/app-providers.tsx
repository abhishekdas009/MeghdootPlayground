"use client";

import * as React from "react";
import { MotionConfig } from "framer-motion";
import { Toaster } from "sonner";
import { QueryProvider } from "@/components/providers/query-provider";
import { useCalmMotion } from "@/components/vfx/use-calm-motion";

/** Sonner does not follow the app's theme class by itself, so dark screens got light toasts. */
function ThemedToaster() {
  const [theme, setTheme] = React.useState<"light" | "dark">("dark");

  React.useEffect(() => {
    const root = document.documentElement;
    const sync = () => setTheme(root.classList.contains("dark") ? "dark" : "light");
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  return <Toaster theme={theme} position="top-right" richColors closeButton />;
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const calm = useCalmMotion();

  React.useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      // Prevent unformatted or benign rejections from triggering Next.js [object Object] dev overlay
      if (event.reason) {
        const reason = event.reason as any;
        const isCancelation = reason?.type === "cancelation";
        const isDomException = reason?.name === "DOMException";
        const isNonError = !(event.reason instanceof Error);
        const isStringObject = String(event.reason) === "[object Object]";

        if (isCancelation || isDomException || isNonError || isStringObject) {
          // Stop Next.js dev overlay from capturing this event and displaying [object Object]
          event.stopImmediatePropagation();
          event.preventDefault();
          console.warn("[AppProviders] Suppressed non-critical promise rejection:", event.reason);
        }
      }
    };

    window.addEventListener("unhandledrejection", handleUnhandledRejection, { capture: true });
    return () => window.removeEventListener("unhandledrejection", handleUnhandledRejection, { capture: true });
  }, []);

  return (
    <QueryProvider>
      {/* Calm motion keeps the fades and drops the travel, for every framer-motion element */}
      <MotionConfig reducedMotion={calm ? "always" : "never"}>{children}</MotionConfig>
      <ThemedToaster />
    </QueryProvider>
  );
}
