// struq-ui kit: components/Menu.tsx
// Implements D-225 (a menu is Radix DropdownMenu on .s-float with --shadow-float; on a coarse pointer below md it
// becomes a Sheet, never by width alone), D-210, D-216 (a disabled item says why), D-217 (the destructive item lives
// in the menu in danger ink, with the hold or undo ladder applied by the caller) and D-122 (one highlight at a time,
// keyboard and pointer share it). The items are plain data so the same list also feeds a SwipeRow overflow, and (D-255)
// the right-click ContextMenu, which renders them through the same MenuRows and MenuSheetItems below, so a row menu
// button and a right-click show one list. Items may carry a `group`: a hairline sits where the group changes, and a
// `groupLabel` draws the small label over the first item of a group (D-260). A menu may carry a `heading`: one quiet line
// with the object's name above everything, so a right-click on a row says what it will act on (D-260).

import * as M from "@radix-ui/react-dropdown-menu";
import { cloneElement, Fragment, useRef, useState, type ReactElement } from "react";
import type { GlyphName } from "../meanings";
import { Button } from "./Button";
import { Icon } from "./Icon";
import { KeyCaps } from "./keys";
import { Sheet } from "./Sheet";
import { cx, useSheetMode } from "./util";

export type MenuItem = {
  id: string;
  /** Object first, infinitive last in Dutch (D-219). */
  label: string;
  /** Only when the glyph adds meaning the label lacks (a check on the current choice, a trash can on delete). A row
   *  without one keeps the empty slot, so every label starts on the same line (D-114). */
  glyph?: GlyphName;
  run(): void;
  danger?: boolean;
  disabledReason?: string;
  /** A combo from the key table ("mod+shift+d", "e"), drawn as keycaps. */
  keys?: string;
  /** A section name. Consecutive items with a different group are parted by a hairline. */
  group?: string;
  /** The small label drawn over the first item of its group (D-260): "Openen", "Bewerken". */
  groupLabel?: string;
};

/** A list, or a function that builds it when the menu opens, so a row never builds menus it does not show. */
export type MenuItems = readonly MenuItem[] | (() => readonly MenuItem[]);

export const resolveItems = (items: MenuItems): readonly MenuItem[] => (typeof items === "function" ? items() : items);

export type MenuProps = {
  trigger: ReactElement<Record<string, unknown>>;
  items: MenuItems;
  /** The sheet title on a coarse pointer, and the menu's accessible name. */
  title: string;
  /** One quiet line above the items: the name of the object the menu acts on (D-260). */
  heading?: string;
  /** Which edge of the trigger the menu lines up with. "end" (default) suits a trigger at the right of a bar; "start" a value in a row or a strip. */
  align?: "start" | "end";
};

type ItemPrimitive = typeof M.Item;
type SeparatorPrimitive = typeof M.Separator;
type LabelPrimitive = typeof M.Label;

/**
 * The rows of a menu, for any Radix menu family: pass its `Item` and `Separator`. The dropdown and the context menu
 * share this renderer, so they cannot drift apart (D-255).
 */
export function MenuRows({ Item, Separator, Label, items, heading }: { Item: ItemPrimitive; Separator: SeparatorPrimitive; Label: LabelPrimitive; items: readonly MenuItem[]; heading?: string }) {
  return (
    <>
      {heading ? <Label className="menu-heading t-meta" data-menu-heading="">{heading}</Label> : null}
      {items.map((it, i) => (
        <Fragment key={it.id}>
          {i > 0 && it.group !== items[i - 1].group ? <Separator className="menu-sep" /> : null}
          {it.groupLabel && (i === 0 || it.group !== items[i - 1].group) ? <Label className="menu-group t-label" data-menu-group="">{it.groupLabel}</Label> : null}
          <Item className={cx("menu-item", "t-body")} data-danger={it.danger ? "" : undefined} disabled={!!it.disabledReason} onSelect={it.run}>
            {it.glyph ? <Icon glyph={it.glyph} size="md" /> : <span className="glyph-slot" aria-hidden="true" />}
            <span className="menu-label">{it.label}</span>
            {it.disabledReason ? <span className="t-meta">{it.disabledReason}</span> : null}
            {it.keys ? <KeyCaps combo={it.keys} /> : null}
          </Item>
        </Fragment>
      ))}
    </>
  );
}

/** The same items as full-width buttons, for a Sheet on a coarse pointer. */
export function MenuSheetItems({ items, onPick }: { items: readonly MenuItem[]; onPick(item: MenuItem): void }) {
  return (
    <div className="menu-sheet">
      {items.map((it, i) => (
        <Fragment key={it.id}>
          {i > 0 && it.group !== items[i - 1].group ? <hr className="menu-sep" /> : null}
          {it.groupLabel && (i === 0 || it.group !== items[i - 1].group) ? <p className="menu-group t-label">{it.groupLabel}</p> : null}
          <Button variant={it.danger ? "danger" : "quiet"} glyph={it.glyph} disabledReason={it.disabledReason} onClick={() => onPick(it)}>
            {it.label}
          </Button>
        </Fragment>
      ))}
    </div>
  );
}

export function Menu({ trigger, items, title, heading, align = "end" }: MenuProps) {
  const sheet = useSheetMode();
  const [open, setOpen] = useState(false);
  // The sheet keeps the list it opened with while it slides out.
  const shown = useRef<readonly MenuItem[]>([]);
  if (sheet && open) shown.current = resolveItems(items);
  if (sheet) {
    return (
      <>
        {cloneElement(trigger, { "aria-haspopup": "dialog", "aria-expanded": open, onClick: () => setOpen(true) })}
        <Sheet open={open} onOpenChange={setOpen} title={title}>
          <MenuSheetItems
            items={shown.current}
            onPick={(it) => {
              setOpen(false);
              setTimeout(it.run, 0);
            }}
          />
        </Sheet>
      </>
    );
  }
  return (
    <M.Root open={open} onOpenChange={setOpen}>
      <M.Trigger asChild>{trigger}</M.Trigger>
      <M.Portal>
        <M.Content className="menu s-float" align={align} sideOffset={6} collisionPadding={16} aria-label={title}>
          <DropdownRows items={items} heading={heading} />
        </M.Content>
      </M.Portal>
    </M.Root>
  );
}

/** A child of the content, so a lazy list is built when the menu mounts and never before. */
function DropdownRows({ items, heading }: { items: MenuItems; heading?: string }) {
  return <MenuRows Item={M.Item} Separator={M.Separator} Label={M.Label} items={resolveItems(items)} heading={heading} />;
}
