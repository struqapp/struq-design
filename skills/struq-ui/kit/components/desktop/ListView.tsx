// struq-ui kit: components/desktop/ListView.tsx
// Implements D-254 and D-255 (the working surface is a keyboard-first list: single click selects and opens in the
// inspector, Shift click takes a range, Ctrl/Cmd click toggles; arrows and j/k move, Enter opens, Space toggles, Shift
// plus arrows extend, mod+A selects all, Esc clears the selection and then goes up a layer; every row has a right-click
// menu and a menu button with the same actions, each showing its key), D-122 (selected is the selected ground, the
// primary label goes to ink at weight 500 with its width reserved, plus a check glyph in accent, never a side stripe;
// hover and selected may show at once in a plain list, they are different grounds), D-099 and D-092 (rows are one
// fixed height, --row-h; the check slot, the status slot and the menu button slot are reserved, the button shows by
// visibility, never display), D-236 (the list fits its box and scrolls inside it; more past an edge fades there, no
// scroll track), D-091 (the loading twin is the row twin, in the same grid), D-125 (empty and failure faces keep the
// box), D-191 (above 200 rows only the visible rows render, with aria-rowcount and aria-rowindex), D-054 (numbers are
// right-aligned and tabular, their header aligned the same way), D-090 (the header row stays put because it sits above
// the scroller), D-121 (focus is the focus ground and a 2px inset line) and D-063 (the menu button grows on touch).
// D-260 adds the row's quick actions (one or two icon buttons at the row's end, beside the row menu, shown on hover and focus
// from reserved room, so nothing shifts) and a heading on the row menus (the row's name, or the count when several are selected).
// Round 3 (three cold builds) adds: the status column sizes itself from the longest word it can show (no width by hand); the
// columns drop by the list's own measured width in priority order (a ladder of four levels, each measured before paint, so the
// quick slot and the menu button always sit inside the width and a narrow list drops a column instead of clipping it); and a
// row menu may be headed by a name of its own (`menuTitle`: an order menu reads "WP-10491" while the primary column is the customer).
// Semantics: a multiselectable grid with roving focus on the rows. See references/states-and-components.md section 13.

