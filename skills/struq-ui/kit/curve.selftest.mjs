// struq-ui kit: curve.selftest.mjs
// Self-test for curve.ts (D-266). Run: node curve.selftest.mjs
// Needs Node 22.18 or newer (type stripping), which imports the erasable TypeScript directly.
// The rule under test: a monotone curve never overshoots. Every control point of a segment lies inside the y range of that
// segment's two end points, for monotone data and for any other data, so the curve never draws a peak or a dip that is not in the data.
import assert from 'node:assert/strict';
import { monotonePath, monotoneSegments } from './curve.ts';

let n = 0;
const ok = (cond, label) => {
  assert.ok(cond, label);
  n += 1;
};
const EPS = 1e-9;

/** What is wrong with a segment list: every control point must stay inside its segment's own y range (and x inside its x range), and be a number. */
const violations = (segs) => {
  const bad = [];
  segs.forEach((s, i) => {
    const lo = Math.min(s.y0, s.y1) - EPS;
    const hi = Math.max(s.y0, s.y1) + EPS;
    const finite = [s.c1x, s.c1y, s.c2x, s.c2y].every(Number.isFinite);
    if (!finite) bad.push(`segment ${i}: a control point is not a number`);
    if (!(s.c1y >= lo && s.c1y <= hi)) bad.push(`segment ${i}: first control y ${s.c1y} outside [${lo}, ${hi}]`);
    if (!(s.c2y >= lo && s.c2y <= hi)) bad.push(`segment ${i}: second control y ${s.c2y} outside [${lo}, ${hi}]`);
    const xs = [s.c1x, s.c2x];
    if (!xs.every((x) => x >= Math.min(s.x0, s.x1) - EPS && x <= Math.max(s.x0, s.x1) + EPS)) bad.push(`segment ${i}: a control x is outside the segment`);
  });
  return bad;
};

const within = (pts, label) => {
  const segs = monotoneSegments(pts);
  ok(segs.length === Math.max(0, pts.length - 1), `${label}: one segment per gap`);
  const bad = violations(segs);
  ok(bad.length === 0, `${label}: ${bad.join("; ")}`);
};

/**
 * A known-bad tangent rule, to prove the check can fail: the Catmull-Rom tangent (the slope between the two neighbours, no limit).
 * It looks smooth and it overshoots wherever the data turns or steps, which is exactly what the monotone rule exists to prevent.
 */
const catmullSegments = (pts) => {
  const n = pts.length;
  const t = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    return b.x === a.x ? 0 : (b.y - a.y) / (b.x - a.x);
  });
  return pts.slice(0, -1).map((a, i) => {
    const b = pts[i + 1];
    const dx = (b.x - a.x) / 3;
    return { x0: a.x, y0: a.y, c1x: a.x + dx, c1y: a.y + dx * t[i], c2x: b.x - dx, c2y: b.y - dx * t[i + 1], x1: b.x, y1: b.y };
  });
};

// Fixed shapes. Monotone data first: the case the rule is named after.
const line = (ys) => ys.map((y, i) => ({ x: i * 10, y }));
within(line([0, 1, 2, 3, 4]), 'straight rise');
within(line([0, 1, 10, 11, 12, 40]), 'rise with a jump');
within(line([40, 12, 11, 10, 1, 0]), 'fall with a jump');
within(line([5, 5, 5, 5]), 'flat');
within(line([0, 0, 0, 9, 9, 9]), 'step shape (flat, rise, flat)');
within(line([0, 100, 100.5, 101, 300]), 'plateau then spike');
// Data with a peak and a dip: the peak is a data point, the curve must not rise above it.
within(line([0, 8, 3, 9, 1, 6]), 'zigzag');
within([{ x: 0, y: 3 }, { x: 1, y: 3 }, { x: 5, y: 40 }, { x: 5.5, y: 2 }, { x: 20, y: 2 }], 'uneven x');
within(line([2, 9]), 'two points');

