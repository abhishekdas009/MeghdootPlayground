"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { prefersCalmMotion } from "@/lib/vfx-bus";

/* -------------------------------------------------------------------------- */
/* RollingNumber — a mechanical odometer                                       */
/*                                                                            */
/* Each digit is a wheel that turns the way the number is going: counting up   */
/* rolls 9 over to 0, counting down rolls back. A wheel caught mid-turn carries */
/* on from where it is. The real number stays in the DOM for screen readers,   */
/* copy and find-in-page; the wheels are drawn from CSS content.               */
/* -------------------------------------------------------------------------- */

const ROW = 1.2; // em, matches .rolling-number__strip in globals.css

function Wheel({ digit, place, direction }: { digit: number; place: number; direction: 1 | -1 }) {
  const stripRef = React.useRef<HTMLSpanElement>(null);
  const restRef = React.useRef(digit);
  const spinRef = React.useRef<Animation | null>(null);

  React.useLayoutEffect(() => {
    const strip = stripRef.current;
    const from = restRef.current;
    restRef.current = digit;
    if (!strip || from === digit || prefersCalmMotion() || typeof strip.animate !== "function") return;

    // Start from where the wheel really is, not from where it was heading
    let start = from;
    if (spinRef.current?.playState === "running") {
      const fontSize = parseFloat(getComputedStyle(strip).fontSize) || 16;
      const offset = new DOMMatrixReadOnly(getComputedStyle(strip).transform).m42;
      start = (((-offset / (fontSize * ROW)) % 10) + 10) % 10;
      spinRef.current.cancel();
    }

    let end = digit;
    if (direction > 0) {
      while (end < start) end += 10;
    } else {
      start += 10;
      end += 10;
      while (end > start) end -= 10;
    }

    const rows = Math.abs(end - start);
    spinRef.current = strip.animate(
      [
        { transform: `translateY(${-start * ROW}em)` },
        { transform: `translateY(${-end * ROW}em)` },
      ],
      {
        duration: Math.min(440 + rows * 48, 860),
        delay: (place % 4) * 26,
        easing: "cubic-bezier(0.2, 0.9, 0.2, 1)",
        fill: "backwards",
      }
    );
  }, [digit, direction, place]);

  return (
    <span className="rolling-number__digit">
      <span className="rolling-number__window">
        <span
          ref={stripRef}
          className="rolling-number__strip"
          style={{ transform: `translateY(${-digit * ROW}em)` }}
        />
      </span>
    </span>
  );
}

export const RollingNumber = React.memo(function RollingNumber({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const previousRef = React.useRef(value);
  const direction: 1 | -1 = value >= previousRef.current ? 1 : -1;
  React.useEffect(() => {
    previousRef.current = value;
  }, [value]);

  const text = value.toLocaleString();
  const chars = Array.from(text);

  return (
    <span className={cn("rolling-number tabular-nums", className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="rolling-number__face">
        {chars.map((char, index) => {
          // Keyed from the right, so the units wheel stays the units wheel
          const place = chars.length - 1 - index;
          return /^[0-9]$/.test(char) ? (
            <Wheel key={`d${place}`} digit={Number(char)} place={place} direction={direction} />
          ) : (
            <span key={`m${place}`}>{char}</span>
          );
        })}
      </span>
    </span>
  );
});
