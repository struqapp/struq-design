// struq-ui kit: components/confirmHeavy.ts
// Implements D-267 (a heavy decision gets its own full screen) as a promise: `await confirmHeavy({ ... })` opens the confirm
// takeover and resolves true when the hold completed, false when the person went back (the dismiss twin, Esc). The takeover is
// drawn by one `ConfirmHeavyHost` that the app mounts once beside its Toaster, so an action, a key or a menu item can ask
// without owning any markup. At most one asks at a time: a second ask while one is open settles the first with false.
// An action marks itself heavy with `heavy` on the Action (keys.tsx). The routing is runAction's (D-275): a danger action on more
// than one target opens the takeover whatever its `safe` says (so the bulk bar's danger action always asks), and a single-target
// `safe: "hold"` action, reached from a surface with no hold of its own (key, menu, palette), opens it with the medium hold.

import type { GlyphName, Locale } from "../meanings";
import type { Action } from "./keys";
import type { HoldLevel } from "./HoldButton";

export type ConfirmHeavyOptions = {
  /** The action's glyph, shown at 40 in danger ink. Default "delete". */
  glyph?: GlyphName;
  /** Names the consequence with its object or count: "Project Website verwijderen?". At most 8 words. */
  title: string;
  /** What goes with it, one line. The kit adds "Dit kan niet ongedaan worden gemaakt." after it. */
  consequence: string;
  /** The names of what is affected. The takeover shows the first three. */
  items?: readonly string[];
  /** How many are affected in all, when `items` holds only the first few. Default `items.length`. */
  total?: number;
  /** The hold button's label, verb plus object: "Project verwijderen". The dismiss twin follows from it (D-261). */
  confirmLabel: string;
  /** How long the hold lasts: "heavy" 1000 ms (default, D-267) or "medium" 600 ms for a single `safe: "hold"` action reached without a hold (D-275). */
  hold?: HoldLevel;
};

type Pending = { options: ConfirmHeavyOptions; settle(ok: boolean): void; opener: HTMLElement | null };

let current: Pending | null = null;
let hosts = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const subscribeConfirm = (l: () => void): (() => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const currentConfirm = (): Pending | null => current;

/** The host registers itself so an ask without a host is told at once instead of waiting for ever. */
export function registerConfirmHost(): () => void {
  hosts += 1;
  return () => {
    hosts -= 1;
    // No host left to draw the ask: settle it as "went back", or its promise never resolves and the stale ask would return on a remount.
    if (hosts === 0) current?.settle(false);
  };
}

/** Asks for a heavy decision. Resolves true only when the hold completed. */
export function confirmHeavy(options: ConfirmHeavyOptions): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    if (hosts === 0) {
      console.error("confirmHeavy: mount <ConfirmHeavyHost /> once, beside the Toaster (D-267).");
      resolve(false);
      return;
    }
    current?.settle(false);
    const opener = typeof document === "undefined" ? null : (document.activeElement as HTMLElement | null);
    const pending: Pending = {
      options,
      opener,
      settle(ok) {
        if (current !== pending) return;
        current = null;
        emit();
        resolve(ok);
      },
    };
    current = pending;
    emit();
  });
}

/**
 * The takeover for an action that is danger but declares no `heavy` and no `safe` (runAction's default, D-267): its label as the title,
 * the count as the consequence. An action that knows its object names it with `heavy` and says more.
 */
export function defaultHeavy<T>(action: Action<T>, targets: readonly T[], locale: Locale = "nl", hold: HoldLevel = "heavy"): ConfirmHeavyOptions {
  const n = targets.length;
  return {
    glyph: action.glyph,
    title: `${action.label}?`,
    consequence: n <= 1 ? (locale === "en" ? "This goes away." : "Dit gaat weg.") : locale === "en" ? `${n} selected.` : `${n} geselecteerd.`,
    confirmLabel: action.label,
    ...(hold === "medium" ? { hold } : {}),
  };
}
