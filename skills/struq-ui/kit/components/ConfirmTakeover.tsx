// struq-ui kit: components/ConfirmTakeover.tsx
// Implements D-267 (a heavy decision gets its own full screen: irreversible, outward or many items) on top of D-126 and D-217
// (the confirm ladder: reversible runs now with undo, medium holds 600ms inline, heavy opens this screen), D-185 (the hold
// button: verb plus object, a linear fill) and D-261 (the dismiss twin reads "Terug" when the confirm verb is annuleren).
// The screen covers the whole app with the opaque floor (no glass, no blur) and centres one column at the reading measure:
// the action's glyph at 40 in danger ink, a title that names the consequence, one line on what goes with it and that it
// cannot be undone, up to three affected items plus a counted "en 9 meer", then the large hold button (heavy, 1000ms; medium, 600ms, for a single safe: "hold" action reached without a hold, D-275) and the dismiss
// twin beside it. Initial focus is the dismiss twin. Esc and the dismiss twin close it; Enter never confirms; holding Enter or
// Space on the hold button does (HoldButton, repeat ignored, keyup cancels); the success haptic fires at completion. It is
// Radix Dialog as an alertdialog, so focus is trapped, the page behind is inert and scroll-locked, and focus returns to what
// opened it. Reduced motion keeps a 120ms fade and the fill. On a phone the buttons sit in the thumb zone above the safe area.
// Layers: the click shield is --z-takeover-scrim and the screen --z-takeover, so a toast (150) still shows above it.
// One confirm per opening, and only while it is open: a hold that completes after Esc, a programmatic close or during the exit fade does
// nothing. When it closes, focus returns to what opened it (Radix onCloseAutoFocus, after the exit), else to the list's current row or
// the main region; it never falls to the body.
// Use it through `confirmHeavy()` (confirmHeavy.ts) and one `ConfirmHeavyHost` beside the Toaster, or declaratively with `ConfirmTakeover`.

import * as D from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { transitions, exits, useReducedMotionSafe } from "../motion";
import { Button } from "./Button";
import { currentConfirm, registerConfirmHost, subscribeConfirm, type ConfirmHeavyOptions } from "./confirmHeavy";
import { copy, dismissLabel } from "./copy";
import { HoldButton } from "./HoldButton";
import { Icon } from "./Icon";
import { useLocale } from "./util";

/** How many affected items the screen names before it counts the rest. */
export const TAKEOVER_ITEMS = 3;

export type ConfirmTakeoverProps = ConfirmHeavyOptions & {
  open: boolean;
  /** Called with false when the person goes back (the dismiss twin, Esc). */
  onOpenChange(open: boolean): void;
  /** Called once when the hold completes, and only while the screen is open. The screen closes itself after it. */
  onConfirm(): void;
  /** What to give focus back to on close. Default: what had focus when the screen opened. */
  opener?: HTMLElement | null;
};

/** Where focus goes when the screen closes and its opener is gone (a menu item left with its menu): the list's current row, else the main region. */
function fallbackFocus(): HTMLElement | null {
  for (const sel of ['[data-list-view] [role="row"][tabindex="0"]', "[data-list-view]", '[role="listbox"] [role="option"][tabindex="0"]', '[role="listbox"]', "main"]) {
    const el = document.querySelector<HTMLElement>(sel);
    if (!el) continue;
    if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
    return el;
  }
  return null;
}

