// struq-ui native kit (Compose): StruqCharts.kt
// Implements D-160 and D-266 (a spark draws a monotone cubic through its points, so it never shows a peak or a dip that is not in the
// data; the point shows only at the end) and the meter of D-264 (it declares which way is good: Ceiling warns at the warn line and
// turns danger at the limit, Floor never turns danger, Neutral is neutral). Drawn in chart-1 with a wash of washAlpha fading to
// nothing, and the muted fill for the meter track.

package struq.kit

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.ProgressBarRangeInfo
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.progressBarRangeInfo
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import struq.tokens.StruqTokens

enum class StruqMeterGood { Ceiling, Floor, Neutral }

@Composable
fun StruqMeter(
    value: Double,
    limit: Double,
    label: String,
    modifier: Modifier = Modifier,
    /** The warn line. A ceiling warns at 80 percent of the limit unless told; a floor warns only when given. */
    warnAt: Double? = null,
    good: StruqMeterGood = StruqMeterGood.Ceiling,
) {
    val dark = LocalStruqDark.current
    val line: Double? = when (good) {
        StruqMeterGood.Ceiling -> warnAt ?: (limit * 0.8)
        StruqMeterGood.Floor -> warnAt
        StruqMeterGood.Neutral -> null
    }
    val fill = when (good) {
        StruqMeterGood.Ceiling -> if (value >= limit) StruqTokens.Colors.danger else if (line != null && value >= line) StruqTokens.Colors.warn else StruqTokens.Colors.inkMuted
        StruqMeterGood.Floor -> if (line != null && value <= line) StruqTokens.Colors.warn else StruqTokens.Colors.inkMuted
        StruqMeterGood.Neutral -> StruqTokens.Colors.inkMuted
    }
    val track = StruqTokens.Colors.mutedFill.resolved(dark)
    val ink = StruqTokens.Colors.ink.resolved(dark)
    val fillColour = fill.resolved(dark)
    val f = if (limit > 0) (value / limit).coerceIn(0.0, 1.0).toFloat() else 0f
    Canvas(
        modifier
            .fillMaxWidth()
            .height(StruqTokens.Space.s2)
            .clearAndSetSemantics {
                contentDescription = label
                progressBarRangeInfo = ProgressBarRangeInfo(value.toFloat(), 0f..limit.toFloat())
            },
    ) {
        val r = CornerRadius(size.height / 2f, size.height / 2f)
        drawRoundRect(track, size = size, cornerRadius = r)
        if (f > 0f) drawRoundRect(fillColour, size = Size(size.width * f, size.height), cornerRadius = r)
        if (line != null && limit > 0) {
            val x = (line / limit).coerceIn(0.0, 1.0).toFloat() * size.width
            drawRect(ink, topLeft = Offset(x - StruqTokens.Line.focus.toPx() / 2f, 0f), size = Size(StruqTokens.Line.focus.toPx(), size.height))
        }
    }
}

@Composable
fun StruqSpark(
    /** The recent values, oldest first. Fewer than three draw nothing. */
    values: List<Double>,
    modifier: Modifier = Modifier,
    /** Names the line for assistive tech. Without it the line is hidden from them; the figure beside it says the number. */
    label: String? = null,
    height: androidx.compose.ui.unit.Dp = StruqTokens.Space.s8 - StruqTokens.Space.s1,
) {
    val dark = LocalStruqDark.current
    val ink = StruqTokens.Colors.chart1.resolved(dark)
    val pts = values.filter { it.isFinite() }
    val a11y = if (label != null) Modifier.semantics { contentDescription = label } else Modifier.clearAndSetSemantics { }
    Canvas(modifier.fillMaxWidth().height(height).then(a11y)) {
        if (pts.size < 3 || size.width <= 0f) return@Canvas
        val pad = StruqTokens.Space.s1.toPx()
        val lo = pts.min()
        val hi = pts.max()
        fun x(i: Int): Double = pad + i.toDouble() / maxOf(1, pts.size - 1) * maxOf(1f, size.width - 2 * pad)
        fun y(v: Double): Double = if (hi == lo) size.height / 2.0 else size.height - pad - (v - lo) / (hi - lo) * (size.height - 2 * pad)
        val points = pts.mapIndexed { i, v -> StruqCurvePoint(x(i), y(v)) }
        val curve = StruqCurve.path(points)
        val wash = Path().apply {
            addPath(curve)
            lineTo(x(pts.size - 1).toFloat(), size.height)
            lineTo(x(0).toFloat(), size.height)
            close()
        }
        drawPath(wash, Brush.verticalGradient(listOf(ink.copy(alpha = StruqTokens.Chart.washAlpha), ink.copy(alpha = 0f))))
        drawPath(curve, ink, style = Stroke(width = 1.5.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round))
        val end = points.last()
        drawCircle(ink, radius = 2.5.dp.toPx(), center = Offset(end.x.toFloat(), end.y.toFloat()))
    }
}
