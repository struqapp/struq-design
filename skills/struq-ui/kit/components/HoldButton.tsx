// struq-ui kit: components/HoldButton.tsx
// Implements D-126 (the confirm ladder: medium holds 600ms, heavy holds 1000ms; the fill is linear because it shows
// time; early release drains over 200ms on the house curve; the keyboard holds Enter or Space with repeat ignored and
// keyup cancelling; a click with no pointer hold, as assistive tech sends it, opens the verb confirm; completion fires
// the success haptic) and D-185 (a hold button shows its verb label plus a hold glyph in the icon slot; a plain click
// fills 20 percent, drains, and shows the tooltip "Houd ingedrukt"). Under reduced motion the fill stays, it is
// information (D-173). The fill is a scaleX of a motion value in style, which reduced motion does not strip.
// D-217: a hold button rests as a secondary button with danger ink; the danger fill grows only while held. It is an
// explicit button, so it works on touch (pointer events, touch-action none). Hold lives only on a labelled hold button, never on a bare press or on a touch long press (D-164).
// A hold that loses focus is a hold that ended: blur on the button, or the window losing focus (alt-tab, a click into another frame)
// while a hold runs, drains the fill and confirms nothing, so a key released elsewhere can never finish the delete. Unmounting
// stops the fill too. Only a medium or heavy hold that ran its whole time calls onConfirm.
// D-267: a heavy hold lives on the confirm takeover (ConfirmTakeover.tsx), in the large size; an inline heavy hold is for a screen that has no takeover.

import { animate, motion, useMotionValue } from "motion/react";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { motion as m } from "../generated/tokens";
import { linear, transitions } from "../motion";
import { copy } from "./copy";
import { ARM_MS } from "./AskTwiceButton";
import { Icon } from "./Icon";
import { haptic } from "./haptics";
import { Tooltip } from "./Tooltip";
import { cx, useLocale } from "./util";

export type HoldLevel = "medium" | "heavy";

export type HoldButtonProps = {
  /** medium holds 600ms, heavy holds 1000ms. */
  level?: HoldLevel;
  /** Verb plus object: "Klus verwijderen". */
  children: ReactNode;
  onConfirm(): void;
  /**
   * Assistive tech clicks without a hold (WCAG 2.5.1). Optional: without it the button asks twice by itself, like an
   * AskTwiceButton (D-218): the first such click arms it for 3 seconds and its label becomes "Bevestigen", the second
   * runs `onConfirm`. Pass it only to open your own verb confirm dialog instead.
   */
  onFallback?(): void;
  variant?: "danger" | "secondary";
  /** "lg" is the takeover's button (D-267): taller and wider, so a long hold has a big target and a thumb never misses. */
  size?: "md" | "lg";
  className?: string;
  /**
   * The "Houd ingedrukt" focus and hover tooltip. Default true. The confirm takeover turns it off: the screen already says the verb and
   * the hold, and a focus tooltip would take the first Esc, so one Esc closes the takeover from any focus position (D-267).
   */
  hint?: boolean;
};

const FILL_ON_CLICK = 0.2;

