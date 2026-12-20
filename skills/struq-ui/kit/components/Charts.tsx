// struq-ui kit: components/Charts.tsx
// Implements the chart rules of D-152, D-177 and D-178 with hand-drawn SVG and HTML (no chart library to restyle):
// a line has a wash that fades to 0 from --chart-wash-alpha, a dashed --chart-previous line behind it, no gridlines,
// one baseline, both ends labelled, the exact value on hover or by keyboard in a readout line, a monotone cubic
// curve through the points (D-266: smooth, and never an overshoot; a target stays a step line), a gap in the data hatched, and under 3 points it shows the number instead of a line; a bar starts at
// zero and grows by scaleX (D-093); a ring takes at most 5 shares with the total in the middle; a heatmap is one hue
// ramp (--chart-ramp-1 to 5) and a breach cell carries a glyph, so colour is never the only signal; a meter is 8px with
// a warn tick at 80 percent and fills by scaleX. Series colours are --chart-1 to --chart-5, never the accent or a
// status tone. Everything has a fixed height so a chart never shifts the page (D-099). See references/data-display.md.

import { useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { hatch, lineWidth } from "../generated/tokens";
import { isDev } from "../env";
import { monotonePath } from "../curve";
import { copy } from "./copy";
import { Icon } from "./Icon";
import { ReadState, Skeleton, lineOf } from "./Skeleton";
import { cx, useLocale } from "./util";

function useWidth<T extends HTMLElement | SVGElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(Math.round(el.getBoundingClientRect().width));
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

/**
 * The readout line sits above the plot and may wrap. Its height is reserved from the width alone (never from the
 * content), so a different series, a hover or a tab switch never moves the plot (D-099). One line is 20px.
 */
// Charts are quiet at rest (D-248): a readout never reserves rows of its own. The line chart floats it over its top
// margin; the heatmap keeps one strip of one line for it, empty and invisible until a cell is hovered or focused.
const strip = (height: number): CSSProperties => ({ blockSize: `calc(${height}px + var(--space-5))` });

const uid = (raw: string) => raw.replace(/:/g, "");
const seriesColour = (tone: number) => `var(--chart-${Math.min(5, Math.max(1, tone))})`;

function Hatch({ id }: { id: string }) {
  return (
    <pattern id={id} width={hatch.gap} height={hatch.gap} patternUnits="userSpaceOnUse" patternTransform={`rotate(${hatch.angle})`}>
      <line x1="0" y1="0" x2="0" y2={hatch.gap} className="chart-hatch-line" />
    </pattern>
  );
}

// ---------------------------------------------------------------------------
// Line
// ---------------------------------------------------------------------------

export type LinePoint = { x: number; y: number | null };
export type LineSeries = { id: string; label: string; points: readonly LinePoint[]; tone?: 1 | 2 | 3 | 4 | 5; previous?: boolean };
export type LineReference = { id: string; y: number; label: string; tone: "danger" | "warn"; dashed?: boolean };
export type LineMarker = { x: number; label: string };
/**
 * A target drawn as a step line (D-260): each point holds its y from its x until the next point's x, and the last one to the
 * end of the plot. A target that changes (a goal that rose in week 5) is a riser, not a slope. Its name sits at its end, so
 * the line never rests on colour alone; the caption under the plot (`caption`) states how often it was met.
 */
export type LineTarget = { id: string; label: string; points: readonly { x: number; y: number }[]; tone?: 1 | 2 | 3 | 4 | 5 };

export type LineProps = {
  /** Accessible name for the whole chart. */
  label: string;
  series: readonly LineSeries[];
  xLabel(x: number): string;
  yFormat(y: number): string;
  height?: number;
  references?: readonly LineReference[];
  markers?: readonly LineMarker[];
  /** A target as a step line, named at its end. See LineTarget. */
  target?: LineTarget;
  /**
   * One line under the plot that states the result ("Doel 8 per dag. 9 van 14 dagen gehaald", D-260). Said here once, never
   * inside the plot. It always takes one line of its own, so a chart with a caption never changes height; while `pending`
   * it shows a bar in its place.
   */
  caption?: string;
  /**
   * A period in progress ("today so far", "this month so far"). The plot runs to the end of the period, the line stops at
   * the last complete point, and only the bucket that is still filling is hatched, with no label (D-248); the future after
   * it is plain, empty plot. A previous period (`previous: true`) is drawn in full, dashed, over the whole range.
   * - `open`: the x where the bucket in progress starts (hour 14 at 14:20). Every non-previous point at or after it is
   *   left out: a bucket that has not closed is not a reading, and drawing it is what makes a line fall to 0.
   * - `end`: the x where the period ends and the plot stops (the next midnight, or hour 23). Default: the largest x of the
   *   data, or the end of the open bucket when that is further.
   * - `bucket`: the width of one bucket in x. Default: the smallest step between two x values of the data.
   * Pass the lead series only up to now: no zeros and no nulls for the rest of the period (that is the future, not a
   * missing reading). Use `y: null` only for a real gap inside the data (a probe that was down): it is hatched between its
   * neighbours and the line breaks there.
   */
  inProgress?: { open: number; end?: number; bucket?: number };
  /** @deprecated Use `inProgress={{ open }}`. Kept so an older screen still draws. */
  partialFrom?: number;
  className?: string;
  /**
   * True while the first load runs: the chart shows its ChartTwin at the same height (hidden 200ms, shown at least
   * 300ms, crossfaded in place, D-091) and mounts the real chart underneath, inert. Leave it out when the caller
   * handles loading itself (a Panel `state="loading"` with its own `skeleton`).
   */
  pending?: boolean;
};

// The top margin holds the hover readout, so at rest the plot has nothing above it (D-248).
const M = { top: 28, bottom: 22, left: 8 };

/**
 * The skeleton twin of a Line: the plot area as one bar and the two end labels as two short ones, at the chart's own
 * height, so the loaded chart replaces it with no shift (D-091, D-099). Line shows it itself when given `pending`.
 */
export function ChartTwin({ height = 220, className }: { height?: number; className?: string }) {
  return (
    <div className={cx("chart-twin", className)} style={{ blockSize: height, paddingBlockStart: M.top }} aria-hidden="true">
      <Skeleton inline="100%" block={Math.max(0, height - M.top - M.bottom)} radius="sm" />
      <div className="chart-twin-ends" style={{ blockSize: M.bottom }}>
        <Skeleton inline="2.5rem" block="var(--text-label-size)" />
        <Skeleton inline="2.5rem" block="var(--text-label-size)" />
      </div>
    </div>
  );
}

export function Line({ pending, caption, ...props }: LineProps) {
  const chart =
    pending === undefined ? (
      <LineChart {...props} />
    ) : (
      <ReadState pending={pending} skeleton={<ChartTwin height={props.height} />} className="chart-state">
        <LineChart {...props} />
      </ReadState>
    );
  if (caption === undefined) return chart;
  return (
    <div className="chart-figure">
      {chart}
      <p className="chart-caption t-meta">{pending ? <Skeleton inline="45%" block={lineOf("meta")} /> : caption}</p>
    </div>
  );
}

/** Dev guard: a NaN or Infinity y draws a silent broken path, so the series that carries it is named at once. */
function assertFinite(label: string, series: readonly LineSeries[]) {
  for (const s of series) {
    for (const p of s.points) {
      if (!Number.isFinite(p.x)) throw new Error(`Line "${label}": series "${s.id}" has a non-finite x (${String(p.x)})`);
      if (p.y !== null && !Number.isFinite(p.y)) throw new Error(`Line "${label}": series "${s.id}" has a non-finite y (${String(p.y)}) at x=${p.x}; use y: null for a real gap`);
    }
  }
}

function LineChart({ label, series: given, xLabel, yFormat, height = 220, references = [], markers = [], target, inProgress: inProgressProp, partialFrom, className }: Omit<LineProps, "pending" | "caption">) {
  if (isDev) assertFinite(label, given);
  const locale = useLocale();
  const t = copy[locale];
  const id = uid(useId());
  const [ref, w] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const [kb, setKb] = useState(false);

  const open = inProgressProp?.open ?? partialFrom;
  const openEnd = inProgressProp?.end;
  const openBucket = inProgressProp?.bucket;
  // The period in progress: bucket width, end of the plot and the points that are complete (see LineProps.inProgress).
  const period = useMemo(() => {
    if (open === undefined) return null;
    const xs = [...new Set(given.flatMap((s) => s.points.map((p) => p.x)))].sort((a, b) => a - b);
    const steps = xs.slice(1).map((x, i) => x - xs[i]).filter((d) => d > 0);
    const bucket = openBucket ?? (steps.length ? Math.min(...steps) : 1);
    const end = openEnd ?? Math.max(...xs, open + bucket);
    return { open, bucket, end };
  }, [given, open, openEnd, openBucket]);
  const series = useMemo(
    () => (period ? given.map((s) => (s.previous ? s : { ...s, points: s.points.filter((p) => p.x < period.open) })) : given),
    [given, period],
  );
  const main = series.filter((s) => !s.previous);
  const prev = series.filter((s) => s.previous);
  const lead = main[0];
  const known = lead?.points.filter((p) => p.y !== null) ?? [];
  const multi = main.length > 1;
  // The names at the line ends need room on the right: the longest name, within 40 and 96 px.
  const endNames = [...(multi ? main.map((s) => s.label) : []), ...(target ? [target.label] : [])];
  const right = endNames.length ? Math.min(96, Math.max(40, 12 + 6.5 * Math.max(...endNames.map((n) => n.length)))) : 8;
  const steps = useMemo(() => (target ? [...target.points].sort((a, b) => a.x - b.x) : []), [target]);
  const plotL = M.left;
  const plotR = Math.max(plotL + 1, w - right);
  const plotT = M.top;
  const plotB = height - M.bottom;

  const { x0, x1, y0, y1 } = useMemo(() => {
    // The x range comes from every series, so a full previous period never runs outside the plot, and from the end of
    // the period in progress, so the rest of the period is empty plot instead of a squeezed line.
    const xs = [...series.flatMap((s) => s.points.map((p) => p.x)), ...(period ? [period.open, period.end] : [])];
    const ys = [...series.flatMap((s) => s.points.map((p) => p.y).filter((y): y is number => y !== null)), ...references.map((r) => r.y), ...steps.map((p) => p.y), 0];
    const hi = Math.max(...ys, 1);
    return { x0: Math.min(...xs), x1: Math.max(...xs), y0: 0, y1: hi * 1.08 };
  }, [series, references, steps, period]);

  const X = (x: number) => (x1 === x0 ? plotL : plotL + ((x - x0) / (x1 - x0)) * (plotR - plotL));
  const Y = (y: number) => plotB - ((y - y0) / (y1 - y0)) * (plotB - plotT);

  if (!lead || known.length < 3) {
    // Under 3 points a line says nothing: show the number (D-152).
    const lastPoint = known[known.length - 1];
    return (
      <div ref={ref} className={cx("chart chart-number", className)} style={{ blockSize: height }} role="img" aria-label={label} data-chart="number">
        <span className="t-figure t-num">{lastPoint?.y != null ? yFormat(lastPoint.y) : t.noReading}</span>
        <span className="t-meta">{lastPoint ? xLabel(lastPoint.x) : ""}</span>
      </div>
    );
  }

  const segments = (s: LineSeries): Array<Array<{ x: number; y: number }>> => {
    const out: Array<Array<{ x: number; y: number }>> = [];
    let cur: Array<{ x: number; y: number }> = [];
    for (const p of s.points) {
      if (p.y === null) {
        if (cur.length) out.push(cur);
        cur = [];
      } else cur.push({ x: p.x, y: p.y });
    }
    if (cur.length) out.push(cur);
    return out;
  };
  // D-266: a monotone cubic through the points, drawn in plot space. The wash below follows the same curve.
  const path = (pts: Array<{ x: number; y: number }>) => monotonePath(pts.map((p) => ({ x: X(p.x), y: Y(p.y) })));
  const area = (pts: Array<{ x: number; y: number }>) => `${path(pts)} L${X(pts[pts.length - 1].x).toFixed(1)} ${plotB} L${X(pts[0].x).toFixed(1)} ${plotB} Z`;

  // Gaps in the lead series, hatched between the neighbouring known points (or to the plot edge).
  const gaps: Array<[number, number]> = [];
  {
    const pts = lead.points;
    let start: number | null = null;
    pts.forEach((p, i) => {
      if (p.y === null && start === null) start = i === 0 ? x0 : pts[i - 1].x;
      if (p.y !== null && start !== null) {
        gaps.push([start, p.x]);
        start = null;
      }
    });
    if (start !== null) gaps.push([start, period ? period.open : x1]);
  }

  const xsLead = lead.points.map((p) => p.x);
  const pick = (clientX: number, el: Element) => {
    const rect = el.getBoundingClientRect();
    const x = x0 + ((clientX - rect.left - plotL) / Math.max(1, plotR - plotL)) * (x1 - x0);
    let best = 0;
    xsLead.forEach((v, i) => {
      if (Math.abs(v - x) < Math.abs(xsLead[best] - x)) best = i;
    });
    return best;
  };
  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    const n = xsLead.length;
    const cur = active ?? n - 1;
    const to = e.key === "ArrowLeft" ? cur - 1 : e.key === "ArrowRight" ? cur + 1 : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (to === null) return;
    e.preventDefault();
    setKb(true);
    setActive(Math.min(n - 1, Math.max(0, to)));
  };

  const shownIdx = active ?? xsLead.length - 1;
  const shownX = xsLead[shownIdx];
  const readout = series
    .map((s) => {
      const p = s.points.find((q) => q.x === shownX) ?? s.points[Math.min(shownIdx, s.points.length - 1)];
      return { s, text: p?.y == null ? t.noReading : yFormat(p.y) };
    });

  // Direct labels at the right end of a multi-series chart, nudged apart.
  // The target's name is one more end label (its last step), nudged apart from the series names.
  const ends = [
    ...(multi ? main.map((s) => ({ id: s.id, label: s.label, tone: s.tone ?? 1, y: Y(segments(s).flat().slice(-1)[0]?.y ?? 0) })) : []),
    ...(target && steps.length ? [{ id: target.id, label: target.label, tone: target.tone ?? 2, y: Y(steps[steps.length - 1].y) }] : []),
  ]
    .sort((a, b) => a.y - b.y)
    .reduce<Array<{ id: string; label: string; tone: number; y: number }>>((acc, e) => {
      const prevEnd = acc[acc.length - 1];
      acc.push({ ...e, y: prevEnd && e.y - prevEnd.y < 12 ? prevEnd.y + 12 : e.y });
      return acc;
    }, []);

  // The step line: a level from each x to the next, a riser where the target changes, to the end of the plot.
  const stepPath = steps.length
    ? steps.reduce((d, p, i) => (i === 0 ? `M${X(Math.max(p.x, x0)).toFixed(1)} ${Y(p.y).toFixed(1)}` : `${d} H${X(Math.min(p.x, x1)).toFixed(1)} V${Y(p.y).toFixed(1)}`), "") + ` H${plotR.toFixed(1)}`
    : null;
  const targetAt = (x: number) => (steps.length ? [...steps].reverse().find((p) => p.x <= x) ?? steps[0] : null);

  // A marker within 24px of the cursor names itself in the readout; at rest markers and references carry no text (D-248).
  const near = active === null ? null : markers.find((m) => Math.abs(X(m.x) - X(shownX)) < 24)?.label ?? null;
  const chartName = [label, ...(target ? [target.label] : []), ...references.map((r) => r.label), ...markers.map((m) => m.label)].join(". ");

  const leadSeg = segments(lead);
  // Only the bucket in progress is hatched (not every hour still to come).
  const partialX = period ? X(period.open) : null;
  const partialW = period ? Math.max(0, X(Math.min(period.end, period.open + period.bucket)) - X(period.open)) : 0;

  return (
    <div ref={ref} className={cx("chart", className)} style={{ blockSize: height }} data-chart="line">
      {/* Quiet at rest: the readout shows only while a point is hovered or focused, over the top margin, so it never moves the plot (D-248). */}
      <p className="chart-readout t-meta t-num" data-on={active !== null ? "" : undefined} aria-live={kb ? "polite" : "off"}>
        <span className="chart-readout-x">{xLabel(shownX)}</span>
        {readout.map(({ s, text }) => (
          <span key={s.id} className="chart-readout-item" data-previous={s.previous ? "" : undefined}>
            <span className="chart-swatch" data-previous={s.previous ? "" : undefined} style={s.previous ? undefined : { background: seriesColour(s.tone ?? 1) }} aria-hidden="true" />
            <span className="chart-readout-name">{s.previous ? t.previous : s.label}</span>
            <strong className="t-strong">{text}</strong>
          </span>
        ))}
        {target && targetAt(shownX) ? (
          <span className="chart-readout-item">
            <span className="chart-swatch" data-target="" style={{ background: seriesColour(target.tone ?? 2) }} aria-hidden="true" />
            <span className="chart-readout-name">{target.label}</span>
            <strong className="t-strong">{yFormat(targetAt(shownX)!.y)}</strong>
          </span>
        ) : null}
        {near ? <span className="chart-readout-item chart-readout-note">{near}</span> : null}
        {references.map((r) => (
          <span key={r.id} className="chart-readout-item chart-readout-note" data-tone={r.tone}>{r.label}</span>
        ))}
      </p>
      {w > 0 ? (
        <svg
          className="chart-plot"
          width={w}
          height={height}
          viewBox={`0 0 ${w} ${height}`}
          role="img"
          aria-label={chartName}
          tabIndex={0}
          onKeyDown={onKey}
          onFocus={() => active === null && setActive(xsLead.length - 1)}
          onBlur={() => {
            setActive(null);
            setKb(false);
          }}
          onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
            setKb(false);
            setActive(pick(e.clientX, e.currentTarget));
          }}
          onPointerLeave={() => setActive(null)}
        >
          <defs>
            {/* the one wash gradient (SVG), fading from --chart-wash-alpha to 0 (D-152) */}
            <linearGradient id={`${id}-wash`} x1="0" y1="0" x2="0" y2="1" style={{ color: seriesColour(lead.tone ?? 1) }}>
              <stop offset="0" className="chart-wash-top" />
              <stop offset="1" className="chart-wash-bottom" />
            </linearGradient>
            <Hatch id={`${id}-hatch`} />
          </defs>

          {/* one baseline */}
          <line x1={plotL} x2={plotR} y1={plotB} y2={plotB} className="chart-baseline" />

          {gaps.map(([a, b], i) => (
            <rect key={i} x={X(a)} y={plotT} width={Math.max(0, X(b) - X(a))} height={plotB - plotT} fill={`url(#${id}-hatch)`} data-gap="" />
          ))}
          {partialX !== null ? (
            <>
              <rect x={partialX} y={plotT} width={partialW} height={plotB - plotT} fill={`url(#${id}-hatch)`} data-partial="" />
            </>
          ) : null}

          {references.map((r) => (
            <g key={r.id} className="chart-ref" data-tone={r.tone}>
              <line x1={plotL} x2={plotR} y1={Y(r.y)} y2={Y(r.y)} strokeDasharray={r.dashed ? `${hatch.gap} ${hatch.gap}` : undefined} />
              {/* the shape says warn or danger, so the line never rests on colour alone; the words are in the readout */}
              {/* a nested svg, not an HTML island: it is drawn, not laid out, so switching data never counts as layout shift (D-099) */}
              <Icon glyph={r.tone === "danger" ? "error" : "warning"} size="xs" x={plotR - 14} y={Y(r.y) - 14} className="chart-ref-glyph" aria-hidden="true" />
            </g>
          ))}

          {markers.map((m) => (
            <g key={`${m.x}-${m.label}`} className="chart-marker">
              <line x1={X(m.x)} x2={X(m.x)} y1={plotT} y2={plotB} />
            </g>
          ))}

          {/* the dashed previous period, behind the lead (D-152) */}
          {prev.flatMap((s) => segments(s).map((seg, i) => <path key={`${s.id}-${i}`} d={path(seg)} className="chart-previous" />))}

          {/* the target: a step line behind the series, named at its end */}
          {stepPath ? <path d={stepPath} className="chart-target" style={{ stroke: seriesColour(target?.tone ?? 2) }} data-target="" /> : null}

          {/* the wash under the lead only, never under a second series */}
          {leadSeg.map((seg, i) => (seg.length > 1 ? <path key={`w${i}`} d={area(seg)} fill={`url(#${id}-wash)`} className="chart-wash" /> : null))}

          {main.flatMap((s) =>
            segments(s).map((seg, i) => <path key={`${s.id}-${i}`} d={path(seg)} className="chart-line" style={{ stroke: seriesColour(s.tone ?? 1), strokeWidth: lineWidth.focus }} />),
          )}

          {/* direct labels */}
          {ends.map(({ id: endId, label: name, tone, y }) => (
            <text key={endId} x={plotR + 6} y={y + 4} className="chart-text" style={{ fill: seriesColour(tone) }}>{name}</text>
          ))}

          {/* both ends labelled */}
          <text x={plotL} y={height - 4} textAnchor="start" className="chart-text">{xLabel(x0)}</text>
          <text x={plotR} y={height - 4} textAnchor="end" className="chart-text">{xLabel(x1)}</text>

          {active !== null ? (
            <g className="chart-cursor">
              <line x1={X(shownX)} x2={X(shownX)} y1={plotT} y2={plotB} />
              {main.map((s) => {
                const p = s.points.find((q) => q.x === shownX);
                return p?.y != null ? <circle key={s.id} cx={X(p.x)} cy={Y(p.y)} r={3} style={{ fill: seriesColour(s.tone ?? 1) }} /> : null;
              })}
            </g>
          ) : null}
        </svg>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Bars
// ---------------------------------------------------------------------------

export type BarItem = { id: string; label: string; value: number };

export type BarsProps = {
  items: readonly BarItem[];
  format(n: number): string;
  /** Bars may be negative: they grow from one centre baseline (D-177). Default: all positive, from the start edge. */
  signed?: boolean;
  /** Series colour, 1 to 5. */
  tone?: 1 | 2 | 3 | 4 | 5;
  label: string;
  className?: string;
};

export function Bars({ items, format, signed, tone = 1, label, className }: BarsProps) {
  const max = Math.max(...items.map((i) => Math.abs(i.value)), 1);
  return (
    <ul className={cx("bars", className)} aria-label={label} data-chart="bars" data-signed={signed ? "" : undefined}>
      {items.map((it) => {
        const f = Math.abs(it.value) / max;
        const neg = it.value < 0;
        return (
          <li key={it.id} className="bars-row" data-row={it.id}>
            <span className="bars-label t-body" data-budget="label">{it.label}</span>
            <span className="bars-track" aria-hidden="true">
              <span className="bars-baseline" />
              <span className="bars-fill" data-neg={neg ? "" : undefined} style={{ transform: `scaleX(${f})`, background: seriesColour(tone) }} />
            </span>
            <span className="bars-value t-body t-num">{format(it.value)}</span>
          </li>
        );
      })}
    </ul>
  );
}

// ---------------------------------------------------------------------------
// Ring
// ---------------------------------------------------------------------------

export type RingShare = { id: string; label: string; value: number };

export function Ring({ shares, total, format, label, size = 140, className }: { shares: readonly RingShare[]; total: string; format(n: number): string; label: string; size?: number; className?: string }) {
  if (isDev && shares.length > 5) throw new Error(`Ring "${label}": ${shares.length} shares; a ring takes at most 5 (D-152)`);
  const sum = shares.reduce((s, x) => s + x.value, 0) || 1;
  const r = size / 2 - 10;
  const c = 2 * Math.PI * r;
  const gap = 2;
  let offset = 0;
  // chart-ring, not ring: Tailwind owns .ring (a box-shadow outline), which drew a box around the chart.
  return (
    <div className={cx("chart-ring", className)} data-chart="ring">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label}>
        {shares.map((s, i) => {
          const len = (s.value / sum) * c;
          const el = (
            <circle
              key={s.id}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              strokeWidth={14}
              strokeDasharray={`${Math.max(0, len - gap)} ${c - Math.max(0, len - gap)}`}
              strokeDashoffset={-offset}
              style={{ stroke: seriesColour(i + 1) }}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
          );
          offset += len;
          return el;
        })}
        <text x="50%" y="50%" textAnchor="middle" dominantBaseline="central" className="chart-total">{total}</text>
      </svg>
      <ul className="ring-legend">
        {shares.map((s, i) => (
          <li key={s.id}>
            <span className="chart-swatch" style={{ background: seriesColour(i + 1) }} aria-hidden="true" />
            <span className="t-body">{s.label}</span>
            <span className="t-body t-num ring-value">{format(s.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Heatmap
// ---------------------------------------------------------------------------

export type HeatmapProps = {
  label: string;
  rows: readonly { id: string; label: string }[];
  cols: readonly { id: string; label: string }[];
  /** values[row][col]; null is a gap and is hatched. */
  values: readonly (readonly (number | null)[])[];
  format(n: number): string;
  /** At or above this a cell is a breach and carries a glyph. */
  breach?: number;
  rowHeight?: number;
  className?: string;
};

export function Heatmap({ label, rows, cols, values, format, breach, rowHeight = 22, className }: HeatmapProps) {
  const t = copy[useLocale()];
  const id = uid(useId());
  const [ref, w] = useWidth<HTMLDivElement>();
  const [cursor, setCursor] = useState<[number, number] | null>(null);
  const labelW = 64;
  const cell = 12;
  const maxCols = Math.max(2, Math.floor((w - labelW - 8) / cell));
  const group = Math.ceil(cols.length / maxCols);
  const colGroups = useMemo(() => {
    const out: Array<{ label: string; idx: number[] }> = [];
    for (let i = 0; i < cols.length; i += group) out.push({ label: cols[i].label, idx: Array.from({ length: Math.min(group, cols.length - i) }, (_, k) => i + k) });
    return out;
  }, [cols, group]);
  const grid = useMemo(
    () => values.map((row) => colGroups.map((g) => {
      const vs = g.idx.map((i) => row[i]).filter((v): v is number => v !== null);
      return vs.length ? Math.max(...vs) : null;
    })),
    [values, colGroups],
  );
  const flat = grid.flat().filter((v): v is number => v !== null);
  const lo = Math.min(...flat, 0);
  const hi = flat.length ? Math.max(...flat) : 1;
  const bucket = (v: number) => 1 + Math.min(4, Math.floor(((v - lo) / Math.max(1e-9, hi - lo)) * 5));
  const cw = colGroups.length ? (w - labelW - 8) / colGroups.length : cell;
  const height = rows.length * rowHeight + 20;

  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    const [r, c] = cursor ?? [0, colGroups.length - 1];
    const next: [number, number] | null =
      e.key === "ArrowLeft" ? [r, Math.max(0, c - 1)] : e.key === "ArrowRight" ? [r, Math.min(colGroups.length - 1, c + 1)] : e.key === "ArrowUp" ? [Math.max(0, r - 1), c] : e.key === "ArrowDown" ? [Math.min(rows.length - 1, r + 1), c] : null;
    if (!next) return;
    e.preventDefault();
    setCursor(next);
  };
  const shown = cursor ?? [0, 0];
  const sv = grid[shown[0]]?.[shown[1]];
  const readout = cursor ? `${rows[cursor[0]].label}, ${colGroups[cursor[1]].label}: ${sv == null ? t.noReading : format(sv)}${sv != null && breach != null && sv >= breach ? `, ${t.breach}` : ""}` : "\u00A0";

  return (
    <div ref={ref} className={cx("chart", className)} style={strip(height)} data-chart="heatmap">
      <p className="chart-readout t-meta t-num" data-on={cursor ? "" : undefined} aria-live="polite">{readout}</p>
      {w > 0 ? (
        <svg className="chart-plot" width={w} height={height} viewBox={`0 0 ${w} ${height}`} role="img" aria-label={label} tabIndex={0} onKeyDown={onKey} onBlur={() => setCursor(null)} onFocus={() => !cursor && setCursor([0, colGroups.length - 1])}>
          <defs><Hatch id={`${id}-hatch`} /></defs>
          {rows.map((row, r) => (
            <g key={row.id}>
              <text x={0} y={r * rowHeight + rowHeight / 2 + 4} className="chart-text">{row.label}</text>
              {colGroups.map((g, c) => {
                const v = grid[r][c];
                const x = labelW + c * cw;
                const y = r * rowHeight;
                const isBreach = v !== null && breach != null && v >= breach;
                return (
                  <g key={g.label + c} onPointerEnter={() => setCursor([r, c])} onPointerLeave={() => setCursor(null)} data-cell={`${row.id}:${c}`}>
                    <rect x={x} y={y + 1} width={Math.max(1, cw - 2)} height={rowHeight - 2} rx={2} fill={v === null ? `url(#${id}-hatch)` : `var(--chart-ramp-${bucket(v)})`} data-breach={isBreach ? "" : undefined} />
                    {isBreach ? (
                      <path className="chart-glyph" d={`M${x + cw / 2 - 1} ${y + 5} v6 M${x + cw / 2 - 1} ${y + 14.5} v0.5`} />
                    ) : null}
                    {cursor && cursor[0] === r && cursor[1] === c ? <rect x={x} y={y} width={Math.max(1, cw)} height={rowHeight} rx={3} className="chart-cursor-box" /> : null}
                  </g>
                );
              })}
            </g>
          ))}
          <text x={labelW} y={height - 4} textAnchor="start" className="chart-text">{cols[0]?.label}</text>
          <text x={w - 8} y={height - 4} textAnchor="end" className="chart-text">{cols[cols.length - 1]?.label}</text>
        </svg>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Meter
// ---------------------------------------------------------------------------

/**
 * Which way is good for the figure a meter shows, declared like a metric's direction (data-display.md section 6):
 * "down" (default, a ceiling): higher is worse, so it warns at `warnAt` and turns danger at the limit. Usage, load, spend against a budget.
 * "up" (a floor): higher is better, so a full meter is the goal met and it never turns danger; it warns only when you give a
 * `warnAt` and the value is at or below it. Progress, a share reached, uptime.
 * "none": neutral. A share or a count with no good or bad end (a split, a mix); the fill stays in plain ink and the meter has no warn tick.
 */
export type MeterGood = "down" | "up" | "none";

export type MeterProps = {
  value: number;
  /** "down": the critical line, a full meter. "up": the goal, a full meter. */
  limit: number;
  /** "down": default 80 percent of the limit (D-178). "up": the line at or below which it warns; no default, so a plain progress never warns. */
  warnAt?: number;
  /** Which way is good. Default "down", the behaviour every meter had before the direction existed. */
  good?: MeterGood;
  /** A budget meter (D-220): the share of the limit expected by today, 0 to 1, drawn as a tick. With it the meter warns
   * only when the value is ahead of pace and past warnAt; the warn tick stays, shorter and muted. */
  pace?: number;
  label: string;
  className?: string;
};

export function Meter({ value, limit, warnAt, good = "down", pace, label, className }: MeterProps) {
  const f = Math.min(1, Math.max(0, value / limit));
  const ahead = pace === undefined || f > pace;
  // The line the meter warns at, when it has one: a ceiling always does (80 percent of the limit unless told), a floor only when asked.
  const line = good === "down" ? (warnAt ?? limit * 0.8) : good === "up" ? warnAt : undefined;
  const state = good === "down" ? (value >= limit ? "danger" : line !== undefined && value >= line && ahead ? "warn" : "ok") : good === "up" ? (line !== undefined && value <= line ? "warn" : "ok") : "ok";
  const at = (v: number) => `${Math.min(1, Math.max(0, v)) * 100}%`;
  return (
    <span className={cx("meter", className)} role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={limit} aria-valuenow={value} data-state={state} data-good={good} data-pace={pace === undefined ? undefined : ""} data-chart="meter">
      <span className="meter-fill" style={{ transform: `scaleX(${f})` }} />
      {line === undefined ? null : <span className="meter-tick" style={{ insetInlineStart: at(line / limit) }} data-tick="warn" aria-hidden="true" />}
      {pace === undefined ? null : <span className="meter-tick" style={{ insetInlineStart: at(pace) }} data-tick="pace" aria-hidden="true" />}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Spark
// ---------------------------------------------------------------------------

export type SparkProps = {
  /** The recent values, oldest first. Under 3 a line says nothing (D-152): the box stays and draws nothing. */
  values: readonly number[];
  /** Names the line for assistive tech, with what it shows: "Afgerond per dag, de laatste 14 dagen". Without it the line is hidden from them (a figure beside it already says the number). */
  label?: string;
  /** Series colour, 1 to 5. */
  tone?: 1 | 2 | 3 | 4 | 5;
  height?: number;
  className?: string;
};

/**
 * A small line of recent values for a figure tile (D-260): one stroke, the wash under it, a dot on the latest point. No axis,
 * no labels, no hover: it shows the shape, the tile's figure says the number. It scales to the width of its box and has a
 * fixed height, so a tile never shifts when it draws (D-099).
 */
export function Spark({ values, label, tone = 1, height = 28, className }: SparkProps) {
  const id = uid(useId());
  const [ref, w] = useWidth<HTMLSpanElement>();
  const pts = values.filter((v) => Number.isFinite(v));
  const pad = 4;
  const lo = Math.min(...pts);
  const hi = Math.max(...pts);
  const X = (i: number) => pad + (i / Math.max(1, pts.length - 1)) * Math.max(1, w - 2 * pad);
  const Y = (v: number) => (hi === lo ? height / 2 : height - pad - ((v - lo) / (hi - lo)) * (height - 2 * pad));
  const d = monotonePath(pts.map((v, i) => ({ x: X(i), y: Y(v) }))); // D-266: a monotone cubic, never an overshoot
  const last = pts.length - 1;
  return (
    <span ref={ref} className={cx("spark", className)} style={{ blockSize: height }} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} data-chart="spark">
      {w > 0 && pts.length >= 3 ? (
        <svg width={w} height={height} viewBox={`0 0 ${w} ${height}`} aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-wash`} x1="0" y1="0" x2="0" y2="1" style={{ color: seriesColour(tone) }}>
              <stop offset="0" className="chart-wash-top" />
              <stop offset="1" className="chart-wash-bottom" />
            </linearGradient>
          </defs>
          <path d={`${d} L${X(last).toFixed(1)} ${height} L${X(0).toFixed(1)} ${height} Z`} fill={`url(#${id}-wash)`} />
          <path d={d} className="chart-line" style={{ stroke: seriesColour(tone), strokeWidth: 1.5 }} />
          <circle cx={X(last)} cy={Y(pts[last])} r={2.5} style={{ fill: seriesColour(tone) }} />
        </svg>
      ) : null}
    </span>
  );
}

// ---------------------------------------------------------------------------
// SplitMeter
// ---------------------------------------------------------------------------

export type SplitSegment = { id: string; label: string; value: number; tone?: 1 | 2 | 3 | 4 | 5 };

/**
 * One thin bar split in shares, with each share's count above its start ("4 | 1", D-260): a figure that is made of a few
 * parts (open deals by stage, projects by status). At most 4 segments, none empty. The bar is as thin as a Meter and has the
 * same 8px; the counts are the labels, so nothing is written inside a segment, and the accessible name states every share.
 */
export function SplitMeter({ segments, label, className }: { segments: readonly SplitSegment[]; label: string; className?: string }) {
  const shown = segments.filter((s) => s.value > 0);
  if (isDev && shown.length > 4) throw new Error(`SplitMeter "${label}": ${shown.length} segments; at most 4`);
  const name = [label, ...shown.map((s) => `${s.label} ${s.value}`)].join(". ");
  return (
    <span className={cx("split-meter", className)} role="img" aria-label={name} data-chart="split-meter" style={{ gridTemplateColumns: shown.map((s) => `minmax(1.5ch, ${s.value}fr)`).join(" ") }}>
      {shown.map((s, i) => (
        <span key={s.id} className="split-part">
          <span className="split-count t-meta t-num">{s.value}</span>
          <span className="split-bar" style={{ background: seriesColour(s.tone ?? i + 1) }} />
        </span>
      ))}
    </span>
  );
}
