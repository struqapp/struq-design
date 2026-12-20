// struq-ui native kit (Compose): StruqAuthStage.kt
// Implements D-271 (the brand stage is the product itself: the app's own KPI tiles, smooth sparks and status marks from fixture data
// in faint ink, with one accent curve, the app name in the display role and one line of promise at the bottom; never a stock photo, an
// illustration of people, a gradient, glass or blur), D-273 (the stage composes in once, the accent curve draws over 1200ms, then it
// stays still: no loop, no parallax, no shake) and D-274 (three variants: `Product`, the default and the only one whose tiles travel in
// the reveal, `Showcase`, a calm slideshow of at most three slides, and `Field`, which on native is a still drawing of contour lines
// in faint ink with one accent line; there is no shader on native).
// The stage answers the form without looping: the accent curve extends a step when the address is valid (440ms on the heavy ease)
// and settles when the form is sent. Reduced motion draws no curve: it fades in at its resting length over 120ms, and a showcase never
// advances on its own.
// The stage is decoration for the product variant, so it is cleared from the accessibility tree; a showcase carries text, so it is not.

package struq.kit

import androidx.compose.animation.Crossfade
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathMeasure
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
// Lifecycle runtime compose 2.8 and newer. On an older version the same name lives in androidx.compose.ui.platform.
import androidx.lifecycle.compose.LocalLifecycleOwner
import struq.tokens.StruqTokens
import kotlinx.coroutines.launch
import kotlin.math.sin

/** One tile of the stage. It is the app's own KPI tile with fixture data, so the stage and the dashboard share their look. */
class StruqStageTile(
    /** The same id on the dashboard's `Modifier.struqRevealTarget(id)` makes this tile travel there in the reveal (D-272). */
    val id: String,
    /** At most 2 words, like a real KPI tile. */
    val label: String,
    val glyph: String,
    /** The figure, already formatted. It is the value the dashboard shows, so the reveal claims no change (D-024). */
    val value: String,
    val spark: List<Double>? = null,
    val caption: String? = null,
)

/** One slide of the showcase: a product still or a kit composition in `content`, a title of at most 8 words and one line. */
class StruqShowcaseSlide(
    val id: String,
    val title: String,
    val line: String,
    val content: @Composable () -> Unit = {},
)

/** How the stage answers the form (D-271): idle, an address that is valid, a form that was sent. */
enum class StruqStageState { Idle, Valid, Sent }

enum class StruqStageVariant { Product, Showcase, Field }

/** Split: the stage beside the form. Full: the form centred on the floor with the stage behind it at faint contrast. */
enum class StruqAuthMode { Split, Full }

class StruqAuthStageSpec(
    val appName: String,
    /** One line of promise at the bottom of the stage. */
    val promise: String,
    val tiles: List<StruqStageTile>,
    val variant: StruqStageVariant = StruqStageVariant.Product,
    /** Up to three slides, for the `Showcase` variant. */
    val slides: List<StruqShowcaseSlide> = emptyList(),
    val mode: StruqAuthMode = StruqAuthMode.Split,
)

private const val SlideMs = 7000
private const val DrawMs = 1200
private const val ReachIdle = 0.62f
private const val ReachValid = 0.82f
private const val ReachSent = 1f

private fun reachFor(state: StruqStageState): Float = when (state) {
    StruqStageState.Idle -> ReachIdle
    StruqStageState.Valid -> ReachValid
    StruqStageState.Sent -> ReachSent
}

/** True while the screen is resumed: a showcase pauses in the background (D-274). */
@Composable
internal fun rememberStruqForeground(): Boolean {
    val owner = LocalLifecycleOwner.current
    var on by remember(owner) { mutableStateOf(owner.lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)) }
    DisposableEffect(owner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) on = true
            if (event == Lifecycle.Event.ON_PAUSE) on = false
        }
        owner.lifecycle.addObserver(observer)
        onDispose { owner.lifecycle.removeObserver(observer) }
    }
    return on
}

