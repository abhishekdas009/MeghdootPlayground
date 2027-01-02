"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

/** Quick pages open before this, so they never flash an indicator. */
const PATIENCE = 180;
const GIVE_UP = 20_000;

/**
 * A stream of light under the top bar while the next page is being fetched, so
 * a click on any link is answered even when the page needs a moment.
 *
 * It is a CSS animation on purpose: the browser is busy loading at exactly this
 * moment, and transforms keep moving while scripts are blocked.
 */
export function RouteStream() {
  const pathname = usePathname();
  const [waiting, setWaiting] = React.useState(false);

  React.useEffect(() => {
    setWaiting(false);

    let show: number | undefined;
    let stop: number | undefined;
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest<HTMLAnchorElement>("a[href]");
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;

      window.clearTimeout(show);
      window.clearTimeout(stop);
      show = window.setTimeout(() => setWaiting(true), PATIENCE);
      stop = window.setTimeout(() => setWaiting(false), GIVE_UP);
    };

    document.addEventListener("click", onClick, { capture: true });
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(stop);
      document.removeEventListener("click", onClick, { capture: true });
    };
  }, [pathname]);

  return (
    <div className="route-stream" data-waiting={waiting ? "" : undefined} role="status">
      {waiting && <span className="sr-only">Opening page</span>}
    </div>
  );
}
