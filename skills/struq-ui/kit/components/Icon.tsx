// struq-ui kit: components/Icon.tsx
// Implements D-110, D-111, D-112, D-113 and D-203. One wrapper renders every icon: a canon size token, motion off by
// default (the package default is on), and no colour, accent, stroke or label props, which the canon bans.
// Icon motion plays only on a standalone icon button under a fine pointer (D-112), so `motion` is opt-in.

import type { SVGProps } from "react";
import { iconSize } from "../generated/tokens";
import type { GlyphName } from "../meanings";
import { packageGlyphs } from "./glyphs";
import { StatusShape, isShape } from "./StatusShape";

export type IconSizeName = keyof typeof iconSize;

export type IconProps = {
  glyph: GlyphName;
  size?: IconSizeName;
  /** Hover motion. Only for a standalone icon button; never in nav, tabs, menus, palette, rows or toolbars. */
  motion?: boolean;
} & Omit<SVGProps<SVGSVGElement>, "ref" | "color" | "children" | "strokeWidth" | "width" | "height">;

/** Renders a registry glyph by name at a canon size. A loader keeps its loop; everything else is still. */
export function Icon({ glyph, size = "md", motion = false, ...rest }: IconProps) {
  const px = iconSize[size];
  if (isShape(glyph)) return <StatusShape shape={glyph} size={px} {...rest} />;
  const Glyph = packageGlyphs[glyph];
  const animate = glyph === "loader" ? "hover" : motion ? "hover" : "none";
  return <Glyph size={px} animate={animate} {...rest} />;
}
