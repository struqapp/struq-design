// struq-ui kit: components/desktop/useListSelection.ts
// Implements D-255 (lists take Shift and Ctrl/Cmd click and keyboard range selection) on top of D-122 (selected is one
// ground, never a second highlight). The selection is a set of ids, kept apart from the rows themselves, so a refetch
// that reorders or replaces rows keeps what the user picked and drops only what is gone (D-095). One id has focus (the
// roving tab stop), one is the anchor a Shift range grows from. Plain arrows move focus and select that row alone, like
// Finder and Mail; Ctrl/Cmd+arrows move focus only (then Space toggles); Shift+arrows grow the range from the anchor.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export type SelectMode = "follow" | "focus" | "extend";

export type ListSelection = {
  /** The selected ids, in list order. */
  ids: readonly string[];
  count: number;
  has(id: string): boolean;
  /** The row with the roving tab stop. */
  focusId: string | null;
  anchorId: string | null;
  /** The one id the inspector shows: the selected id when exactly one row is selected, otherwise null. */
  primaryId: string | null;
  /** Click: this row alone. */
  select(id: string): void;
  /** Ctrl/Cmd click and Space: add or remove this row. */
  toggle(id: string): void;
  /** Shift click: everything between the anchor and this row. */
  range(id: string): void;
  /** Move focus by rows. "follow" selects the row too, "extend" grows the range, "focus" only moves. */
  move(delta: number, mode: SelectMode): void;
  /** Jump to an index (Home, End, page keys). */
  moveTo(index: number, mode: SelectMode): void;
  selectAll(): void;
  clear(): void;
  setFocus(id: string): void;
};

type State = { selected: ReadonlySet<string>; anchor: string | null; focus: string | null };

const EMPTY: State = { selected: new Set(), anchor: null, focus: null };

/** The ids between two indexes, both ends included, whichever comes first. */
export function between(order: readonly string[], from: number, to: number): string[] {
  const lo = Math.max(0, Math.min(from, to));
  const hi = Math.min(order.length - 1, Math.max(from, to));
  return order.slice(lo, hi + 1);
}

/** Selection state for a list whose rows have these ids, in this order. */
export function useListSelection(order: readonly string[]): ListSelection {
  const [state, setState] = useState<State>(EMPTY);
  const orderRef = useRef(order);
  orderRef.current = order;

  // Rows that left the list leave the selection; focus falls to the row now at its place.
  useEffect(() => {
    setState((s) => {
      const known = new Set(order);
      const kept = [...s.selected].filter((id) => known.has(id));
      const focusGone = s.focus !== null && !known.has(s.focus);
      const anchorGone = s.anchor !== null && !known.has(s.anchor);
      if (kept.length === s.selected.size && !focusGone && !anchorGone) return s;
      return { selected: new Set(kept), anchor: anchorGone ? null : s.anchor, focus: focusGone ? null : s.focus };
    });
  }, [order]);

  const select = useCallback((id: string) => setState({ selected: new Set([id]), anchor: id, focus: id }), []);
  const toggle = useCallback(
    (id: string) =>
      setState((s) => {
        const next = new Set(s.selected);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return { selected: next, anchor: id, focus: id };
      }),
    [],
  );
  const range = useCallback((id: string) => {
    setState((s) => {
      const o = orderRef.current;
      const anchor = s.anchor && o.includes(s.anchor) ? s.anchor : (s.focus ?? id);
      return { selected: new Set(between(o, o.indexOf(anchor), o.indexOf(id))), anchor, focus: id };
    });
  }, []);
  const moveTo = useCallback((index: number, mode: SelectMode) => {
    setState((s) => {
      const o = orderRef.current;
      if (o.length === 0) return s;
      const id = o[Math.max(0, Math.min(o.length - 1, index))];
      if (mode === "focus") return { ...s, focus: id };
      if (mode === "follow") return { selected: new Set([id]), anchor: id, focus: id };
      const anchor = s.anchor && o.includes(s.anchor) ? s.anchor : (s.focus ?? id);
      return { selected: new Set(between(o, o.indexOf(anchor), o.indexOf(id))), anchor, focus: id };
    });
  }, []);
  const move = useCallback(
    (delta: number, mode: SelectMode) => {
      const o = orderRef.current;
      setState((s) => {
        if (o.length === 0) return s;
        const at = s.focus ? o.indexOf(s.focus) : -1;
        const index = at < 0 ? (delta > 0 ? 0 : o.length - 1) : Math.max(0, Math.min(o.length - 1, at + delta));
        const id = o[index];
        if (mode === "focus") return { ...s, focus: id };
        if (mode === "follow") return { selected: new Set([id]), anchor: id, focus: id };
        const anchor = s.anchor && o.includes(s.anchor) ? s.anchor : (s.focus ?? id);
        return { selected: new Set(between(o, o.indexOf(anchor), index)), anchor, focus: id };
      });
    },
    [],
  );
  const selectAll = useCallback(() => setState((s) => ({ selected: new Set(orderRef.current), anchor: orderRef.current[0] ?? null, focus: s.focus ?? orderRef.current[0] ?? null })), []);
  const clear = useCallback(() => setState((s) => (s.selected.size === 0 && s.anchor === null ? s : { selected: new Set(), anchor: null, focus: s.focus })), []);
  const setFocus = useCallback((id: string) => setState((s) => (s.focus === id ? s : { ...s, focus: id })), []);

  const ids = useMemo(() => order.filter((id) => state.selected.has(id)), [order, state.selected]);
  return useMemo<ListSelection>(
    () => ({
      ids,
      count: ids.length,
      has: (id) => state.selected.has(id),
      focusId: state.focus,
      anchorId: state.anchor,
      primaryId: ids.length === 1 ? ids[0] : null,
      select,
      toggle,
      range,
      move,
      moveTo,
      selectAll,
      clear,
      setFocus,
    }),
    [ids, state, select, toggle, range, move, moveTo, selectAll, clear, setFocus],
  );
}
