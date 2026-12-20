// struq-ui native kit (React Native): glyphs.tsx
// Implements D-110 and D-211 (the one icon family is @struq/icons; this is the one file that draws it), D-187 (two tones on native:
// a base part and an accent part, both in the control's ink at rest, the accent part in iconAccentLive when the control is current,
// selected or pressed) and D-204 (the six inline status shapes the package lacks are drawn here on a 16 grid).
// The drawings come from glyph-data.ts, which `scripts/native-icons.mjs` generates from the package's neutral SVGs, so Metro needs
// no SVG transformer. Sizes are the iconSize tokens. An unknown name draws nothing and warns in development.

import { memo } from "react";
import Svg, { Circle, G, Line, Path, Rect } from "react-native-svg";
import { glyphData, type GlyphShape } from "./glyph-data";
import { SHAPE_GLYPHS, type GlyphName, type ShapeGlyphName } from "./meanings";
import { iconSize } from "./tokens";
import { useStruqTheme, useSurface } from "./theme";

export type IconSizeName = keyof typeof iconSize;

export type IconProps = {
  glyph: GlyphName;
  size?: IconSizeName;
  /** An exact size in points, only for the takeover glyph at 40 (D-267). Every other icon uses a size token. */
  px?: number;
  /** Ink of the drawing. Default: the muted ink. A status passes its tone colour. */
  color?: string;
  /** The control is current, selected or pressed: the accent part draws in the live accent (D-111, D-187). */
  live?: boolean;
};

export const isShape = (g: GlyphName): g is ShapeGlyphName => (SHAPE_GLYPHS as readonly string[]).includes(g);

type Paint = "ring" | "broken" | "fill" | "line" | "on";
type ShapePart = { el: "path" | "circle"; paint: Paint; d?: string; cx?: number; cy?: number; r?: number };

// The six shapes on a 16 grid, paint named as data-g in StatusShape.tsx.
const SHAPES: Record<ShapeGlyphName, readonly ShapePart[]> = {
  "needs-you": [
    { el: "path", d: "M8 0.9 15.1 8 8 15.1 0.9 8Z", paint: "fill" },
    { el: "path", d: "M8 4.8v3.7M8 11.1v.1", paint: "on" },
  ],
  waiting: [
    { el: "circle", cx: 8, cy: 8, r: 6.5, paint: "ring" },
    { el: "path", d: "M8 2.9A5.1 5.1 0 0 0 8 13.1Z", paint: "fill" },
  ],
  working: [
    { el: "circle", cx: 8, cy: 8, r: 6.5, paint: "ring" },
    { el: "circle", cx: 8, cy: 8, r: 2.6, paint: "fill" },
  ],
  paused: [
    { el: "circle", cx: 8, cy: 8, r: 6.5, paint: "ring" },
    { el: "path", d: "M6.3 5.7v4.6M9.7 5.7v4.6", paint: "line" },
  ],
  live: [
    { el: "circle", cx: 8, cy: 8, r: 1.7, paint: "fill" },
    { el: "path", d: "M5 5.4a4.1 4.1 0 0 0 0 5.2M11 5.4a4.1 4.1 0 0 1 0 5.2M2.9 3.4a7 7 0 0 0 0 9.2M13.1 3.4a7 7 0 0 1 0 9.2", paint: "line" },
  ],
  unknown: [
    { el: "circle", cx: 8, cy: 8, r: 6.5, paint: "broken" },
    { el: "path", d: "M6.2 6.2 9.8 9.8M9.8 6.2 6.2 9.8", paint: "line" },
  ],
};

const STROKE = 1.5;

function StatusShapeDraw({ shape, px, color, knockout }: { shape: ShapeGlyphName; px: number; color: string; knockout: string }) {
  return (
    <Svg width={px} height={px} viewBox="0 0 16 16" accessible={false} importantForAccessibility="no-hide-descendants">
      {SHAPES[shape].map((p, i) => {
        const common =
          p.paint === "fill"
            ? { fill: color }
            : p.paint === "on"
              ? { fill: "none", stroke: knockout, strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const }
              : { fill: "none", stroke: color, strokeWidth: STROKE, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, strokeDasharray: p.paint === "broken" ? "3 2.4" : undefined };
        return p.el === "circle" ? <Circle key={i} cx={p.cx} cy={p.cy} r={p.r} {...common} /> : <Path key={i} d={p.d} {...common} />;
      })}
    </Svg>
  );
}

function Shape({ s }: { s: GlyphShape }) {
  const a = s.a;
  switch (s.t) {
    case "path":
      return <Path d={a.d} />;
    case "line":
      return <Line x1={a.x1} y1={a.y1} x2={a.x2} y2={a.y2} />;
    case "circle":
      return <Circle cx={a.cx} cy={a.cy} r={a.r} />;
    default:
      return <Rect x={a.x} y={a.y} width={a.width} height={a.height} rx={a.rx} ry={a.ry ?? a.rx} />;
  }
}

/** Renders a registry glyph by name at a canon size. Colour comes from the caller, never from the drawing (D-203). */
export const Icon = memo(function Icon({ glyph, size = "md", px: exact, color, live }: IconProps) {
  const { c } = useStruqTheme();
  const surface = useSurface();
  const px = exact ?? iconSize[size];
  const ink = color ?? c["ink-muted"];
  if (isShape(glyph)) return <StatusShapeDraw shape={glyph} px={px} color={ink} knockout={c[surface]} />;
  const data = glyphData[glyph];
  if (!data) {
    if (__DEV__) console.warn(`Icon: "${glyph}" is not in glyph-data.ts. Run scripts/native-icons.mjs with it.`);
    return <Svg width={px} height={px} accessible={false} />;
  }
  return (
    <Svg width={px} height={px} viewBox="0 0 24 24" fill="none" stroke={ink} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" accessible={false} importantForAccessibility="no-hide-descendants">
      <G>{data.base.map((s, i) => <Shape key={i} s={s} />)}</G>
      {data.accent.length ? <G stroke={live ? c["icon-accent-live"] : ink}>{data.accent.map((s, i) => <Shape key={i} s={s} />)}</G> : null}
    </Svg>
  );
});
