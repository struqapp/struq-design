// struq-ui kit: components/AskTwiceButton.tsx
// Implements D-218 (the outward verb of a decision queue asks twice, inline: the first press arms the button for 3
// seconds and its label becomes the confirm wording, for example "Versturen naar klant"; the second press commits; no
// dialog) on top of D-126 and D-217 (outward: leaves the building, so it asks twice). The button keeps the width of
// the wider of its two labels so arming never shifts a neighbour (D-092). Armed is announced politely and is also
// visible: the label, the danger ink and the glyph. Escape and a blur disarm it. Reduced motion changes nothing: no
// motion is involved. See references/interactions.md section 16.

import { useEffect, useRef, useState } from "react";
import { motion as m } from "../generated/tokens";
import type { GlyphName } from "../meanings";
import { haptic } from "./haptics";
import { Icon } from "./Icon";
import { cx } from "./util";

/** How long the first press stays armed (D-218): tokens.json motion.ask-twice, CSS --ask-twice-arm. */
export const ARM_MS: number = m.askTwice;

export type AskTwiceButtonProps = {
  /** The verb at rest: "Klant informeren". Verb plus object. */
  children: string;
  /** The wording while armed: "Versturen naar klant". */
  confirmLabel: string;
  glyph: GlyphName;
  /** Runs on the second press. */
  onConfirm(): void;
  className?: string;
};

export function AskTwiceButton({ children, confirmLabel, glyph, onConfirm, className }: AskTwiceButtonProps) {
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const disarm = () => {
    clearTimeout(timer.current);
    setArmed(false);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  const press = () => {
    if (!armed) {
      setArmed(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setArmed(false), ARM_MS);
      return;
    }
    disarm();
    haptic("success");
    onConfirm();
  };

  return (
    <button
      type="button"
      className={cx("btn", "ctl", "ask", className)}
      data-variant="secondary"
      data-ink={armed ? "danger" : undefined}
      data-armed={armed ? "" : undefined}
      onClick={press}
      onBlur={disarm}
      onKeyDown={(e) => {
        if (e.key === "Escape" && armed) {
          e.stopPropagation();
          disarm();
        }
      }}
    >
      <span className="btn-icon">
        <Icon glyph={glyph} size="md" />
      </span>
      <span className="btn-label ask-labels" aria-live="polite">
        <span data-budget="button" data-on={!armed ? "" : undefined} aria-hidden={armed || undefined}>{children}</span>
        <span data-budget="button" data-on={armed ? "" : undefined} aria-hidden={!armed || undefined}>{confirmLabel}</span>
      </span>
    </button>
  );
}
