// struq-ui kit: components/Tooltip.tsx
// Implements D-127 (Radix on web only, never title=; 400ms delay, 300ms skip window, max width 18rem; name plus
// shortcut; never the only home of essential meaning), D-198 (an inverted ink fill, no shadow, radius sm) and D-073
// (a tooltip opened inside the skip window shows at 0ms). Touch has no tooltips: a long press shows the label.
// The enter and exit animations live in kit.css on data-state, so Radix waits for the exit before it unmounts.

import * as T from "@radix-ui/react-tooltip";
import { useState, type ReactNode } from "react";
import { motion as m } from "../generated/tokens";
import { Kbd } from "./Kbd";

export function TooltipProvider({ children }: { children: ReactNode }) {
  return (
    <T.Provider delayDuration={m.tooltip.delay} skipDelayDuration={m.tooltip.skip}>
      {children}
    </T.Provider>
  );
}

export type TooltipProps = {
  /** The name of the control, or the reason it is disabled. One sentence at most (D-140). */
  content: ReactNode;
  /** The shortcut, shown as a keycap. */
  keys?: string;
  /** Open regardless of hover, for a hint such as the hold button's "Houd ingedrukt" (D-185). */
  forceOpen?: boolean;
  side?: "top" | "right" | "bottom" | "left";
  children: ReactNode;
};

export function Tooltip({ content, keys, forceOpen, side = "top", children }: TooltipProps) {
  const [open, setOpen] = useState(false);
  return (
    <T.Root open={open || !!forceOpen} onOpenChange={setOpen}>
      <T.Trigger asChild>{children}</T.Trigger>
      <T.Portal>
        <T.Content className="tip" side={side} sideOffset={6} collisionPadding={16}>
          <span className="tip-text">{content}</span>
          {keys ? <Kbd>{keys}</Kbd> : null}
        </T.Content>
      </T.Portal>
    </T.Root>
  );
}
