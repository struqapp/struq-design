// struq-ui kit: components/SplitView.tsx
// Implements D-233 (a screen with a working list or conversation beside an object puts the list in a side pane, 22rem on
// .s-1 with a hairline on the canvas edge, and the object on the canvas; the pane toggle is the header's control,
// labelled with its noun, "Chat verbergen" and "Chat tonen"; the choice persists under storageKey; below lg
// the pane opens as a drawer over the canvas; the pane scrolls in its own region and its composer or footer is
// pinned) and D-228 (the pane runs the full window height beside the rail or sidebar; the header sits over the canvas
// only). It cooperates with AppShell: the pane content is portaled into the shell's pane column, which is a sibling of the
// canvas column, so the pane is never under the header. Collapsing is transform and opacity on the sidebar's curve and
// duration, and the pane column snaps, so nothing outside the canvas moves. Outside an AppShell it renders the pane
// beside the canvas without the toggle.
// D-254 and D-255 extend it for the inspector: `side="end"` puts the pane on the canvas's right edge (the list stays on
// the canvas, the object detail in the pane, like Mail or Linear); `resizable` adds a drag handle on the pane's inner
// edge that also takes the arrow keys, Home and End, between --pane-min and --pane-max (desktop.css derives both from the
// --shell-pane token), remembers the width under `${storageKey}:w` and resets on double click; `narrow="none"` registers
// no drawer below lg, for a caller that shows the pane as a Sheet itself.

import { useIsPresent } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useShell } from "./AppShell";
import { desktopCopy } from "./desktop/copy";
import { useLocale, useMedia } from "./util";

export type SplitViewProps = {
  /** The pane: a Thread with a Composer, or a list, or an inspector. It owns its own scroll region. */
  pane: ReactNode;
  /** What the pane holds, as one word: "Chat". It names the toggle and the pane. */
  paneNoun: string;
  open?: boolean;
  /** Initial state when nothing is stored. Default true. */
  defaultOpen?: boolean;
  onOpenChange?(open: boolean): void;
  /** localStorage key the choice persists under. */
  storageKey: string;
  /** Which edge of the canvas the pane sits on. "start" (default) is the chat or list pane, "end" the inspector (D-254). */
  side?: "start" | "end";
  /** A drag handle and key resizing between --pane-min and --pane-max. The width persists. */
  resizable?: boolean;
  /** Below lg: "drawer" (default) registers the pane as a drawer over the canvas; "none" registers nothing. */
  narrow?: "drawer" | "none";
  /** The canvas content. */
  children: ReactNode;
};

function readStored(key: string): boolean | null {
  try {
    const v = window.localStorage.getItem(key);
    return v === "1" ? true : v === "0" ? false : null;
  } catch {
    return null;
  }
}

function readWidth(key: string): number | null {
  try {
    const v = Number(window.localStorage.getItem(key));
    return Number.isFinite(v) && v > 0 ? v : null;
  } catch {
    return null;
  }
}

/** A length token such as "var(--pane-min)" in px, measured where it will be used. */
function measure(host: HTMLElement, length: string): number {
  const probe = document.createElement("div");
  probe.style.cssText = `position:absolute;visibility:hidden;pointer-events:none;block-size:0;inline-size:${length}`;
  host.appendChild(probe);
  const w = probe.getBoundingClientRect().width;
  probe.remove();
  return w;
}

const MIN = "var(--pane-min, var(--shell-pane))";
const MAX = "var(--pane-max, var(--shell-pane))";
const STEP = "var(--space-4)";

