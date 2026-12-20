// struq-ui kit: components/desktop/FilterMenu.tsx
// Implements D-260 (above a list the main filter is a segmented control; every other filter folds into one "Filters" menu, so the
// toolbar keeps its width for the search and the add action) on top of D-129 and D-201 (one collapsed control, a popover from lg and
// a sheet on a coarse pointer below md through Popup, never both; "Filters wissen" only when something is set; the result count
// is announced through role="status") and D-092 (the trigger reserves its count's width, so setting a filter moves nothing).
// Each group is a labelled list of options, a single choice or several, in the same rows FilterSelect draws.

import { useId, useState } from "react";
import { Button } from "../Button";
import { copy } from "../copy";
import { Icon } from "../Icon";
import { Popup } from "../Popup";
import { cx, useLocale } from "../util";
import type { FilterOption } from "../FilterSelect";
import { desktopCopy } from "./copy";

export type FilterGroup = {
  id: string;
  /** One or two words: "Eigenaar". */
  axis: string;
  options: readonly FilterOption[];
  value: readonly string[];
  onChange(value: string[]): void;
  /** Several choices at once. Default: one choice, and picking it again clears it. */
  multiple?: boolean;
};

export type FilterMenuProps = {
  groups: readonly FilterGroup[];
  /** Announced through role="status" whenever it changes. */
  resultCount?: number;
};

export function FilterMenu({ groups, resultCount }: FilterMenuProps) {
  const locale = useLocale();
  const t = copy[locale];
  const d = desktopCopy[locale];
  const [open, setOpen] = useState(false);
  const uid = useId();
  const set = groups.reduce((n, g) => n + g.value.length, 0);

  const pick = (g: FilterGroup, id: string) => {
    if (g.multiple) g.onChange(g.value.includes(id) ? g.value.filter((v) => v !== id) : [...g.value, id]);
    else g.onChange(g.value.includes(id) ? [] : [id]);
  };

  const trigger = (
    <button type="button" className="ctl filter-trigger fm-trigger" aria-label={set ? `${d.filtersMenu}, ${set}` : d.filtersMenu} data-set={set ? "" : undefined} data-filter="menu">
      <Icon glyph="filter" size="md" />
      <span>{d.filtersMenu}</span>
      <span className="fs-count t-label" data-on={set ? "" : undefined} aria-hidden="true">{set}</span>
    </button>
  );

  return (
    <>
      <Popup
        open={open}
        onOpenChange={setOpen}
        trigger={trigger}
        title={d.filtersMenu}
        align="end"
        footer={
          set ? (
            <div className="filter-reset">
              <Button variant="quiet" glyph="close" onClick={() => groups.forEach((g) => g.onChange([]))}>{t.filtersClear}</Button>
            </div>
          ) : undefined
        }
      >
        {groups.map((g) => (
          <div className="fm-group" key={g.id} role="group" aria-label={g.axis}>
            <span className="t-label fm-axis">{g.axis}</span>
            <div role="listbox" aria-label={g.axis} aria-multiselectable={g.multiple || undefined} className="filter-list">
              {g.options.map((o) => {
                const on = g.value.includes(o.id);
                return (
                  <button key={o.id} type="button" role="option" aria-selected={on} data-option={o.id} className={cx("ctl", "opt")} onClick={() => pick(g, o.id)}>
                    <span className="opt-check"><Icon glyph="check" size="sm" /></span>
                    <span className="opt-label">{o.label}</span>
                    {o.count != null ? <span className="t-meta t-num">{o.count}</span> : null}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </Popup>
      {resultCount != null ? (
        <span role="status" id={`${uid}-status`} className="sr-only">
          {t.results(resultCount)}
        </span>
      ) : null}
    </>
  );
}
