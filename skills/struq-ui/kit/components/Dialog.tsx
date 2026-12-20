// struq-ui kit: components/Dialog.tsx
// Implements D-210 (a dialog is .s-float), D-192 (a tabbed or stepped dialog has a fixed height so the footer never
// moves), D-074 and D-071 (enter at the surface duration with 8px of rise, exit at 0.7x) and D-121. Radix Dialog gives
// focus trap, scroll lock, Escape and aria. A --line-strong edge separates it from the scrim. A dialog is for a
// decision the user must make; a sheet is for a task. Sizes: sm 28rem, md 34rem, lg 48rem (D-102).

import * as D from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "motion/react";
import { useRef, type ReactNode } from "react";
import { variants } from "../motion";
import { copy } from "./copy";
import { IconButton } from "./IconButton";
import { cx, focusFirstIn, useLocale } from "./util";

export type DialogProps = {
  open: boolean;
  onOpenChange(open: boolean): void;
  title: string;
  description?: string;
  size?: "sm" | "md" | "lg";
  /** Tabbed and stepped dialogs keep one height (D-192). */
  fixedHeight?: boolean;
  footer?: ReactNode;
  children: ReactNode;
};

export function Dialog({ open, onOpenChange, title, description, size = "md", fixedHeight, footer, children }: DialogProps) {
  const t = copy[useLocale()];
  const box = useRef<HTMLDivElement>(null);
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open ? (
          <D.Portal forceMount>
            <D.Overlay asChild forceMount>
              <motion.div className="dialog-scrim" variants={variants.scrim} initial="hidden" animate="visible" exit="exit" />
            </D.Overlay>
            <div className="dialog-pos">
              <D.Content
                asChild
                forceMount
                // First focus: the first field, else the primary action, never the close button (and so no tooltip on open).
                onOpenAutoFocus={(e) => {
                  e.preventDefault();
                  focusFirstIn(box.current);
                }}
              >
                <motion.div ref={box} tabIndex={-1} className={cx("dialog", "s-float")} data-size={size} data-fixed={fixedHeight ? "" : undefined} variants={variants.surface} initial="hidden" animate="visible" exit="exit">
                  <header className="dialog-head">
                    <D.Title className="t-heading dialog-title" data-budget="title">{title}</D.Title>
                    <IconButton glyph="close" label={t.close} onClick={() => onOpenChange(false)} />
                  </header>
                  {description ? <D.Description className="t-meta dialog-description">{description}</D.Description> : null}
                  <div className="dialog-body" data-scroll="dialog">{children}</div>
                  {footer ? <footer className="dialog-footer">{footer}</footer> : null}
                </motion.div>
              </D.Content>
            </div>
          </D.Portal>
        ) : null}
      </AnimatePresence>
    </D.Root>
  );
}
