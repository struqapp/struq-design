// struq-ui native kit (Compose): StruqGlyph.kt
// Implements D-110 and D-211 (the one icon family is @struq/icons; this is the one place it is drawn), D-187 (two tones: a base layer
// and an accent layer, both in the control's ink at rest, the accent layer in iconAccentLive when the control is current, selected or
// pressed) and D-204 (the six inline status shapes the package lacks are drawn here on a 16 grid).
// The drawings are the VectorDrawables that `scripts/native-icons.mjs` writes (res/drawable/struq_<name>.xml). Run it with --split to
// also get struq_<name>_base.xml and struq_<name>_accent.xml, which the live accent needs. They are found by name, so an app does not
// need a generated R index; a missing drawable draws nothing and logs in debug. Sizes are the IconSize tokens.

package struq.kit

import android.util.Log
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Fill
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.Dp
import struq.tokens.StruqColor
import struq.tokens.StruqTokens

enum class StruqIconSize(val dp: Dp) {
    Xs(StruqTokens.IconSize.xs),
    Sm(StruqTokens.IconSize.sm),
    Md(StruqTokens.IconSize.md),
    Lg(StruqTokens.IconSize.lg),
    Xl(StruqTokens.IconSize.xl),
    Xl2(StruqTokens.IconSize.xl2),
}

private enum class Paint { Ring, Broken, Fill, Line, On }

private class ShapePart(val paint: Paint, val d: String? = null, val cx: Float = 0f, val cy: Float = 0f, val r: Float = 0f)

// The six shapes on a 16 grid, paint named as data-g in StatusShape.tsx (the same data as glyphs.tsx of the React Native kit).
private val Shapes: Map<String, List<ShapePart>> = mapOf(
    "needs-you" to listOf(ShapePart(Paint.Fill, "M8 0.9 15.1 8 8 15.1 0.9 8Z"), ShapePart(Paint.On, "M8 4.8v3.7M8 11.1v.1")),
    "waiting" to listOf(ShapePart(Paint.Ring, cx = 8f, cy = 8f, r = 6.5f), ShapePart(Paint.Fill, "M8 2.9A5.1 5.1 0 0 0 8 13.1Z")),
    "working" to listOf(ShapePart(Paint.Ring, cx = 8f, cy = 8f, r = 6.5f), ShapePart(Paint.Fill, cx = 8f, cy = 8f, r = 2.6f)),
    "paused" to listOf(ShapePart(Paint.Ring, cx = 8f, cy = 8f, r = 6.5f), ShapePart(Paint.Line, "M6.3 5.7v4.6M9.7 5.7v4.6")),
    "live" to listOf(
        ShapePart(Paint.Fill, cx = 8f, cy = 8f, r = 1.7f),
        ShapePart(Paint.Line, "M5 5.4a4.1 4.1 0 0 0 0 5.2M11 5.4a4.1 4.1 0 0 1 0 5.2M2.9 3.4a7 7 0 0 0 0 9.2M13.1 3.4a7 7 0 0 1 0 9.2"),
    ),
    "unknown" to listOf(ShapePart(Paint.Broken, cx = 8f, cy = 8f, r = 6.5f), ShapePart(Paint.Line, "M6.2 6.2 9.8 9.8M9.8 6.2 6.2 9.8")),
)

fun isStruqShape(name: String): Boolean = Shapes.containsKey(name)

private fun DrawScope.drawPart(part: ShapePart, path: Path?, ink: Color, knockout: Color) {
    val stroke = { width: Float, dash: PathEffect? ->
        Stroke(width = width, cap = StrokeCap.Round, join = StrokeJoin.Round, pathEffect = dash)
    }
    val dashed = if (part.paint == Paint.Broken) PathEffect.dashPathEffect(floatArrayOf(3f, 2.4f)) else null
    val colour = if (part.paint == Paint.On) knockout else ink
    val style = when (part.paint) {
        Paint.Fill -> Fill
        Paint.On -> stroke(1.6f, null)
        Paint.Broken -> stroke(1.5f, dashed)
        else -> stroke(1.5f, null)
    }
    if (path != null) drawPath(path, colour, style = style) else drawCircle(colour, radius = part.r, center = Offset(part.cx, part.cy), style = style)
}

@Composable
private fun StatusShapeDraw(name: String, side: Dp, ink: Color, knockout: Color) {
    val parts = Shapes.getValue(name)
    val paths = remember(name) { parts.map { p -> p.d?.let { PathParser().parsePathString(it).toPath() } } }
    Canvas(Modifier.size(side)) {
        val s = size.width / 16f
        withTransform({ scale(s, s, Offset.Zero) }) {
            parts.forEachIndexed { i, p -> drawPart(p, paths[i], ink, knockout) }
        }
    }
}

@Composable
private fun drawableId(name: String, suffix: String): Int {
    val context = LocalContext.current
    return remember(name, suffix) {
        context.resources.getIdentifier("struq_${name.replace('-', '_')}$suffix", "drawable", context.packageName)
    }
}

@Composable
private fun Layer(name: String, suffix: String, side: Dp, tint: Color) {
    val id = drawableId(name, suffix)
    if (id == 0) {
        Log.w("StruqGlyph", "No drawable struq_${name.replace('-', '_')}$suffix. Run scripts/native-icons.mjs with this glyph.")
        Box(Modifier.size(side))
    } else {
        Icon(painter = painterResource(id), contentDescription = null, tint = tint, modifier = Modifier.size(side))
    }
}

/** Renders a registry glyph by name at a canon size. Colour comes from the caller, never from the drawing (D-203). Decorative: no description. */
@Composable
fun StruqGlyph(
    name: String,
    modifier: Modifier = Modifier,
    size: StruqIconSize = StruqIconSize.Md,
    /** An exact size, only for the takeover glyph at 40 (D-267). Every other icon uses a size token. */
    exact: Dp? = null,
    color: StruqColor = StruqTokens.Colors.inkMuted,
    /** The control is current, selected or pressed: the accent layer draws in the live accent (D-111, D-187). Needs the split export. */
    live: Boolean = false,
) {
    val dark = LocalStruqDark.current
    val side = exact ?: size.dp
    val ink = color.resolved(dark)
    Box(modifier.size(side)) {
        if (isStruqShape(name)) {
            StatusShapeDraw(name, side, ink, LocalStruqSurface.current.colour.resolved(dark))
        } else if (live) {
            Layer(name, "_base", side, ink)
            Layer(name, "_accent", side, StruqTokens.Colors.iconAccentLive.resolved(dark))
        } else {
            Layer(name, "", side, ink)
        }
    }
}