/**
 * The stage of an auth screen. `compact` is the strip above the form on a phone; otherwise it is the oversized composition.
 * `paused` is true while a field has focus (the layout passes it), which stops a showcase from advancing.
 */
@Composable
fun StruqAuthStage(
    spec: StruqAuthStageSpec,
    state: StruqStageState,
    modifier: Modifier = Modifier,
    compact: Boolean = false,
    paused: Boolean = false,
    /** The ink strength of the tiles: 0.5 in the split, lower when the stage sits behind a full screen form. */
    faint: Float = 0.5f,
) {
    when (spec.variant) {
        StruqStageVariant.Product -> ProductStage(spec, state, compact, faint, modifier)
        StruqStageVariant.Showcase -> ShowcaseStage(spec, compact, paused, faint, modifier)
        StruqStageVariant.Field -> FieldStage(spec, state, compact, modifier)
    }
}

@Composable
private fun StageTile(tile: StruqStageTile, faint: Float, modifier: Modifier) {
    StruqKpiTile(
        label = tile.label,
        glyph = tile.glyph,
        value = tile.value,
        modifier = modifier.struqRevealSource(tile.id).alpha(faint),
        spark = tile.spark,
        caption = tile.caption,
    )
}

@Composable
private fun ProductStage(spec: StruqAuthStageSpec, state: StruqStageState, compact: Boolean, faint: Float, modifier: Modifier) {
    val tiles = spec.tiles.take(if (compact) 2 else 4)
    Box(modifier.clearAndSetSemantics { }) {
        StruqAccentCurve(state, Modifier.matchParentSize(), compact = compact)
        if (compact) {
            Column(
                Modifier.fillMaxWidth().statusBarsPadding().padding(horizontal = StruqTokens.Space.s4, vertical = StruqTokens.Space.s3),
                verticalArrangement = Arrangement.spacedBy(StruqTokens.Space.s2),
            ) {
                StruqText(spec.appName, StruqRole.Heading, maxLines = 1)
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(StruqTokens.Space.s2)) {
                    tiles.forEach { StageTile(it, faint, Modifier.weight(1f)) }
                }
            }
        } else {
            Column(
                Modifier.fillMaxSize().padding(StruqTokens.Space.s12),
                verticalArrangement = Arrangement.SpaceBetween,
            ) {
                StruqText(spec.appName, StruqRole.Display, maxLines = 1)
                Column(verticalArrangement = Arrangement.spacedBy(StruqTokens.Gap.panel)) {
                    tiles.chunked(2).forEach { pair ->
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(StruqTokens.Gap.panel)) {
                            pair.forEach { StageTile(it, faint, Modifier.weight(1f)) }
                            if (pair.size == 1) Spacer(Modifier.weight(1f))
                        }
                    }
                }
                StruqText(spec.promise, StruqRole.Body, color = StruqTokens.Colors.inkMuted)
            }
        }
    }
}

// The anchors of the accent curve, as heights from the bottom edge of its band (0 low, 1 high). A monotone cubic runs through them,
// so the curve never shows a peak that is not an anchor (D-266).
private val CurveAnchors = listOf(0.08, 0.14, 0.12, 0.26, 0.30, 0.44, 0.40, 0.58, 0.66, 0.82)

/**
 * The one accent curve. It draws once over 1200ms to its resting reach, extends a step when the address is valid and settles at the
 * end, with its end point, when the form is sent. Nothing loops.
 */
