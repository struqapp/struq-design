// struq-ui kit: components/keys.tsx
// Implements D-128 and D-200: one key table drives the listener, the "?" help sheet and the hints in tooltips and the
// palette. Canon keys: Cmd/Ctrl+K palette, Esc up one layer, ? help sheet, / focus search, arrows and Enter in lists,
// Cmd/Ctrl+Z undo, Alt+T toasts (Sonner's own hotkey). No bare-letter shortcuts while a text field has focus (D-200).
// D-255 extends the table with the screen's own actions: a screen registers its `Action`s once with `useActions`, and
// every surface reads that one list (the row menu button, the right-click menu, the bulk bar, the palette and this help
// sheet), so a shortcut shown anywhere is the one that works. The list keys (arrows and j/k, Enter, Space, Shift+arrows,
// mod+A, Esc) are listed here and handled by ListView itself, like the arrows always were. A screen action may not take
// a key the table already owns (a collision throws in development, like the panel limits). See
// references/states-and-components.md section 12.

import { useIsPresent } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { isDev } from "../env";
import type { GlyphName } from "../meanings";
import { confirmHeavy, defaultHeavy, type ConfirmHeavyOptions } from "./confirmHeavy";
import { copy } from "./copy";
import { desktopCopy } from "./desktop/copy";
import { notifyUndo, pushUndo } from "./undo";
import { Kbd } from "./Kbd";
import { Sheet } from "./Sheet";
import { useLocale } from "./util";

export type KeyId =
  | "palette" | "help" | "search" | "undo" | "toasts" | "escape" | "arrows"
  | "listMove" | "listOpen" | "listSelect" | "listExtend" | "listAll" | "listClear" | "listSort";

export interface KeyDef {
  id: KeyId;
  /** "mod+k", "?", "alt+t". mod is Cmd on a Mac and Ctrl elsewhere. Several chords for display are space separated. */
  combo: string;
  label: { nl: string; en: string };
  /** Works while a text field has focus. Bare keys never do (D-200). */
  inField: boolean;
  /** Listed in the help sheet, handled elsewhere (a layer, Sonner or the list itself). */
  displayOnly?: boolean;
  /** The help sheet group. Default "general". */
  group?: "general" | "lists";
  /** Every chord this entry owns, when `combo` is only the display form. Used to refuse a colliding screen action. */
  chords?: readonly string[];
}

export const canonKeys: readonly KeyDef[] = [
  { id: "palette", combo: "mod+k", label: { nl: "Opdrachten openen", en: "Open commands" }, inField: true },
  { id: "help", combo: "?", label: { nl: "Sneltoetsen tonen", en: "Show shortcuts" }, inField: false },
  { id: "search", combo: "/", label: { nl: "Zoeken", en: "Search" }, inField: false },
  { id: "undo", combo: "mod+z", label: { nl: "Ongedaan maken", en: "Undo" }, inField: false },
  { id: "toasts", combo: "alt+t", label: { nl: "Meldingen openen", en: "Open notifications" }, inField: true, displayOnly: true },
  { id: "escape", combo: "escape", label: { nl: "Een laag terug", en: "Back one layer" }, inField: true, displayOnly: true },
  { id: "arrows", combo: "arrowup arrowdown enter", label: { nl: "Door lijsten bladeren", en: "Move through lists" }, inField: true, displayOnly: true, group: "lists" },
  { id: "listMove", combo: "j k", label: { nl: "Volgende of vorige rij", en: "Next or previous row" }, inField: false, displayOnly: true, group: "lists", chords: ["j", "k", "home", "end", "pageup", "pagedown"] },
  { id: "listOpen", combo: "enter", label: { nl: "Rij openen", en: "Open the row" }, inField: false, displayOnly: true, group: "lists" },
  { id: "listSelect", combo: "space", label: { nl: "Rij selecteren", en: "Select the row" }, inField: false, displayOnly: true, group: "lists" },
  { id: "listExtend", combo: "shift+arrowup arrowdown", label: { nl: "Selectie uitbreiden", en: "Extend the selection" }, inField: false, displayOnly: true, group: "lists", chords: ["shift+arrowup", "shift+arrowdown", "shift+j", "shift+k"] },
  { id: "listAll", combo: "mod+a", label: { nl: "Alles selecteren", en: "Select all" }, inField: false, displayOnly: true, group: "lists" },
  { id: "listSort", combo: "mod+shift+s", label: { nl: "Sortering wisselen", en: "Change the sort" }, inField: false, displayOnly: true, group: "lists" },
  { id: "listClear", combo: "escape", label: { nl: "Selectie wissen", en: "Clear the selection" }, inField: false, displayOnly: true, group: "lists" },
];

