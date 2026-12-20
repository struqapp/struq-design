// struq-ui native kit (Compose): StruqHoldButton.kt
// Implements D-126 (the confirm ladder: medium holds 600ms, heavy 1000ms; the fill is linear because it shows time; an early release
// drains over 200ms; a plain activation by TalkBack never needs a hold; completion fires the success haptic; on Android both holds
// scale with the system long press timeout over its default 400ms) and D-185 (a hold button shows its verb label plus a hold glyph;
// a plain tap fills 20 percent, drains, and shows the hint "Houd ingedrukt"). D-217: it rests as a secondary button with danger ink;
// the danger fill grows only while held. Under reduced motion the fill stays, it is information (D-173). D-267: a heavy hold lives on
// the confirm takeover in the large size.
//
// TalkBack and Switch Access activate through the semantics click action, which never needs a hold: without `onFallback` the button
// asks twice by itself (D-218): the first activation arms it for 3 seconds and the label becomes "Bevestigen", the second runs
// `onConfirm`.

package struq.kit

import androidx.compose.animation.core.Animatable
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalViewConfiguration
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.window.Popup
import androidx.compose.ui.Alignment.Companion.TopCenter
import struq.tokens.StruqTokens
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

enum class StruqHoldLevel { Medium, Heavy }

private class HoldState {
    var completed = false
    var job: Job? = null
    var hintJob: Job? = null
    var armJob: Job? = null
}

private const val FILL_ON_TAP = 0.2f

