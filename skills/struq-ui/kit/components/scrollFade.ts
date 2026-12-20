// struq-ui kit: components/scrollFade.ts
// Implements D-236 (a scroll region with more content past an edge fades its last --size-fade-edge into its surface
// with a mask; an edge already reached does not fade; no counter, no visible scrollbar needed, no layout change).
// The hook only writes data-fade ("top", "bottom", "both" or "") on the element, straight onto the DOM so a scroll
// never re-renders React; kit.css owns the mask. It reads the scroll position and re-reads whenever the region or
// anything inside it changes size.

import { useLayoutEffect, type RefObject } from "react";

export type ScrollFade = "top" | "bottom" | "both" | "";

/** How close to an edge still counts as "at the edge", in px, so a fractional scroll position never leaves a sliver. */
const AT_EDGE = 1;

export function readScrollFade(el: HTMLElement): ScrollFade {
  const top = el.scrollTop > AT_EDGE;
  const bottom = el.scrollTop + el.clientHeight < el.scrollHeight - AT_EDGE;
  return top && bottom ? "both" : top ? "top" : bottom ? "bottom" : "";
}

export function useScrollFade(ref: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const next = readScrollFade(el);
      if (el.dataset.fade !== next) el.dataset.fade = next;
    };
    const ro = new ResizeObserver(update);
    const watch = () => {
      ro.disconnect();
      ro.observe(el);
      for (const child of Array.from(el.children)) ro.observe(child);
    };
    // A turn or a section arriving changes what is inside the region: watch the new children too.
    const mo = new MutationObserver(() => {
      watch();
      update();
    });
    mo.observe(el, { childList: true });
    el.addEventListener("scroll", update, { passive: true });
    watch();
    update();
    return () => {
      ro.disconnect();
      mo.disconnect();
      el.removeEventListener("scroll", update);
    };
  }, [ref]);
}
