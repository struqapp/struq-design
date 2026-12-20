// struq-ui kit: components/desktop/Reader.tsx
// Implements D-269 (1): a three-pane reader for anything that is read (mail, messages, notes), drawn from the reference CRM's mail
// in the canon's tokens. Sources with counts (a nav list on .s-1), a list of two-line rows
// (the sender in strong, the subject plus a preview in meta, the time at the end, unread as a glyph and never a dot, D-265: one
// emphasis per row), and a reading pane with an icon toolbar (every icon-only button has a name and a tooltip with its key, D-114).
// The empty reading pane is one glyph, one title and one line that names the shortcut.
// It reuses the list layer instead of repeating it: the selection model (useListSelection: j and k move, Shift and Ctrl range and
// toggle, Space toggles, Mod+A selects all), the one action registry (actions feed the toolbar, the overflow menu, the right-click
// menu, the palette and the keys, D-255), the ContextMenu with its grouped sections (D-260) and the Menu. Enter opens the selected
// message in the reading pane, Esc goes up one depth: from the reading pane back to the list, then closes the pane, then leaves
// the list (D-128). Once a message is open, j and k step through the list and the pane follows.
// Panes keep stable widths. The sources pane has a fixed width; the list is resizable from --shell-pane-min to --shell-pane-max (the
// drag handle also takes the arrow keys, Home and End, remembers its width and resets on a double click or Enter, like ListInspector's
// inspector); the reading pane takes the rest and never less than --rd-read-min. When the canvas is narrower than --rd-wide (a phone,
// or a window too small for three panes) only one pane shows at a time: the list, or the message with a back button in the header's
// title cell (the object view of RecordPage), and the sources become one menu button in the list's head. The width is measured from
// the reader's own box, never the viewport (D-264). Nothing shifts while a message loads: the head is known from the row and the body
// is a skeleton twin in the same box (D-091, D-092).

import { useIsPresent } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode, type RefObject } from "react";
import type { GlyphName } from "../../meanings";
import type { Format, Noun } from "../../format";
import { HeaderSlot, useShell } from "../AppShell";
import { Icon } from "../Icon";
import { IconButton } from "../IconButton";
import { actionReason, runAction, useActions, useKeys, type Action } from "../keys";
import { Menu } from "../Menu";
import { EmptyState, ResultFace, type ResultAction, type ResultFaceProps, type ResultKind } from "../ResultFace";
import { useScrollFade } from "../scrollFade";
import { lineOf, ReadState, Skeleton } from "../Skeleton";
import { StatusGlyph } from "../StatusGlyph";
import { useFormat } from "../useFormat";
import { cx, useLocale } from "../util";
import { actionMenuItems } from "./actionMenu";
import { ContextMenu } from "./ContextMenu";
import { desktopCopy } from "./copy";
import { escapeId, layerOpen, measure, openAction, typing, useNarrower } from "./patternsShared";
import { patternsCopy } from "./patternsCopy";
import { useListSelection } from "./useListSelection";

export type ReaderSource = {
  id: string;
  /** One or two words: "Postvak IN". */
  label: string;
  glyph: GlyphName;
  /** The count at the end of its row, in meta. Leave it out for a source with nothing to count. */
  count?: number;
};

export type ReaderState = "ready" | "loading" | ResultKind;

const DEFAULT_NOUN: Noun = { one: "bericht", other: "berichten" };