export const isMac = (): boolean => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

const NAMES: Record<string, { mac: string; other: string }> = {
  mod: { mac: "\u2318", other: "Ctrl" },
  alt: { mac: "\u2325", other: "Alt" },
  shift: { mac: "\u21E7", other: "Shift" },
  escape: { mac: "Esc", other: "Esc" },
  arrowup: { mac: "\u2191", other: "\u2191" },
  arrowdown: { mac: "\u2193", other: "\u2193" },
  arrowleft: { mac: "\u2190", other: "\u2190" },
  arrowright: { mac: "\u2192", other: "\u2192" },
  enter: { mac: "Enter", other: "Enter" },
  space: { mac: "Space", other: "Space" },
  delete: { mac: "Del", other: "Del" },
  backspace: { mac: "\u232B", other: "Backspace" },
  tab: { mac: "Tab", other: "Tab" },
  home: { mac: "Home", other: "Home" },
  end: { mac: "End", other: "End" },
};

/** The keycap texts for a combo, one per key. */
export function comboParts(combo: string, mac: boolean = isMac()): string[] {
  return combo
    .split(/[+ ]/)
    .filter(Boolean)
    .map((k) => NAMES[k]?.[mac ? "mac" : "other"] ?? (k.length === 1 ? k.toUpperCase() : k));
}

/** One string for a tooltip: "Ctrl K". */
export const formatCombo = (combo: string, mac: boolean = isMac()): string => comboParts(combo, mac).join(" ");

export const keyOf = (id: KeyId): KeyDef => canonKeys.find((k) => k.id === id)!;

function inTextField(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el || !el.tagName) return false;
  if (el.isContentEditable) return true;
  const tag = el.tagName;
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag !== "INPUT") return false;
  const type = (el as HTMLInputElement).type;
  return !["button", "checkbox", "radio", "range", "submit", "reset", "file", "color", "image"].includes(type);
}

type Chord = { mod: boolean; alt: boolean; shift: boolean; key: string };

function parseChord(combo: string): Chord {
  const parts = combo.toLowerCase().split("+");
  return { mod: parts.includes("mod"), alt: parts.includes("alt"), shift: parts.includes("shift"), key: parts[parts.length - 1] };
}

function matches(e: KeyboardEvent, combo: string, mac: boolean): boolean {
  const c = parseChord(combo);
  const hasMod = mac ? e.metaKey : e.ctrlKey;
  const strayMod = mac ? e.ctrlKey : e.metaKey;
  if (strayMod || c.mod !== hasMod || c.alt !== e.altKey) return false;
  const name = e.key === " " ? "space" : e.key.toLowerCase();
  if (name !== c.key) return false;
  // A symbol key (? and /) may need shift to be typed at all, so shift is only compared for letters and named keys.
  if (c.key.length === 1 && !/[a-z]/.test(c.key)) return true;
  return c.shift === e.shiftKey;
}

export type KeyHandlers = Partial<Record<KeyId, (e: KeyboardEvent) => void>>;