export function HoldButton({ level = "medium", children, onConfirm, onFallback, variant = "danger", size = "md", className, hint: showHint = true }: HoldButtonProps) {
  const locale = useLocale();
  const ms = level === "heavy" ? m.hold.heavy : m.hold.medium;
  const p = useMotionValue(0);
  const run = useRef<ReturnType<typeof animate>>(undefined);
  const down = useRef(0);
  const holding = useRef(false);
  const [hint, setHint] = useState(false);
  const hintTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // The default fallback: an assistive-tech click arms the button, the next one confirms (see onFallback).
  const [armed, setArmed] = useState(false);
  const armTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const disarm = () => {
    clearTimeout(armTimer.current);
    setArmed(false);
  };

  const drain = () => animate(p, 0, { duration: m.hold.drain / 1000, ease: transitions.control.ease });

  // The window losing focus ends a running hold: the key or pointer will be released somewhere else, and this button never hears it.
  // One function for the life of the button, so the listener that was added is the one that is removed.
  const listening = useRef(false);
  const abort = useRef<() => void>(undefined);
  abort.current ??= () => {
    if (listening.current) {
      listening.current = false;
      window.removeEventListener("blur", abort.current as () => void);
    }
    if (!holding.current) return;
    holding.current = false;
    run.current?.stop();
    run.current = animate(p, 0, { duration: m.hold.drain / 1000, ease: transitions.control.ease });
  };
  const unlisten = () => {
    if (!listening.current) return;
    listening.current = false;
    window.removeEventListener("blur", abort.current as () => void);
  };

  useEffect(() => () => {
    clearTimeout(hintTimer.current);
    clearTimeout(armTimer.current);
    holding.current = false;
    window.removeEventListener("blur", abort.current as () => void);
    run.current?.stop();
  }, []);

  const start = () => {
    if (holding.current) return;
    holding.current = true;
    down.current = performance.now();
    run.current?.stop();
    if (!listening.current) {
      listening.current = true;
      window.addEventListener("blur", abort.current as () => void);
    }
    run.current = animate(p, 1, {
      ...linear,
      duration: (ms * (1 - p.get())) / 1000,
      onComplete: () => {
        holding.current = false;
        unlisten();
        haptic("success");
        onConfirm();
        run.current = drain();
      },
    });
  };

  const stop = () => {
    if (!holding.current) return;
    holding.current = false;
    unlisten();
    run.current?.stop();
    const quick = performance.now() - down.current < m.tooltip.skip;
    if (!quick) {
      run.current = drain();
      return;
    }
    // A plain click: fill 20 percent, drain, and say how it works (D-185).
    run.current = animate(p, FILL_ON_CLICK, { ...transitions.micro, onComplete: () => (run.current = drain()) });
    if (showHint) setHint(true);
    clearTimeout(hintTimer.current);
    hintTimer.current = setTimeout(() => setHint(false), m.hold.heavy + m.hold.drain);
  };

  const keyHandled = (e: KeyboardEvent) => e.key === "Enter" || e.key === " ";

  const button = (
      <button
        type="button"
        className={cx("btn", "ctl", "hold", className)}
        data-variant="secondary"
        data-ink={variant === "danger" || armed ? "danger" : undefined}
        data-hold={level}
        data-size={size === "lg" ? "lg" : undefined}
        data-armed={armed ? "" : undefined}
        onBlur={() => {
          disarm();
          abort.current?.();
        }}
        onPointerDown={(e: PointerEvent) => {
          if (e.button === 0) start();
        }}
        onPointerUp={stop}
        onPointerCancel={stop}
        onPointerLeave={stop}
        onKeyDown={(e) => {
          if (!keyHandled(e)) return;
          e.preventDefault();
          if (!e.repeat) start();
        }}
        onKeyUp={(e) => {
          if (!keyHandled(e)) return;
          e.preventDefault();
          stop();
        }}
        onClick={(e) => {
          // detail 0 with no pointer hold: VoiceOver and TalkBack send this (D-126).
          if (e.detail !== 0) return;
          if (onFallback) return onFallback();
          if (!armed) {
            setArmed(true);
            clearTimeout(armTimer.current);
            armTimer.current = setTimeout(() => setArmed(false), ARM_MS);
            return;
          }
          disarm();
          haptic("success");
          onConfirm();
        }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <motion.span className="hold-fill" style={{ scaleX: p }} aria-hidden="true" />
        <span className="btn-icon">
          <Icon glyph="timer" size="md" />
        </span>
        <span className="btn-label ask-labels" aria-live="polite">
          <span data-budget="button" data-on={!armed ? "" : undefined} aria-hidden={armed || undefined}>{children}</span>
          <span data-budget="button" data-on={armed ? "" : undefined} aria-hidden={!armed || undefined}>{copy[locale].confirmVerb}</span>
        </span>
      </button>
  );
  return showHint ? (
    <Tooltip content={copy[locale].holdHint} forceOpen={hint}>
      {button}
    </Tooltip>
  ) : (
    button
  );
}
