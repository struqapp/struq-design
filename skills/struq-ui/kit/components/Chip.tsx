// struq-ui kit: components/Chip.tsx
// Implements D-232 (the limit of a capacity bar sits top right as a meta chip) and D-234 (at most 3 meta chips above an
// object's title). A chip is the label role at the chip height, radius xs, on the quiet ground (a ground, never a
// border): it states a fact and is not a control. For a status use Mark; a chip never carries a status colour.

import type { ReactNode } from "react";
import type { GlyphName } from "../meanings";
import { Icon } from "./Icon";

export type ChipProps = {
  glyph?: GlyphName;
  children: ReactNode;
};

export function Chip({ glyph, children }: ChipProps) {
  return (
    <span className="chip t-label">
      {glyph ? <Icon glyph={glyph} size="sm" /> : null}
      {children}
    </span>
  );
}