export function ConfirmTakeover({ open, onOpenChange, onConfirm, opener, hold = "heavy", glyph = "delete", title, consequence, items = [], total, confirmLabel }: ConfirmTakeoverProps) {
  const locale = useLocale();
  const t = copy[locale];
  const reduced = useReducedMotionSafe();
  const box = useRef<HTMLDivElement>(null);
  // Live truth for a hold that finishes late: is the screen open, and has this opening already confirmed. Set in a layout effect, so
  // they are right before any pointer or key event after the commit.
  const isOpen = useRef(open);
  const confirmed = useRef(false);
  const from = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    isOpen.current = open;
    if (!open) return;
    confirmed.current = false;
    const active = document.activeElement as HTMLElement | null;
    from.current = active && active !== document.body ? active : null;
  }, [open]);
  const confirm = () => {
    if (!isOpen.current || confirmed.current) return;
    confirmed.current = true;
    onConfirm();
    onOpenChange(false);
  };
  const shown = items.slice(0, TAKEOVER_ITEMS);
  const more = Math.max(0, (total ?? items.length) - shown.length);
  // Reduced motion keeps a short opacity fade and nothing travels (D-081); otherwise the column rises 8px on the surface curve.
  const enter = reduced ? transitions.reduced : transitions.surface;
  const leave = reduced ? transitions.reduced : exits.surface;
  const rise = reduced ? 0 : 8;

  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open ? (
          <D.Portal forceMount>
            <D.Overlay asChild forceMount>
              <div className="takeover-scrim" />
            </D.Overlay>
            <D.Content
              asChild
              forceMount
              role="alertdialog"
              // The least destructive control first, never the hold button and never the close: Enter on the dismiss twin goes back.
              onOpenAutoFocus={(e) => {
                e.preventDefault();
                box.current?.querySelector<HTMLElement>("[data-takeover-dismiss]")?.focus({ preventScroll: true });
              }}
              // After the exit: back to the opener if it is still on screen, else the list's current row or the main region.
              onCloseAutoFocus={(e) => {
                e.preventDefault();
                const back = opener ?? from.current;
                (back?.isConnected ? back : fallbackFocus())?.focus({ preventScroll: true });
              }}
            >
              <motion.div ref={box} tabIndex={-1} className="takeover s-floor" data-takeover="" initial={{ opacity: 0, y: rise }} animate={{ opacity: 1, y: 0, transition: enter }} exit={{ opacity: 0, y: 0, transition: leave }}>
                <div className="takeover-main">
                  <span className="takeover-glyph" aria-hidden="true">
                    <Icon glyph={glyph} size="2xl" />
                  </span>
                  <D.Title className="t-title takeover-title" data-budget="title">{title}</D.Title>
                  <D.Description className="t-body takeover-line">{`${consequence} ${t.cannotUndo}`}</D.Description>
                  {shown.length ? (
                    <ul className="takeover-items" aria-label={t.affected}>
                      {shown.map((name, i) => (
                        <li key={`${i}-${name}`} className="t-body takeover-item">{name}</li>
                      ))}
                      {more > 0 ? <li className="t-meta takeover-more">{t.andMore(more)}</li> : null}
                    </ul>
                  ) : null}
                </div>
                <div className="takeover-actions">
                  <Button variant="secondary" glyph="close" data-takeover-dismiss="" onClick={() => onOpenChange(false)}>
                    {dismissLabel(confirmLabel, locale)}
                  </Button>
                  <HoldButton
                    level={hold}
                    size="lg"
                    hint={false}
                    onConfirm={confirm}
                  >
                    {confirmLabel}
                  </HoldButton>
                </div>
              </motion.div>
            </D.Content>
          </D.Portal>
        ) : null}
      </AnimatePresence>
    </D.Root>
  );
}

/**
 * Mount once beside the Toaster. It draws the takeover for every `confirmHeavy()` ask. When the screen has closed, focus goes back to
 * what had it when the ask began, when that is still on screen (a button that called it); a menu item has gone with its menu, so focus
 * goes to the list's current row, else the main region.
 */
export function ConfirmHeavyHost() {
  const pending = useSyncExternalStore(subscribeConfirm, currentConfirm, () => null);
  const last = useRef(pending);
  // A layout effect, so the host is there before any screen's own effect asks (a screen may open the takeover on load).
  useLayoutEffect(registerConfirmHost, []);
  // The last ask stays, so the exiting screen keeps its words while it fades out.
  useEffect(() => {
    if (pending) last.current = pending;
  }, [pending]);

  const options = pending?.options ?? last.current?.options;
  return (
    <ConfirmTakeover
      open={pending !== null}
      title={options?.title ?? ""}
      consequence={options?.consequence ?? ""}
      items={options?.items}
      total={options?.total}
      glyph={options?.glyph}
      confirmLabel={options?.confirmLabel ?? ""}
      hold={options?.hold}
      opener={pending?.opener}
      onOpenChange={(o) => {
        if (!o) pending?.settle(false);
      }}
      onConfirm={() => pending?.settle(true)}
    />
  );
}

