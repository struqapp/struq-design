// struq-ui kit: components/desktop/ListInspector.tsx
// Implements D-254 (the main working surface is a list with an inspector: a toolbar on top, the list full height on the
// left, the selected item's detail in a pane on the right) and D-255 (one action list feeds the row menu button, the
// right-click menu, the bulk bar, the palette and the keys; a screen registers it once here). It extends SplitView with
// side="end" and resizable rather than drawing a second split (D-233, D-228): the pane runs the full window height, is
// resizable between --pane-min and --pane-max, remembers its width, collapses from an icon-only toggle in the header
// (D-240), shows an empty face when nothing is selected and a summary when several are. Below lg the inspector opens
// as a Sheet over the list instead of a drawer (D-104). The surface fills the canvas and the list scrolls inside it
// (D-090, D-236); nothing in the toolbar or the pane changes size when the selection does (D-092, D-099).
// The toolbar holds the select-all box, the title, a count, the filters and the screen-level actions (at most 3, the one primary
// last at the far right, D-011, D-012).
// D-260 adds a slot above the toolbar for the list's context (a band of figures and a short next-actions list: ListContext), which
// is told how much height it may take while the list still shows LIST_MIN_ROWS rows; the select-all box; one or two quick actions
// at each row's end (an action with `quick`); and `onOpen(row, rows)`, which hands over the rows in the order and filter the list
// shows, so a record page can keep that order for its pager.
// Round 3 adds: `menuTitle` (the name the row menus open under, when it is not the primary column's text), the list taking focus on
// every arrival (so Enter works after a jump from another screen, not only after ?open=), `bulk` on an action (which actions the bulk
// bar shows), and the toolbar's Segmented folding into one menu button when the filters row cannot hold it (Controls.tsx).

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { useIsPresent } from "motion/react";
import { flushSync } from "react-dom";
import { isDev } from "../../env";
import { useShell } from "../AppShell";
import { Banner, type BannerMeaning } from "../Banner";
import { Button } from "../Button";
import { Icon } from "../Icon";
import { IconButton } from "../IconButton";
import { FoldsInToolbar } from "../Controls";
import { Menu } from "../Menu";
import { PANEL_LIMITS } from "../Panel";
import { EmptyState } from "../ResultFace";
import { Sheet } from "../Sheet";
import { SplitView } from "../SplitView";
import { Skeleton } from "../Skeleton";
import { useScrollFade } from "../scrollFade";
import { cx, useLocale, useMedia } from "../util";
import { formatCombo, useActions, type Action } from "../keys";
import { actionMenuItems } from "./actionMenu";
import { BulkBar } from "./BulkBar";
import { desktopCopy } from "./copy";
import { LIST_MIN_ROWS, ListRoomProvider } from "./ListContext";
import { ListView, type ListColumn, type ListStatusColumn, type ListViewProps } from "./ListView";
import { sortRows, type ListSort } from "./sort";
import { useListSelection } from "./useListSelection";

/** How many names the default summary lists before it counts the rest (D-097: never a silent slice). */
const SUMMARY_NAMES = 8;

