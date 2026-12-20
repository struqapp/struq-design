// struq-ui kit: components/CapacityBar.tsx
// Implements D-232 (a share of a limit is one row of segments, largest first, 4 apart, radius 8, 40 tall, on the
// single-hue ramp from --chart-ramp-5 down; at most 5 segments, the smallest merge into a fifth "Overig"; the unused
// remainder is the plain .s-2 track; hatching stays reserved for unknown, never free space), D-242 (segments carry no
// text: a legend row above the bar names every segment with its figure, in segment order, with 8px square swatches),
// D-252 (healthy is quiet: the limit is plain meta text top right, or the panel's meta when the bar sits in a Panel; the
// remaining figure shows only when it warns and keeps its place invisibly at rest; it takes the warn tone and glyph by the
// Meter's rule: without pace past warnAt, with pace past warnAt and ahead of pace) and D-220 (a pace tick marks the
// share expected by today). The bar has one accessible name that states every share and the remainder.

import { useLayoutEffect, useRef, useState } from "react";
import { gap, size } from "../generated/tokens";
import { type MeterGood } from "./Charts";
import { copy } from "./copy";
import { Icon } from "./Icon";
import { cx, useLocale } from "./util";
import { useFormat } from "./useFormat";

export type CapacitySegment = { id: string; label: string; value: number };

export type CapacityBarProps = {
  /** Names the bar, also for assistive tech. */
  title: string;
  /** Draw the title. Set false inside a Panel, whose header already carries it: one title per module. */
  showTitle?: boolean;
  caption?: string;
  segments: readonly CapacitySegment[];
  limit: number;
  /** Formats a quantity. Defaults to the locale's whole-number format. */
  format?(n: number): string;
  /** The remaining figure with its words: (n) => `${n} tokens over`. */
  remaining(left: number): string;
  /** Share of the limit (0 to 1) from which the remainder warns ("down"), or at and below which it warns ("up", only when given). Default 0.8 for "down". */
  warnAt?: number;
  /**
   * Which way is good, as on a Meter: "down" (default, a capacity: more used is worse, the remainder warns near the limit), "up" (a goal:
   * more is better, it warns only when `warnAt` is given and the share is at or below it) or "none" (never warns).
   */
  good?: MeterGood;
  /** The share expected by today (0 to 1): draws a tick, and the warning also needs use to be ahead of it. */
  pace?: number;
  className?: string;
};

/** The ramp has five steps, so a bar has at most five segments (D-232). */
const MAX_SEGMENTS = 5;


export function CapacityBar({ title, showTitle = true, caption, segments, limit, format, remaining, warnAt, good = "down", pace, className }: CapacityBarProps) {
  const locale = useLocale();
  const t = copy[locale];
  const f = useFormat();
  const fmtN = format ?? f.int;
  const barRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  // Measure before paint, then follow the width, so the labelling choice is right on the first frame (D-099).
  useLayoutEffect(() => {
    const el = barRef.current;
    if (!el) return;
    setWidth(el.getBoundingClientRect().width);
    const ro = new ResizeObserver(() => setWidth(el.getBoundingClientRect().width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (!(limit > 0)) throw new Error(`CapacityBar "${title}": the limit must be above zero`);

  // Largest first; past five the smallest merge into "Overig".
  const bySize = [...segments].sort((a, b) => b.value - a.value);
  const sorted: CapacitySegment[] =
    bySize.length > MAX_SEGMENTS
      ? [...bySize.slice(0, MAX_SEGMENTS - 1), { id: "other", label: t.other, value: bySize.slice(MAX_SEGMENTS - 1).reduce((n, s) => n + s.value, 0) }]
      : bySize;
  const used = sorted.reduce((n, s) => n + s.value, 0);
  const left = Math.max(0, limit - used);
  const total = Math.max(used, limit);
  const usedShare = used / limit;
  const warn = good === "down" ? usedShare >= (warnAt ?? 0.8) && (pace === undefined || usedShare > pace) : good === "up" ? warnAt !== undefined && usedShare <= warnAt : false;

  const tracks = sorted.length + (left > 0 ? 1 : 0);
  const room = Math.max(0, width - gap.tight * Math.max(0, tracks - 1));
  const px = (v: number) => (room * v) / total;
  const labels = sorted.map((s, i) => ({ s, step: MAX_SEGMENTS - i }));
  const legend = labels;
  const restFits = px(left) >= size.capacityLabelMin * 2;

  const remainText = remaining(left);
  const name = [title, sorted.map((s) => `${s.label} ${f.pct(s.value / limit)}`).join(", "), remainText, pace !== undefined ? t.paceMark(f.pct(pace)) : null]
    .filter(Boolean)
    .join(". ");

  const remainLabel = (
    // The remaining figure speaks only when it warns; at rest it keeps its place, invisible, so a warning moves nothing (D-252).
    <span className="capacity-left t-meta" data-tone={warn ? "warn" : undefined} data-quiet={warn ? undefined : ""} data-capacity-left="">
      {warn ? <Icon glyph="warning" size="sm" /> : null}
      <span>{remainText}</span>
    </span>
  );

  return (
    <div className={cx("capacity", className)} data-capacity="" data-warn={warn ? "" : undefined}>
      {/* Healthy is quiet (D-252): the limit is plain meta text, never a chip, and inside a Panel (showTitle false) the
          panel says it once beside its title, so the bar draws no head at all. */}
      {showTitle || caption ? (
        <div className="capacity-head">
          <div className="capacity-titles">
            {showTitle ? <p className="capacity-title t-strong">{title}</p> : null}
            {caption ? <p className="capacity-caption t-meta">{caption}</p> : null}
          </div>
          <span className="capacity-limit t-meta t-num">{t.limit(fmtN(limit))}</span>
        </div>
      ) : null}
      {/* Every segment is named in the legend with its figure; segments carry no text, so nothing ever truncates (D-242). */}
      <ul className="capacity-legend t-meta" data-capacity-legend="">
        {legend.map(({ s, step }) => (
          <li key={s.id}>
            <span className="capacity-swatch" data-step={step} aria-hidden="true" />
            <span>{s.label}</span>
            <span className="capacity-legend-value t-num">{fmtN(s.value)}</span>
          </li>
        ))}
      </ul>
      <div ref={barRef} className="capacity-bar" role="img" aria-label={name} data-capacity-bar="">
        {labels.map(({ s, step }) => (
          <div key={s.id} className="capacity-seg" data-step={step} style={{ flexGrow: s.value }} />
        ))}
        {left > 0 ? (
          <div className="capacity-rest s-2" style={{ flexGrow: left }}>
            {restFits ? remainLabel : null}
          </div>
        ) : null}
        {pace !== undefined ? <span className="capacity-pace" style={{ insetInlineStart: `${Math.min(1, Math.max(0, pace)) * 100}%` }} data-capacity-pace="" /> : null}
      </div>
      {!restFits ? <div className="capacity-foot">{remainLabel}</div> : null}
    </div>
  );
}