export type ReaderProps<T> = {
  /** The reader's name and its list's accessible name: "Inbox". Also the word of the back button ("Terug naar Inbox"). */
  label: string;
  /** The sources, in order: folders, mailboxes, labels. */
  sources: readonly ReaderSource[];
  source: string;
  onSource(id: string): void;
  /** The rows of the current source, already filtered by `query`. The caller owns the data. */
  rows: readonly T[];
  getId(row: T): string;
  /** The first line, in strong when the row is unread. */
  sender(row: T): string;
  subject(row: T): string;
  /** Beside the subject, in faint ink: the first words of the message. */
  preview?(row: T): string;
  /** The instant shown at the row's end, through the format module's rowTime. */
  at(row: T): Date;
  unread?(row: T): boolean;
  attachment?(row: T): boolean;
  /** The search field above the list. The caller filters the rows. */
  query: string;
  onQuery(query: string): void;
  /** What a row is called, for the count in the list's head: { one: "bericht", other: "berichten" }. */
  noun?: Noun;
  /** The screen's one action list (D-255). An "Openen" action (Enter) is added for you. Sections group the right-click menu (D-260). */
  actions: readonly Action<T>[];
  actionGroup?: string;
  /** The ids of the actions the reading pane draws as icon buttons, in order. Every action stays in the overflow menu and the right-click menu. At most 5 (a phone shows four). */
  toolbar: readonly string[];
  /** The open message under its head: the body, an attachment strip. It owns no scroll: the pane scrolls it. */
  message(row: T): ReactNode;
  /** The body is still loading: the pane shows its skeleton twin in the same box. The head is known from the row. */
  messageLoading?: boolean;
  /** A message was opened or followed into the reading pane: mark it read. Fires once per message shown. */
  onOpen?(row: T): void;
  /** Open the first message when the reader arrives on a wide canvas, so the first frame is a working surface (a phone starts on the list). Default false. */
  openInitially?: boolean;
  state?: ReaderState;
  /** The empty face for a ready list without rows: one line and at most one action (D-125). */
  empty?: { title: string; action?: ResultAction };
  /** Props of the failure face. */
  result?: Omit<ResultFaceProps, "kind">;
  /** How many twin rows the loading state draws. Default 8. */
  skeletonRows?: number;
  /** The formatter for the row times. Default: the active locale's. An app that freezes time passes its own. */
  format?: Format;
  /** The glyph of the empty reading pane. Default "mail". */
  emptyGlyph?: GlyphName;
  /** localStorage key for the list's width (`${storageKey}:w`). */
  storageKey: string;
  className?: string;
};

const readWidth = (key: string): number | null => {
  try {
    const v = Number(window.localStorage.getItem(key));
    return Number.isFinite(v) && v > 0 ? v : null;
  } catch {
    return null;
  }
};

