// struq-ui kit: components/FitList.tsx
// Implements D-097 and D-212 (a glance panel fits its rows and ends in a counted "Nog N klussen" row; row counts are measured with
// ResizeObserver, never assumed, with a hidden probe row that always exists so the row height survives a shrink to zero; when data is longer than what renders, the hidden count is shown in data-more),
// D-191 (primary lists virtualise above 200 rows: use a scroll region, not a FitList) and D-092 (the box is reserved
// first). Rows are one uniform height. See references/layout-stability.md section 9.

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { copy } from "./copy";
import { cx, useLocale } from "./util";

export type FitListProps<T> = {
  items: readonly T[];
  row: (item: T, index: number) => ReactNode;
  /** What the hidden rows are, required (D-212): the row reads "Nog 12 klussen", never a bare "12 meer". */
  noun: { one: string; other: string };
  /** Opens the full list. */
  onOpen?: () => void;
  className?: string;
};

export function FitList<T>({ items, row, noun, onOpen, className }: FitListProps<T>) {
  const locale = useLocale();
  const box = useRef<HTMLDivElement>(null);
  const probe = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(items.length);

  useLayoutEffect(() => {
    const b = box.current;
    const p = probe.current;
    if (!b || !p) return;
    const measure = (sync: boolean) => {
      const rowH = p.getBoundingClientRect().height || 1;
      const capacity = Math.floor(b.clientHeight / rowH);
      const next = items.length <= capacity ? items.length : Math.max(0, capacity - 1);
      if (sync) flushSync(() => setFit(next));
      else setFit(next);
    };
    measure(false);
    const ro = new ResizeObserver(() => measure(true));
    ro.observe(b);
    ro.observe(p);
    return () => ro.disconnect();
  }, [items.length]);

  const shown = Math.min(fit, items.length);
  const hidden = items.length - shown;
  const label = copy[locale].more(hidden, hidden === 1 ? noun.one : noun.other);

  return (
    <div ref={box} className={cx("fit-list", className)} role="list" data-total={items.length} data-more={hidden > 0 ? hidden : undefined}>
      {items.length > 0 && (
        <div className="fit-row fit-probe" aria-hidden="true" inert ref={probe}>
          {row(items[0], 0)}
        </div>
      )}
      {items.slice(0, shown).map((item, i) => (
        <div role="listitem" key={i} className="fit-row">
          {row(item, i)}
        </div>
      ))}
      {hidden > 0 && (
        <button type="button" className="fit-more ctl" data-more={hidden} onClick={onOpen}>
          {label}
        </button>
      )}
    </div>
  );
}
