// struq-ui kit: components/StatusShape.tsx
// The six inline status shapes (D-204): needs-you, waiting, working, paused, live and unknown (a broken ring, D-015).
// Drawn on a 16 grid until the icon factory ports them into @struq/icons (D-115). The interim shapes are exempt from
// "never override stroke width" because they are not from the package. Paint rules live in kit.css (data-g).

import type { ReactNode, SVGProps } from "react";
import { SHAPE_GLYPHS, type GlyphName, type ShapeGlyphName } from "../meanings";
import { cx } from "./util";

export const isShape = (g: GlyphName): g is ShapeGlyphName => (SHAPE_GLYPHS as readonly string[]).includes(g);

// Shapes on a 16 grid. data-g names the paint (see kit.css): ring, broken, fill, line, on.
const SHAPES: Record<ShapeGlyphName, ReactNode> = {
  "needs-you": (
    <>
      <path d="M8 0.9 15.1 8 8 15.1 0.9 8Z" data-g="fill" />
      <path d="M8 4.8v3.7M8 11.1v.1" data-g="on" />
    </>
  ),
  waiting: (
    <>
      <circle cx="8" cy="8" r="6.5" data-g="ring" />
      <path d="M8 2.9A5.1 5.1 0 0 0 8 13.1Z" data-g="fill" />
    </>
  ),
  working: (
    <>
      <circle cx="8" cy="8" r="6.5" data-g="ring" />
      <circle cx="8" cy="8" r="2.6" data-g="fill" />
    </>
  ),
  paused: (
    <>
      <circle cx="8" cy="8" r="6.5" data-g="ring" />
      <path d="M6.3 5.7v4.6M9.7 5.7v4.6" data-g="line" />
    </>
  ),
  live: (
    <>
      <circle cx="8" cy="8" r="1.7" data-g="fill" />
      <path d="M5 5.4a4.1 4.1 0 0 0 0 5.2M11 5.4a4.1 4.1 0 0 1 0 5.2M2.9 3.4a7 7 0 0 0 0 9.2M13.1 3.4a7 7 0 0 1 0 9.2" data-g="line" />
    </>
  ),
  unknown: (
    <>
      <circle cx="8" cy="8" r="6.5" data-g="broken" />
      <path d="M6.2 6.2 9.8 9.8M9.8 6.2 6.2 9.8" data-g="line" />
    </>
  ),
};

/** An inline status shape. Colour comes only from the tone of the host (`color`); knock-outs use the host surface. */
export function StatusShape({ shape, size = 16, className, ...rest }: { shape: ShapeGlyphName; size?: number } & Omit<SVGProps<SVGSVGElement>, "ref" | "children">) {
  return (
    <svg
      className={cx("status-glyph", className)}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      aria-hidden="true"
      focusable="false"
      data-icon={shape}
      {...rest}
    >
      {SHAPES[shape]}
    </svg>
  );
}