@Composable
internal fun StruqAccentCurve(state: StruqStageState, modifier: Modifier = Modifier, compact: Boolean = false) {
    val dark = LocalStruqDark.current
    val reduce = LocalStruqReduceMotion.current
    val reach = remember { Animatable(if (reduce) reachFor(state) else 0f) }
    val fade = remember { Animatable(if (reduce) 0f else 1f) }
    var first by remember { mutableStateOf(true) }
    LaunchedEffect(state, reduce) {
        val target = reachFor(state)
        if (reduce) {
            reach.snapTo(target)
            if (fade.value < 1f) fade.animateTo(1f, tween(StruqTokens.Motion.Durations.reducedFade))
        } else {
            val drawing = first
            first = false
            reach.animateTo(
                target,
                tween(
                    durationMillis = if (drawing) DrawMs else StruqTokens.Motion.Durations.travel,
                    easing = if (drawing) StruqTokens.Motion.Eases.Standard else StruqTokens.Motion.Eases.Heavy,
                ),
            )
        }
    }
    val accent = StruqTokens.Colors.accent.resolved(dark)
    val band = if (compact) 0.7f else 0.55f
    Canvas(modifier) {
        if (size.width <= 0f || size.height <= 0f) return@Canvas
        val last = CurveAnchors.size - 1
        val points = CurveAnchors.mapIndexed { i, h ->
            StruqCurvePoint(i.toDouble() / last * size.width, size.height * (0.92 - h * band))
        }
        val full = StruqCurve.path(points)
        val measure = PathMeasure()
        measure.setPath(full, false)
        val length = measure.length
        val drawn = Path()
        measure.getSegment(0f, length * reach.value, drawn, true)
        val colour = accent.copy(alpha = fade.value)
        drawPath(drawn, colour, style = Stroke(width = 2.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round))
        if (state == StruqStageState.Sent && reach.value >= 0.999f) {
            drawCircle(colour, radius = 3.dp.toPx(), center = measure.getPosition(length))
        }
    }
}

@Composable
private fun FieldStage(spec: StruqAuthStageSpec, state: StruqStageState, compact: Boolean, modifier: Modifier) {
    Box(modifier.clearAndSetSemantics { }) {
        StruqContourField(state, Modifier.matchParentSize())
        if (compact) {
            StruqText(
                spec.appName,
                StruqRole.Heading,
                maxLines = 1,
                modifier = Modifier.statusBarsPadding().padding(horizontal = StruqTokens.Space.s4, vertical = StruqTokens.Space.s3),
            )
        } else {
            Column(Modifier.fillMaxSize().padding(StruqTokens.Space.s12), verticalArrangement = Arrangement.SpaceBetween) {
                StruqText(spec.appName, StruqRole.Display, maxLines = 1)
                StruqText(spec.promise, StruqRole.Body, color = StruqTokens.Colors.inkMuted)
            }
        }
    }
}

/**
 * The `Field` variant on native (D-274): a still drawing of contour lines in faint ink with one accent line. Lines only, no gradient, no
 * glow, no blur, and nothing moves. The accent line firms when the address is valid.
 */
@Composable
internal fun StruqContourField(state: StruqStageState, modifier: Modifier = Modifier) {
    val dark = LocalStruqDark.current
    val reduce = LocalStruqReduceMotion.current
    val firm by animateFloatAsState(
        targetValue = if (state == StruqStageState.Idle) 0.5f else 1f,
        animationSpec = tween(if (reduce) StruqTokens.Motion.Durations.reducedFade else StruqTokens.Motion.Durations.travel, easing = StruqTokens.Motion.Eases.Heavy),
        label = "struq-contour-firm",
    )
    val faintInk = StruqTokens.Colors.inkFaint.resolved(dark)
    val accent = StruqTokens.Colors.accent.resolved(dark)
    Canvas(modifier) {
        if (size.width <= 0f || size.height <= 0f) return@Canvas
        val lines = 7
        val steps = 14
        for (i in 0 until lines) {
            val base = (i + 1).toDouble() / (lines + 1)
            val points = (0..steps).map { j ->
                val x = j.toDouble() / steps * size.width
                val wobble = sin(j * 0.7 + i * 1.1) * 0.04 + sin(j * 0.25 + i * 0.4) * 0.05
                StruqCurvePoint(x, size.height * (base + wobble))
            }
            val path = StruqCurve.path(points)
            if (i == 3) {
                drawPath(path, accent.copy(alpha = firm), style = Stroke(width = 1.5.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round))
            } else {
                drawPath(path, faintInk.copy(alpha = 0.22f), style = Stroke(width = StruqTokens.Line.hairline.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round))
            }
        }
    }
}

