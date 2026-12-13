"use client";

import * as React from "react";

export const AnimatedStepPlaceholder = React.memo(function AnimatedStepPlaceholder({
  text,
  visible,
}: {
  text: string;
  visible: boolean;
}) {
  const words = React.useMemo(() => text.split(" "), [text]);
  const sweepDuration = React.useMemo(
    () => `${Math.max(2.1, words.length * 0.25).toFixed(2)}s`,
    [words.length]
  );

  if (!visible) return null;

  return (
    <div
      className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-6 text-center select-none font-mono text-xs leading-relaxed"
      style={{ "--sweep-duration": sweepDuration } as React.CSSProperties}
    >
      <span className="font-light tracking-normal">
        {words.map((word, idx) => (
          <React.Fragment key={`${idx}-${word}`}>
            {idx > 0 ? " " : null}
            <span
              className="step3-word-sweep"
              style={{ "--word-idx": idx } as React.CSSProperties}
            >
              {word}
            </span>
          </React.Fragment>
        ))}
      </span>
    </div>
  );
});
