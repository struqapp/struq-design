// struq-ui native kit (SwiftUI): StruqCurve.swift
// A Swift port of kit/curve.ts (D-266): a monotone cubic curve through the points (Fritsch and Carlson, the same as d3's
// curveMonotoneX). It never overshoots a point, so a spark never shows a peak or a dip that is not in the data. Same names, same
// arithmetic as the TypeScript; the kit README lists the check that compared the two.

import SwiftUI

struct StruqCurveSegment {
    var x0, y0, c1x, c1y, c2x, c2y, x1, y1: Double
}

enum StruqCurve {
    private static func sign(_ v: Double) -> Double { v < 0 ? -1 : 1 }

    /// The slope at the middle of three points, limited so the curve stays monotone.
    private static func slope3(_ a: CGPoint, _ b: CGPoint, _ c: CGPoint) -> Double {
        let h0 = Double(b.x - a.x), h1 = Double(c.x - b.x)
        let s0 = Double(b.y - a.y) / (h0 != 0 ? h0 : (h1 < 0 ? -0.0 : 0.0))
        let s1 = Double(c.y - b.y) / (h1 != 0 ? h1 : (h0 < 0 ? -0.0 : 0.0))
        let p = (s0 * h1 + s1 * h0) / (h0 + h1)
        let parts = [abs(s0), abs(s1), 0.5 * abs(p)]
        if parts.contains(where: { $0.isNaN }) { return 0 }
        let r = (sign(s0) + sign(s1)) * (parts.min() ?? 0)
        return r.isNaN ? 0 : r
    }

    /// The slope at an end point, from its one neighbour and the slope `t` already found there.
    private static func slope2(_ a: CGPoint, _ b: CGPoint, _ t: Double) -> Double {
        let h = Double(b.x - a.x)
        return h != 0 ? (3 * Double(b.y - a.y) / h - t) / 2 : t
    }

    /// The cubic segments of a monotone curve through the points (x ascending). Fewer than two points give none.
    static func segments(_ pts: [CGPoint]) -> [StruqCurveSegment] {
        let n = pts.count
        if n < 2 { return [] }
        var t = [Double](repeating: 0, count: n)
        if n == 2 {
            let h = Double(pts[1].x - pts[0].x)
            let s = h != 0 ? Double(pts[1].y - pts[0].y) / h : 0
            t[0] = s; t[1] = s
        } else {
            for i in 1..<(n - 1) { t[i] = slope3(pts[i - 1], pts[i], pts[i + 1]) }
            t[0] = slope2(pts[0], pts[1], t[1])
            t[n - 1] = slope2(pts[n - 2], pts[n - 1], t[n - 2])
        }
        var out: [StruqCurveSegment] = []
        for i in 0..<(n - 1) {
            let a = pts[i], b = pts[i + 1]
            let dx = Double(b.x - a.x) / 3
            out.append(StruqCurveSegment(x0: Double(a.x), y0: Double(a.y), c1x: Double(a.x) + dx, c1y: Double(a.y) + dx * t[i], c2x: Double(b.x) - dx, c2y: Double(b.y) - dx * t[i + 1], x1: Double(b.x), y1: Double(b.y)))
        }
        return out
    }

    /// A SwiftUI path through the points: a move, then one cubic per segment.
    static func path(_ pts: [CGPoint]) -> Path {
        var p = Path()
        guard let first = pts.first else { return p }
        p.move(to: first)
        for s in segments(pts) {
            p.addCurve(to: CGPoint(x: s.x1, y: s.y1), control1: CGPoint(x: s.c1x, y: s.c1y), control2: CGPoint(x: s.c2x, y: s.c2y))
        }
        return p
    }
}
