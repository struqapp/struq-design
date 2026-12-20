// struq-ui kit: components/Sheet.tsx
// Implements D-162 and D-183 (a bottom sheet: Radix Dialog for focus, scroll lock and aria, motion for the drag;
// dismiss at the smaller of 96px and 25 percent of the height, or at 0.5px per ms on release; slop 8px for touch and
// 3px for a mouse; upward overdrag is a rubber band at 0.22 capped at 48px; the scrim follows the drag; the release
// uses the move spring with its value clamped so it never overshoots; a dirty sheet asks before it closes and a tap
// outside does not dismiss it; one height, capped at 90dvh; a visible Close button and a grabber of 44px hit height),
// D-070 (enter at the surface duration, exit at 0.7x). Dragging starts on the grabber and header only, so the body
// scrolls freely. Keyboard and assistive tech use the Close button and Escape, never the drag.
// See references/interactions.md section 3.

import * as D from "@radix-ui/react-dialog";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { gesture } from "../generated/tokens";
import { exits, springs, transitions } from "../motion";
import { Button } from "./Button";
import { copy } from "./copy";
import { IconButton } from "./IconButton";
import { cx, focusFirstIn, useLocale } from "./util";

export type SheetProps = {
  open: boolean;
  onOpenChange(open: boolean): void;
  title: string;
  /** One line under the title. Optional. */
  description?: string;
  /** Unsaved edits: every way of closing asks first (D-162). */
  dirty?: boolean;
  children: ReactNode;
  /** The sheet's one primary and its siblings, pinned under the body. */
  footer?: ReactNode;
  className?: string;
};

const g = gesture.sheet;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

type Drag = { id: number; startY: number; lastY: number; lastT: number; v: number; active: boolean; slop: number };

export function Sheet({ open, onOpenChange, title, description, dirty, children, footer, className }: SheetProps) {
  const locale = useLocale();
  const t = copy[locale];
  const [mounted, setMounted] = useState(open);
  const [confirming, setConfirming] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const y = useMotionValue(typeof window === "undefined" ? 800 : window.innerHeight);
  const height = () => box.current?.getBoundingClientRect().height ?? window.innerHeight;
  const scrimFollow = useTransform(y, (v) => 1 - clamp(v / Math.max(1, height()), 0, 1));

  useEffect(() => {
    if (open) setMounted(true);
  }, [open]);

  // Enter at the surface duration; exit at 0.7x (D-070). The exit finishes before the portal unmounts.
  useLayoutEffect(() => {
    if (!mounted) return;
    if (open) {
      setConfirming(false);
      y.set(height());
      const c = animate(y, 0, transitions.surface);
      return () => c.stop();
    }
    const c = animate(y, height(), { ...exits.surface, onComplete: () => setMounted(false) });
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mounted]);

  const requestClose = () => {
    if (dirty) setConfirming(true);
    else onOpenChange(false);
  };

  const release = (d: Drag) => {
    const h = height();
    const pos = y.get();
    const far = pos >= Math.min(g.dismissDistance, g.dismissFraction * h);
    const fast = d.v >= g.dismissVelocityPxMs;
    if ((far || fast) && !dirty) {
      // Spring out from the release velocity, clamped at the closed position so it never rebounds upward.
      animate(y, h, {
        ...springs.move,
        velocity: d.v * 1000,
        onUpdate: (v) => v > h && y.set(h),
        onComplete: () => onOpenChange(false),
      });
      return;
    }
    if ((far || fast) && dirty) setConfirming(true);
    animate(y, 0, { ...springs.move, velocity: d.v * 1000, onUpdate: (v) => v < 0 && y.set(0) });
  };

  const down = (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, startY: e.clientY, lastY: e.clientY, lastT: e.timeStamp, v: 0, active: false, slop: e.pointerType === "mouse" ? g.slopMouse : g.slopTouch };
  };
  const move = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dy = e.clientY - d.startY;
    if (!d.active) {
      if (Math.abs(dy) < d.slop) return;
      d.active = true;
    }
    const dt = Math.max(1, e.timeStamp - d.lastT);
    d.v = (e.clientY - d.lastY) / dt;
    d.lastY = e.clientY;
    d.lastT = e.timeStamp;
    // Downward follows the finger; upward is a rubber band with a hard cap.
    y.set(dy >= 0 ? dy : -Math.min(g.overdragMax, Math.abs(dy) * g.rubberBand));
  };
  const up = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (d.active) release(d);
  };

  if (!mounted) return null;

  return (
    <D.Root open={open} onOpenChange={(next) => (next ? onOpenChange(true) : requestClose())}>
      <D.Portal forceMount>
        <D.Overlay asChild forceMount>
          <motion.div
            className="scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: open ? 1 : 0, transition: open ? transitions.surface : exits.surface }}
            onClick={requestClose}
          >
            <motion.div className="scrim-fill" style={{ opacity: scrimFollow }} />
          </motion.div>
        </D.Overlay>
        <D.Content
          asChild
          forceMount
          aria-describedby={description ? undefined : undefined}
          onInteractOutside={(e) => e.preventDefault()}
          // First focus: the first field, else the primary action, else the sheet itself; never the Close button, so no
          // tooltip opens on mount and the first Escape closes the sheet.
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            focusFirstIn(box.current);
          }}
        >
          <motion.div ref={box} className={cx("sheet", "s-float", className)} style={{ y }} data-confirming={confirming || undefined}>
            <div className="sheet-handle" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
              <span className="grabber" aria-hidden="true" />
              <header className="sheet-head">
                <D.Title className="t-heading sheet-title" data-budget="title">{title}</D.Title>
                <IconButton glyph="close" label={t.close} size="lg" onClick={requestClose} />
              </header>
            </div>
            {description ? <D.Description className="t-meta sheet-description">{description}</D.Description> : null}
            <div className="sheet-body" data-scroll="sheet">{children}</div>
            {footer ? <footer className="sheet-footer">{footer}</footer> : null}
            {confirming ? (
              <div className="sheet-confirm s-float" role="alertdialog" aria-label={t.discardCause}>
                <p className="t-strong">{t.discardCause}</p>
                <div className="sheet-confirm-actions">
                  <Button variant="secondary" glyph="chevron-right" onClick={() => setConfirming(false)} autoFocus>
                    {t.keepEditing}
                  </Button>
                  <Button
                    variant="danger"
                    glyph="delete"
                    onClick={() => {
                      setConfirming(false);
                      onOpenChange(false);
                    }}
                  >
                    {t.discard}
                  </Button>
                </div>
              </div>
            ) : null}
          </motion.div>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