export type ListInspectorProps<T> = Pick<ListViewProps<T>, "rows" | "getId" | "columns" | "status" | "state" | "empty" | "result" | "skeletonRows"> & {
  /** The list's noun as a heading: "Bestellingen". Also the list's accessible name. */
  title: string;
  /** The count beside the title. Default: the number of rows. Pass the filtered total when rows are paged. */
  count?: number;
  /** Draw the title and count in the toolbar. Default true; false keeps the title for assistive tech only, for a screen whose header already says it. */
  /** What a row is called in the plural, for "4 taken geselecteerd". Default "items". */
  noun?: string;
  /** False: the screen header already names the list, so the toolbar shows a quiet tally ("39 taken", or "4 geselecteerd") instead of the title and count. Default true. */
  heading?: boolean;
  /** The sort the list starts in. A header click or mod+shift+S changes it; a third click returns to the order of `rows`. */
  defaultSort?: ListSort;
  onSortChange?(sort: ListSort): void;
  /** Select a row once rows arrive, so the inspector opens filled instead of empty: "first", or the id a link asked for. A user's own choice always wins. */
  initialSelection?: "first" | string | null;
  /** Select this row now and bring it into view: a task that was just added. `n` makes the same id count twice. */
  select?: { id: string; n: number } | null;
  /**
   * One line when the whole screen is unreachable or stale; the rows keep their last data. Pass `null` while all is well: the slot is
   * reserved from the first render, so a banner that appears pushes nothing (D-092). Leave the prop out for a list that cannot be
   * unreachable, and no slot is drawn.
   */
  banner?: { meaning?: BannerMeaning; text: string } | null;
  /** Filter controls for the toolbar: a main filter as a Segmented, a FilterMenu for the folded ones and a search field. */
  filters?: ReactNode;
  /**
   * What sits above the toolbar (D-260): a ListContext with a band of figures and a next-actions list. It is told how much height
   * it may use while the list keeps LIST_MIN_ROWS rows, and draws only the parts that fit.
   */
  context?: ReactNode;
  /**
   * Put keyboard focus on the list when the screen arrives, on the row `initialSelection` picks or else the first row, so Enter, j and k work
   * at once: after a jump from another screen with a filter (?customer=) as much as after ?open= or coming back from a record. Default true.
   * It never takes focus from a field, a dialog or a menu that already has it. False: the list gets focus on the first click or Tab.
   */
  focusInitial?: boolean;
  /** The screen's one action list. Registered once; menus, bulk bar, palette and keys all read it (D-255). */
  actions: readonly Action<T>[];
  /** The palette and help sheet heading for these actions. Default "Dit scherm". */
  actionGroup?: string;
  /** The detail of one selected row. It owns no scroll: the pane scrolls it. */
  inspector(row: T): ReactNode;
  /** The detail of several selected rows. Default: the count and the names. */
  summary?(rows: readonly T[]): ReactNode;
  /** The inspector's heading for a row. Default: the primary column's text. */
  inspectorTitle?(row: T): string;
  /**
   * The name the row menu, the right-click menu and the inspector's menu open under. Default: the primary column's text. Set it when
   * the object is known by something else than its first column: an order list whose primary column is the customer says "WP-10491".
   */
  menuTitle?(row: T): string;
  /** localStorage key for the open state and the pane width. */
  storageKey: string;
  /**
   * Enter or a double click on a row. Default: move focus into the inspector. `rows` is the list as it shows now, in its sort and
   * filter, so a record page can step through it (D-260).
   */
  onOpen?(row: T, rows: readonly T[]): void;
  /** Reports the selected ids to a caller that wants them: a count of your own, a route. */
  onSelectionChange?(ids: readonly string[]): void;
  className?: string;
};

const readOpen = (key: string): boolean => {
  try {
    return window.localStorage.getItem(key) !== "0";
  } catch {
    return true;
  }
};

