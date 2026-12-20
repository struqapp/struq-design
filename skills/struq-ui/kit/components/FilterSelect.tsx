// struq-ui kit: components/FilterSelect.tsx
// Implements D-129 and D-201: one collapsed control (axis, choice and count in a single trigger), never a row of
// chips. It opens a popover from lg and a sheet on a coarse pointer below md (Popup), never both mounted. A search
// field appears from 12 options. "Filters wissen" is shown only when something is set. The result count is announced
// through role="status". The trigger reserves the width of the widest choice, so choosing never moves a neighbour
// (D-092). Inside the header it folds to its icon with the others (D-101). See references/states-and-components.md section 13.

import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import type { GlyphName } from "../meanings";
import { Button } from "./Button";
import { copy } from "./copy";
import { Icon } from "./Icon";
import { Popup } from "./Popup";
import { useFold } from "./fold";
import { cx, useLocale, useSheetMode } from "./util";

export type FilterOption = { id: string; label: string; count?: number };

export type FilterSelectProps = {
  /** The axis, one or two words: "Periode". */
  axis: string;
  options: readonly FilterOption[];
  value: readonly string[];
  onChange(value: string[]): void;
  multiple?: boolean;
  /** What "not filtered" means. Reset is shown only when `value` differs from it. */
  defaultValue?: readonly string[];
  /** Announced through role="status" whenever it changes. */
  resultCount?: number;
  icon?: GlyphName;
  id?: string;
};

const SEARCH_FROM = 12;
const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x) => b.includes(x));

export function FilterSelect({ axis, options, value, onChange, multiple, defaultValue = [], resultCount, icon = "filter", id }: FilterSelectProps) {
  const locale = useLocale();
  const t = copy[locale];
  const fold = useFold();
  const sheet = useSheetMode();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const uid = useId();

  const selected = options.filter((o) => value.includes(o.id));
  const choice = selected.length === 0 ? t.all : selected[0].label;
  const extra = selected.length > 1 ? selected.length - 1 : 0;
  const dirty = !same(value, defaultValue);
  const label = `${axis}: ${choice}${extra ? ` +${extra}` : ""}`;

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options;
  }, [options, query]);

  const toggle = (optId: string) => {
    if (multiple) onChange(value.includes(optId) ? value.filter((v) => v !== optId) : [...value, optId]);
    else {
      onChange([optId]);
      setOpen(false);
    }
  };

  const move = (e: KeyboardEvent<HTMLElement>) => {
    const items = Array.from(list.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? []);
    const i = items.indexOf(document.activeElement as HTMLElement);
    const to = e.key === "ArrowDown" ? i + 1 : e.key === "ArrowUp" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    items[Math.min(items.length - 1, Math.max(0, to))]?.focus();
  };

  const trigger = (
    <button type="button" id={id} className="ctl filter-trigger" aria-label={label} data-filter={axis} data-set={dirty ? "" : undefined}>
      <Icon glyph={icon} size="md" />
      <span className="fs-axis t-meta">{axis}</span>
      <span className="fs-choice">
        {/* Every choice is a hidden copy in the same cell, so the trigger is as wide as its widest choice (D-092). */}
        {[t.all, ...options.map((o) => o.label)].map((l) => (
          <span key={l} className="fs-ghost" aria-hidden="true">{l}</span>
        ))}
        <span className="fs-live" data-budget="label">{choice}</span>
      </span>
      <span className="fs-count t-label" data-on={extra ? "" : undefined} aria-hidden="true">+{extra || 1}</span>
      <span className="fs-chev"><Icon glyph="chevron-down" size="sm" /></span>
    </button>
  );

  const reserved = (
    <div className="filter-reset">
      {dirty ? (
        <Button variant="quiet" glyph="close" onClick={() => { onChange([...defaultValue]); setQuery(""); }}>
          {t.filtersClear}
        </Button>
      ) : null}
    </div>
  );

  return (
    <>
      <Popup
        open={open}
        onOpenChange={(o) => { setOpen(o); if (!o) setQuery(""); }}
        trigger={trigger}
        tooltip={fold >= 1 ? label : undefined}
        title={axis}
        footer={
          // A popover closes on Esc or a click outside, so it needs no "Klaar" and shows a footer only when there is
          // something to reset. A sheet keeps "Klaar" as a quiet secondary: the one ink primary belongs to the screen (D-012).
          sheet || dirty ? (
            <>
              {reserved}
              {sheet && multiple ? <Button variant="secondary" glyph="check" onClick={() => setOpen(false)}>{t.done}</Button> : null}
            </>
          ) : undefined
        }
      >
        {options.length >= SEARCH_FROM ? (
          <input
            className="field filter-search"
            type="search"
            value={query}
            placeholder={t.search}
            aria-label={`${t.search} ${axis}`}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "ArrowDown" && (e.preventDefault(), list.current?.querySelector<HTMLElement>('[role="option"]')?.focus())}
          />
        ) : null}
        <div ref={list} role="listbox" aria-label={axis} aria-multiselectable={multiple || undefined} className="filter-list" onKeyDown={move}>
          {multiple && !query ? (
            // "Alle" is a real row, so the unfiltered state shows its check like any other choice.
            <button
              type="button"
              role="option"
              aria-selected={selected.length === 0}
              data-option=""
              className={cx("ctl", "opt")}
              onClick={() => onChange([])}
            >
              <span className="opt-check"><Icon glyph="check" size="sm" /></span>
              <span className="opt-label">{t.all}</span>
            </button>
          ) : null}
          {shown.map((o) => {
            const on = value.includes(o.id);
            return (
              <button
                key={o.id}
                type="button"
                role="option"
                aria-selected={on}
                data-option={o.id}
                className={cx("ctl", "opt")}
                onClick={() => toggle(o.id)}
              >
                <span className="opt-check"><Icon glyph="check" size="sm" /></span>
                <span className="opt-label">{o.label}</span>
                {o.count != null ? <span className="t-meta t-num">{o.count}</span> : null}
              </button>
            );
          })}
        </div>
      </Popup>
      {resultCount != null ? (
        <span role="status" id={`${uid}-status`} className="sr-only">
          {t.results(resultCount)}
        </span>
      ) : null}
    </>
  );
}

