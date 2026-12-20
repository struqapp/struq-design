// struq-ui kit: components/desktop/ContextMenu.tsx
// Implements D-255 (every row and object has a right-click menu with the same actions as its menu button, each showing
// its shortcut), D-225 and D-210 (the surface is the kit Menu's: Radix on .s-float with --shadow-float, the same rows,
// glyph slot, keycaps, danger ink and disabled reason, because it renders through Menu's own MenuRows), D-216 (a
// disabled item says why), D-122 (one highlight, keyboard and pointer share it). It opens at the pointer and is keyboard
// navigable (arrows, Home, End, type-ahead, Esc); the Menu key and Shift+F10 reach it because the browser turns them into
// a contextmenu event on the focused element. On a coarse pointer below md a long press (500ms) opens the same items in
// a Sheet, like Menu does (D-104, D-225); the native callout is off on the target.

import * as C from "@radix-ui/react-context-menu";
import { cloneElement, useRef, useState, type PointerEvent, type ReactElement, type MouseEvent } from "react";
import { haptic } from "../haptics";
import { MenuRows, MenuSheetItems, resolveItems, type MenuItems } from "../Menu";
import { Sheet } from "../Sheet";
import { useSheetMode } from "../util";

/** How long a finger rests before the sheet opens, in ms, near the platform's own long press. */
const LONG_PRESS_MS = 500;
/** How far a finger may drift before it is a scroll, not a press, in px (D-164). */
const LONG_PRESS_SLOP = 10;

export type ContextMenuProps = {
  /** The actions for the target, or a function that builds them when the menu opens. */
  items: MenuItems;
  /** The sheet title on a coarse pointer, and the menu's accessible name. */
  title: string;
  /** One quiet line above the items: the name of the object the menu opened on (D-260). */
  heading?: string;
  /** Runs when the menu is about to open, before its items are built: select the row the pointer is on. */
  onOpenAt?(): void;
  disabled?: boolean;
  /** The one element the menu belongs to. It keeps its own props and handlers. */
  children: ReactElement<Record<string, unknown>>;
};

/** A child of the content, so a lazy list is built when the menu mounts and never before. */
function ContextRows({ items, heading }: { items: MenuItems; heading?: string }) {
  // The context Item, Separator and Label take the same props as the dropdown's; the renderer is shared on purpose.
  return <MenuRows Item={C.Item as never} Separator={C.Separator as never} Label={C.Label as never} items={resolveItems(items)} heading={heading} />;
}

function LongPressSheet({ items, title, onOpenAt, children }: Omit<ContextMenuProps, "disabled" | "heading">) {
  const [open, setOpen] = useState(false);
  const shown = useRef<ReturnType<typeof resolveItems>>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const origin = useRef({ x: 0, y: 0 });
  const fired = useRef(false);
  const own = children.props as {
    onPointerDown?(e: PointerEvent): void;
    onPointerMove?(e: PointerEvent): void;
    onPointerUp?(e: PointerEvent): void;
    onPointerCancel?(e: PointerEvent): void;
    onContextMenu?(e: MouseEvent): void;
    onClickCapture?(e: MouseEvent): void;
  };
  const cancel = () => clearTimeout(timer.current);
  if (open) shown.current = resolveItems(items);

  return (
    <>
      {cloneElement(children, {
        "data-ctx-touch": "",
        onPointerDown: (e: PointerEvent) => {
          own.onPointerDown?.(e);
          if (e.pointerType === "mouse") return;
          origin.current = { x: e.clientX, y: e.clientY };
          fired.current = false;
          cancel();
          timer.current = setTimeout(() => {
            fired.current = true;
            onOpenAt?.();
            haptic("threshold");
            setOpen(true);
          }, LONG_PRESS_MS);
        },
        onPointerMove: (e: PointerEvent) => {
          own.onPointerMove?.(e);
          if (Math.hypot(e.clientX - origin.current.x, e.clientY - origin.current.y) > LONG_PRESS_SLOP) cancel();
        },
        onPointerUp: (e: PointerEvent) => {
          own.onPointerUp?.(e);
          cancel();
        },
        onPointerCancel: (e: PointerEvent) => {
          own.onPointerCancel?.(e);
          cancel();
        },
        // The browser's own long-press menu would sit on ours.
        onContextMenu: (e: MouseEvent) => {
          own.onContextMenu?.(e);
          e.preventDefault();
        },
        // The press that opened the sheet must not also select or open the row on release.
        onClickCapture: (e: MouseEvent) => {
          if (fired.current) {
            e.stopPropagation();
            e.preventDefault();
            fired.current = false;
            return;
          }
          own.onClickCapture?.(e);
        },
      })}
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

export function ContextMenu({ items, title, heading, onOpenAt, disabled, children }: ContextMenuProps) {
  const sheet = useSheetMode();
  if (disabled) return children;
  if (sheet) return <LongPressSheet items={items} title={title} onOpenAt={onOpenAt}>{children}</LongPressSheet>;
  const own = children.props as { onContextMenu?(e: MouseEvent): void };
  return (
    <C.Root>
      <C.Trigger asChild>
        {cloneElement(children, {
          onContextMenu: (e: MouseEvent) => {
            own.onContextMenu?.(e);
            onOpenAt?.();
          },
        })}
      </C.Trigger>
      <C.Portal>
        <C.Content className="menu s-float" collisionPadding={16} aria-label={title}>
          <ContextRows items={items} heading={heading} />
        </C.Content>
      </C.Portal>
    </C.Root>
  );
}
