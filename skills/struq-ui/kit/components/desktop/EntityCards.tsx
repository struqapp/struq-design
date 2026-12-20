// struq-ui kit: components/desktop/EntityCards.tsx
// Implements D-269 (2): entity cards for when there is no table to scan (clients, documents, projects), drawn from the reference CRM's
// documents screen in the canon's tokens. A responsive grid of cards; each card is the identity
// mark (the kit Avatar, a rounded square for a company, round for a person, D-031), the name in strong, one count in meta, at most
// two state words (a glyph plus the word, D-029) and a date at the bottom right. D-265: the name is the one emphasis; the count,
// the words and the date read at meta weight.
// The number of cards per row comes from the grid's own container width (container queries in desktop.css, never the viewport),
// and the keyboard reads that number back from the computed grid, so Up and Down step a whole row at any width. The model is the
// list's (D-255): a card takes focus and selects (arrows, j and k; Shift extends; Space toggles; Mod+A selects all), Enter and a
// double click open, Esc clears the selection and then lets go; the one action list feeds the card's menu button, its right-click
// menu (grouped, D-260), the palette and the keys. A card's menu button shows on hover, focus and selection, and always on a touch
// screen, where a long press opens the same items in a sheet (D-163). The loading twin is the same grid in the same cards (D-091);
// nothing in a card changes size when its data arrives, because the state row and the date row are always there (D-092).

import { useCallback, useMemo, useRef, type KeyboardEvent, type MouseEvent } from "react";
import { isDev } from "../../env";
import type { Format } from "../../format";
import { Avatar } from "../Avatar";
import { IconButton } from "../IconButton";
import { useActions, type Action } from "../keys";
import { Menu } from "../Menu";
import { EmptyState, ResultFace, type ResultAction, type ResultFaceProps, type ResultKind } from "../ResultFace";
import { lineOf, ReadState, Skeleton } from "../Skeleton";
import { Mark } from "../StatusGlyph";
import { useFormat } from "../useFormat";
import { cx, useLocale } from "../util";
import { actionMenuItems } from "./actionMenu";
import { ContextMenu } from "./ContextMenu";
import { desktopCopy } from "./copy";
import { escapeId, openAction, typing } from "./patternsShared";
import { patternsCopy } from "./patternsCopy";
import { useListSelection } from "./useListSelection";

/** A card shows at most this many state words (D-269). */
export const CARD_STATES = 2;

export type EntityCardsState = "ready" | "loading" | ResultKind;

export type EntityCardsProps<T> = {
  /** The grid's accessible name: "Klanten". */
  label: string;
  rows: readonly T[];
  getId(row: T): string;
  /** The name, in strong. It is also what the menus open under. */
  name(row: T): string;
  /** "company" (a rounded square, the default, D-031) or "person" (round). */
  kind?: "company" | "person";
  /** What the identity colour is keyed on, when it is not the name (an id). */
  keyOf?(row: T): string;
  /** One count in meta: "2 bestanden", "Nog leeg". The caller writes it through the format module's `counted`. */
  meta(row: T): string;
  /** The date at the bottom right, written through the format module's `date`. Leave it out, or return null, and the corner stays empty. */
  date?(row: T): Date | null | undefined;
  /** Up to two registry meaning ids shown as a glyph plus a word at the bottom left, most urgent first. */
  states?(row: T): readonly string[];
  /** The one action list (D-255). An "Openen" action (Enter) is added for you. */
  actions: readonly Action<T>[];
  actionGroup?: string;
  /** Enter, a double click or the "Openen" menu item. */
  onOpen?(row: T): void;
  state?: EntityCardsState;
  /** The empty face for a ready grid without cards: one line and at most one action (D-125). */
  empty?: { title: string; action?: ResultAction };
  result?: Omit<ResultFaceProps, "kind">;
  /** How many twin cards the loading state draws: the last known count. Default 8. */
  skeletonCards?: number;
  /** The formatter for the date. Default: the active locale's. An app that freezes time passes its own. */
  format?: Format;
  className?: string;
};