@Composable
fun StruqHoldButton(
    /** Verb plus object: "Klus verwijderen". */
    label: String,
    onConfirm: () -> Unit,
    modifier: Modifier = Modifier,
    level: StruqHoldLevel = StruqHoldLevel.Medium,
    danger: Boolean = true,
    large: Boolean = false,
    enabled: Boolean = true,
    /** A screen reader activates without a hold (WCAG 2.5.1). Optional, see above. */
    onFallback: (() -> Unit)? = null,
) {
    val dark = LocalStruqDark.current
    val surface = LocalStruqSurface.current
    val density = LocalStruqDensity.current
    val copy = StruqCopy.of(LocalStruqLocale.current)
    val haptics = LocalStruqHaptics.current
    val scope = rememberCoroutineScope()
    val progress = remember { Animatable(0f) }
    val state = remember { HoldState() }
    var armed by remember { mutableStateOf(false) }
    var hint by remember { mutableStateOf(false) }
    val confirm by rememberUpdatedState(onConfirm)
    val fallback by rememberUpdatedState(onFallback)
    // Android's long press timeout over its default 400ms: a user who set a slower press gets a proportionally longer hold.
    val scale = LocalViewConfiguration.current.longPressTimeoutMillis / 400f
    val ms = ((if (level == StruqHoldLevel.Heavy) StruqTokens.Motion.Timing.holdHeavyMs else StruqTokens.Motion.Timing.holdMediumMs) * scale).toInt()

    DisposableEffect(Unit) { onDispose { state.job?.cancel(); state.hintJob?.cancel(); state.armJob?.cancel() } }

    fun activate() {
        val f = fallback
        if (f != null) { f(); return }
        if (!armed) {
            armed = true
            state.armJob?.cancel()
            state.armJob = scope.launch { delay(StruqTokens.Motion.Timing.askTwiceMs.toLong()); armed = false }
            return
        }
        state.armJob?.cancel()
        armed = false
        haptics.play(StruqHapticKind.Success)
        confirm()
    }

    fun start() {
        state.completed = false
        // The handler at the moment the hold begins: a hold started for one ask never confirms the next one.
        val held = confirm
        state.job?.cancel()
        state.job = scope.launch {
            progress.animateTo(1f, StruqTokens.Motion.holdFill(((1f - progress.value) * ms).toInt().coerceAtLeast(1)))
            state.completed = true
            haptics.play(StruqHapticKind.Success)
            held()
            progress.animateTo(0f, StruqTokens.Motion.holdFill(StruqTokens.Motion.Timing.holdDrainMs))
        }
    }

    fun stop(cancelled: Boolean, heldMs: Long) {
        if (state.completed) return
        state.job?.cancel()
        if (cancelled || heldMs >= StruqTokens.Motion.Timing.tooltipSkipMs) {
            state.job = scope.launch { progress.animateTo(0f, StruqTokens.Motion.exitControl()) }
            return
        }
        // A plain tap: fill 20 percent, drain, and say how it works (D-185).
        state.job = scope.launch {
            progress.animateTo(FILL_ON_TAP, StruqTokens.Motion.micro())
            progress.animateTo(0f, StruqTokens.Motion.exitControl())
        }
        state.hintJob?.cancel()
        state.hintJob = scope.launch {
            hint = true
            delay((StruqTokens.Motion.Timing.holdHeavyMs + StruqTokens.Motion.Timing.holdDrainMs).toLong())
            hint = false
        }
    }

    val ink = if (danger || armed) StruqTokens.Colors.danger else StruqTokens.Colors.ink
    val inkNow = if (enabled) ink else StruqTokens.Colors.inkDisabled
    val fillColour = if (danger || armed) lerp(StruqTokens.Colors.danger.resolved(dark), surface.colour.resolved(dark), 0.26f) else surface.grounds.press.resolved(dark)
    val shape = RoundedCornerShape(StruqTokens.Radius.sm)

    Box(modifier) {
        Row(
            Modifier
                .heightIn(min = StruqMetrics.controlHeight(density, large))
                .clip(shape)
                .drawBehind { drawRect(fillColour, size = Size(size.width * progress.value, size.height)) }
                .border(StruqTokens.Line.hairline, StruqTokens.Colors.lineControl.resolved(dark), shape)
                .semantics(mergeDescendants = true) {
                    role = Role.Button
                    contentDescription = if (armed) copy.confirmVerb else label
                    // TalkBack's double tap and Switch Access arrive here, with no hold (D-126).
                    onClick(label = label) { activate(); true }
                }
                .pointerInput(enabled, ms) {
                    if (!enabled) return@pointerInput
                    awaitEachGesture {
                        val down = awaitFirstDown(requireUnconsumed = false)
                        start()
                        var cancelled = false
                        var lastUptime = down.uptimeMillis
                        val moveCancel = StruqTokens.Gestures.LongPress.moveCancel.toPx()
                        while (true) {
                            val change = awaitPointerEvent().changes.firstOrNull() ?: break
                            lastUptime = change.uptimeMillis
                            // A finger that travels, or a parent that took the gesture (a scroll), cancels quietly (D-126).
                            if (change.isConsumed || (change.position - down.position).getDistance() > moveCancel) { cancelled = true; break }
                            if (!change.pressed) break
                        }
                        stop(cancelled, lastUptime - down.uptimeMillis)
                    }
                }
                .padding(horizontal = if (large) StruqTokens.Space.s6 else StruqTokens.Space.s4),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(StruqTokens.Gap.control, Alignment.CenterHorizontally),
        ) {
            StruqGlyph("timer", color = inkNow)
            StruqText(if (armed) copy.confirmVerb else label, StruqRole.Strong, color = inkNow, maxLines = 1)
        }
        if (hint) {
            val lift = with(androidx.compose.ui.platform.LocalDensity.current) { (StruqMetrics.controlHeight(density, large) + StruqTokens.Space.s2).roundToPx() }
            Popup(alignment = TopCenter, offset = IntOffset(0, -lift)) {
                Surface(
                    color = StruqSurface.Elevated.colour.resolved(dark),
                    shape = shape,
                    border = androidx.compose.foundation.BorderStroke(StruqTokens.Line.hairline, StruqTokens.Colors.line.resolved(dark)),
                ) {
                    StruqText(copy.holdHint, StruqRole.Meta, color = StruqTokens.Colors.ink, modifier = Modifier.padding(horizontal = StruqTokens.Space.s3, vertical = StruqTokens.Space.s1))
                }
            }
        }
    }
}
