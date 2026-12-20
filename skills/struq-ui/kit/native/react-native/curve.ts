// Native kit copy of skill/kit/curve.ts (D-266), byte for byte below this line, so a React Native app needs no file outside this folder.
// The kit README names the parity check. Change curve.ts first, then copy it here again.
// struq-ui kit: curve.ts
// Implements D-266 (line charts and sparks draw a monotone cubic curve, Fritsch and Carlson, the same as d3's curveMonotoneX):
// smooth like the reference CRM's charts, and it never overshoots a point, so it never shows a peak or a dip that is not in the data. No dependency;
// plain functions over {x, y} in drawing space, so a chart can pass its scaled coordinates. Erasable TypeScript only (no enums,
// no parameter properties), so `node curve.selftest.mjs` imports this file directly.

export type CurvePoint = { x: number; y: number };

/** One cubic segment from (x0, y0) to (x1, y1) with its two control points. */
export type CurveSegment = { x0: number; y0: number; c1x: number; c1y: number; c2x: number; c2y: number; x1: number; y1: number };

const sign = (v: number): number => (v < 0 ? -1 : 1);

/** The slope at the middle of three points, limited so the curve stays monotone (Fritsch and Carlson). */
function slope3(a: CurvePoint, b: CurvePoint, c: CurvePoint): number {
  const h0 = b.x - a.x;
  const h1 = c.x - b.x;
  const s0 = (b.y - a.y) / (h0 || (h1 < 0 ? -0 : 0));
  const s1 = (c.y - b.y) / (h1 || (h0 < 0 ? -0 : 0));
  const p = (s0 * h1 + s1 * h0) / (h0 + h1);
  return (sign(s0) + sign(s1)) * Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(p)) || 0;
}

/** The slope at an end point, from its one neighbour and the slope t already found there. */
function slope2(a: CurvePoint, b: CurvePoint, t: number): number {
  const h = b.x - a.x;
  return h ? (3 * (b.y - a.y) / h - t) / 2 : t;
}

/**
 * The cubic segments of a monotone curve through the points (x ascending). Two points give one straight segment; a point at the
 * same x as its neighbour gives a straight segment too. Fewer than two points give none.
 */
export function monotoneSegments(pts: readonly CurvePoint[]): CurveSegment[] {
  const n = pts.length;
  if (n < 2) return [];
  const t: number[] = new Array(n).fill(0);
  if (n === 2) {
    const h = pts[1].x - pts[0].x;
    t[0] = t[1] = h ? (pts[1].y - pts[0].y) / h : 0;
  } else {
    for (let i = 1; i < n - 1; i += 1) t[i] = slope3(pts[i - 1], pts[i], pts[i + 1]);
    t[0] = slope2(pts[0], pts[1], t[1]);
    t[n - 1] = slope2(pts[n - 2], pts[n - 1], t[n - 2]);
  }
  const out: CurveSegment[] = [];
  for (let i = 0; i < n - 1; i += 1) {
    const a = pts[i];
    const b = pts[i + 1];
    const dx = (b.x - a.x) / 3;
    out.push({ x0: a.x, y0: a.y, c1x: a.x + dx, c1y: a.y + dx * t[i], c2x: b.x - dx, c2y: b.y - dx * t[i + 1], x1: b.x, y1: b.y });
  }
  return out;
}

const f = (v: number): string => v.toFixed(1);

/** An SVG path `d` through the points: "M x y C c1 c2 x y ...". A single point is a bare move; no points give "". */
export function monotonePath(pts: readonly CurvePoint[]): string {
  if (!pts.length) return "";
  const head = `M${f(pts[0].x)} ${f(pts[0].y)}`;
  const body = monotoneSegments(pts).map((s) => ` C${f(s.c1x)} ${f(s.c1y)} ${f(s.c2x)} ${f(s.c2y)} ${f(s.x1)} ${f(s.y1)}`);
  return head + body.join("");
}
