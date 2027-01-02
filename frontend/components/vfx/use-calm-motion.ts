"use client";

import * as React from "react";
import { prefersCalmMotion } from "@/lib/vfx-bus";

/**
 * Live answer to "should movement be reduced?", covering both the OS setting
 * and the app's own Motion Comfort control (html[data-motion="reduced"]).
 */
export function useCalmMotion(): boolean {
  const [calm, setCalm] = React.useState(false);

  React.useEffect(() => {
    const update = () => setCalm(prefersCalmMotion());
    update();

    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    query.addEventListener("change", update);

    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-motion"],
    });

    return () => {
      query.removeEventListener("change", update);
      observer.disconnect();
    };
  }, []);

  return calm;
}
