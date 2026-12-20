// struq-ui kit: components/desktop/NextList.tsx
// Implements D-260 (a short next-actions list above a list screen, "Wat nu", rows like the reference CRM's: the name in strong with one meta
// fact beside it, the due state at the right), D-259 (the title carries its registry glyph bare before it), D-097 and D-212 (it is
// a FitList: it shows the rows that fit its box and ends in a counted "Nog N taken" row, never a silent slice) and D-092 (the
// box is reserved by rows: its height is the number of rows it shows, so it does not change while data loads).

import type { ReactNode } from "react";
import type { GlyphName } from "../../meanings";
import { FitList } from "../FitList";
import { Icon } from "../Icon";

/** The next-actions list holds at most this many rows, counted row included: 4 items and a "Nog N" row, or 5 items. */
export const NEXT_ROWS = 5;

export type NextListProps<T> = {
  /** One or two words: "Wat nu". */
  title: string;
  /** The title's registry glyph (D-259). */
  glyph: GlyphName;
  items: readonly T[];
  /** One row. Use NextRow so every list reads the same. */
  row(item: T, index: number): ReactNode;
  /** What the hidden rows are: { one: "taak", other: "taken" } (D-212). */
  noun: { one: string; other: string };
  /** The counted "Nog N taken" row opens the rest. */
  onOpen?(): void;
};

export function NextList<T>({ title, glyph, items, row, noun, onOpen }: NextListProps<T>) {
  const rows = Math.min(items.length, NEXT_ROWS);
  return (
    <section className="nx" aria-label={title}>
      <h3 className="t-heading nx-title">
        <span className="panel-glyph" aria-hidden="true"><Icon glyph={glyph} size="md" /></span>
        <span>{title}</span>
        <span className="t-meta t-num nx-count">{items.length}</span>
      </h3>
      {/* The box has a hairline above its rows, so it is one hairline taller than they are, or the last row would not fit. */}
      <div className="nx-box" style={{ blockSize: `calc(var(--row-h) * ${rows} + var(--hairline))` }}>
        <FitList items={items} row={row} noun={noun} onOpen={onOpen} />
      </div>
    </section>
  );
}

export type NextRowProps = {
  /** The name, in strong. */
  title: string;
  /** One meta fact beside it: the project, the step. */
  meta?: ReactNode;
  /** The due state at the row's end: a mark and its words. */
  trailing?: ReactNode;
  onClick?(): void;
};

/** A row of a NextList: name in strong, one meta fact inline beside it, the due state at the end. */
export function NextRow({ title, meta, trailing, onClick }: NextRowProps) {
  return (
    <button type="button" className="ctl nx-row" onClick={onClick}>
      <span className="nx-main">
        <span className="t-strong nx-name">{title}</span>
        {meta ? <span className="t-meta nx-meta">{meta}</span> : null}
      </span>
      {trailing ? <span className="nx-trail">{trailing}</span> : null}
    </button>
  );
}
