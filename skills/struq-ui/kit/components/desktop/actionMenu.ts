// struq-ui kit: components/desktop/actionMenu.ts
// Implements D-255 (one action list feeds every surface) and D-260 (a menu groups its actions under small labels in a fixed
// order: Openen, Maken, Bewerken, Verplaatsen, Versturen, Kopiëren, then the danger actions last). Turns registered `Action`s
// and a set of targets into the plain `MenuItem`s the row menu button, the right-click ContextMenu, the bulk bar overflow
// and a Sheet all render. The reason an action is off (D-216), the key it shows and the group it sits in all come from
// the action, so no surface can disagree with another. Every item's `run` goes through runAction, so the routing of a danger action is
// the same from the menu, the right-click menu, the bulk bar, the palette and the keys (D-267, D-275): a `heavy` action, a danger
// action on more than one target and a `safe: "hold"` action (no hold here) open the confirm takeover and its own `run` only runs on
// a yes; only a single target with `safe: "undo"` runs at once with its undo toast. The palette and the "?" sheet never read the section: they read
// the action's own `group`, so they list the same actions in the same words as before.

import type { Locale } from "../../meanings";
import type { MenuItem } from "../Menu";
import { ACTION_SECTIONS, actionReason, runAction, type Action } from "../keys";
import { desktopCopy } from "./copy";

export type ActionMenuOptions<T> = {
  locale?: Locale;
  /** Which actions show. Default: every action that acts on targets ("one" or "some"), never screen-level ones. */
  include?(action: Action<T>): boolean;
  /** Draw the small labels over the groups. Default true; a bulk overflow or a toolbar menu may leave them off. */
  labels?: boolean;
};

const acts = <T,>(a: Action<T>) => (a.applies ?? "some") !== "none";

/** The group an action sits in: its section, "edit" when it has none. A danger action sits in its own last group. */
const DANGER = "\u0000danger";
const sectionOf = <T,>(a: Action<T>): string => (a.danger ? DANGER : (a.section ?? "edit"));

/** The place of a group in the fixed order: the six, then any other section the app named, then the danger group. */
const rankOf = (section: string): number => {
  if (section === DANGER) return ACTION_SECTIONS.length + 1;
  const i = (ACTION_SECTIONS as readonly string[]).indexOf(section);
  return i < 0 ? ACTION_SECTIONS.length : i;
};

/**
 * The actions as menu items for these targets. The groups come in the fixed order of D-260; inside a group the actions keep the
 * order the list gave them, so the app decides what leads a group.
 */
export function actionMenuItems<T>(actions: readonly Action<T>[], targets: readonly T[], options: ActionMenuOptions<T> = {}): MenuItem[] {
  const include = options.include ?? acts;
  const t = desktopCopy[options.locale ?? "nl"];
  const labels = options.labels !== false;
  return actions
    .filter(include)
    .map((a, i) => ({ a, i, section: sectionOf(a) }))
    .sort((x, y) => rankOf(x.section) - rankOf(y.section) || x.i - y.i)
    .map(({ a, section }) => ({
      id: a.id,
      label: a.label,
      glyph: a.glyph,
      keys: a.keys ?? a.shownKeys,
      danger: a.danger,
      group: section,
      groupLabel: labels ? (t.menuGroups as Record<string, string | undefined>)[section] : undefined,
      disabledReason: actionReason(a as Action<unknown>, targets, options.locale),
      run: () => {
        runAction(a, targets, options.locale);
      },
    }));
}
