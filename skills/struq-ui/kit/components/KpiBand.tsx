// struq-ui kit: components/KpiBand.tsx
// Implements D-151, D-152, D-221 and D-231 (a plain key row of at most 4 cells: no frame, no dividers, a section gap
// apart; each cell has a label of at most 2 words with the metric's entity glyph, one tabular figure and ONE line under
// it: the delta as an arrow plus text against a named basis, or the caption when the cell has no delta, never both), D-178 (a metric past its warn line shows its status glyph, never colour alone), D-015
// (an unknown value is "Geen meting" with a broken ring, never a zero), D-180 (a changed figure is marked once) and
// D-151 (a doorway chevron only when there is evidence behind the number, so only when `onOpen` is given), D-091 (while
// `pending` every cell shows its twin in the same box, so the loaded band replaces it with no shift) and D-178 (a
// threshold word is its own meaning, "Boven grens" and "Boven limiet", never the timing words "late" and "failed").
// It is the `keyRow` of a Panel and emits data-key-row and data-figure for the proof spec (D-011).
// D-260 adds a second layout, layout="tiles": a band of figure tiles, 4 wide or 4 x 2 (up to 8), in one surface with hairlines
// between the tiles. A tile is the label with its glyph, the figure with its delta beside it, one visual slot (a meter against a
// limit, a split meter with its counts above, or a spark of recent values) and one caption line. Quiet at rest (D-248): the basis
// is said once, the visual is the only chart, and nothing else is written. Tiles emit data-key-tiles, not data-key-row, because
// the limit of 4 figures in D-011 is a limit of the plain key row.

import type { CSSProperties } from "react";
import { iconSize } from "../generated/tokens";
import { isDev } from "../env";
import type { GlyphName } from "../meanings";
import { changedAttr, useChangedMark } from "./changed";
import { Meter, Spark, SplitMeter, type MeterGood, type SplitSegment } from "./Charts";
import { Figure } from "./Figure";
import { Icon } from "./Icon";
import { ReadState, Skeleton, lineOf } from "./Skeleton";
import { Mark } from "./StatusGlyph";
import { cx, wordCount } from "./util";

export type KpiDelta = {
  /** The text with its sign: "+3,0%", "+ € 14.200". */
  text: string;
  direction: "up" | "down" | "flat";
  /** Whether this direction is good for this metric. null: neutral (no tone). */
  good: boolean | null;
  /** The named basis: "vs vorig uur". Leave it out when the band names one shared basis (D-248). */
  basis?: string;
};

/** A meter against a limit, or a split in shares with the counts above (tiles only). */
export type KpiMeter = { value: number; limit: number; warnAt?: number; /** Which way is good: "down" (default, higher is worse), "up" (progress, a share reached) or "none". See MeterGood. */ good?: MeterGood } | { split: readonly SplitSegment[] };

export type KpiCell = {
  id: string;
  /** At most 2 words. */
  label: string;
  /**
   * The metric's entity glyph from the registry (D-221, D-259): the same one the nav and the palette use for it. It sits bare
   * before the label in the label's own ink, at the size of the meta text. Every cell carries one; a cell without it keeps
   * the empty slot (nothing shifts) and warns in development.
   */
  icon?: GlyphName;
  value: number | null;
  format(n: number): string;
  reserve?: string;
  round?: boolean;
  delta?: KpiDelta;
  /** The one line under the figure when the cell has no delta. A cell with a delta shows the delta and no caption. In a tile (layout="tiles") the caption is its own line under the visual and sits with the delta. */
  caption?: string;
  /** Tiles only (D-260): a meter under the figure, a single value against a limit ("27 van 30") or a split in shares with the counts above ("4 | 1"). One visual per tile: `meter` or `spark`. */
  meter?: KpiMeter;
  /** Tiles only (D-260): a small line of the recent values, oldest first. `sparkLabel` names it for assistive tech; without it the line is hidden from them (the figure says the number). */
  spark?: readonly number[];
  sparkLabel?: string;
  /**
   * The metric is past its warn line ("warn") or its critical line ("danger"): the status glyph shows beside the label,
   * with the threshold meaning "over-warn" ("Boven grens") or "over-limit" ("Boven limiet") from the registry. Those
   * words are about a number, so they never read as the timing words "Te laat" or "Mislukt".
   */
  status?: "warn" | "danger";
  /** Evidence behind the number: makes the cell a doorway with a chevron. */
  onOpen?(): void;
};