export function Reader<T>(props: ReaderProps<T>) {
  const {
    label, sources, source, onSource, rows, getId, sender, subject, preview, at, unread, attachment, query, onQuery, noun = DEFAULT_NOUN, actions, actionGroup, toolbar, message, messageLoading, onOpen,
    openInitially = false, state = "ready", empty, result, skeletonRows = 8, format, emptyGlyph = "mail", storageKey, className,
  } = props;
  const locale = useLocale();
  const t = desktopCopy[locale];
  const p = patternsCopy[locale];
  const own = useFormat();
  const f = format ?? own;
  const shell = useShell();
  const present = useIsPresent();

  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const readScroll = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const { narrow, settled } = useNarrower(root, "var(--rd-wide)");
  const narrowRef = useRef(narrow);
  narrowRef.current = narrow;
  useScrollFade(scroller);
  useScrollFade(readScroll);

  // ---- Selection: j and k move, the list's own model (D-255). One selected row is the one the pane shows once it is opened. ----
  const order = useMemo(() => rows.map(getId), [rows, getId]);
  const sel = useListSelection(order);
  const byId = useMemo(() => new Map(rows.map((r) => [getId(r), r])), [rows, getId]);
  const selected = useMemo(() => sel.ids.map((id) => byId.get(id)).filter((r): r is T => r !== undefined), [sel.ids, byId]);
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const one = sel.primaryId !== null ? (byId.get(sel.primaryId) ?? null) : null;
  const [opened, setOpened] = useState(false);
  const reading = opened && one ? one : null;
  const loading = state === "loading";
  const failed = state !== "ready" && state !== "loading";

  // The surface fills the canvas and every pane scrolls in its own box (D-254).
  const setFill = shell?.setFill;
  useLayoutEffect(() => {
    if (!setFill || !present) return;
    setFill(true);
    return () => setFill(false);
  }, [setFill, present]);

  // A phone shows one pane: the message takes the header's title cell with a back button, as a record page does (D-260).
  const setObjectView = shell?.setObjectView;
  const backOn = narrow && !!reading;
  useLayoutEffect(() => {
    if (!setObjectView || !present || !backOn) return;
    setObjectView(true);
    return () => setObjectView(false);
  }, [setObjectView, present, backOn]);

  // ---- Arrival: the first row is selected and has the focus, and a wide canvas opens it, so the first frame is a working surface ----
  const seeded = useRef(false);
  useEffect(() => {
    if (!settled || seeded.current || order.length === 0 || state !== "ready") return;
    seeded.current = true;
    if (narrow) return; // a phone starts on the list, nothing selected
    sel.select(order[0]);
    if (openInitially) setOpened(true);
    requestAnimationFrame(() => {
      const at0 = document.activeElement;
      const taken = at0 && at0 !== document.body && at0.closest("input, textarea, select, [contenteditable='true'], [role='dialog'], [role='menu']");
      if (!taken) scroller.current?.querySelector<HTMLElement>(`[data-row-id="${escapeId(order[0])}"]`)?.focus({ preventScroll: true });
    });
    // Once, when the first rows arrive on a settled width. Later changes are the user's to steer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settled, order, state, narrow, openInitially]);

  // A message that is shown is a message that was opened: tell the caller once per message (mark it read).
  const shown = useRef<string | null>(null);
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;
  useEffect(() => {
    if (!reading) {
      shown.current = null;
      return;
    }
    const id = getId(reading);
    if (shown.current === id) return;
    shown.current = id;
    onOpenRef.current?.(reading);
  }, [reading, getId]);

  // A key move owes the new row a focus; the debt lapses, so a move that changed nothing cannot steal focus later.
  const pendingFocus = useRef(false);
  const armFocus = () => {
    pendingFocus.current = true;
    setTimeout(() => (pendingFocus.current = false), 300);
  };
  useLayoutEffect(() => {
    const id = sel.focusId;
    if (id === null) return;
    const el = scroller.current?.querySelector<HTMLElement>(`[data-row-id="${escapeId(id)}"]`);
    if (!el) return;
    if (pendingFocus.current) {
      pendingFocus.current = false;
      el.focus({ preventScroll: true });
    }
    el.scrollIntoView({ block: "nearest" });
  }, [sel.focusId, sel.primaryId]);

  const focusRow = () =>
    requestAnimationFrame(() => {
      const id = sel.focusId ?? order[0];
      if (id) scroller.current?.querySelector<HTMLElement>(`[data-row-id="${escapeId(id)}"]`)?.focus({ preventScroll: true });
    });
  const open = useCallback(
    (row: T) => {
      sel.select(getId(row));
      setOpened(true);
      // After the pane has had a frame to show, so focus lands where it is visible (a phone's pane has no title to focus).
      requestAnimationFrame(() => {
        if (!narrowRef.current) head.current?.focus();
      });
    },
    [sel, getId],
  );
  const openRef = useRef(open);
  openRef.current = open;
  const close = useCallback(() => {
    setOpened(false);
    focusRow();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel.focusId, order]);

  // The one registry: the toolbar, the overflow menu, the right-click menu, the palette and the keys all read it.
  const all = useMemo<readonly Action<T>[]>(() => [openAction<T>(t.open, actionGroup, (r) => openRef.current(r)), ...actions.map((a) => ({ ...a, section: a.section ?? "edit" }))], [actions, t.open, actionGroup]);
  useActions(all, { targets: () => selectedRef.current, group: actionGroup });

  // The search field answers "/" from anywhere on the screen (the key table owns the key, D-200).
  useKeys({ search: () => search.current?.focus() });

  // ---- Menus: the selection when the row is in it, otherwise the row alone ----
  const live = useRef({ selected, sel });
  live.current = { selected, sel };
  const targetsFor = useCallback((row: T): readonly T[] => (live.current.sel.has(getId(row)) ? live.current.selected : [row]), [getId]);
  const ensureSelected = useCallback(
    (row: T) => {
      const s = live.current.sel;
      if (s.has(getId(row))) s.setFocus(getId(row));
      else s.select(getId(row));
    },
    [getId],
  );

  // ---- Keyboard ----
  const pageSize = () => {
    const rowH = scroller.current?.querySelector<HTMLElement>(".rd-row")?.offsetHeight ?? 0;
    return Math.max(1, Math.floor((scroller.current?.clientHeight ?? 0) / (rowH || 1)) - 1);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.defaultPrevented || e.nativeEvent.isComposing) return;
    // A menu portalled out of a row still bubbles its keys through the React tree: they are not ours.
    if (!e.currentTarget.contains(e.target as Node)) return;
    const target = e.target as HTMLElement;
    if (typing(target) || target.closest('[role="menu"], [role="dialog"], [role="alertdialog"]')) return;
    const mod = e.metaKey || e.ctrlKey;
    const inList = !!target.closest(".rd-rows");
    const inRead = !!target.closest(".rd-read");
    const onRow = target.closest("[data-row-id]") === target;
    const go = (delta: number, mode: "follow" | "focus" | "extend") => {
      e.preventDefault();
      if (inList) armFocus();
      sel.move(delta, mode);
    };
    const jump = (i: number) => {
      e.preventDefault();
      armFocus();
      sel.moveTo(i, e.shiftKey ? "extend" : mod ? "focus" : "follow");
    };
    switch (e.key) {
      case "j":
      case "J":
        if (!mod && !e.altKey && (inList || inRead)) go(1, "follow");
        return;
      case "k":
      case "K":
        if (!mod && !e.altKey && (inList || inRead)) go(-1, "follow");
        return;
      case "ArrowDown":
        if (inList) go(1, e.shiftKey ? "extend" : mod ? "focus" : "follow");
        return;
      case "ArrowUp":
        if (inList) go(-1, e.shiftKey ? "extend" : mod ? "focus" : "follow");
        return;
      case "Home":
        if (inList) jump(0);
        return;
      case "End":
        if (inList) jump(rows.length - 1);
        return;
      case "PageDown":
        if (inList) go(pageSize(), e.shiftKey ? "extend" : "follow");
        return;
      case "PageUp":
        if (inList) go(-pageSize(), e.shiftKey ? "extend" : "follow");
        return;
      case "Enter": {
        if (!onRow || !sel.focusId || mod || e.shiftKey || e.altKey) return;
        const row = byId.get(sel.focusId);
        if (row) {
          e.preventDefault();
          open(row);
        }
        return;
      }
      case " ":
        if (!onRow || !sel.focusId) return;
        e.preventDefault();
        sel.toggle(sel.focusId);
        return;
      case "a":
      case "A":
        if (inList && mod && !e.shiftKey && !e.altKey) {
          e.preventDefault();
          sel.selectAll();
        }
        return;
      case "Escape":
        // One depth up: the reading pane gives the focus back to the list (a phone's pane closes), a selection of several clears,
        // then an open message closes, and only then the list lets go of the keys (D-128).
        if (inRead) {
          e.preventDefault();
          e.stopPropagation();
          if (narrow) setOpened(false);
          focusRow();
        } else if (sel.count > 1) {
          e.preventDefault();
          e.stopPropagation();
          sel.clear();
        } else if (opened) {
          e.preventDefault();
          e.stopPropagation();
          setOpened(false);
        } else {
          target.blur();
        }
        return;
    }
  };
  // On a phone the back button is outside the reader, in the header: Esc closes the message from anywhere that is not typing.
  useEffect(() => {
    if (!present || !backOn) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || e.isComposing || typing(e.target) || layerOpen() || root.current?.contains(e.target as Node)) return;
      e.preventDefault();
      setOpened(false);
      focusRow();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [present, backOn]);

  const onRowClick = (e: MouseEvent<HTMLDivElement>, row: T) => {
    const id = getId(row);
    if (e.shiftKey) sel.range(id);
    else if (e.metaKey || e.ctrlKey) sel.toggle(id);
    else {
      sel.select(id);
      setOpened(true);
    }
  };

  // ---- The list's width: resizable, remembered, clamped by the canvas (the CSS clamps too, so a narrow window never breaks) ----
  const widthKey = `${storageKey}:w`;
  const [listW, setListW] = useState<number | null>(() => readWidth(widthKey));
  const changeWidth = useCallback(
    (next: number | null) => {
      setListW(next);
      try {
        if (next === null) window.localStorage.removeItem(widthKey);
        else window.localStorage.setItem(widthKey, String(next));
      } catch {
        /* storage blocked: the width lasts until reload */
      }
    },
    [widthKey],
  );

  const tabId = sel.focusId !== null && byId.has(sel.focusId) ? sel.focusId : (order[0] ?? null);
  const current = sources.find((s) => s.id === source) ?? sources[0];
  const style = { "--rd-list-w": listW ? `${listW}px` : undefined } as CSSProperties;
  const view = backOn || (narrow && !!reading) ? "reading" : "list";
  const tools = toolbar.map((id) => all.find((a) => a.id === id)).filter((a): a is Action<T> => a !== undefined);

  const renderRow = (row: T) => {
    const id = getId(row);
    const isSelected = sel.has(id);
    const isUnread = unread?.(row) ?? false;
    const targets = targetsFor(row);
    const heading = targets.length > 1 ? t.selectedCount(targets.length) : subject(row);
    return (
      <ContextMenu key={id} title={subject(row)} heading={heading} items={() => actionMenuItems(all, targetsFor(row), { locale })} onOpenAt={() => ensureSelected(row)}>
        <div
          role="option"
          className="rd-row"
          data-row-id={id}
          data-selected={isSelected ? "" : undefined}
          data-unread={isUnread ? "" : undefined}
          aria-selected={isSelected}
          tabIndex={id === tabId ? 0 : -1}
          onClick={(e) => onRowClick(e, row)}
          onDoubleClick={() => open(row)}
          onFocus={(e) => {
            if (e.target === e.currentTarget) sel.setFocus(id);
          }}
        >
          <span className="rd-flag">
            {isUnread ? (
              <>
                <StatusGlyph glyph="mail" size="md" tone="neutral" />
                <span className="sr-only">{p.readerUnread}</span>
              </>
            ) : null}
          </span>
          <span className="rd-main">
            <span className="rd-top">
              <span className="rd-sender">{sender(row)}</span>
              <span className="t-meta t-num rd-time">{f.rowTime(at(row))}</span>
            </span>
            <span className="t-meta rd-sub">
              <span className="rd-sub-text">
                <span className="rd-subject">{subject(row)}</span>
                {preview ? <span className="rd-preview">{preview(row)}</span> : null}
              </span>
              {attachment?.(row) ? (
                <span className="rd-clip" role="img" aria-label={p.readerAttachment}>
                  <Icon glyph="attach" size="sm" />
                </span>
              ) : null}
            </span>
          </span>
        </div>
      </ContextMenu>
    );
  };

  const twin = (
    <div className="rd-twin" aria-hidden="true">
      {Array.from({ length: skeletonRows }, (_, i) => (
        <div className="rd-row" key={i}>
          <span className="rd-flag" />
          <span className="rd-main">
            <span className="rd-top">
              <Skeleton inline="42%" block={lineOf("body")} />
              <Skeleton inline="2.5rem" block={lineOf("meta")} />
            </span>
            <span className="rd-sub">
              <Skeleton inline="78%" block={lineOf("meta")} />
            </span>
          </span>
        </div>
      ))}
    </div>
  );

  const sourceMenu = (
    <Menu
      title={p.readerPickSource}
      align="start"
      items={sources.map((s) => ({ id: s.id, label: s.label, glyph: s.id === source ? ("check" as const) : undefined, run: () => onSource(s.id) }))}
      trigger={
        <button type="button" className="ctl rd-source-pick" aria-label={`${p.readerPickSource}: ${current.label}`}>
          <Icon glyph={current.glyph} size="md" />
          <span className="rd-source-pick-label">{current.label}</span>
          <Icon glyph="chevron-down" size="sm" />
        </button>
      }
    />
  );

  return (
    <div
      ref={root}
      className={cx("rd", className)}
      data-reader=""
      data-narrow={narrow ? "" : undefined}
      data-view={view}
      data-state={state}
      style={style}
      onKeyDown={onKeyDown}
    >
      {backOn && reading ? (
        <HeaderSlot slot="title">
          <div className="rp-headline">
            <IconButton glyph="arrow-left" label={p.readerBack(label)} keys="escape" size="xl" onClick={close} />
            <h1 className="t-title rp-title">{label}</h1>
          </div>
        </HeaderSlot>
      ) : null}
      <div className="rd-body">
        {narrow ? null : (
          <nav className="rd-sources s-1" aria-label={p.readerSources}>
            <ul className="rd-source-list">
              {sources.map((s) => (
                <li key={s.id}>
                  <button type="button" className="ctl rd-source" aria-current={s.id === source ? "true" : undefined} data-current={s.id === source ? "" : undefined} onClick={() => onSource(s.id)}>
                    <span className="rd-source-glyph" aria-hidden="true"><Icon glyph={s.glyph} size="md" /></span>
                    <span className="rd-source-label" data-label={s.label}>{s.label}</span>
                    {s.count ? <span className="t-meta t-num rd-source-count">{f.int(s.count)}</span> : null}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        )}

        <section className="rd-list" aria-label={label} data-pane="list">
          <div className="rd-list-head">
            {narrow ? sourceMenu : null}
            <div className="rd-search" role="search">
              <Icon glyph="search" size="md" />
              <input
                ref={search}
                className="field"
                type="search"
                value={query}
                placeholder={p.readerSearchPlaceholder}
                aria-label={p.readerSearch}
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => onQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Escape") return;
                  // Esc goes up one layer: first the text, then the field (D-128).
                  e.stopPropagation();
                  if (query) onQuery("");
                  else {
                    search.current?.blur();
                    focusRow();
                  }
                }}
              />
              {query ? <IconButton glyph="close" label={p.readerSearchClear} size="md" className="rd-search-clear" onClick={() => { onQuery(""); search.current?.focus(); }} /> : null}
            </div>
            {narrow ? null : (
              // While the first load runs there is no count to give: it holds its place as a bar, never "0 berichten".
              <span className="t-meta t-num rd-count" role={loading ? undefined : "status"} aria-hidden={loading || undefined}>
                {loading ? <Skeleton inline="9ch" /> : f.counted(rows.length, noun)}
              </span>
            )}
          </div>
          <div className="rd-list-body">
            <div ref={scroller} className="rd-scroll" data-scroll="reader-list">
              {failed ? (
                <ResultFace kind={state as ResultKind} {...result} />
              ) : (
                <ReadState pending={loading} skeleton={twin}>
                  {rows.length === 0 ? (
                    <EmptyState title={empty?.title ?? t.emptyList} action={empty?.action} />
                  ) : (
                    <div className="rd-rows" role="listbox" aria-label={label} aria-multiselectable="true">
                      {rows.map(renderRow)}
                    </div>
                  )}
                </ReadState>
              )}
            </div>
          </div>
          {narrow ? null : <ListResizer root={root} width={listW} onChange={changeWidth} label={p.readerResize} />}
        </section>

        <section className="rd-read" aria-label={p.readerPane} data-pane="reading">
          {loading ? (
            <ReadingTwin />
          ) : reading ? (
            <>
              <header className="rd-read-head">
                <h2 ref={head} className="t-heading rd-read-title" tabIndex={-1}>{subject(reading)}</h2>
                <div className="rd-tools" role="toolbar" aria-label={p.readerToolbar}>
                  {tools.map((a) => (
                    <IconButton
                      key={a.id}
                      glyph={a.glyph}
                      label={a.label}
                      keys={a.keys ?? a.shownKeys}
                      size="lg"
                      data-tool={a.id}
                      disabledReason={actionReason(a as Action<unknown>, [reading], locale)}
                      onClick={() => runAction(a, [reading])}
                    />
                  ))}
                  <span className="rd-tools-end">
                    <Menu
                      title={t.rowActions}
                      heading={subject(reading)}
                      items={() => actionMenuItems(all, [reading], { locale })}
                      trigger={<IconButton glyph="more" label={t.moreActions} size="lg" />}
                    />
                  </span>
                </div>
              </header>
              <div ref={readScroll} className="rd-read-scroll" data-scroll="reader-message" tabIndex={0} role="region" aria-label={subject(reading)}>
                <div className="rd-body-pad" key={getId(reading)}>
                  {messageLoading === undefined ? (
                    message(reading)
                  ) : (
                    <ReadState pending={messageLoading} skeleton={<MessageTwin />}>
                      {message(reading)}
                    </ReadState>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="result-face rd-empty" role="status">
              <Icon glyph={emptyGlyph} size="2xl" />
              <p className="t-strong">{selected.length > 1 ? t.selectedCount(selected.length) : p.readerEmptyTitle}</p>
              {rows.length > 0 && !failed ? <p className="t-meta">{selected.length > 1 ? p.readerManyLine : p.readerEmptyLine}</p> : null}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

/** The list's drag handle: a separator on the list's end edge. Arrow keys, Home and End resize, Enter and a double click reset (like the inspector's). */
function ListResizer({ root, width, onChange, label }: { root: RefObject<HTMLDivElement | null>; width: number | null; onChange(width: number | null): void; label: string }) {
  const handle = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; w: number; min: number; max: number } | null>(null);
  const [bounds, setBounds] = useState({ min: 0, max: 0, now: 0 });

  const limits = useCallback(() => {
    const el = root.current;
    if (!el) return { min: 0, max: 0 };
    const min = measure(el, "var(--shell-pane-min)");
    const room = el.clientWidth - measure(el, "var(--rd-sources-w)") - measure(el, "var(--rd-read-min)");
    return { min, max: Math.max(min, Math.min(measure(el, "var(--shell-pane-max)"), room)) };
  }, [root]);
  const clamp = (w: number, min: number, max: number) => Math.min(max, Math.max(min, w));

  useLayoutEffect(() => {
    const list = handle.current?.parentElement;
    if (!list) return;
    const read = () => {
      const l = limits();
      setBounds({ min: Math.round(l.min), max: Math.round(l.max), now: Math.round(list.getBoundingClientRect().width) });
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(list);
    return () => ro.disconnect();
  }, [limits, width]);

  const reset = () => {
    root.current?.style.removeProperty("--rd-list-w");
    onChange(null);
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const list = handle.current?.parentElement;
    if (!list) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, x: e.clientX, w: list.getBoundingClientRect().width, ...limits() };
    handle.current?.setAttribute("data-dragging", "");
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    // Straight onto the reader, so a drag never re-renders React; the release commits the number.
    root.current?.style.setProperty("--rd-list-w", `${clamp(d.w + (e.clientX - d.x), d.min, d.max)}px`);
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    handle.current?.removeAttribute("data-dragging");
    onChange(Math.round(clamp(d.w + (e.clientX - d.x), d.min, d.max)));
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const list = handle.current?.parentElement;
    const el = root.current;
    if (!list || !el) return;
    if (e.key === "Enter") {
      e.preventDefault();
      reset();
      return;
    }
    const { min, max } = limits();
    const now = list.getBoundingClientRect().width;
    const step = measure(el, "var(--space-4)");
    const next = e.key === "ArrowRight" ? now + step : e.key === "ArrowLeft" ? now - step : e.key === "Home" ? min : e.key === "End" ? max : null;
    if (next === null) return;
    e.preventDefault();
    onChange(Math.round(clamp(next, min, max)));
  };
  return (
    <div
      ref={handle}
      className="rd-sep"
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuemin={bounds.min}
      aria-valuemax={bounds.max}
      aria-valuenow={bounds.now}
      tabIndex={0}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={key}
      onDoubleClick={reset}
    />
  );
}

/** The reading pane while the first load runs: the head and the body as bars in the real boxes (D-091). */
function ReadingTwin() {
  return (
    <div className="rd-read-twin" aria-hidden="true">
      <div className="rd-read-head">
        <div className="rd-read-title"><Skeleton inline="55%" block={lineOf("heading")} /></div>
        <div className="rd-tools">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} inline="var(--control-h)" block="var(--control-h)" radius="sm" />
          ))}
        </div>
      </div>
      <div className="rd-read-scroll">
        <div className="rd-body-pad"><MessageTwin /></div>
      </div>
    </div>
  );
}

/** The body of a message as bars: a sender line, then a few lines of text. */
function MessageTwin() {
  return (
    <div className="rd-msg-twin" aria-hidden="true">
      <div className="rd-msg-twin-head">
        <Skeleton inline="var(--size-avatar-md)" block="var(--size-avatar-md)" radius="pill" />
        <div className="rd-msg-twin-lines">
          <Skeleton inline="30%" block={lineOf("strong")} />
          <Skeleton inline="45%" block={lineOf("meta")} />
        </div>
      </div>
      {[92, 100, 84, 96, 60].map((w, i) => (
        <Skeleton key={i} inline={`${w}%`} block={lineOf("body")} />
      ))}
    </div>
  );
}
