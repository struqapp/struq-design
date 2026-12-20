// struq-ui kit: components/RankList.tsx
// Implements D-260 (a ranked list with thin meters, the reference CRM's "Grootste bewegingen": the biggest first, each row a label with its
// entity glyph D-259, the figure at the far end, and one thin meter under it whose fill is the row's share of the largest), D-248
// (quiet at rest: no gridlines, no axis, the meter is the only chart) and D-178 (the figure carries an arrow, so the meter's tone
// is never the only signal). The meter itself is neutral ink in every row: a healthy page is quiet (D-014, D-154), so the tone lives
// in the figure and its arrow only, the same good or bad logic the KPI band's deltas use, and danger as a fill belongs to a metric that
// crosses its threshold (a Meter with a limit), never to a comparison. Bars is for a few values read against each other from a zero baseline; RankList is for a ranking
// whose rows are doorways or carry their own figure and glyph. A row with `onOpen` is a button.

import { iconSize } from "../generated/tokens";
import type { GlyphName } from "../meanings";
import { Icon } from "./Icon";
import { cx } from "./util";

export type RankItem = {
  id: string;
  label: string;
  /** The row's entity glyph from the registry (D-259), bare before the label. */
  icon?: GlyphName;
  /** What the meter measures. The longest fill is the largest absolute value; the rest are its share. */
  value: number;
  /** The figure at the far end, already formatted: "+50%", "8 open". */
  text: string;
  /** An arrow before the figure. Leave it out for a plain amount. */
  direction?: "up" | "down" | "flat";
  /** Whether this is good for the metric: tones the figure and its arrow, as the KPI band's delta does. The meter stays neutral ink. null or left out: neutral ink. */
  good?: boolean | null;
  /** Makes the row a doorway to the thing it names. */
  onOpen?(): void;
};

/** One row. Exported so a FitList can wrap it when the list has to fit a box and end in a counted row (D-212). */
export function RankRow({ item, max }: { item: RankItem; max: number }) {
  const share = max > 0 ? Math.min(1, Math.abs(item.value) / max) : 0;
  const tone = item.good == null ? undefined : item.good ? "yes" : "no";
  const body = (
    <>
      <span className="rank-line">
        {item.icon ? <span className="rank-glyph" style={{ inlineSize: iconSize.sm, blockSize: iconSize.sm }} aria-hidden="true"><Icon glyph={item.icon} size="sm" /></span> : null}
        <span className="rank-label t-body" data-budget="label">{item.label}</span>
        <span className="rank-text t-meta t-num" data-good={tone}>
          {item.direction ? <Icon glyph={item.direction === "up" ? "arrow-up" : item.direction === "down" ? "arrow-down" : "chevron-right"} size="sm" /> : null}
          <span>{item.text}</span>
        </span>
      </span>
      <span className="rank-track" aria-hidden="true">
        <span className="rank-fill" style={{ transform: `scaleX(${share})` }} />
      </span>
    </>
  );
  return item.onOpen ? (
    <button type="button" className="ctl rank-row" data-row={item.id} onClick={item.onOpen}>{body}</button>
  ) : (
    <div className="rank-row" data-row={item.id}>{body}</div>
  );
}

export function RankList({ items, label, className }: { items: readonly RankItem[]; label: string; className?: string }) {
  const max = Math.max(...items.map((i) => Math.abs(i.value)), 0);
  return (
    <ul className={cx("rank-list", className)} aria-label={label} data-chart="rank">
      {items.map((it) => (
        <li key={it.id}>
          <RankRow item={it} max={max} />
        </li>
      ))}
    </ul>
  );
}