const STATUS_MEANING = { warn: "over-warn", danger: "over-limit" } as const;

/** One cell of a twin: the label line, the figure line and the delta line, the heights of the text they stand for (D-091). */
function CellTwin({ tile }: { tile?: boolean }) {
  if (tile) {
    return (
      <>
        <Skeleton inline="55%" block={lineOf("meta")} />
        <Skeleton inline="50%" block={lineOf("figure")} />
        <Skeleton inline="100%" block="var(--tile-visual-h)" radius="sm" />
        <Skeleton inline="65%" block={lineOf("meta")} />
      </>
    );
  }
  return (
    <>
      <Skeleton inline="55%" block={lineOf("meta")} />
      <Skeleton inline="70%" block={lineOf("figure")} />
      <Skeleton inline="45%" block={lineOf("meta")} />
    </>
  );
}

/**
 * The skeleton twin of a KpiBand: the same grid and gaps, a label bar, a figure bar and a delta bar per cell. KpiBand shows
 * it itself when given `pending`; use this one only where the band is not mounted yet, for instance as a Panel `skeleton`.
 */
export function KpiTwin({ cells = 4, layout = "row" }: { cells?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8; layout?: "row" | "tiles" }) {
  if (layout === "tiles") {
    return (
      <div className="key-tiles s-1" aria-hidden="true">
        <div className="key-tiles-grid" style={{ "--tile-cols": Math.min(4, Math.max(1, cells)) } as CSSProperties}>
          {Array.from({ length: cells }, (_, i) => (
            <div className="key-tile" key={i}>
              <CellTwin tile />
            </div>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="key-row" aria-hidden="true">
      {Array.from({ length: cells }, (_, i) => (
        <div className="key-cell" key={i}>
          <CellTwin />
        </div>
      ))}
    </div>
  );
}

const warned = new Set<string>();

function Visual({ cell }: { cell: KpiCell }) {
  if (cell.value === null) return null;
  if (cell.spark) return <Spark values={cell.spark} label={cell.sparkLabel} />;
  const m = cell.meter;
  if (!m) return null;
  return "split" in m ? <SplitMeter segments={m.split} label={cell.label} /> : <Meter value={m.value} limit={m.limit} warnAt={m.warnAt} good={m.good} label={cell.label} />;
}

function Cell({ cell, basis, pending, tile }: { cell: KpiCell; basis?: string; pending?: boolean; tile?: boolean }) {
  if (isDev && !cell.icon && !warned.has(cell.id)) {
    warned.add(cell.id);
    console.warn(`KpiBand cell "${cell.id}": no icon. Every KPI label carries its entity glyph from the registry (D-259); register one if the metric has none.`);
  }
  const changed = useChangedMark(cell.value);
  const unknown = cell.value === null;
  const delta = unknown ? (
    <Mark meaning="unknown" showWord={false} size="sm" />
  ) : cell.delta ? (
    <>
      <Icon glyph={cell.delta.direction === "up" ? "arrow-up" : cell.delta.direction === "down" ? "arrow-down" : "chevron-right"} size="sm" />
      <span className="t-num kpi-delta-text">{cell.delta.text}</span>
      {cell.delta.basis ? <span className="kpi-basis">{cell.delta.basis}</span> : <span className="sr-only">{basis}</span>}
    </>
  ) : null;
  const tileContent = (
    <>
      <span className="kpi-label">
        <span className="kpi-glyph" style={{ inlineSize: iconSize.sm, blockSize: iconSize.sm }} aria-hidden="true">{cell.icon ? <Icon glyph={cell.icon} size="sm" /> : null}</span>
        <span className="t-meta key-label" data-budget="label">{cell.label}</span>
        {cell.status ? <Mark meaning={STATUS_MEANING[cell.status]} showWord={false} size="sm" /> : null}
        {cell.onOpen ? <Icon glyph="chevron-right" size="sm" className="kpi-chevron" /> : null}
      </span>
      <span className="tile-figure">
        <span className="t-figure"><Figure value={cell.value} format={cell.format} reserve={cell.reserve} round={cell.round} label={cell.label} /></span>
        <span className="kpi-delta t-meta" data-good={cell.delta?.good == null ? undefined : cell.delta.good ? "yes" : "no"} data-unknown={unknown ? "" : undefined}>{delta}</span>
      </span>
      <span className="tile-visual"><Visual cell={cell} /></span>
      <span className="t-meta key-caption tile-caption">{cell.caption}</span>
    </>
  );
  const content = tile ? tileContent : (
    <>
      <span className="kpi-label">
        <span className="kpi-glyph" style={{ inlineSize: iconSize.sm, blockSize: iconSize.sm }} aria-hidden="true">{cell.icon ? <Icon glyph={cell.icon} size="sm" /> : null}</span>
        <span className="t-meta key-label" data-budget="label">{cell.label}</span>
        {cell.status ? <Mark meaning={STATUS_MEANING[cell.status]} showWord={false} size="sm" /> : null}
        {cell.onOpen ? <Icon glyph="chevron-right" size="sm" /> : null}
      </span>
      <span className="t-figure"><Figure value={cell.value} format={cell.format} reserve={cell.reserve} round={cell.round} label={cell.label} /></span>
      <span className="kpi-delta t-meta" data-good={cell.delta?.good == null ? undefined : cell.delta.good ? "yes" : "no"} data-unknown={unknown ? "" : undefined}>
        {delta ?? <span className="key-caption">{cell.caption}</span>}
      </span>
    </>
  );
  // With `pending` the cell is a read-state: its content stays mounted and inert, its twin fades in after the delay.
  const body = pending === undefined ? content : (
    <ReadState pending={pending} skeleton={<CellTwin tile={tile} />} className="key-state">{content}</ReadState>
  );
  const cls = tile ? cx("key-tile", "changed", cell.onOpen && "ctl") : cx("key-cell", "changed", cell.onOpen && "ctl key-door");
  return cell.onOpen ? (
    <button type="button" className={cls} {...changedAttr(changed)} data-kpi={cell.id} aria-disabled={pending || undefined} tabIndex={pending ? -1 : undefined} onClick={pending ? undefined : cell.onOpen}>{body}</button>
  ) : (
    <div className={cls} {...changedAttr(changed)} data-kpi={cell.id}>{body}</div>
  );
}

/**
 * `basis`: the comparison every delta in the band shares. Say it once, beside the section title (Panel `meta`), and give
 * it here so screen readers still hear it per cell; the cells then show only the arrow and the change (D-248).
 *
 * `pending`: true while the first load runs. Every cell shows its twin in its own box (hidden 200ms, shown at least 300ms,
 * crossfaded, D-091) and the cells stay mounted underneath with their values unknown, so nothing shifts when data
 * arrives. Pass the cells as usual with `value: null`. Leave it out when the caller handles loading itself. While pending
 * a doorway cell does not open: there is nothing behind the number yet.
 */
export function KpiBand({ cells, label, basis, pending, layout = "row" }: { cells: readonly KpiCell[]; label: string; basis?: string; pending?: boolean; layout?: "row" | "tiles" }) {
  const tiles = layout === "tiles";
  if (isDev) {
    const max = tiles ? 8 : 4;
    if (cells.length > max) throw new Error(`KpiBand "${label}": ${cells.length} cells exceeds ${max} (D-011, D-260)`);
    cells.forEach((c) => {
      if (wordCount(c.label) > 2) throw new Error(`KpiBand cell label "${c.label}" exceeds 2 words (D-140)`);
      if (c.delta && !c.delta.basis && !basis) throw new Error(`KpiBand cell "${c.id}": a delta needs a named basis, on the cell or the band (D-152, D-248)`);
      if (!tiles && (c.meter || c.spark)) throw new Error(`KpiBand cell "${c.id}": a meter or a spark needs layout="tiles" (D-260)`);
      if (c.meter && c.spark) throw new Error(`KpiBand cell "${c.id}": one visual per tile, a meter or a spark (D-260)`);
    });
  }
  if (tiles) {
    return (
      <div className="key-tiles s-1" data-key-tiles="" role="group" aria-label={label}>
        <div className="key-tiles-grid" style={{ "--tile-cols": Math.min(4, Math.max(1, cells.length)) } as CSSProperties}>
          {cells.map((c) => <Cell key={c.id} cell={c} basis={basis} pending={pending} tile />)}
        </div>
      </div>
    );
  }
  return (
    <div className="key-row" data-key-row="" role="group" aria-label={label}>
      {cells.map((c) => <Cell key={c.id} cell={c} basis={basis} pending={pending} />)}
    </div>
  );
}
