// struq-ui kit: components/Figure.tsx
// Implements D-054 (tabular numerals), D-078 (a number never animates on first paint; it rolls only when its value
// changes on screen, from the previous value, over the travel duration; updates arriving mid-roll coalesce),
// D-092 (the final width is reserved with an invisible copy in the same grid cell), D-015 (unknown is the word
// "Geen meting", never zero and never tweened) and D-081 (no roll under reduced motion).
// It emits data-figure so the proof spec can count the key row (D-011).

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, useRef } from "react";
import { transitions, useReducedMotionSafe } from "../motion";
import { cx, useLocale } from "./util";

export type FigureProps = {
  /** null means unknown: the word is shown, never a zero. */
  value: number | null;
  /** The single formatter for this number (format.ts). Called with a whole or fractional value. */
  format: (n: number) => string;
  /** Extra text whose width is reserved, for example the widest value the figure can take. */
  reserve?: string;
  /** Accessible name prefix, for example the label of the figure. */
  label?: string;
  /** Round the displayed value while rolling. Default true (counts). Pass false for ratios. */
  round?: boolean;
  className?: string;
  hero?: boolean;
};

export function Figure({ value, format, reserve, label, round = true, className, hero }: FigureProps) {
  const locale = useLocale();
  const reduced = useReducedMotionSafe();
  const mv = useMotionValue(value ?? 0);
  const text = useTransform(mv, (v) => format(round ? Math.round(v) : v));
  const mounted = useRef(false);
  const previous = useRef<number | null>(value);
  const unknownWord = locale === "nl" ? "Geen meting" : "No reading";

  useEffect(() => {
    if (value === null) {
      previous.current = null;
      return;
    }
    // First paint, or reduced motion: set the value, never roll (D-078, D-081).
    if (!mounted.current || reduced) {
      mounted.current = true;
      mv.set(value);
      previous.current = value;
      return;
    }
    if (previous.current === value) return;
    previous.current = value;
    // animate() from the displayed value coalesces: a second update mid-roll retargets the same value.
    const controls = animate(mv, value, transitions.travel);
    return () => controls.stop();
  }, [value, reduced, mv]);

  // The ghost holds the widest of the final text, the previous text (during a roll) and the caller's reserve.
  const finalText = value === null ? unknownWord : format(value);
  const ghost = [finalText, reserve ?? "", unknownWord].reduce((a, b) => (b.length > a.length ? b : a), "");

  return (
    <span
      className={cx("figure", className)}
      data-figure=""
      data-unknown={value === null ? "" : undefined}
      data-hero={hero ? "" : undefined}
      role={label ? "group" : undefined}
      aria-label={label ? `${label}: ${finalText}` : undefined}
    >
      <span className="figure-ghost" aria-hidden="true">{ghost}</span>
      {value === null ? (
        <span className="figure-live figure-unknown">{unknownWord}</span>
      ) : (
        <motion.span className="figure-live" aria-hidden={label ? true : undefined}>{text}</motion.span>
      )}
    </span>
  );
}
