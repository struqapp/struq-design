// struq-ui kit: components/Popup.tsx
// Implements D-104 and D-193 (a menu becomes a sheet only on a coarse pointer below md; a narrow desktop window keeps
// its popover) and D-129 (a popover and a sheet are never both mounted). One component owns the switch, so every
// menu, filter and picker behaves the same. The popover is Radix Popover (focus, Escape, outside press); the sheet is
// the kit Sheet. The enter and exit run in kit.css on data-state, so Radix waits for the exit before it unmounts.

import * as P from "@radix-ui/react-popover";
import { cloneElement, type ReactElement, type ReactNode } from "react";
import { Sheet } from "./Sheet";
import { Tooltip } from "./Tooltip";
import { cx, useSheetMode } from "./util";

export type PopupProps = {
  open: boolean;
  onOpenChange(open: boolean): void;
  /** The one button that opens it. Cloned, so it gets aria-expanded and the open handler in sheet mode. */
  trigger: ReactElement<Record<string, unknown>>;
  /** The trigger's own name as a tooltip, for a trigger that has folded to its icon. Popover mode only. */
  tooltip?: string;
  /** Sheet title; also the popover's accessible name. */
  title: string;
  children: ReactNode;
  /** Sheet footer in sheet mode, popover footer otherwise. */
  footer?: ReactNode;
  align?: "start" | "center" | "end";
  className?: string;
};

export function Popup({ open, onOpenChange, trigger, title, children, footer, tooltip, align = "start", className }: PopupProps) {
  const sheet = useSheetMode();
  if (sheet) {
    return (
      <>
        {cloneElement(trigger, { "aria-haspopup": "dialog", "aria-expanded": open, onClick: () => onOpenChange(true) })}
        <Sheet open={open} onOpenChange={onOpenChange} title={title} footer={footer}>
          {children}
        </Sheet>
      </>
    );
  }
  return (
    <P.Root open={open} onOpenChange={onOpenChange}>
      {tooltip ? (
        <Tooltip content={tooltip}>
          <P.Trigger asChild>{trigger}</P.Trigger>
        </Tooltip>
      ) : (
        <P.Trigger asChild>{trigger}</P.Trigger>
      )}
      <P.Portal>
        <P.Content className={cx("popup", "s-float", className)} align={align} side="bottom" sideOffset={6} collisionPadding={16} aria-label={title}>
          <div className="popup-body">{children}</div>
          {footer ? <div className="popup-footer">{footer}</div> : null}
        </P.Content>
      </P.Portal>
    </P.Root>
  );
}