export function ListInspector<T>(props: ListInspectorProps<T>) {
  const { rows: given, getId, columns, status, state, empty, result, skeletonRows, title, count, noun, heading = true, defaultSort = null, onSortChange, initialSelection, select, banner, filters, context, focusInitial = true, actions, actionGroup, inspector, summary, inspectorTitle, menuTitle, storageKey, onOpen, onSelectionChange, className } = props;
  const locale = useLocale();
  const t = desktopCopy[locale];
  const shell = useShell();
  const present = useIsPresent();
  const lg = useMedia("(min-width: 64rem)");

  const [sort, setSort] = useState<ListSort>(defaultSort);
  const changeSort = useCallback((next: ListSort) => {
    setSort(next);
    onSortChange?.(next);
  }, [onSortChange]);
  const rows = useMemo(
    () => sortRows(given, sort, (id) => (id === "status" ? status?.sortValue : columns.find((c) => c.id === id)?.sortValue)),
    [given, sort, status, columns],
  );
  const order = useMemo(() => rows.map(getId), [rows, getId]);
  const selection = useListSelection(order);
  const seeded = useRef(false);
  useEffect(() => {
    if (seeded.current || order.length === 0) return;
    seeded.current = true;
    const id = !initialSelection || initialSelection === "first" || !order.includes(initialSelection) ? order[0] : initialSelection;
    if (initialSelection) selection.select(id);
    requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>(`[data-list-view] [data-row-id="${CSS.escape(id)}"]`);
      if (initialSelection) el?.scrollIntoView({ block: "nearest" });
      // Every arrival gives the list its focus, unless the user (or a dialog) already has it somewhere that types.
      const at = document.activeElement;
      const taken = at && at !== document.body && at.closest("input, textarea, select, [contenteditable='true'], [role='dialog'], [role='menu']");
      if (focusInitial && el && !taken) el.focus({ preventScroll: true });
    });
    // Once, when the first rows arrive. Later changes of the rows are the user's to steer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSelection, order]);
  const lastSelect = useRef<number | null>(null);
  useEffect(() => {
    if (!select || lastSelect.current === select.n || !order.includes(select.id)) return;
    lastSelect.current = select.n;
    selection.select(select.id);
    requestAnimationFrame(() => document.querySelector(`[data-list-view] [data-row-id="${CSS.escape(select.id)}"]`)?.scrollIntoView({ block: "nearest" }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [select, order]);
  const byId = useMemo(() => new Map(rows.map((r) => [getId(r), r])), [rows, getId]);
  const selected = useMemo(() => selection.ids.map((id) => byId.get(id)).filter((r): r is T => r !== undefined), [selection.ids, byId]);
  const selectedRef = useRef(selected);
  selectedRef.current = selected;

  useEffect(() => onSelectionChange?.(selection.ids), [selection.ids, onSelectionChange]);

  // The surface fills the canvas instead of letting the body scroll (D-254).
  const setFill = shell?.setFill;
  useLayoutEffect(() => {
    if (!setFill || !present) return;
    setFill(true);
    return () => setFill(false);
  }, [setFill, present]);

  const loading = state === "loading";
  const primary = columns.find((c) => c.primary) ?? columns[0];
  const open1Ref = useRef<(row: T) => void>(() => undefined);
  // The pattern's own first action: Enter and a double click open the row; the menus and the palette show the same verb.
  const all = useMemo<readonly Action<T>[]>(
    () => [
      { id: "open", label: t.open, glyph: "external", shownKeys: "enter", applies: "one", group: actionGroup, section: "open", run: (rows) => open1Ref.current(rows[0]) },
      ...actions.map((a) => ({ ...a, section: a.section ?? "edit" })),
    ],
    [actions, t.open, actionGroup],
  );
  // The one registry (D-255): the keys and the palette run actions on whatever is selected.
  useActions(all, { targets: () => selectedRef.current, group: actionGroup });
  const nameOf = useCallback((row: T) => primary?.text?.(row) ?? getId(row), [primary, getId]);
  // The name a menu opens under: the app's own menu title, else the primary column's text.
  const menuName = useCallback((row: T) => menuTitle?.(row) ?? nameOf(row), [menuTitle, nameOf]);

  // ---- The inspector pane: open state is ours so Enter can reopen it ----
  const [open, setOpen] = useState(() => readOpen(storageKey));
  const head = useRef<HTMLHeadingElement>(null);
  const [sheetId, setSheetId] = useState<string | null>(null);
  const open1 = useCallback(
    (row: T) => {
      if (onOpen) return onOpen(row, rows);
      if (!lg) return setSheetId(getId(row));
      setOpen(true);
      // After the pane has had a frame to show, so focus lands where it is visible.
      requestAnimationFrame(() => head.current?.focus());
    },
    [onOpen, lg, getId, rows],
  );
  open1Ref.current = open1;

  const menuItems = useCallback((targets: readonly T[]) => () => actionMenuItems(all, targets, { locale }), [all, locale]);
  // Up to two actions marked `quick` also show as icon buttons at each row's end (D-260). They act on one row.
  const quickActions = useMemo(() => all.filter((a) => a.quick && (a.applies ?? "some") !== "none"), [all]);
  if (isDev && quickActions.length > 2) throw new Error(`ListInspector "${title}": ${quickActions.length} quick actions exceeds 2 (D-260)`);
  const quickItems = useCallback((row: T) => actionMenuItems(quickActions, [row], { locale, labels: false }), [quickActions, locale]);

  // The height the context above the toolbar may take: what the workspace has left after the toolbar, the column header and
  // LIST_MIN_ROWS rows. Measured, so a taller window or a denser row changes it (D-253). The workspace has a height of its own, so
  // the context does not feed back into this number. The height is the body's, not the workspace's: the workspace only fills the body
  // once the shell has applied the fill (a layout effect of this same commit), so its own height is not yet true when this first
  // reads. A later change (window size, density) is applied in the same frame it is seen (flushSync), never after a paint.
  const ws = useRef<HTMLElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(context ? 0 : Number.POSITIVE_INFINITY);
  const hasContext = !!context;
  useLayoutEffect(() => {
    const el = ws.current;
    if (!el || !hasContext) return;
    const body = el.closest<HTMLElement>("[data-scroll='body']");
    const next = () => {
      const h = (q: string) => el.querySelector<HTMLElement>(q)?.getBoundingClientRect().height ?? 0;
      return Math.floor((body?.clientHeight ?? el.clientHeight) - (bar.current?.getBoundingClientRect().height ?? 0) - h(".lv-head") - h(".lv-probe") * LIST_MIN_ROWS);
    };
    setRoom(next());
    const ro = new ResizeObserver(() => flushSync(() => setRoom(next())));
    ro.observe(el);
    if (body) ro.observe(body);
    if (bar.current) ro.observe(bar.current);
    return () => ro.disconnect();
  }, [hasContext]);

  // The filters row says when it holds more than it shows: the edge it hides fades (the folded Segmented is the narrowest it goes).
  const filtersEl = useRef<HTMLDivElement>(null);
  const readOverflow = useCallback(() => {
    const el = filtersEl.current;
    if (!el) return;
    const over = el.scrollWidth > el.clientWidth + 1;
    if (over !== el.hasAttribute("data-overflow")) el.toggleAttribute("data-overflow", over);
  }, []);
  useLayoutEffect(readOverflow); // after every render: new filters change what the row holds
  useLayoutEffect(() => {
    const el = filtersEl.current;
    if (!el) return;
    const ro = new ResizeObserver(readOverflow);
    ro.observe(el);
    return () => ro.disconnect();
  }, [readOverflow]);

  const one = selected.length === 1 ? selected[0] : null;
  const detail = (
    <InspectorPane
      selected={selected}
      one={one}
      inspector={inspector}
      summary={summary}
      title={inspectorTitle ?? nameOf}
      nameOf={nameOf}
      menuName={menuName}
      actions={all}
      headRef={head}
      noun={noun}
    />
  );

  const asItem = (a: Action<T>) => actionMenuItems([a], [], { include: () => true, locale, labels: false })[0];
  const screenActions = all.filter((a) => (a.applies ?? "some") === "none");
  const shown = screenActions.slice(0, PANEL_LIMITS.headerActions);
  const overflow = screenActions.slice(PANEL_LIMITS.headerActions);
  // The primary sits last, at the far right (D-012).
  const ordered = [...shown].sort((a, b) => Number(!!a.primary) - Number(!!b.primary));

  const sheetOpen = !lg && sheetId !== null && one !== null && getId(one) === sheetId;

  return (
    <SplitView pane={detail} paneNoun={t.inspectorNoun} side="end" resizable narrow="none" storageKey={storageKey} open={open} onOpenChange={setOpen}>
      <ListRoomProvider value={room}>
      <section ref={ws} className={cx("ws", className)} aria-label={title} data-workspace="">
        {context}
        <div ref={bar} className="ws-toolbar" role="toolbar" aria-label={t.toolbarLabel}>
          <SelectAll count={selected.length} total={rows.length} disabled={loading || rows.length === 0} onToggle={() => (selected.length === rows.length ? selection.clear() : selection.selectAll())} />
          <h2 className={cx("t-heading ws-title", !heading && "sr-only")} data-budget="title">{title}</h2>
          {heading ? <span className="t-meta t-num ws-count" aria-hidden={loading || undefined}>{loading ? null : (count ?? rows.length)}</span> : null}
          <div ref={filtersEl} className="ws-filters"><FoldsInToolbar>{filters}</FoldsInToolbar></div>
          {heading ? null : (
            // While the first load runs there is no count to give: the tally holds its place as a bar, never "0 taken" or a stale number.
            <span className="t-meta t-num ws-tally" role={loading ? undefined : "status"} aria-hidden={loading || undefined}>
              {loading ? <Skeleton inline="9ch" /> : selected.length > 1 ? t.selectedCount(selected.length) : `${count ?? rows.length}${noun ? ` ${noun}` : ""}`}
            </span>
          )}
          <div className="ws-actions" data-actions="toolbar">
            {ordered.map((a) => {
              const item = asItem(a);
              return (
                <Button
                  key={a.id}
                  variant={a.primary ? "primary" : "secondary"}
                  glyph={a.glyph}
                  keys={a.keys ?? a.shownKeys ? formatCombo((a.keys ?? a.shownKeys) as string) : undefined}
                  disabledReason={item.disabledReason}
                  onClick={item.run}
                  data-action={a.id}
                >
                  {a.label}
                </Button>
              );
            })}
            {overflow.length ? <Menu title={t.moreActions} items={() => actionMenuItems(overflow, [], { include: () => true, locale, labels: false })} trigger={<IconButton glyph="more" label={t.moreActions} size="lg" />} /> : null}
          </div>
        </div>
        {banner !== undefined ? (
          <div className="ws-banner" data-on={banner ? "" : undefined}>
            <Banner meaning={banner?.meaning}>{banner?.text ?? null}</Banner>
          </div>
        ) : null}
        <div className="ws-list">
          <ListView
            sort={sort}
            onSort={changeSort}
            rows={rows}
            getId={getId}
            columns={columns as readonly ListColumn<T>[]}
            status={status as ListStatusColumn<T> | undefined}
            selection={selection}
            label={title}
            menuItems={menuItems}
            menuTitle={menuTitle}
            quickItems={quickItems}
            quickCount={Math.min(2, quickActions.length) as 0 | 1 | 2}
            onOpen={open1}
            space="select"
            onUp={() => (document.activeElement as HTMLElement | null)?.blur()}
            onPick={!lg ? (row) => setSheetId(getId(row)) : undefined}
            state={state}
            empty={empty}
            result={result}
            skeletonRows={skeletonRows}
          />
          <BulkBar targets={selected} actions={all} onClear={selection.clear} />
        </div>
      </section>
      </ListRoomProvider>
      {!lg ? (
        <Sheet open={sheetOpen} onOpenChange={(o) => !o && setSheetId(null)} title={one ? (inspectorTitle ?? nameOf)(one) : t.inspectorNoun}>
          {one ? <div className="insp-body">{inspector(one)}</div> : null}
        </Sheet>
      ) : null}
    </SplitView>
  );
}

function InspectorPane<T>({ selected, one, inspector, summary, title, nameOf, menuName, actions, headRef, noun }: {
  noun?: string;
  menuName(row: T): string;
  selected: readonly T[];
  one: T | null;
  inspector(row: T): ReactNode;
  summary?(rows: readonly T[]): ReactNode;
  title(row: T): string;
  nameOf(row: T): string;
  actions: readonly Action<T>[];
  headRef: RefObject<HTMLHeadingElement | null>;
}) {
  const locale = useLocale();
  const t = desktopCopy[locale];
  const body = useRef<HTMLDivElement>(null);
  useScrollFade(body);
  const many = selected.length > 1;
  const names = selected.slice(0, SUMMARY_NAMES).map(nameOf);
  const rest = selected.length - names.length;
  return (
    <div className="insp" data-inspector="" data-state={one ? "one" : many ? "many" : "none"}>
      <header className="insp-head">
        <h3 ref={headRef} className="t-heading insp-title" tabIndex={-1} data-budget="title">
          {one ? title(one) : many ? t.inspectorMany(selected.length, noun) : t.inspectorNoun}
        </h3>
        {one ? (
          <Menu title={t.rowActions} heading={menuName(one)} items={() => actionMenuItems(actions, [one], { locale })} trigger={<IconButton glyph="more" label={t.rowActions} size="lg" />} />
        ) : null}
      </header>
      <div ref={body} className="insp-scroll" data-scroll="inspector">
        {one ? (
          <div className="insp-body">{inspector(one)}</div>
        ) : many ? (
          <div className="insp-body">
            {summary ? (
              summary(selected)
            ) : (
              <ul className="insp-names">
                {names.map((n, i) => (
                  <li key={`${n}${i}`} className="t-body">{n}</li>
                ))}
                {rest > 0 ? <li className="t-meta">{t.moreItems(rest, noun)}</li> : null}
              </ul>
            )}
          </div>
        ) : (
          <EmptyState title={t.inspectorEmpty} />
        )}
      </div>
    </div>
  );
}

/** The select-all box in the toolbar (D-260). It sits over the rows' check slot: empty, a bar when some rows are selected, a check when all are. */
function SelectAll({ count, total, disabled, onToggle }: { count: number; total: number; disabled: boolean; onToggle(): void }) {
  const t = desktopCopy[useLocale()];
  const all = total > 0 && count === total;
  const some = count > 0 && !all;
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={all ? true : some ? "mixed" : false}
      aria-label={count > 0 ? t.selectNone : t.selectAll}
      aria-disabled={disabled || undefined}
      className="ctl ws-selectall"
      data-state={all ? "all" : some ? "some" : "none"}
      onClick={disabled ? undefined : onToggle}
    >
      <span className="ws-selectall-box" aria-hidden="true">
        {all ? <Icon glyph="check" size="sm" /> : some ? <Icon glyph="minus" size="sm" /> : null}
      </span>
    </button>
  );
}
