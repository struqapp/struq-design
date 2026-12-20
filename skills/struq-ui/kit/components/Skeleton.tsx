// struq-ui kit: components/Skeleton.tsx
// Implements D-091 (a skeleton twin fills the exact final box: hidden for 200ms, shown at least 300ms, crossfaded in
// place; the fill is static, a slow breathe is allowed and is off under reduced motion) and D-095 (refetch keeps old
// data on screen; the skeleton is only for the first load). See references/layout-stability.md section 3.

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { motion as m } from "../generated/tokens";
import { cx } from "./util";

/** 200ms hidden, then 300ms minimum visible (D-091). Returns whether the skeleton layer is shown. */
export function useDelayedFlag(active: boolean, delay: number = m.skeleton.delay, minShow: number = m.skeleton.minShow): boolean {
  const [shown, setShown] = useState(false);
  const since = useRef(0);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    if (active && !shown) {
      t = setTimeout(() => {
        since.current = performance.now();
        setShown(true);
      }, delay);
    } else if (!active && shown) {
      t = setTimeout(() => setShown(false), Math.max(0, minShow - (performance.now() - since.current)));
    }
    return () => clearTimeout(t);
  }, [active, shown, delay, minShow]);
  return shown;
}

/**
 * The height of one line of a type role, from the tokens: its size times its unitless line height. Use it for the `block`
 * of a bar that stands for text, so the twin is as tall as the text it replaces: `block={lineOf("meta")}`. (A bare
 * `var(--text-meta-line)` is a ratio, not a length, so a bar sized with it collapses to nothing.)
 */
export const lineOf = (role: "display" | "title" | "heading" | "figure" | "body" | "strong" | "meta" | "label") =>
  `calc(var(--text-${role}-size) * var(--text-${role}-line))`;

/** One bar of a twin. Give it the same size props as the real element it stands for. */
export function Skeleton({ inline, block, radius = "xs", className }: { inline?: string | number; block?: string | number; radius?: "xs" | "sm" | "md" | "pill"; className?: string }) {
  const style: CSSProperties = { inlineSize: inline, blockSize: block ?? "1lh", borderRadius: `var(--radius-${radius})` };
  return <span className={cx("skeleton-line", className)} style={style} aria-hidden="true" />;
}

/** A twin of a list: the row component n times, so the twin is as tall as the loaded list. */
export function SkeletonRows({ count, row }: { count: number; row: (i: number) => ReactNode }) {
  return <>{Array.from({ length: count }, (_, i) => <div key={i}>{row(i)}</div>)}</>;
}

/**
 * One box, two layers, crossfade in place. Both layers share one grid cell, so the cell is as large as the larger
 * layer and nothing shifts when the skeleton leaves. Content is inert while it is not the visible layer.
 */
export function ReadState({ pending, skeleton, children, className }: { pending: boolean; skeleton: ReactNode; children: ReactNode; className?: string }) {
  const skeletonOn = useDelayedFlag(pending);
  const contentOn = !pending && !skeletonOn;
  return (
    <div className={cx("read-state", className)} aria-busy={pending || undefined} data-breathe="">
      <div data-layer="content" data-on={contentOn} inert={!contentOn}>
        {children}
      </div>
      <div data-layer="skeleton" data-on={skeletonOn} aria-hidden="true">
        {skeleton}
      </div>
    </div>
  );
}
