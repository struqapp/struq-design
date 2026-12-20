// struq-ui kit: components/desktop/BulkBar.tsx
// Implements D-255 (a bulk bar of actions for the selection) and D-092 and D-096 (it is an overlay: it floats over the
// list's bottom edge and never pushes the list, which keeps a reserved strip under its last row), D-012 (no ink
// primary here: the one primary belongs to the screen, so the bar uses secondary and danger buttons), D-011 (at most 3
// actions show, the rest sit in a menu; `bulk` on an action chooses which), D-217 (a destructive action keeps its danger ink;
// D-267, D-275: on two or more rows it always opens the confirm takeover, whatever the action's `safe` says, with the action's own `heavy`
// text or a default from its label and the count; only a single row with `safe: "undo"` runs at once), D-122
// and D-070 (it enters on the surface curve and duration with 8px of rise, exits at 0.7x), D-081
// (reduced motion cuts to a fade). It appears from 2 selected rows, shows the count ("3 geselecteerd") and clears the
// selection with its close button or Esc (the list handles Esc). Place it inside the list's positioned wrapper.

import { AnimatePresence, motion } from "motion/react";
import { variants } from "../../motion";
import { Button } from "../Button";
import { IconButton } from "../IconButton";
import { Menu } from "../Menu";
import { appliesTo, formatCombo, type Action } from "../keys";
import { useLocale } from "../util";
import { actionMenuItems } from "./actionMenu";
import { desktopCopy } from "./copy";

/** How many actions show as buttons before the rest move into the menu. */
export const BULK_VISIBLE = 3;
/** The bar appears from this many selected rows. */
export const BULK_FROM = 2;

export type BulkBarProps<T> = {
  /** The selected rows. */
  targets: readonly T[];
  /** The screen's actions. Those that act on one or more rows show here; "one" and "none" actions do not. */
  actions: readonly Action<T>[];
  onClear(): void;
};

export function BulkBar<T>({ targets, actions, onClear }: BulkBarProps<T>) {
  const t = desktopCopy[useLocale()];
  const locale = useLocale();
  const open = targets.length >= BULK_FROM;
  const bulk = actions.filter((a) => (a.applies ?? "some") === "some" && appliesTo(a as Action<unknown>, targets.length));
  // The first danger action always keeps a button: the destructive verb is never hidden in a menu (D-217).
  const danger = bulk.find((a) => a.danger);
  const calm = bulk.filter((a) => a !== danger);
  // `bulk: true` on any action chooses the buttons itself; with none marked, the first calm ones lead (the first two beside the danger one),
  // and `bulk: false` keeps an action in the menu.
  const chosen = calm.some((a) => a.bulk) ? calm.filter((a) => a.bulk) : calm.filter((a) => a.bulk !== false);
  const shown = danger ? [...chosen.slice(0, BULK_VISIBLE - 1), danger] : chosen.slice(0, BULK_VISIBLE);
  const rest = bulk.filter((a) => !shown.includes(a));
  const items = actionMenuItems(shown, targets, { locale });
  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="bulk"
          className="bulk-bar s-float"
          role="toolbar"
          aria-label={t.bulkActions}
          data-bulk-bar=""
          variants={variants.surface}
          initial="hidden"
          animate="visible"
          exit="exit"
        >
          <span className="bulk-count t-strong t-num" role="status">{t.selectedCount(targets.length)}</span>
          <div className="bulk-actions">
            {shown.map((a) => {
              // The menu items come sorted into their groups, so the button finds its own by id, never by position.
              const item = items.find((x) => x.id === a.id);
              return (
                <Button
                  key={a.id}
                  variant={a.danger ? "danger" : "secondary"}
                  glyph={a.glyph}
                  keys={a.keys ?? a.shownKeys ? formatCombo((a.keys ?? a.shownKeys) as string) : undefined}
                  disabledReason={item?.disabledReason}
                  onClick={() => item?.run()}
                  data-action={a.id}
                >
                  {a.label}
                </Button>
              );
            })}
            {rest.length ? (
              <Menu
                title={t.moreActions}
                items={() => actionMenuItems(rest, targets, { locale })}
                trigger={<IconButton glyph="more" label={t.moreActions} size="lg" />}
              />
            ) : null}
          </div>
          <IconButton glyph="close" label={t.clearSelection} keys="Esc" size="lg" onClick={onClear} />
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