@Composable
private fun ShowcaseStage(spec: StruqAuthStageSpec, compact: Boolean, paused: Boolean, faint: Float, modifier: Modifier) {
    val slides = spec.slides
    require(slides.size in 1..3) { "A showcase has one to three slides (D-274)." }
    slides.forEach { require(it.title.trim().split(" ").size <= 8) { "Slide title \"${it.title}\" exceeds 8 words (D-274)." } }
    val copy = StruqAuthStrings.of(LocalStruqLocale.current)
    val dark = LocalStruqDark.current
    val reduce = LocalStruqReduceMotion.current
    val foreground = rememberStruqForeground()
    val scope = rememberCoroutineScope()
    var index by remember { mutableIntStateOf(0) }
    val progress = remember { Animatable(0f) }
    val running = slides.size > 1 && !paused && foreground && !reduce
    LaunchedEffect(index, running) {
        if (!running) return@LaunchedEffect
        val remaining = ((1f - progress.value) * SlideMs).toInt().coerceAtLeast(1)
        progress.animateTo(1f, tween(remaining, easing = LinearEasing))
        progress.snapTo(0f)
        index = (index + 1) % slides.size
    }
    val line = StruqTokens.Colors.lineStrong.resolved(dark)
    val ink = StruqTokens.Colors.ink.resolved(dark)
    val slide = slides[index.coerceIn(0, slides.size - 1)]
    val advance = Modifier.clickable(
        enabled = slides.size > 1,
        onClickLabel = copy.slideCount((index + 1) % slides.size + 1, slides.size),
        role = Role.Button,
    ) {
        scope.launch {
            progress.snapTo(0f)
            index = (index + 1) % slides.size
        }
    }
    Column(
        modifier.then(advance).padding(if (compact) StruqTokens.Space.s4 else StruqTokens.Space.s12),
        verticalArrangement = Arrangement.spacedBy(StruqTokens.Gap.panel),
    ) {
        if (compact) Spacer(Modifier.statusBarsPadding())
        StruqText(spec.appName, if (compact) StruqRole.Heading else StruqRole.Display, maxLines = 1)
        Crossfade(
            targetState = index.coerceIn(0, slides.size - 1),
            modifier = Modifier.weight(1f, fill = !compact),
            animationSpec = tween(StruqTokens.Motion.Durations.travel, easing = StruqTokens.Motion.Eases.Standard),
            label = "struq-showcase",
        ) { i ->
            val s = slides[i]
            Column(verticalArrangement = Arrangement.spacedBy(StruqTokens.Space.s2)) {
                if (!compact) Box(Modifier.weight(1f, fill = false).fillMaxWidth().alpha(faint + 0.3f), contentAlignment = Alignment.Center) { s.content() }
                StruqText(s.title, StruqRole.Title, modifier = Modifier.semantics { heading() })
                StruqText(s.line, StruqRole.Body, color = StruqTokens.Colors.inkMuted)
            }
        }
        if (slides.size > 1) {
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(StruqTokens.Space.s3)) {
                StruqText(copy.slideCount(slides.indexOf(slide) + 1, slides.size), StruqRole.Meta, color = StruqTokens.Colors.inkFaint, maxLines = 1)
                // A hairline progress line: the track in the strong line, the elapsed part in ink. It does not change layout.
                Box(
                    Modifier
                        .weight(1f)
                        .height(StruqTokens.Line.hairline)
                        .drawBehind {
                            drawRect(line, size = size)
                            drawRect(ink, topLeft = Offset.Zero, size = Size(size.width * progress.value, size.height))
                        },
                )
            }
        }
    }
}
