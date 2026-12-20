// struq-ui kit: components/Toaster.tsx
// Implements D-144 (a toast shows for three reasons only: undo for an action that just ran, a result that happened
// out of view, a failure; saving shows nothing unless it fails), D-161 (life 4000, 10000 with an action, an error
// that needs a decision stays until closed; max 3 visible; a close button on every action and error toast; pause on
// hover, focus-within, pointer-down and a hidden tab; bottom right on desktop, bottom centre on mobile; width
// min(24rem, 100vw - 32px); aria-live polite; Alt+T jumps to the region), D-172 (enter with a 16px rise and scale
// 0.98 at surface duration, exit at 170), D-182 (Sonner's built-in swipe is kept on web) and D-199 (stays on Sonner).
// The kit owns the dismiss timer, so focus pauses it, which Sonner cannot do. The only doors in are the three
// notify functions below. Every toast action must also exist elsewhere (Ctrl+Z, the row, the trash).

import { useEffect, useRef, type CSSProperties } from "react";
import { Toaster as Sonner, toast } from "sonner";
import { shell, toast as toastTokens } from "../generated/tokens";
import type { GlyphName } from "../meanings";
import { copy } from "./copy";
import { Button } from "./Button";
import { IconButton } from "./IconButton";
import { Icon } from "./Icon";
import { cx, useCoarsePointer, useLocale } from "./util";

// ---------------------------------------------------------------------------
// The timer: pausable, owned by the kit
// ---------------------------------------------------------------------------

class Countdown {
  private remaining: number;
  private started = 0;
  private handle: ReturnType<typeof setTimeout> | undefined;
  private readonly fire: () => void;
  constructor(ms: number, fire: () => void) {
    this.remaining = ms;
    this.fire = fire;
    this.resume();
  }
  pause() {
    if (this.handle === undefined) return;
    clearTimeout(this.handle);
    this.handle = undefined;
    this.remaining -= performance.now() - this.started;
  }
  resume() {
    if (this.handle !== undefined) return;
    this.started = performance.now();
    this.handle = setTimeout(this.fire, Math.max(0, this.remaining));
  }
  clear() {
    clearTimeout(this.handle);
    this.handle = undefined;
  }
}

const countdowns = new Map<string | number, Countdown>();
const holders = new Set<string>();
let keepOpen = readKeep();

function readKeep(): boolean {
  try {
    return window.localStorage.getItem("struq-toasts-keep") === "on";
  } catch {
    return false;
  }
}

/** The setting "Meldingen open houden": turns auto-dismiss off (WCAG 2.2.1). */
export function setKeepNotificationsOpen(on: boolean): void {
  keepOpen = on;
  try {
    window.localStorage.setItem("struq-toasts-keep", on ? "on" : "off");
  } catch {
    /* storage blocked */
  }
}

export const keepNotificationsOpen = (): boolean => keepOpen;

function hold(key: string, on: boolean) {
  const before = holders.size;
  if (on) holders.add(key);
  else holders.delete(key);
  if (before === 0 && holders.size > 0) countdowns.forEach((c) => c.pause());
  if (before > 0 && holders.size === 0) countdowns.forEach((c) => c.resume());
}

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => hold("hidden-tab", document.hidden));
}

// ---------------------------------------------------------------------------
// The three doors
// ---------------------------------------------------------------------------

type Reason = "undo" | "result" | "failure";

type Show = {
  reason: Reason;
  message: string;
  glyph: GlyphName;
  tone: "neutral" | "danger";
  action?: { label: string; run: () => void; glyph: GlyphName };
  life: number;
};

function show(s: Show) {
  const id = toast.custom((tid) => <ToastBody id={tid} {...s} />, { duration: Number.POSITIVE_INFINITY });
  if (Number.isFinite(s.life) && !keepOpen) {
    const c = new Countdown(s.life, () => toast.dismiss(id));
    if (holders.size > 0) c.pause();
    countdowns.set(id, c);
  }
  return id;
}

