// struq-ui kit: components/IconButton.tsx
// Implements D-114 (an icon-only control carries an aria-label and a tooltip with its name and shortcut; the label
// is required in the type), D-112 (icon hover motion only on a standalone icon button under a fine pointer),
// D-063 (the hit area grows on a coarse pointer) and D-124 (aria-disabled with a reason in the tooltip).

import type { ButtonHTMLAttributes } from "react";
import type { GlyphName } from "../meanings";
import { Icon, type IconSizeName } from "./Icon";
import { Tooltip } from "./Tooltip";
import { cx, useFinePointer } from "./util";

export type IconButtonProps = {
  glyph: GlyphName;
  /** Required: the accessible name and the tooltip text. */
  label: string;
  keys?: string;
  size?: IconSizeName;
  /** Opt into the icon hover motion. Only honoured under a fine pointer. */
  motion?: boolean;
  pressed?: boolean;
  /** A filled icon button, for a header primary that has folded to its icon (D-101, D-012). */
  fill?: "primary" | "danger";
  disabledReason?: string;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "disabled" | "aria-label" | "children">;

export function IconButton({ glyph, label, keys, size = "lg", motion = false, pressed, fill, disabledReason, onClick, className, ...rest }: IconButtonProps) {
  const fine = useFinePointer();
  const button = (
    <button
      type="button"
      {...rest}
      className={cx("icon-btn", "ctl", className)}
      aria-label={label}
      aria-pressed={pressed}
      data-fill={fill}
      aria-disabled={disabledReason ? true : undefined}
      onClick={(e) => (disabledReason ? e.preventDefault() : onClick?.(e))}
    >
      <Icon glyph={glyph} size={size} motion={motion && fine} />
    </button>
  );
  return (
    <Tooltip content={disabledReason ?? label} keys={disabledReason ? undefined : keys}>
      {button}
    </Tooltip>
  );
}