export function EntityCards<T>(props: EntityCardsProps<T>) {
  const { label, rows, getId, name, kind = "company", keyOf, meta, date, states, actions, actionGroup, onOpen, state = "ready", empty, result, skeletonCards = 8, format, className } = props;
  const locale = useLocale();
  const t = desktopCopy[locale];
  const p = patternsCopy[locale];
  const own = useFormat();
  const f = format ?? own;
  const grid = useRef<HTMLDivElement>(null);

  const order = useMemo(() => rows.map(getId), [rows, getId]);
  const sel = useListSelection(order);
  const byId = useMemo(() => new Map(rows.map((r) => [getId(r), r])), [rows, getId]);
  const selected = useMemo(() => sel.ids.map((id) => byId.get(id)).filter((r): r is T => r !== undefined), [sel.ids, byId]);
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;

  // The one registry: the menu button, the right-click menu, the palette and the keys read it (D-255).
  const all = useMemo<readonly Action<T>[]>(
    () => [openAction<T>(t.open, actionGroup, (r) => onOpenRef.current?.(r)), ...actions.map((a) => ({ ...a, section: a.section ?? "edit" }))],
    [actions, t.open, actionGroup],
  );
  useActions(all, { targets: () => selectedRef.current, group: actionGroup });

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

  // A key move is applied on the next render; the focus follows it there, in the same frame.
  const focusNow = (id: string | null) => {
    if (id === null) return;
    const el = grid.current?.querySelector<HTMLElement>(`[data-row-id="${escapeId(id)}"]`);
    if (!el) return;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: "nearest" });
  };
  // The cards per row, read back from the grid the container query laid out (D-269).
  const perRow = () => {
    const g = grid.current;
    return g ? Math.max(1, getComputedStyle(g).gridTemplateColumns.split(" ").filter(Boolean).length) : 1;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.defaultPrevented || e.nativeEvent.isComposing) return;
    if (!e.currentTarget.contains(e.target as Node)) return;
    const target = e.target as HTMLElement;
    if (typing(target) || target.closest('[role="menu"], [role="dialog"], [role="alertdialog"]')) return;
    const mod = e.metaKey || e.ctrlKey;
    const onCard = target.closest("[data-row-id]") === target;
    const mode = e.shiftKey ? "extend" : mod ? "focus" : "follow";
    const go = (delta: number, m: "follow" | "focus" | "extend" = mode) => {
      e.preventDefault();
      sel.move(delta, m);
      requestAnimationFrame(() => focusNow(live.current.sel.focusId));
    };
    const jump = (i: number) => {
      e.preventDefault();
      sel.moveTo(i, mode);
      requestAnimationFrame(() => focusNow(live.current.sel.focusId));
    };
    switch (e.key) {
      case "ArrowRight":
        return go(1);
      case "ArrowLeft":
        return go(-1);
      case "ArrowDown":
        return go(perRow());
      case "ArrowUp":
        return go(-perRow());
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
      case "Enter": {
        if (!onCard || !sel.focusId || mod || e.shiftKey || e.altKey) return;
        const row = byId.get(sel.focusId);
        if (row) {
          e.preventDefault();
          onOpen?.(row);
        }
        return;
      }
      case " ":
        if (!onCard || !sel.focusId) return;
        e.preventDefault();
        sel.toggle(sel.focusId);
        return;
      case "a":
      case "A":
        if (mod && !e.shiftKey && !e.altKey) {
          e.preventDefault();
          sel.selectAll();
        }
        return;
      case "Escape":
        // One depth up: the selection clears, then the grid lets go of the keys (D-128).
        if (sel.count > 0) {
          e.preventDefault();
          e.stopPropagation();
          sel.clear();
        } else target.blur();
        return;
    }
  };

  const onCardClick = (e: MouseEvent<HTMLDivElement>, row: T) => {
    if ((e.target as HTMLElement).closest("[data-row-ignore]")) return;
    const id = getId(row);
    if (e.shiftKey) sel.range(id);
    else if (e.metaKey || e.ctrlKey) sel.toggle(id);
    else sel.select(id);
  };

  const tabId = sel.focusId !== null && byId.has(sel.focusId) ? sel.focusId : (order[0] ?? null);
  const failed = state !== "ready" && state !== "loading";

  const renderCard = (row: T, i: number) => {
    const id = getId(row);
    const isSelected = sel.has(id);
    const title = name(row);
    const when = date?.(row);
    const marks = (states?.(row) ?? []).slice(0, CARD_STATES);
    if (isDev && (states?.(row).length ?? 0) > CARD_STATES) throw new Error(`EntityCards "${label}": "${title}" shows ${states?.(row).length} state words, at most ${CARD_STATES} (D-269)`);
    const targets = targetsFor(row);
    const heading = targets.length > 1 ? t.selectedCount(targets.length) : title;
    const menu = () => actionMenuItems(all, targetsFor(row), { locale });
    return (
      <ContextMenu key={id} title={title} heading={heading} items={menu} onOpenAt={() => ensureSelected(row)}>
        <div
          role="row"
          className="ec-card s-1"
          data-row-id={id}
          data-selected={isSelected ? "" : undefined}
          aria-selected={isSelected}
          aria-rowindex={i + 1}
          tabIndex={id === tabId ? 0 : -1}
          onClick={(e) => onCardClick(e, row)}
          onDoubleClick={(e) => {
            if (!(e.target as HTMLElement).closest("[data-row-ignore]")) onOpen?.(row);
          }}
          onFocus={(e) => {
            if (e.target === e.currentTarget) sel.setFocus(id);
          }}
        >
          <div role="gridcell" className="ec-cell">
            <div className="ec-head">
              <Avatar name={title} keyOf={keyOf?.(row)} kind={kind} size={32} />
              <div className="ec-id">
                <span className="t-strong ec-name">{title}</span>
                <span className="t-meta ec-meta">{meta(row)}</span>
              </div>
              <Menu
                title={t.rowActions}
                heading={heading}
                items={menu}
                trigger={<IconButton glyph="more" label={p.cardsActions} size="lg" tabIndex={-1} className="ec-menu-btn" data-row-ignore="" onPointerDown={() => ensureSelected(row)} />}
              />
            </div>
            <div className="ec-foot">
              <span className="ec-states">
                {marks.map((m) => (
                  <Mark key={m} meaning={m} />
                ))}
              </span>
              <span className="t-meta t-num ec-date">{when ? f.date(when) : null}</span>
            </div>
          </div>
        </div>
      </ContextMenu>
    );
  };

  const twin = (
    <div className="ec-grid ec-twin" aria-hidden="true">
      {Array.from({ length: skeletonCards }, (_, i) => (
        <div className="ec-card s-1" key={i}>
          <div className="ec-cell">
            <div className="ec-head">
              <Skeleton inline="var(--size-avatar-md)" block="var(--size-avatar-md)" radius="xs" />
              <div className="ec-id">
                <Skeleton inline="62%" block={lineOf("strong")} />
                <Skeleton inline="38%" block={lineOf("meta")} />
              </div>
            </div>
            <div className="ec-foot">
              <Skeleton inline="30%" block={lineOf("meta")} />
              <Skeleton inline="2.5rem" block={lineOf("meta")} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className={cx("ec", className)} data-entity-cards="" data-state={state}>
      {failed ? (
        <div className="ec-face">
          <ResultFace kind={state as ResultKind} {...result} />
        </div>
      ) : (
        <ReadState pending={state === "loading"} skeleton={twin}>
          {rows.length === 0 ? (
            <div className="ec-face">
              <EmptyState title={empty?.title ?? t.emptyList} action={empty?.action} />
            </div>
          ) : (
            <div ref={grid} className="ec-grid" role="grid" aria-label={label} aria-multiselectable="true" aria-rowcount={rows.length} onKeyDown={onKeyDown}>
              {rows.map(renderCard)}
            </div>
          )}
        </ReadState>
      )}
    </div>
  );
}