function ToastBody({ id, reason, message, glyph, tone, action, life }: Show & { id: string | number }) {
  const locale = useLocale();
  const state = useRef({ hover: false, focus: false, press: false });
  const sync = () => {
    const s = state.current;
    hold(`toast-${id}`, s.hover || s.focus || s.press);
  };
  useEffect(
    () => () => {
      hold(`toast-${id}`, false);
      countdowns.get(id)?.clear();
      countdowns.delete(id);
    },
    [id],
  );
  const closable = !!action || reason === "failure" || !Number.isFinite(life) || keepOpen;
  return (
    <div
      className="kit-toast s-float"
      data-toast={reason}
      data-tone={tone}
      onPointerEnter={() => ((state.current.hover = true), sync())}
      onPointerLeave={() => ((state.current.hover = false), (state.current.press = false), sync())}
      onPointerDown={() => ((state.current.press = true), sync())}
      onPointerUp={() => ((state.current.press = false), sync())}
      onFocus={() => ((state.current.focus = true), sync())}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          state.current.focus = false;
          sync();
        }
      }}
    >
      <span className="kit-toast-glyph" data-tone={tone === "danger" ? "danger" : undefined}>
        <Icon glyph={glyph} size="lg" />
      </span>
      <p className="t-body kit-toast-text">{message}</p>
      {action ? (
        <Button variant="quiet" glyph={action.glyph} onClick={() => (action.run(), toast.dismiss(id))}>
          {action.label}
        </Button>
      ) : null}
      {closable ? <IconButton glyph="close" label={copy[locale].close} size="md" onClick={() => toast.dismiss(id)} /> : null}
    </div>
  );
}

const lifeOf = (withAction: boolean) => (withAction ? toastTokens.lifeAction : toastTokens.life);
const loc = () => (document.documentElement.lang === "en" ? "en" : "nl");

/** The only three doors into the Toaster (D-144). Anything else is inline: the panel, the field, the row. */
export const notify = {
  /** Closes a toast by the id a door returned. Used when the thing it offered is already done (an undo that ran from Ctrl+Z). */
  dismiss(id: string | number) {
    countdowns.get(id)?.clear();
    countdowns.delete(id);
    toast.dismiss(id);
  },
  /** Undo for an action that just ran. 10000ms. The action also exists as Ctrl+Z, the row or the trash. */
  undo(message: string, undo: () => void) {
    return show({ reason: "undo", message, glyph: "done", tone: "neutral", action: { label: copy[loc()].undo, run: undo, glyph: "undo" }, life: lifeOf(true) });
  },
  /** A result that happened out of view. 4000ms, 10000ms with an action. */
  result(message: string, opts?: { action?: { label?: string; run: () => void; glyph?: GlyphName } }) {
    const a = opts?.action;
    return show({
      reason: "result",
      message,
      glyph: "done",
      tone: "neutral",
      action: a ? { label: a.label ?? copy[loc()].open, run: a.run, glyph: a.glyph ?? "chevron-right" } : undefined,
      life: lifeOf(!!a),
    });
  },
  /** A failure. With `decision` it stays until closed. */
  failure(message: string, opts?: { retry?: () => void; decision?: boolean }) {
    return show({
      reason: "failure",
      message,
      glyph: "error",
      tone: "danger",
      action: opts?.retry ? { label: copy[loc()].retry, run: opts.retry, glyph: "retry" } : undefined,
      life: opts?.decision ? Number.POSITIVE_INFINITY : lifeOf(!!opts?.retry),
    });
  },
};

// ---------------------------------------------------------------------------
// The region
// ---------------------------------------------------------------------------

export type ToasterProps = {
  /** Lift the stack above a bottom tab bar on mobile. */
  aboveTabBar?: boolean;
};

/** Mount once in the app root. Desktop bottom right, mobile bottom centre; the stack publishes its height. */
export function Toaster({ aboveTabBar }: ToasterProps) {
  const coarse = useCoarsePointer();
  const wrap = useRef<HTMLDivElement>(null);

  // The stack publishes its height to --scroll-pad-bottom so a toast never hides the focused control (D-090, D-096).
  useEffect(() => {
    const root = document.documentElement;
    const el = wrap.current?.querySelector("[data-sonner-toaster]");
    if (!el) return;
    const ro = new ResizeObserver(([e]) => root.style.setProperty("--scroll-pad-bottom", `${Math.ceil(e.borderBoxSize[0].blockSize)}px`));
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.removeProperty("--scroll-pad-bottom");
    };
  }, []);

  return (
    <div ref={wrap} className={cx("kit-toaster")}>
      <Sonner
        position={coarse ? "bottom-center" : "bottom-right"}
        visibleToasts={toastTokens.maxVisible}
        offset={{ bottom: aboveTabBar && coarse ? toastTokens.offset + shell.tabbar : toastTokens.offset, right: toastTokens.offset }}
        mobileOffset={{ bottom: aboveTabBar ? toastTokens.offset + shell.tabbar : toastTokens.offset, left: toastTokens.offset, right: toastTokens.offset }}
        hotkey={["altKey", "KeyT"]}
        style={{ "--width": "var(--toast-width)" } as CSSProperties}
        toastOptions={{ unstyled: true }}
      />
    </div>
  );
}
