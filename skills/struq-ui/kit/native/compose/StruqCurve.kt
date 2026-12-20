// struq-ui native kit (Compose): StruqCurve.kt
// A Kotlin port of kit/curve.ts (D-266): a monotone cubic curve through the points (Fritsch and Carlson, the same as d3's
// curveMonotoneX). It never overshoots a point, so a spark never shows a peak or a dip that is not in the data. Same names, same
// arithmetic as the TypeScript.

package struq.kit

import androidx.compose.ui.graphics.Path
import kotlin.math.abs
import kotlin.math.min

class StruqCurvePoint(val x: Double, val y: Double)

class StruqCurveSegment(
    val x0: Double, val y0: Double,
    val c1x: Double, val c1y: Double,
    val c2x: Double, val c2y: Double,
    val x1: Double, val y1: Double,
)

object StruqCurve {
    private fun sign(v: Double): Double = if (v < 0) -1.0 else 1.0

    /** The slope at the middle of three points, limited so the curve stays monotone. */
    private fun slope3(a: StruqCurvePoint, b: StruqCurvePoint, c: StruqCurvePoint): Double {
        val h0 = b.x - a.x
        val h1 = c.x - b.x
        val s0 = (b.y - a.y) / (if (h0 != 0.0) h0 else if (h1 < 0) -0.0 else 0.0)
        val s1 = (c.y - b.y) / (if (h1 != 0.0) h1 else if (h0 < 0) -0.0 else 0.0)
        val p = (s0 * h1 + s1 * h0) / (h0 + h1)
        val m = min(min(abs(s0), abs(s1)), 0.5 * abs(p))
        val r = (sign(s0) + sign(s1)) * m
        // The TypeScript ends with `|| 0`: NaN and zero both become zero.
        return if (r.isNaN()) 0.0 else r
    }

    /** The slope at an end point, from its one neighbour and the slope t already found there. */
    private fun slope2(a: StruqCurvePoint, b: StruqCurvePoint, t: Double): Double {
        val h = b.x - a.x
        return if (h != 0.0) (3 * (b.y - a.y) / h - t) / 2 else t
    }

    /** The cubic segments of a monotone curve through the points (x ascending). Fewer than two points give none. */
    fun segments(pts: List<StruqCurvePoint>): List<StruqCurveSegment> {
        val n = pts.size
        if (n < 2) return emptyList()
        val t = DoubleArray(n)
        if (n == 2) {
            val h = pts[1].x - pts[0].x
            val s = if (h != 0.0) (pts[1].y - pts[0].y) / h else 0.0
            t[0] = s
            t[1] = s
        } else {
            for (i in 1 until n - 1) t[i] = slope3(pts[i - 1], pts[i], pts[i + 1])
            t[0] = slope2(pts[0], pts[1], t[1])
            t[n - 1] = slope2(pts[n - 2], pts[n - 1], t[n - 2])
        }
        return (0 until n - 1).map { i ->
            val a = pts[i]
            val b = pts[i + 1]
            val dx = (b.x - a.x) / 3
            StruqCurveSegment(a.x, a.y, a.x + dx, a.y + dx * t[i], b.x - dx, b.y - dx * t[i + 1], b.x, b.y)
        }
    }

    /** A Compose path through the points: a move, then one cubic per segment. */
    fun path(pts: List<StruqCurvePoint>): Path {
        val p = Path()
        val first = pts.firstOrNull() ?: return p
        p.moveTo(first.x.toFloat(), first.y.toFloat())
        for (s in segments(pts)) {
            p.cubicTo(s.c1x.toFloat(), s.c1y.toFloat(), s.c2x.toFloat(), s.c2y.toFloat(), s.x1.toFloat(), s.y1.toFloat())
        }
        return p
    }
}
