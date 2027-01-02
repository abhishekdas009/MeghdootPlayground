"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Shows one of several sheets. Going to the next slides in from the right, going
 * back from the left; the first paint does not move.
 */
export function SheetTurn({
  index,
  className,
  children,
}: {
  index: number;
  className?: string;
  children: React.ReactNode;
}) {
  const shown = React.useRef(index);
  // Read once per index, so a later re-render cannot change the direction mid-slide
  const turn = React.useMemo(() => Math.sign(index - shown.current), [index]);

  React.useEffect(() => {
    shown.current = index;
  }, [index]);

  return (
    <div
      key={index}
      className={cn(className, turn !== 0 && "sheet-turn")}
      style={{ "--turn": turn } as React.CSSProperties}
    >
      {children}
    </div>
  );
}