/** One listener for the whole table. Handlers are read through a ref, so the listener binds once. */
export function useKeys(handlers: KeyHandlers): void {
  const ref = useRef(handlers);
  ref.current = handlers;
  useEffect(() => {
    const mac = isMac();
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing) return;
      const typing = inTextField(e.target);
      for (const def of canonKeys) {
        if (def.displayOnly) continue;
        const run = ref.current[def.id];
        if (!run || !matches(e, def.combo, mac)) continue;
        if (typing && !def.inField) return;
        e.preventDefault();
        run(e);
        return;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

export function KeyCaps({ combo }: { combo: string }) {
  return (
    <span className="keycaps">
      {comboParts(combo).map((p, i) => (
        <Kbd key={`${p}${i}`}>{p}</Kbd>
      ))}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Screen actions (D-255): one registry, every surface reads it
// ---------------------------------------------------------------------------

/** How many targets an action needs: "none" runs on the screen, "one" on exactly one item, "some" on one or more. */
export type ActionApplies = "none" | "one" | "some";

/** What an action may return: the line the undo toast shows, and how to take it back. */
export type ActionResult = {
  message: string;
  /** Takes the action back. reportAction pushes it on the one undo stack, so the toast button and Ctrl+Z answer the same entry. */
  undo?: () => void;
  /** Show the undo toast (D-144). Default true when there is an undo; false keeps the undo on Ctrl+Z only. */
  toast?: boolean;
};

// Method syntax keeps the type bivariant, so an Action<Order> registers where an Action<unknown> is stored.
type Reason<T> = { reason(targets: readonly T[]): string | undefined }["reason"];

/**
 * The menu groups of D-260, in the fixed order a menu draws them: Openen, Maken, Bewerken, Verplaatsen, Versturen, Kopiëren,
 * then the danger actions last. Each is a small label over its items in the row menu and the right-click menu. A section name
 * outside this list still parts the items by a hairline, but has no label and sorts after the six.
 */
export const ACTION_SECTIONS = ["open", "create", "edit", "move", "send", "copy"] as const;
export type ActionSection = (typeof ACTION_SECTIONS)[number];

export interface Action<T = unknown> {
  id: string;
  /** Object first, infinitive last in Dutch (D-219): "Bestelling markeren als verzonden". */
  label: string;
  /** Every action has one glyph (D-114); a menu row without one keeps the empty slot, a palette row always shows it. */
  glyph: GlyphName;
  /** A combo from the key table: "e", "mod+shift+d", "delete". Bare letters are dead while a text field has focus (D-200). */
  keys?: string;
  /** A key the list handles itself (Enter), drawn in menus and the palette but not bound by the registry, so it may be a canon list key. */
  shownKeys?: string;
  /**
   * The menu group (D-260): one of ACTION_SECTIONS ("open", "create", "edit", "move", "send", "copy"). The row menu and the right-click
   * menu draw the groups in that fixed order, each under its small label, with the danger actions last in a group of their own.
   * It is the menu only: `group` stays the palette and help heading, so the palette and the "?" sheet read the same list as before.
   * An action with no section sits under "edit".
   */
  section?: ActionSection | (string & {});
  /**
   * Also shown as an icon button at the row's end on hover and focus, beside the row menu (D-260). At most two per list. A quick
   * button acts on the one row it sits on, whatever else is selected: `run` gets `[row]`. Mark it quick only when one row is the
   * natural scope ("finish this task"); an action that also makes sense for many still applies to "some" and shows in the bulk bar too.
   * Openen is built in (Enter and a double click): never declare it, and never mark it quick.
   */
  quick?: boolean;
  /**
   * Chooses what the bulk bar shows (it appears from two selected rows). `true` puts the action there as a button, in list order, up to
   * three; the first danger action always has a button too (D-217). With no action marked `bulk`, the bar shows the first two calm
   * "some" actions and the first danger one. An action that is not shown sits in the bar's "..." menu, so none is lost. `false` keeps
   * an action out of the buttons (it stays in the menu) even when it would be first in line.
   */
  bulk?: boolean;
  /**
   * Destructive: danger ink in menus and the bulk bar. A danger action is safe by default (D-217, D-267): it must declare how it is
   * safe, or the registry makes it safe for it. `heavy` (the takeover), `safe: "undo"` (it is reversible: `run` returns an undo) or
   * `safe: "hold"` (a medium `HoldButton` guards it where it is reached). With none of the three, `runAction` routes it to the
   * confirm takeover through `defaultHeavy` (its label as the title, the count as the line) and, in development, warns once.
   * The routing, in one place (D-275): a danger action on MORE THAN ONE target always opens the takeover, whatever `safe` says. On
   * one target `safe: "undo"` runs at once with its undo toast; `safe: "hold"` never runs from `runAction` (a key, a menu, the
   * palette and the bulk bar have no hold), it opens the takeover with the medium 600 ms hold. Only a `HoldButton`'s own
   * `onConfirm` runs a `safe: "hold"` action, through `runHeld`.
   */
  danger?: boolean;
  /**
   * How a danger action is already safe without the takeover, on a single target: "undo" says `run` returns an `ActionResult` with
   * an `undo` (checked in development, once); "hold" says a medium `HoldButton` (600 ms) guards it where it is reached, and
   * `runAction` opens the medium takeover for it from every surface that has no hold. Several targets ignore `safe` and open the
   * heavy takeover (D-275). Anything else, and the danger action opens the takeover.
   */
  safe?: "undo" | "hold";
  /**
   * A heavy decision (D-267): irreversible, outward or many items. Returns what the confirm takeover says for these targets, or null when
   * the targets need no takeover (one task with an undo toast, where seven tasks are heavy). Every surface that runs the action (the key,
   * the row menu, the right-click menu, the bulk bar, the palette) goes through it, so the screen asks before `run` is called and `run`
   * only runs on a yes. A heavy action returns no undo: the ladder never stacks a confirm and an undo toast (D-217). The app mounts
   * one `ConfirmHeavyHost` for it.
   */
  heavy?(targets: readonly T[]): ConfirmHeavyOptions | null;
  /** Set, or returned for the current targets: the action is off and the surface says why (D-216). */
  disabledReason?: string | Reason<T>;
  /** The help sheet heading and the menu section this action sits under. Menus draw a hairline between sections. */
  group?: string;
  /** A screen-level action ("none") the toolbar draws as the one ink primary, at the far right (D-012). One per screen. */
  primary?: boolean;
  /** Default "some". "none" acts on the screen (new, import); "one" shows disabled with a reason when several are selected. */
  applies?: ActionApplies;
  /** Runs on the targets: the selection, or the one row a menu was opened on. Return { message, undo } to offer an undo. */
  run(targets: readonly T[]): void | ActionResult;
}

export type BoundAction = {
  /** Unique across sources. */
  key: string;
  action: Action<unknown>;
  /** The source's group name, the palette heading and the help sheet heading for actions without their own. */
  group?: string;
  targets(): readonly unknown[];
};

type Source = { id: symbol; group?: string; actions: () => readonly Action<unknown>[]; targets: () => readonly unknown[]; signature: string };

const sources = new Map<symbol, Source>();
const listeners = new Set<() => void>();
let snapshot: readonly BoundAction[] = [];

function rebuild(): void {
  const next: BoundAction[] = [];
  for (const s of sources.values()) {
    for (const action of s.actions()) next.push({ key: `${String(s.id.description)}:${action.id}`, action, group: s.group, targets: s.targets });
  }
  snapshot = next;
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** The actions of every screen that is present, in registration order. Re-renders when they change. */
export const useActiveActions = (): readonly BoundAction[] => useSyncExternalStore(subscribe, () => snapshot, () => snapshot);

/**
 * Reports what an action did. A result with an undo shows the undo toast, and the same one undo entry answers Ctrl+Z and the
 * toast button, once (D-126, D-144, D-255). Called by `runAction`; an app calls it for work that is not an Action (a dialog
 * that finished a pick, an inline edit). A result without an undo says nothing: a toast is for undo, an out-of-view result
 * or a failure, never for a plain success.
 */
export function reportAction(result: ActionResult | null): void {
  if (!result?.undo || result.toast === false) {
    if (result?.undo) pushUndo(result.undo);
    return;
  }
  notifyUndo(result.message, result.undo);
}

/** Whether the target count suits the action. */
export function appliesTo(action: Action<unknown>, count: number): boolean {
  const applies = action.applies ?? "some";
  return applies === "none" ? true : applies === "one" ? count === 1 : count >= 1;
}

/** The reason an action is off for these targets, in the active locale, or undefined when it can run. */
export function actionReason(action: Action<unknown>, targets: readonly unknown[], locale: "nl" | "en" = "nl"): string | undefined {
  const own = typeof action.disabledReason === "function" ? action.disabledReason(targets) : action.disabledReason;
  if (own) return own;
  const applies = action.applies ?? "some";
  if (applies === "one" && targets.length !== 1) return targets.length === 0 ? desktopCopy[locale].needsSome : desktopCopy[locale].needsOne;
  if (applies === "some" && targets.length === 0) return desktopCopy[locale].needsSome;
  return undefined;
}

const warned = new Set<string>();
const warnOnce = (id: string, message: string) => {
  if (!isDev || warned.has(id)) return;
  warned.add(id);
  console.warn(message);
};

/**
 * Runs an action on targets through the one path every surface shares (keys, the row menu, the right-click menu, the palette and the
 * bulk bar). Returns whether it ran (or, when it needs the takeover, whether it asked). The routing of a danger action (D-217, D-267,
 * D-275):
 *   - `heavy(targets)` returns text: the takeover opens with it (heavy hold, 1000 ms).
 *   - more than one target: the takeover opens whatever `safe` says, with `heavy`'s text or the default one (heavy hold).
 *   - one target, `safe: "undo"`: runs at once, the undo toast is the safety.
 *   - one target, `safe: "hold"`: opens the takeover with the medium 600 ms hold. None of these surfaces has a hold of its own, so
 *     `run` is never called here; a `HoldButton`'s `onConfirm` calls `runHeld` instead.
 *   - one target, none of the above declared: the takeover with the default text (heavy hold), and a development warning.
 * A calm action runs at once. `locale` is the takeover's language; with none it follows <html lang>.
 */
export function runAction<T>(action: Action<T>, targets: readonly T[], locale?: "nl" | "en"): boolean {
  const a = action as Action<unknown>;
  if (actionReason(a, targets)) return false;
  let ask = a.heavy?.(targets);
  if (!ask && a.danger) {
    const lang = locale ?? (typeof document !== "undefined" && document.documentElement.lang.startsWith("en") ? "en" : "nl");
    if (targets.length > 1) {
      ask = defaultHeavy(a, targets, lang);
    } else if (a.safe === "hold") {
      ask = defaultHeavy(a, targets, lang, "medium");
    } else if (ask === undefined && !a.safe) {
      warnOnce(`unsafe:${a.id}`, `runAction: the danger action "${a.id}" declares no heavy, safe: "undo" or safe: "hold", so it opens the confirm takeover with a default text. Declare how it is safe (D-217, D-267).`);
      ask = defaultHeavy(a, targets, lang);
    }
  }
  if (ask) {
    // A heavy action runs only after the hold on the takeover completes (D-267). The caller has it started; the decision comes later.
    const held = [...targets];
    void confirmHeavy(ask).then((yes) => {
      if (!yes) return;
      const done = a.run(held);
      if (done) reportAction(done);
    });
    return true;
  }
  const result = a.run(targets);
  if (a.danger && a.safe === "undo" && !(result && result.undo)) {
    warnOnce(`noundo:${a.id}`, `runAction: "${a.id}" says safe: "undo" but run returned no undo. Return { message, undo } or declare heavy (D-217).`);
  }
  if (result) reportAction(result);
  return true;
}

/**
 * The one way a `safe: "hold"` action runs: from the `onConfirm` of the `HoldButton` that guards it (D-275). It skips the takeover
 * because the hold was the confirm, and reports the result like `runAction` does. Never call it from a key, a menu or a click.
 */
export function runHeld<T>(action: Action<T>, targets: readonly T[]): void {
  const done = action.run(targets);
  if (done) reportAction(done);
}

const signatureOf = (actions: readonly Action<unknown>[]) => actions.map((a) => [a.id, a.label, a.glyph, a.keys, a.shownKeys, a.section, a.quick, a.bulk, a.danger, typeof a.heavy, a.safe, typeof a.disabledReason === "string" ? a.disabledReason : typeof a.disabledReason, a.group, a.applies, a.primary].join("|")).join("\n");

/** Every chord the key table owns, so a screen action cannot take one (a key bound twice is a defect). */
function reservedChords(): Set<string> {
  const out = new Set<string>();
  for (const k of canonKeys) for (const c of k.chords ?? k.combo.split(" ")) out.add(c.toLowerCase());
  return out;
}

function guardActions(actions: readonly Action<unknown>[]): void {
  const ids = new Set<string>();
  const combos = new Map<string, string>();
  const reserved = reservedChords();
  for (const a of actions) {
    if (ids.has(a.id)) throw new Error(`useActions: action id "${a.id}" is registered twice (D-255)`);
    ids.add(a.id);
    if (!a.keys) continue;
    const combo = a.keys.toLowerCase();
    if (reserved.has(combo)) throw new Error(`useActions: "${a.keys}" on "${a.id}" is already a canon or list key (D-200, D-255)`);
    const other = combos.get(combo);
    if (other) throw new Error(`useActions: "${a.keys}" is bound to both "${other}" and "${a.id}" (D-255)`);
    combos.set(combo, a.id);
  }
}

let installed = false;
function onActionKey(e: KeyboardEvent): void {
  if (e.defaultPrevented || e.isComposing || e.repeat) return;
  const target = e.target as HTMLElement | null;
  // A dialog, a sheet or a menu is the top layer: the screen behind it does not take keys.
  if (target?.closest?.('[role="dialog"],[role="alertdialog"],[role="menu"]')) return;
  const mac = isMac();
  const typing = inTextField(target);
  for (const bound of snapshot) {
    const keys = bound.action.keys;
    if (!keys || !matches(e, keys, mac)) continue;
    if (typing && !/(^|\+)(mod|alt)(\+|$)/i.test(keys)) continue;
    const targets = bound.targets();
    if (!appliesTo(bound.action, targets.length) || actionReason(bound.action, targets)) continue;
    e.preventDefault();
    runAction(bound.action, targets);
    return;
  }
}

function install(): void {
  if (installed) return;
  installed = true;
  window.addEventListener("keydown", onActionKey);
}
function uninstall(): void {
  if (!installed || sources.size > 0) return;
  installed = false;
  window.removeEventListener("keydown", onActionKey);
}

export type UseActionsOptions<T> = {
  /** The current selection, read when an action runs from a key or the palette. Omit for screen-level actions. */
  targets?: () => readonly T[];
  /** The palette and help sheet heading for these actions. Default "Dit scherm". */
  group?: string;
};

/**
 * Registers a screen's actions with the one registry (D-255). While the screen is present the palette lists them, the
 * help sheet shows their keys and the key listener runs them on `targets()`. A leaving screen lets go at once, so two
 * screens never hold the same key (D-079). Pass a memoised list, or let it change freely: only a change of what the
 * actions say (id, label, keys, reason) re-renders the surfaces, never a new function identity.
 */
export function useActions<T>(actions: readonly Action<T>[], options: UseActionsOptions<T> = {}): void {
  const present = useIsPresent();
  const id = useRef<symbol>(null as unknown as symbol);
  if (!id.current) id.current = Symbol("actions");
  const latest = useRef({ actions: actions as readonly Action<unknown>[], targets: options.targets as (() => readonly unknown[]) | undefined });
  latest.current = { actions: actions as readonly Action<unknown>[], targets: options.targets as (() => readonly unknown[]) | undefined };
  if (isDev) guardActions(actions as readonly Action<unknown>[]);

  useLayoutEffect(() => {
    if (!present) return;
    const key = id.current;
    sources.set(key, { id: key, group: options.group, actions: () => latest.current.actions, targets: () => latest.current.targets?.() ?? [], signature: "" });
    install();
    rebuild();
    return () => {
      sources.delete(key);
      rebuild();
      uninstall();
    };
  }, [present, options.group]);

  // After every render: tell the surfaces only when what the actions say has changed.
  useLayoutEffect(() => {
    const s = sources.get(id.current);
    if (!s) return;
    const sig = signatureOf(latest.current.actions);
    if (sig === s.signature) return;
    s.signature = sig;
    rebuild();
  });
}

// ---------------------------------------------------------------------------
// Help sheet (D-128): canon keys, list keys and the screen's action keys, grouped
// ---------------------------------------------------------------------------

type HelpRow = { id: string; label: string; combo: string };

/** The "?" sheet, generated from the same table and the same registry (D-128, D-255). */
export function HelpSheet({ open, onOpenChange }: { open: boolean; onOpenChange(open: boolean): void }) {
  const locale = useLocale();
  const t = desktopCopy[locale];
  const active = useActiveActions();
  const groups: Array<{ name: string; rows: HelpRow[] }> = [
    { name: t.groupGeneral, rows: canonKeys.filter((k) => (k.group ?? "general") === "general").map((k) => ({ id: k.id, label: k.label[locale], combo: k.combo })) },
    { name: t.groupLists, rows: canonKeys.filter((k) => k.group === "lists").map((k) => ({ id: k.id, label: k.label[locale], combo: k.combo })) },
  ];
  for (const b of active) {
    if (!b.action.keys) continue;
    const name = b.action.group ?? b.group ?? t.groupScreen;
    let g = groups.find((x) => x.name === name);
    if (!g) groups.push((g = { name, rows: [] }));
    g.rows.push({ id: b.key, label: b.action.label, combo: b.action.keys });
  }
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={copy[locale].keysTitle}>
      <div className="key-groups">
        {groups.map((g) => (
          <section className="key-group" key={g.name} aria-label={g.name}>
            <h3 className="t-label key-group-heading">{g.name}</h3>
            <dl className="key-table">
              {g.rows.map((k) => (
                <div className="key-table-row" key={k.id}>
                  <dt className="t-body">{k.label}</dt>
                  <dd className="key-table-keys">
                    <KeyCaps combo={k.combo} />
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </Sheet>
  );
}
