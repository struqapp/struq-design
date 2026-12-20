// struq-ui kit: components/SwipeRow.tsx
// Implements D-163 (a swipe row, touch only: a reveal of 56, commit at half the row or 0.5px per ms, action width at
// least 72, at most 3 actions, a full swipe commits only the leading safe action; every swipe action also exists as a
// button with the same words, here the overflow menu) and D-167 (one threshold haptic when the full swipe will commit,
// a success haptic when it runs; web vibration only on Android Chrome). The leading action is the safe one (done,
// archive) and a swipe to the right commits it; trailing actions open on a swipe to the left and need a tap, so a
// destructive action is never one slip away (D-217: it is reversible by undo or it holds). A pointer that is not touch
// never swipes. Release uses the snap spring; reduced motion jumps. See references/interactions.md section 4.

import { animate, motion, useMotionValue } from "motion/react";
import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import { gesture } from "../generated/tokens";
import type { GlyphName } from "../meanings";
import { springs, useReducedMotionSafe } from "../motion";
import { copy } from "./copy";
import { haptic } from "./haptics";
import { Icon } from "./Icon";
import { IconButton } from "./IconButton";
import { Menu, type MenuItem } from "./Menu";
import { cx, useCoarsePointer, useLocale } from "./util";

const g = gesture.swipeRow;

export type SwipeAction = {
  id: string;
  label: string;
  glyph: GlyphName;
  run(): void;
  /** danger paints the revealed button with the danger fill; primary with the ink fill. */
  tone?: "neutral" | "danger" | "primary";
};

export type SwipeRowProps = {
  children: ReactNode;
  /** The one safe action, revealed by a swipe to the right and committed by a full swipe. */
  leading?: SwipeAction;
  /** Revealed by a swipe to the left; each needs a tap. With `leading`, at most 3 actions in total (D-163). */
  trailing?: readonly SwipeAction[];
  /** Accessible name for the overflow button: "Acties voor Dakrenovatie". */
  rowLabel: string;
  className?: string;
};

type Gesture = { id: number; x0: number; y0: number; base: number; lastX: number; lastT: number; v: number; active: boolean; crossed: boolean };

export function SwipeRow({ children, leading, trailing = [], rowLabel, className }: SwipeRowProps) {
  const t = copy[useLocale()];
  const touch = useCoarsePointer();
  const reduced = useReducedMotionSafe();
  const x = useMotionValue(0);
  const box = useRef<HTMLDivElement>(null);
  const gest = useRef<Gesture | null>(null);
  const [open, setOpen] = useState<"leading" | "trailing" | null>(null);
  const total = (leading ? 1 : 0) + trailing.length;
  if (total > g.maxActions) throw new Error(`SwipeRow "${rowLabel}": ${total} actions exceeds ${g.maxActions} (D-163)`);

  const leadW = leading ? g.actionMinWidth : 0;
  const trailW = trailing.length * g.actionMinWidth;
  const items: MenuItem[] = [...(leading ? [leading] : []), ...trailing].map((a) => ({ id: a.id, label: a.label, glyph: a.glyph, run: a.run, danger: a.tone === "danger" }));

  const to = (target: number, after?: () => void) => {
    if (reduced) {
      x.set(target);
      after?.();
      return;
    }
    animate(x, target, { ...springs.snap, onComplete: after });
  };
  const close = () => {
    setOpen(null);
    to(0);
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (!touch || e.pointerType !== "touch") return;
    // A swipe may start on the row itself, which is usually a button that opens it; it may not start on the overflow
    // button or inside a text field.
    const target = e.target as HTMLElement;
    if (target.closest("input, textarea, select, [contenteditable]") || (target !== e.currentTarget && !target.closest(".swipe-main"))) return;
    gest.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, base: x.get(), lastX: e.clientX, lastT: e.timeStamp, v: 0, active: false, crossed: false };
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const s = gest.current;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x0;
    const dy = e.clientY - s.y0;
    if (!s.active) {
      if (Math.abs(dy) > gesture.sheet.slopTouch && Math.abs(dy) > Math.abs(dx)) {
        gest.current = null; // vertical: the page scrolls
        return;
      }
      if (Math.abs(dx) < gesture.sheet.slopTouch) return;
      s.active = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const width = box.current?.clientWidth ?? 320;
    const dt = Math.max(1, e.timeStamp - s.lastT);
    s.v = (e.clientX - s.lastX) / dt;
    s.lastX = e.clientX;
    s.lastT = e.timeStamp;
    // The finger drives x; past the edge of what exists it is a rubber band.
    let next = s.base + dx;
    const max = leading ? width : 0;
    const min = -trailW;
    if (next > max) next = max + (next - max) * gesture.sheet.rubberBand;
    if (next < min) next = min + (next - min) * gesture.sheet.rubberBand;
    x.set(next);
    const will = leading ? next >= width * g.commitFraction : false;
    if (will !== s.crossed) {
      s.crossed = will;
      if (will) haptic("threshold");
    }
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const s = gest.current;
    gest.current = null;
    if (!s || s.id !== e.pointerId || !s.active) return;
    const width = box.current?.clientWidth ?? 320;
    const cur = x.get();
    if (leading && cur > 0 && (cur >= width * g.commitFraction || s.v >= g.velocityPxMs)) {
      haptic("success");
      to(width, () => {
        leading.run();
        setOpen(null);
        x.set(0);
      });
      return;
    }
    if (leading && cur >= g.reveal) {
      setOpen("leading");
      to(leadW);
    } else if (trailing.length && (cur <= -g.reveal || s.v <= -g.velocityPxMs)) {
      setOpen("trailing");
      to(-trailW);
    } else close();
  };

  const run = (a: SwipeAction) => {
    close();
    a.run();
  };

  return (
    <div ref={box} className={cx("swipe-row", className)} data-open={open ?? undefined}>
      {touch ? (
        <>
          {leading ? (
            <div className="swipe-under" data-side="leading" inert={open !== "leading"}>
              <button type="button" className="ctl swipe-action" data-kind={leading.tone ?? "primary"} style={{ inlineSize: leadW }} onClick={() => run(leading)}>
                <Icon glyph={leading.glyph} size="xl" />
                <span className="t-label" data-budget="button">{leading.label}</span>
              </button>
            </div>
          ) : null}
          {trailing.length ? (
            <div className="swipe-under" data-side="trailing" inert={open !== "trailing"}>
              {trailing.map((a) => (
                <button key={a.id} type="button" className="ctl swipe-action" data-kind={a.tone ?? "neutral"} style={{ inlineSize: g.actionMinWidth }} onClick={() => run(a)}>
                  <Icon glyph={a.glyph} size="xl" />
                  <span className="t-label" data-budget="button">{a.label}</span>
                </button>
              ))}
            </div>
          ) : null}
        </>
      ) : null}
      <motion.div
        className="swipe-content"
        style={{ x }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClickCapture={(e) => {
          // A tap on an open row closes it instead of opening the row.
          if (open) {
            e.preventDefault();
            e.stopPropagation();
            close();
          }
        }}
      >
        <div className="swipe-main">{children}</div>
        <Menu title={t.rowActions} items={items} trigger={<IconButton glyph="more" label={`${t.rowActions}: ${rowLabel}`} />} />
      </motion.div>
    </div>
  );
}