// A point at the same x as its neighbour (a step, a repeated reading): straight there, never a NaN, never outside its segment.
within([{ x: 0, y: 0 }, { x: 5, y: 3 }, { x: 5, y: 9 }, { x: 10, y: 10 }], 'duplicate x in the middle');
within([{ x: 0, y: 0 }, { x: 0, y: 4 }, { x: 10, y: 5 }], 'duplicate x at the start');
within([{ x: 0, y: 1 }, { x: 10, y: 5 }, { x: 10, y: 5 }], 'duplicate point at the end');
within([{ x: 0, y: 1 }, { x: 4, y: 5 }, { x: 4, y: 5 }, { x: 4, y: 2 }, { x: 9, y: 3 }], 'three points on one x');
ok(!/NaN|Infinity/.test(monotonePath([{ x: 0, y: 0 }, { x: 5, y: 3 }, { x: 5, y: 9 }, { x: 10, y: 10 }])), 'duplicate x gives no NaN in the path');

// The known-bad fixture: the unlimited tangent overshoots, and the check says so. If this ever passes, the check has gone blind.
{
  const step = line([0, 0, 0, 9, 9, 9]);
  ok(violations(catmullSegments(step)).length > 0, 'known-bad: an unlimited tangent overshoots a step, and the check flags it');
  ok(violations(catmullSegments(line([0, 1, 10, 11, 12, 40]))).length > 0, 'known-bad: an unlimited tangent overshoots a rise with a jump, and the check flags it');
  ok(violations(monotoneSegments(step)).length === 0, 'the monotone rule passes the same step');
  // A tangent that is not a number is also caught.
  ok(violations([{ x0: 0, y0: 0, c1x: NaN, c1y: 0, c2x: 1, c2y: 1, x1: 1, y1: 1 }]).length > 0, 'known-bad: a NaN control point is flagged');
}

// The curve goes through every point.
{
  const pts = line([3, 8, 2, 7]);
  const segs = monotoneSegments(pts);
  pts.slice(0, -1).forEach((p, i) => ok(segs[i].x0 === p.x && segs[i].y0 === p.y, `starts at point ${i}`));
  ok(segs[segs.length - 1].x1 === pts[3].x && segs[segs.length - 1].y1 === pts[3].y, 'ends at the last point');
}

// A local extremum has a flat tangent: the control points on both sides sit at the extremum's own height.
{
  const segs = monotoneSegments(line([0, 10, 0]));
  ok(Math.abs(segs[0].c2y - 10) < EPS && Math.abs(segs[1].c1y - 10) < EPS, 'a peak is flat at the peak');
}

// Seeded random data: monotone up, monotone down and unconstrained, 200 series each.
{
  let seed = 20261220;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let k = 0; k < 200; k += 1) {
    const len = 3 + Math.floor(rnd() * 20);
    const up = [];
    let y = rnd() * 10;
    for (let i = 0; i < len; i += 1) {
      y += rnd() < 0.3 ? 0 : rnd() * 50;
      up.push(y);
    }
    within(line(up), `random rise ${k}`);
    within(line([...up].reverse()), `random fall ${k}`);
    within(line(Array.from({ length: len }, () => rnd() * 100 - 50)), `random free ${k}`);
    // Uneven x spacing as well.
    let x = 0;
    within(up.map((v) => ({ x: (x += 0.1 + rnd() * 30), y: v })), `random uneven ${k}`);
  }
}

// Path text.
ok(monotonePath([]) === '', 'no points, no path');
ok(monotonePath([{ x: 1, y: 2 }]) === 'M1.0 2.0', 'one point is a bare move');
ok(monotonePath(line([0, 10])) === 'M0.0 0.0 C3.3 3.3 6.7 6.7 10.0 10.0', 'two points are a straight cubic');
ok(/^M0\.0 0\.0( C(-?\d+\.\d \d+\.\d ){2}\d+\.\d \d+\.\d){3}$/.test(monotonePath(line([0, 4, 2, 9]))), 'three segments, each a C with six numbers');
ok(!monotonePath(line([0, 4, 2, 9])).includes('NaN'), 'no NaN');
ok(!monotonePath(line([1, 1, 1])).includes('NaN'), 'flat data has no NaN');

console.log(`curve.selftest: ${n} assertions passed`);
