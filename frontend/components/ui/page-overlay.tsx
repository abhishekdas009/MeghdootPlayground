"use client";

import * as React from "react";
import { createPortal } from "react-dom";

/**
 * Full-screen home for a dialog that a page owns. Page content is stacked below
 * the top bar and sidebar, so a dialog left inside it would be partly covered.
 */
export function PageOverlay({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  // Keeps the page's own form and table styles; `contents` leaves the layout to the dialog
  return createPortal(<div className="workspace-page contents">{children}</div>, document.body);
}