import { Fragment, useCallback, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { isDev } from "../../env";
import { useRegistry } from "../RegistryProvider";
import { useScrollFade } from "../scrollFade";
import { IconButton } from "../IconButton";
import { Menu, resolveItems, type MenuItem, type MenuItems } from "../Menu";
import { ReadState, Skeleton } from "../Skeleton";
import { EmptyState, ResultFace, type ResultAction, type ResultFaceProps, type ResultKind } from "../ResultFace";
import { Icon } from "../Icon";
import { Mark } from "../StatusGlyph";
import { cx, useLocale } from "../util";
import { ContextMenu } from "./ContextMenu";
import { desktopCopy } from "./copy";
import { clickSort, cycleSort, type ListSort, type SortValue } from "./sort";
import type { ListSelection } from "./useListSelection";

/** Above this many rows only the visible ones render (D-191). */
export const VIRTUALISE_ABOVE = 200;
/** Rows kept rendered past each edge of the visible window. */
const OVERSCAN = 8;

export type ListColumn<T> = {
  id: string;
  /** The header text. One or two words (D-140). */
  header: string;
  /**
   * A number is fr units, a string is any track: a token length ("var(--space-16)") or a minmax. Default 1fr. A column that
   * takes free space (fr) never collapses: it keeps a minimum width from tokens (--lv-fr-min, and --lv-primary-min for the
   * primary column), so a narrow list drops a lower priority column or scrolls before it crushes the name to nothing.
   */
  width?: number | string;
  /** Right-aligned tabular figures, header aligned the same way (D-054). */
  numeric?: boolean;
  /** The name cell: at weight 500 and ink when its row is selected, its width reserved so nothing shifts (D-122). */
  primary?: boolean;
  /**
   * 1 always shows. 3 goes first and 2 next, when the list's own measured width cannot hold them (an open inspector narrows the
   * list; so does a phone): the list measures what each level needs and takes the richest one that fits, before paint. A column
   * with no priority counts as 1, so the columns that must not leave need no mark; the ones that can go carry 2 or 3. Priority 1
   * columns are never dropped: at 360px keep the name, the status and one figure at 1, and give the rest 2 or 3. When even the
   * priority 1 columns do not fit, development warns: the list is then wider than its box, so move a column to 2.
   */
  priority?: 1 | 2 | 3;
  /** The cell. It is a function of the row only; a cell that needs outside state should read it from a context. */
  cell(row: T): ReactNode;
  /** Makes the column sortable: the value a row sorts by. A header click and mod+shift+S sort by it (D-255). */
  sortValue?(row: T): SortValue;
  /** The cell's plain text. Reserves the selected weight for a primary column and names the row for assistive tech. */
  text?(row: T): string;
};

export type ListStatusColumn<T> = {
  header: string;
  /** Makes the status column sortable: the value a row sorts by, for example its place in the workflow. Its sort id is "status". */
  sortValue?(row: T): SortValue;
  /** A registry meaning id (D-013). The glyph and the word come from the registry, never from the screen. */
  meaning(row: T): string;
  /**
   * The word beside the glyph. Default true: when the list is too narrow even for its priority 1 columns it shows the glyph alone
   * by itself, and the word moves to the tooltip and the accessible name, so an app needs no narrow variant. False: the glyph
   * alone at every width.
   */
  showWord?: boolean;
  /**
   * The meaning ids this column can show, for example ["unpaid", "toship", "shipped"]. The column is as wide as the longest of their
   * words, glyph included, measured in the type role, so a font or density change follows and no word clips; no app sets a width by
   * hand. Default: every status meaning of the app's registry in the lead slot (a quiet one draws no word), which is stable for any
   * row. List the ids when the column only ever shows a few of them and the room matters.
   */
  meanings?: readonly string[];
  /** A track of your own instead of the measured one. Almost never needed: leave it out. */
  width?: string;
};

export type ListViewState = "ready" | "loading" | ResultKind;

export type ListViewProps<T> = {
  rows: readonly T[];
  getId(row: T): string;
  columns: readonly ListColumn<T>[];
  status?: ListStatusColumn<T>;
  selection: ListSelection;
  /** The accessible name of the list: "Bestellingen". */
  label: string;
  /** Actions for a set of rows, built when a menu opens. Without it the list has no row menu and no right-click menu (D-255). */
  menuItems?(targets: readonly T[]): MenuItems;
  /**
   * One or two quick actions for a row, shown as icon buttons at the row's end on hover and focus (D-260). They act on that row
   * alone. Without it the end slot holds the menu button only.
   */
  quickItems?(row: T): readonly MenuItem[];
  /** How many quick buttons the end slot reserves room for (at most 2). Default: 0. */
  quickCount?: 0 | 1 | 2;
  /** The name a row's menus open under (the heading of the row menu and of the right-click menu). Default: the primary column's text. */
  menuTitle?(row: T): string;
  /** Enter, or a double click, on a row. */
  onOpen?(row: T): void;
  /**
   * What Space does on the focused row. "select" (default) toggles it in the selection: right in a list with an inspector, which is
   * the preview (D-258). "preview" is for a read-only list with no inspector: Space calls `onPreview` instead (D-018).
   */
  space?: "select" | "preview";
  onPreview?(row: T): void;
  /** A plain click on a row, with no modifier. A narrow screen opens its inspector sheet here. */
  onPick?(row: T): void;
  /** Esc with nothing left to clear: go up a layer. */
  onUp?(): void;
  /** The sort in force, and what a header click or mod+shift+S asks for. The caller sorts the rows (ListInspector does it for you). */
  sort?: ListSort;
  onSort?(next: ListSort): void;
  state?: ListViewState;
  /** The empty face for a ready list without rows: one line and at most one action (D-125). */
  empty?: { title: string; action?: ResultAction };
  /** Props of the failure face. */
  result?: Omit<ResultFaceProps, "kind">;
  /** How many twin rows the loading state draws. Default 14. */
  skeletonRows?: number;
  /** Keeps room under the last row for the bulk bar overlay, so it never covers a row (D-092). Default true. */
  reserveBulk?: boolean;
  className?: string;
};

/** A free-space column keeps a token minimum (the primary one a larger one); a fixed track is the app's own. */
const track = (c: ListColumn<unknown>): string => {
  const min = c.primary ? "var(--lv-primary-min)" : "var(--lv-fr-min)";
  if (typeof c.width === "number") return `minmax(${min}, ${c.width}fr)`;
  return c.width ?? `minmax(${min}, 1fr)`;
};

/**
 * The ladder the list climbs down when it is too narrow, richest first (measured, never a fixed breakpoint): everything; without
 * the priority 3 columns; without priority 2 as well; and last the status as its glyph alone with no quick buttons, which is the
 * narrowest a list goes. Priority 1 never leaves.
 */
const LEVELS = [
  { max: 3, word: true, quick: true },
  { max: 2, word: true, quick: true },
  { max: 1, word: true, quick: true },
  { max: 1, word: false, quick: false },
] as const;

/** The track of the status column: the measured word width when the word shows, else the glyph. */
const STATUS_WORD = "var(--lv-status-w, calc(var(--space-16) + var(--space-4)))";

function templates<T>(columns: readonly ListColumn<T>[], status?: ListStatusColumn<T>): string[] {
  const icon = "var(--icon-md)";
  const word = status?.width ?? (status?.showWord === false ? icon : STATUS_WORD);
  // The end slot is as wide as its menu button and its quick buttons together (--lv-end-full, set on the list); the narrowest level
  // and a touch screen keep the menu button alone, since the quick buttons are not drawn there.
  return LEVELS.map((l) =>
    [icon, ...(status ? [l.word ? word : icon] : []), ...columns.filter((c) => (c.priority ?? 1) <= l.max).map((c) => track(c as ListColumn<unknown>)), l.quick ? "var(--lv-end-full)" : "var(--control-h-sm)"].join(" "),
  );
}

/** How many tracks a level draws, for its measuring probe: the check, the status, the columns, the end slot. */
const trackCount = <T,>(columns: readonly ListColumn<T>[], status: ListStatusColumn<T> | undefined, level: number): number =>
  2 + (status ? 1 : 0) + columns.filter((c) => (c.priority ?? 1) <= LEVELS[level].max).length;

/** The longest word a status column can show, as the ids it will measure: its own list, or every lead status of the registry. */
function useStatusWords<T>(status: ListStatusColumn<T> | undefined): string[] {
  const registry = useRegistry();
  const locale = useLocale();
  return useMemo(() => {
    if (!status || status.showWord === false || status.width) return [];
    const ids = status.meanings ?? Object.keys(registry.meanings).filter((id) => {
      const m = registry.meanings[id];
      return m.kind === "status" && m.slot === "lead" && !m.quiet;
    });
    return Array.from(new Set(ids.map((id) => registry.get(id)).filter((m) => !m.quiet).map((m) => m.word[locale])));
  }, [status, registry, locale]);
}

const ariaSort = (sort: ListSort, id: string, sortable: boolean) => (!sortable ? undefined : sort?.id === id ? (sort.dir === "asc" ? "ascending" : "descending") : "none");

/** A column header: plain text, or a button that sorts. The arrow slot is always there, so sorting moves nothing (D-092). */
function HeadText({ id, text, sortable, numeric, sort, onSort }: { id: string; text: string; sortable: boolean; numeric?: boolean; sort: ListSort; onSort?: (next: ListSort) => void }) {
  if (!sortable || !onSort) return <>{text}</>;
  const on = sort?.id === id;
  return (
    <button type="button" className="lv-sort" data-on={on ? "" : undefined} data-num={numeric ? "" : undefined} data-row-ignore="" onClick={() => onSort(clickSort(sort, id))}>
      <span className="lv-sort-text">{text}</span>
      <span className="lv-sort-arrow" aria-hidden="true">{on ? <Icon glyph={sort?.dir === "asc" ? "arrow-up" : "arrow-down"} size="sm" /> : null}</span>
    </button>
  );
}

const escapeId = (id: string) => (typeof CSS !== "undefined" && CSS.escape ? CSS.escape(id) : id.replace(/["\\]/g, "\\$&"));

export function ListView<T>(props: ListViewProps<T>) {
  const { rows, getId, columns, status, selection, label, menuItems, quickItems, quickCount = 0, menuTitle, onOpen, onPick, onUp, space = "select", onPreview, sort = null, onSort, state = "ready", empty, result, skeletonRows = 14, reserveBulk = true, className } = props;
  const locale = useLocale();
  const t = desktopCopy[locale];
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const probe = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef(false);
  // A key move owes the new row a focus. The debt lapses after a moment, so a move that changed nothing (the last row)
  // cannot steal focus from somewhere else later.
  const armFocus = () => {
    pendingFocus.current = true;
    setTimeout(() => (pendingFocus.current = false), 300);
  };
  useScrollFade(scroller);

  const ids = useMemo(() => rows.map(getId), [rows, getId]);
  const index = useMemo(() => new Map(ids.map((id, i) => [id, i])), [ids]);
  const tpl = useMemo(() => templates(columns, status), [columns, status]);
  const tplKey = tpl.join("|");

  // ---- The width budget: which level of the ladder the list is wide enough for ----
  // Each level has a probe, a hidden grid with that level's tracks at their minimum, so its width is exactly what the level needs
  // (fixed tracks, token minimums, gaps, the check slot, the quick slot). The list takes the richest level whose need fits its own
  // measured width. It is read before paint and again, in the same frame, whenever the list, a word or a font changes size.
  const words = useStatusWords(status);
  const wordsKey = words.join("|");
  const fits = useRef<HTMLDivElement>(null);
  const wordProbe = useRef<HTMLDivElement>(null);
  const [level, setLevel] = useState(0);
  // The list stays unseen until its width has been read once by the observer: a list that mounts wider than the pane it ends up in
  // would otherwise paint one frame at the wrong level and move every column when the right one arrives (D-092, D-096).
  const [settled, setSettled] = useState(false);
  const warnedFit = useRef("");
  useLayoutEffect(() => {
    const el = root.current;
    const probes = fits.current;
    if (!el || !probes) return;
    const wp = wordProbe.current;
    const read = (): number => {
      if (wp && wordsKey) el.style.setProperty("--lv-status-w", `${Math.ceil(wp.getBoundingClientRect().width)}px`);
      else el.style.removeProperty("--lv-status-w");
      const room = el.getBoundingClientRect().width;
      const need = Array.from(probes.children, (c) => c.getBoundingClientRect().width);
      const fit = need.findIndex((w) => w <= room + 0.5);
      if (fit < 0) {
        const key = String(Math.round(need[need.length - 1]));
        // Once per need, and never for a box with no width yet (a pane that is still opening).
        if (isDev && room > 0 && warnedFit.current !== key) {
          warnedFit.current = key;
          console.warn(`ListView "${label}": the priority 1 columns need ${Math.round(need[need.length - 1])}px and the list is ${Math.round(room)}px wide. Move a column to priority 2 or 3, or narrow a fixed width.`);
        }
        return LEVELS.length - 1;
      }
      return fit;
    };
    setLevel(read());
    const ro = new ResizeObserver(() => {
      const next = read();
      flushSync(() => {
        setLevel(next);
        setSettled(true);
      });
    });
    const late = window.setTimeout(() => setSettled(true), 300); // an observer that never reports (a box with no size) must not hide the list for good
    ro.observe(el);
    if (wp) ro.observe(wp);
    for (const c of Array.from(probes.children)) ro.observe(c);
    return () => {
      window.clearTimeout(late);
      ro.disconnect();
    };
  }, [tplKey, wordsKey, label]);
  const lvl = LEVELS[level];
  const shown = useMemo(() => columns.filter((c) => (c.priority ?? 1) <= lvl.max), [columns, lvl.max]);
  const compact = !lvl.word;
  const sortIds = useMemo(() => [...(status?.sortValue ? ["status"] : []), ...columns.filter((c) => c.sortValue).map((c) => c.id)], [columns, status]);

  // ---- Windowing (D-191): fixed row height, measured from the token ----
  const virtual = rows.length > VIRTUALISE_ABOVE;
  const [rowH, setRowH] = useState(0);
  const [win, setWin] = useState({ start: 0, end: 40 });
  useLayoutEffect(() => {
    const p = probe.current;
    if (!p) return;
    const read = () => setRowH(p.getBoundingClientRect().height);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(p);
    return () => ro.disconnect();
  }, []);
  const measureWindow = useCallback(() => {
    const el = scroller.current;
    if (!el || !rowH) return;
    const start = Math.max(0, Math.floor(el.scrollTop / rowH) - OVERSCAN);
    const end = Math.min(rows.length, Math.ceil((el.scrollTop + el.clientHeight) / rowH) + OVERSCAN);
    setWin((w) => (w.start === start && w.end === end ? w : { start, end }));
  }, [rowH, rows.length]);
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!virtual || !el) return;
    measureWindow();
    const ro = new ResizeObserver(measureWindow);
    ro.observe(el);
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measureWindow);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame);
      el.removeEventListener("scroll", onScroll);
    };
  }, [virtual, measureWindow]);
  const start = virtual ? Math.min(win.start, Math.max(0, rows.length - 1)) : 0;
  const end = virtual ? Math.min(rows.length, Math.max(win.end, start + 1)) : rows.length;
  const visible = rows.slice(start, end);

  // The tab stop: the focused row when it is drawn, otherwise the first drawn row.
  const tabId = selection.focusId !== null && index.has(selection.focusId) && index.get(selection.focusId)! >= start && index.get(selection.focusId)! < end ? selection.focusId : (ids[start] ?? null);

  // ---- Keeping the focused row in view, and focus on it after a key move ----
  const ensureVisible = useCallback(
    (i: number) => {
      const el = scroller.current;
      if (!el || !virtual || !rowH) return;
      const pad = rowH;
      if (i * rowH < el.scrollTop + pad) el.scrollTop = Math.max(0, i * rowH - pad);
      else if ((i + 1) * rowH > el.scrollTop + el.clientHeight - pad) el.scrollTop = (i + 1) * rowH - el.clientHeight + pad;
    },
    [virtual, rowH],
  );
  useLayoutEffect(() => {
    if (!pendingFocus.current || selection.focusId === null) return;
    const i = index.get(selection.focusId);
    if (i === undefined) return;
    ensureVisible(i);
    const el = scroller.current?.querySelector<HTMLElement>(`[data-row-id="${escapeId(selection.focusId)}"]`);
    if (!el) return; // not drawn yet: the window update that follows the scroll brings it, and this runs again
    pendingFocus.current = false;
    el.focus({ preventScroll: true });
    if (!virtual) el.scrollIntoView({ block: "nearest" });
  }, [selection.focusId, index, ensureVisible, virtual, start, end]);

  // ---- Targets for a menu: the selection when the row is in it, otherwise the row alone ----
  const byId = useMemo(() => new Map(rows.map((r) => [getId(r), r])), [rows, getId]);
  const selectedRows = useMemo(() => selection.ids.map((id) => byId.get(id)).filter((r): r is T => r !== undefined), [selection.ids, byId]);
  const live = useRef({ selectedRows, selection, menuItems, columns, status });
  live.current = { selectedRows, selection, menuItems, columns, status };
  const targetsFor = useCallback((row: T): readonly T[] => (live.current.selection.has(getId(row)) ? live.current.selectedRows : [row]), [getId]);
  const ensureSelected = useCallback(
    (row: T) => {
      const s = live.current.selection;
      if (s.has(getId(row))) s.setFocus(getId(row));
      else s.select(getId(row));
    },
    [getId],
  );

  // ---- Keyboard ----
  const pageSize = () => Math.max(1, Math.floor((scroller.current?.clientHeight ?? 0) / (rowH || 1)) - 1);
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.defaultPrevented || e.nativeEvent.isComposing) return;
    // A menu portalled out of a row still bubbles its keys through the React tree: they are not ours.
    if (!e.currentTarget.contains(e.target as Node)) return;
    const target = e.target as HTMLElement;
    if (target.closest("input, textarea, select, [contenteditable='true']")) return;
    const mod = e.metaKey || e.ctrlKey;
    const onRow = target.closest("[data-row-id]") === target;
    const go = (delta: number, mode?: "follow" | "focus" | "extend") => {
      e.preventDefault();
      armFocus();
      selection.move(delta, mode ?? (e.shiftKey ? "extend" : mod ? "focus" : "follow"));
    };
    const jump = (i: number) => {
      e.preventDefault();
      armFocus();
      selection.moveTo(i, e.shiftKey ? "extend" : mod ? "focus" : "follow");
    };
    switch (e.key) {
      case "ArrowDown":
        return go(1);
      case "ArrowUp":
        return go(-1);
      case "j":
      case "J":
        if (!mod && !e.altKey) go(1, "follow");
        return;
      case "k":
      case "K":
        if (!mod && !e.altKey) go(-1, "follow");
        return;
      case "Home":
        return jump(0);
      case "End":
        return jump(rows.length - 1);
      case "PageDown":
        return go(pageSize());
      case "PageUp":
        return go(-pageSize());
      case "Enter": {
        // mod+Enter belongs to the screen's own actions (complete, send), never to open.
        if (!onRow || !selection.focusId || mod || e.shiftKey || e.altKey) return;
        const row = byId.get(selection.focusId);
        if (row && onOpen) {
          e.preventDefault();
          onOpen(row);
        }
        return;
      }
      case " ":
        if (!onRow || !selection.focusId) return;
        e.preventDefault();
        if (space === "preview") {
          const row = byId.get(selection.focusId);
          if (row) onPreview?.(row);
        } else selection.toggle(selection.focusId);
        return;
      case "s":
      case "S":
        if (mod && e.shiftKey && !e.altKey && onSort && sortIds.length) {
          e.preventDefault();
          onSort(cycleSort(sort, sortIds));
        }
        return;
      case "a":
      case "A":
        if (mod && !e.shiftKey && !e.altKey) {
          e.preventDefault();
          selection.selectAll();
        }
        return;
      case "Escape":
        if (selection.count > 0) {
          e.preventDefault();
          e.stopPropagation();
          selection.clear();
        } else onUp?.();
        return;
    }
  };

  // ---- Pointer ----
  const onRowClick = (e: MouseEvent<HTMLDivElement>, row: T) => {
    if (!e.currentTarget.contains(e.target as Node) || (e.target as HTMLElement).closest("[data-row-ignore]")) return;
    const id = getId(row);
    if (e.shiftKey) selection.range(id);
    else if (e.metaKey || e.ctrlKey) selection.toggle(id);
    else {
      selection.select(id);
      onPick?.(row);
    }
  };

  const rowText = (row: T): string => {
    const c = columns.find((x) => x.primary) ?? columns[0];
    return c?.text?.(row) ?? "";
  };

  const renderRow = (row: T, i: number) => {
    const id = getId(row);
    const selected = selection.has(id);
    // The menus open under the app's own menu title when it gave one, else the primary column's text.
    const name = menuTitle?.(row) ?? rowText(row);
    const targets = targetsFor(row);
    const menu = menuItems ? () => resolveItems(menuItems(targetsFor(row))) : undefined;
    // The menus open under the object's name, or under the count when the row is one of several selected (D-260).
    const heading = targets.length > 1 ? t.selectedCount(targets.length) : name || undefined;
    const quick = quickItems && quickCount > 0 ? quickItems(row).slice(0, quickCount) : [];
    const body = (
      <div
        role="row"
        className="lv-row"
        data-row-id={id}
        data-selected={selected ? "" : undefined}
        aria-selected={selected}
        aria-rowindex={i + 2}
        tabIndex={id === tabId ? 0 : -1}
        onClick={(e) => onRowClick(e, row)}
        onDoubleClick={(e) => {
          if (e.currentTarget.contains(e.target as Node) && !(e.target as HTMLElement).closest("[data-row-ignore]")) onOpen?.(row);
        }}
        onFocus={(e) => {
          if (e.target === e.currentTarget) selection.setFocus(id);
        }}
      >
        <span role="presentation" className="lv-check">
          {selected ? <Icon glyph="check" size="sm" /> : null}
        </span>
        {status ? (
          <div role="gridcell" className="lv-cell lv-status">
            <Mark meaning={status.meaning(row)} showWord={status.showWord !== false && !compact} />
          </div>
        ) : null}
        {shown.map((c) => (
          <div
            key={c.id}
            role="gridcell"
            className="lv-cell"
            data-num={c.numeric ? "" : undefined}
            data-primary={c.primary ? "" : undefined}
            data-p={c.priority && c.priority > 1 ? c.priority : undefined}
          >
            {c.cell(row)}
          </div>
        ))}
        <div role="gridcell" className="lv-end">
          {quick.length ? (
            <span className="lv-quick" role="group" aria-label={t.quickActions} data-row-ignore="">
              {quick.map((q) => (
                <IconButton
                  key={q.id}
                  glyph={q.glyph ?? "more"}
                  label={q.label}
                  keys={q.keys}
                  disabledReason={q.disabledReason}
                  size="lg"
                  tabIndex={-1}
                  className="lv-menu-btn lv-quick-btn"
                  data-row-ignore=""
                  data-quick={q.id}
                  onClick={q.run}
                />
              ))}
            </span>
          ) : null}
          {menu ? (
            <Menu
              title={t.rowActions}
              heading={heading}
              items={menu}
              trigger={
                <IconButton
                  glyph="more"
                  label={t.rowActions}
                  size="lg"
                  tabIndex={-1}
                  className="lv-menu-btn"
                  data-row-ignore=""
                  onPointerDown={() => ensureSelected(row)}
                />
              }
            />
          ) : null}
        </div>
      </div>
    );
    return menu ? (
      <ContextMenu key={id} title={name || t.rowActions} heading={heading} items={menu} onOpenAt={() => ensureSelected(row)}>
        {body}
      </ContextMenu>
    ) : (
      <Fragment key={id}>{body}</Fragment>
    );
  };

  const failed = state !== "ready" && state !== "loading";
  const style = { "--lv-cols": tpl[level], "--lv-end-wide": `calc(var(--control-h-sm) * ${1 + quickCount})`, visibility: settled ? undefined : "hidden" } as CSSProperties;

  // Assistive tech hears the count when it changes; the region is mounted empty (screen reader semantics, section 14).
  const announce = selection.count > 0 ? t.selectedCount(selection.count) : "";

  const twin = (
    <div className="lv-twin" aria-hidden="true">
      {Array.from({ length: skeletonRows }, (_, i) => (
        <div className="lv-row" key={i}>
          <span className="lv-check" />
          {status ? <div className="lv-cell lv-status"><Skeleton inline="70%" /></div> : null}
          {shown.map((c, k) => (
            <div key={c.id} className="lv-cell" data-num={c.numeric ? "" : undefined} data-p={c.priority && c.priority > 1 ? c.priority : undefined}>
              <Skeleton inline={c.numeric ? "50%" : k === 0 || c.primary ? "65%" : "45%"} />
            </div>
          ))}
          <span className="lv-end" />
        </div>
      ))}
    </div>
  );

  return (
    <div
      ref={root}
      className={cx("lv", className)}
      role="grid"
      aria-label={label}
      aria-multiselectable="true"
      aria-rowcount={rows.length + 1}
      data-list-view=""
      data-level={level}
      data-state={state}
      style={style}
      onKeyDown={onKeyDown}
    >
      <div role="row" className="lv-head t-label" aria-rowindex={1}>
        <span role="presentation" className="lv-check" />
        {status ? (
          <div role="columnheader" className="lv-cell lv-status" aria-sort={ariaSort(sort, "status", !!status.sortValue)}>
            <HeadText id="status" text={status.header} sortable={!!status.sortValue} sort={sort} onSort={onSort} />
          </div>
        ) : null}
        {shown.map((c) => (
          <div key={c.id} role="columnheader" className="lv-cell" data-num={c.numeric ? "" : undefined} data-p={c.priority && c.priority > 1 ? c.priority : undefined} aria-sort={ariaSort(sort, c.id, !!c.sortValue)}>
            <HeadText id={c.id} text={c.header} sortable={!!c.sortValue} numeric={c.numeric} sort={sort} onSort={onSort} />
          </div>
        ))}
        <div role="columnheader" className="lv-end">
          <span className="sr-only">{t.rowActions}</span>
        </div>
      </div>
      <div className="lv-body">
        <div ref={scroller} className="lv-scroll" data-scroll="list" data-reserve={reserveBulk ? "" : undefined}>
          {failed ? (
            <ResultFace kind={state as ResultKind} {...result} />
          ) : (
            <ReadState pending={state === "loading"} skeleton={twin}>
              {rows.length === 0 ? (
                <EmptyState title={empty?.title ?? t.emptyList} action={empty?.action} />
              ) : (
                <div className="lv-rows" role="rowgroup" style={virtual && rowH ? { paddingBlockStart: start * rowH, paddingBlockEnd: (rows.length - end) * rowH } : undefined}>
                  {visible.map((row, k) => renderRow(row, start + k))}
                </div>
              )}
            </ReadState>
          )}
        </div>
      </div>
      <div ref={probe} className="lv-probe" aria-hidden="true" />
      {/* Measuring probes, never seen: what each level needs, and the widest status word (all out of the flow). */}
      <div ref={fits} className="lv-fits" aria-hidden="true">
        {tpl.map((cols, i) => (
          <div key={i} className="lv-fit" style={{ gridTemplateColumns: cols }}>
            {Array.from({ length: trackCount(columns, status, i) }, (_, k) => <span key={k} />)}
          </div>
        ))}
      </div>
      {words.length ? (
        <div ref={wordProbe} className="lv-wprobe" aria-hidden="true">
          {words.map((w) => (
            <span key={w} className="mark">
              <span className="status-slot" style={{ inlineSize: "var(--icon-md)", blockSize: "var(--icon-md)" }} />
              <span className="mark-word">{w}</span>
            </span>
          ))}
        </div>
      ) : null}
      <span role="status" className="sr-only">{announce}</span>
    </div>
  );
}