function PaneResizer({ side, width, onChange }: { side: "start" | "end"; width: number | null; onChange(width: number | null): void }) {
  const t = desktopCopy[useLocale()];
  const handle = useRef<HTMLDivElement>(null);
  const [bounds, setBounds] = useState({ min: 0, max: 0, now: 0 });
  const drag = useRef<{ id: number; x: number; w: number; min: number; max: number } | null>(null);

  // Measured before paint and again when the stored width changes, so the separator always reports real numbers.
  useLayoutEffect(() => {
    const el = handle.current;
    const inner = el?.parentElement;
    if (!el || !inner) return;
    const read = () => setBounds({ min: Math.round(measure(inner, MIN)), max: Math.round(measure(inner, MAX)), now: Math.round(inner.getBoundingClientRect().width) });
    read();
    const ro = new ResizeObserver(read);
    ro.observe(inner);
    return () => ro.disconnect();
  }, [width]);

  const stage = () => handle.current?.closest<HTMLElement>(".stage") ?? null;
  // A reset drops the live width the drag wrote straight onto the stage.
  const reset = () => {
    stage()?.style.removeProperty("--pane-size");
    onChange(null);
  };
  const clamp = (w: number, min: number, max: number) => Math.min(max, Math.max(min, w));
  const sign = side === "end" ? -1 : 1;

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const inner = handle.current?.parentElement;
    if (!inner) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, x: e.clientX, w: inner.getBoundingClientRect().width, min: measure(inner, MIN), max: measure(inner, MAX) };
    handle.current?.setAttribute("data-dragging", "");
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    // Straight onto the stage, so a drag never re-renders React; the release commits the number.
    stage()?.style.setProperty("--pane-size", `${clamp(d.w + sign * (e.clientX - d.x), d.min, d.max)}px`);
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    handle.current?.removeAttribute("data-dragging");
    onChange(Math.round(clamp(d.w + sign * (e.clientX - d.x), d.min, d.max)));
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const inner = handle.current?.parentElement;
    if (!inner) return;
    const min = measure(inner, MIN);
    const max = measure(inner, MAX);
    const step = measure(inner, STEP);
    const now = inner.getBoundingClientRect().width;
    const grow = side === "end" ? "ArrowLeft" : "ArrowRight";
    const shrink = side === "end" ? "ArrowRight" : "ArrowLeft";
    const next = e.key === grow ? now + step : e.key === shrink ? now - step : e.key === "Home" ? min : e.key === "End" ? max : null;
    if (e.key === "Enter") {
      e.preventDefault();
      reset();
      return;
    }
    if (next === null) return;
    e.preventDefault();
    onChange(Math.round(clamp(next, min, max)));
  };

  return (
    <div
      ref={handle}
      className="pane-resizer"
      data-side={side}
      role="separator"
      aria-orientation="vertical"
      aria-label={t.inspectorResize}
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

export function SplitView({ pane, paneNoun, open, defaultOpen = true, onOpenChange, storageKey, side = "start", resizable = false, narrow = "drawer", children }: SplitViewProps) {
  const shell = useShell();
  const present = useIsPresent();
  const lg = useMedia("(min-width: 64rem)");
  const widthKey = `${storageKey}:w`;
  const [own, setOwn] = useState<boolean>(() => readStored(storageKey) ?? defaultOpen);
  const [width, setWidth] = useState<number | null>(() => (resizable ? readWidth(widthKey) : null));
  const isOpen = open ?? own;

  const change = useCallback(
    (next: boolean) => {
      setOwn(next);
      try {
        window.localStorage.setItem(storageKey, next ? "1" : "0");
      } catch {
        /* storage blocked: the choice lasts until reload */
      }
      onOpenChange?.(next);
    },
    [storageKey, onOpenChange],
  );

  const changeWidth = useCallback(
    (next: number | null) => {
      setWidth(next);
      try {
        if (next === null) window.localStorage.removeItem(widthKey);
        else window.localStorage.setItem(widthKey, String(next));
      } catch {
        /* storage blocked: the width lasts until reload */
      }
    },
    [widthKey],
  );

  const setPane = shell?.setPane;
  const register = present && (narrow === "drawer" || lg);
  // Registered before paint, so the pane column and the toggle exist on the first frame (D-099). A leaving screen lets go at once.
  useLayoutEffect(() => {
    if (!setPane) return;
    setPane(register ? { noun: paneNoun, open: isOpen, onOpenChange: change, side, width: resizable ? width : null } : null);
  }, [setPane, register, paneNoun, isOpen, change, side, width, resizable]);
  useEffect(() => () => setPane?.(null), [setPane]);

  const host = shell?.paneHost ?? null;
  if (!shell) {
    return (
      <div className="split-fallback" data-side={side}>
        <aside aria-label={paneNoun}>{pane}</aside>
        <div>{children}</div>
      </div>
    );
  }
  return (
    <>
      {host && register ? (
        createPortal(
          <>
            {resizable ? <PaneResizer side={side} width={width} onChange={changeWidth} /> : null}
            {pane}
          </>,
          host,
        )
      ) : null}
      {children}
    </>
  );
}
