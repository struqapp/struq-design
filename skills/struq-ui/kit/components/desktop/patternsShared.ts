// struq-ui kit: components/desktop/patternsShared.ts
// The few helpers the reader, the entity cards and the week agenda share (D-269). They reuse the list layer's own parts (the
// selection hook, the action registry, the context menu) and add only what those do not carry: the built-in "open" action, the
// "is a field typing" guard, and measuring a container against a length token before paint.

import { useLayoutEffect, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import type { Action } from "../keys";

/** True while a text field, a select or an editable region has the key (bare letters are dead there, D-200). */
export const typing = (el: EventTarget | null): boolean => {
  const n = el as HTMLElement | null;
  if (!n?.tagName) return false;
  if (n.isContentEditable || n.tagName === "TEXTAREA" || n.tagName === "SELECT") return true;
  return n.tagName === "INPUT" && !["button", "checkbox", "radio", "range", "submit", "reset"].includes((n as HTMLInputElement).type);
};

/** A layer above the page (a menu, a dialog, a popover) owns the key: the pattern behind it does not act (D-079). */
export const layerOpen = (): boolean => !!document.querySelector('[role="menu"], [role="dialog"], [role="alertdialog"], [data-radix-popper-content-wrapper]');

export const escapeId = (id: string): string => (typeof CSS !== "undefined" && CSS.escape ? CSS.escape(id) : id.replace(/["\\]/g, "\\$&"));

/** A length token such as "var(--rd-wide)" in px, measured where it is used. */
export function measure(host: HTMLElement, length: string): number {
  const probe = document.createElement("div");
  probe.style.cssText = `position:absolute;visibility:hidden;pointer-events:none;block-size:0;inline-size:${length}`;
  host.appendChild(probe);
  const w = probe.getBoundingClientRect().width;
  probe.remove();
  return w;
}

/**
 * Whether the element is narrower than a length token, measured from its own box (never the window), read before paint and again in
 * the frame a resize is seen, so the layout never shows one frame at the wrong width (D-092, D-264). `settled` is false only in the
 * first commit, before that first read: an effect that depends on the width waits for it.
 */
export function useNarrower(ref: RefObject<HTMLElement | null>, length: string): { narrow: boolean; settled: boolean } {
  const [state, setState] = useState({ narrow: false, settled: false });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => el.getBoundingClientRect().width < measure(el, length) - 0.5;
    setState({ narrow: read(), settled: true });
    const ro = new ResizeObserver(() => {
      const next = read();
      flushSync(() => setState((s) => (s.narrow === next ? s : { narrow: next, settled: true })));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, length]);
  return state;
}

/**
 * The pattern's own first action, the same one ListInspector adds: Enter (and a double click) open the item, and the menus and the
 * palette show the same verb. A pattern never declares it for you.
 */
export const openAction = <T,>(label: string, group: string | undefined, run: (row: T) => void): Action<T> => ({
  id: "open",
  label,
  glyph: "external",
  shownKeys: "enter",
  applies: "one",
  group,
  section: "open",
  run: (rows) => run(rows[0]),
});
