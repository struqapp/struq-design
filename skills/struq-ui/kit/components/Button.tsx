// struq-ui kit: components/Button.tsx
// Implements D-012 (one ink primary per view, at the far right), D-027 (primary is ink), D-092 (a pending button
// keeps its label and width; a loader replaces the icon slot), D-114 (a text button carries one icon and a one-line
// verb plus object label), D-121 (focus: the ground plus a 2px line; filled buttons use the on-fill colour inset 3px),
// D-124 (disabled is disabled ink, never opacity; aria-disabled so the tooltip can say why), D-140 and D-174.
// See references/states-and-components.md section 4.

import type { ButtonHTMLAttributes, MouseEvent } from "react";
import type { GlyphName } from "../meanings";
import { Icon } from "./Icon";
import { Tooltip } from "./Tooltip";
import { cx } from "./util";

export type ButtonVariant = "primary" | "secondary" | "quiet" | "danger";

export type ButtonProps = {
  variant?: ButtonVariant;
  /** The icon slot is always present, so pending never shifts the button. Leave the glyph out only where a row of
   *  buttons needs aligned labels and this one has no meaning to add (a menu row in a sheet); the slot stays empty. */
  glyph?: GlyphName;
  pending?: boolean;
  /** Set: aria-disabled plus a tooltip that says why (D-124). */
  disabledReason?: string;
  /** The shortcut, shown in the tooltip. */
  keys?: string;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "disabled">;

export function Button({ variant = "secondary", glyph, pending, disabledReason, keys, children, onClick, className, ...rest }: ButtonProps) {
  const blocked = !!pending || !!disabledReason;
  const fill = variant === "primary" || variant === "danger" ? variant : undefined;
  const button = (
    <button
      type="button"
      {...rest}
      className={cx("btn", "ctl", className)}
      data-variant={variant}
      data-fill={fill}
      aria-disabled={disabledReason ? true : undefined}
      aria-busy={pending || undefined}
      onClick={(e: MouseEvent<HTMLButtonElement>) => (blocked ? e.preventDefault() : onClick?.(e))}
    >
      <span className="btn-icon">
        {pending || glyph ? <Icon glyph={pending ? "loader" : (glyph as GlyphName)} size="md" /> : <span className="glyph-slot" aria-hidden="true" />}
      </span>
      <span className="btn-label" data-budget="button">{children}</span>
    </button>
  );
  if (disabledReason) return <Tooltip content={disabledReason}>{button}</Tooltip>;
  if (keys) return <Tooltip content={children} keys={keys}>{button}</Tooltip>;
  return button;
}
