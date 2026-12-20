// struq-ui native kit (Compose): StruqToast.kt
// Implements D-144 (a toast shows for three reasons only: undo for an action that just ran, a result that happened out of view, a
// failure; saving shows nothing unless it fails) and D-161 (life 4000ms, 10000ms with an action, a failure that needs a decision stays
// until closed; a close button on every action and error toast; paused while a finger is down; bottom centre with offset 16, width
// min(24rem, screen minus 32); announced politely, focus never moves into a toast; swipe away at 56dp or 0.3dp per ms).
// D-172: it enters with a rise over the surface duration and leaves over 170ms; reduced motion is a 120ms fade. Native shows ONE
// toast at a time (Toast.maxVisibleNative); the rest wait their turn. `center.maxVisible` raises it where an app wants the web's
// three. The only doors in are the three functions on the center. Every toast action must also exist elsewhere (the row, the trash,
// a shake), because a time-limited action that lives only in a toast breaks WCAG 2.2.1.
//
// This is not Material's SnackbarHost on purpose: a snackbar has one action, no swipe rules and its own timing. The look is the
// canon float surface; the system behaviours that matter (a live region for TalkBack, the window insets) are kept.
//
//   Box { Screen(); StruqToastHost(center) }       once, near the app root, inside StruqTheme
//   center.undo("Taak verwijderd") { restore() }

package struq.kit

import android.os.SystemClock
import androidx.compose.animation.core.Animatable
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.awaitVerticalTouchSlopOrCancellation
import androidx.compose.foundation.gestures.verticalDrag
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.pointer.positionChange
import androidx.compose.ui.input.pointer.util.VelocityTracker
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import struq.tokens.StruqTokens
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

class StruqToastAction(val label: String, val glyph: String, val run: () -> Unit)

class StruqToastCenter {
    enum class Reason { Undo, Result, Failure }

    class Item(
        val id: Int,
        val reason: Reason,
        val message: String,
        val glyph: String,
        val danger: Boolean,
        val action: StruqToastAction?,
        /** Milliseconds. Long.MAX_VALUE stays until closed. */
        val lifeMs: Long,
    )

    val visible = mutableStateListOf<Item>()
    private val waiting = ArrayDeque<Item>()
    private var nextId = 1

    /** Native shows one at a time. Raise it only where the app wants the web's three. */
    var maxVisible = StruqTokens.Toast.maxVisibleNative

    /** The setting "Meldingen open houden": turns auto-dismiss off (WCAG 2.2.1). The app persists it. */
    var keepOpen by mutableStateOf(false)

    private fun lifeOf(withAction: Boolean): Long = (if (withAction) StruqTokens.Toast.lifeActionMs else StruqTokens.Toast.lifeMs).toLong()

    private fun push(reason: Reason, message: String, glyph: String, danger: Boolean, action: StruqToastAction?, lifeMs: Long): Int {
        val id = nextId++
        val item = Item(id, reason, message, glyph, danger, action, lifeMs)
        if (visible.size < maxVisible) visible.add(item) else waiting.addLast(item)
        return id
    }

    fun dismiss(id: Int) {
        visible.removeAll { it.id == id }
        waiting.removeAll { it.id == id }
        while (visible.size < maxVisible && waiting.isNotEmpty()) visible.add(waiting.removeFirst())
    }

    /** Undo for an action that just ran. 10000ms. The action also exists in the row or the trash. */
    fun undo(message: String, locale: StruqLocale = StruqLocale.Nl, undo: () -> Unit): Int =
        push(Reason.Undo, message, "done", false, StruqToastAction(StruqCopy.of(locale).undo, "undo", undo), lifeOf(true))

    /** A result that happened out of view. 4000ms, 10000ms with an action. */
    fun result(message: String, action: StruqToastAction? = null): Int =
        push(Reason.Result, message, "done", false, action, lifeOf(action != null))

    /** A failure. With `decision` it stays until closed. */
    fun failure(message: String, locale: StruqLocale = StruqLocale.Nl, decision: Boolean = false, retry: (() -> Unit)? = null): Int {
        val action = retry?.let { StruqToastAction(StruqCopy.of(locale).retry, "retry", it) }
        return push(Reason.Failure, message, "error", true, action, if (decision) Long.MAX_VALUE else lifeOf(retry != null))
    }
}

@Composable
private fun StruqToastCard(item: StruqToastCenter.Item, center: StruqToastCenter) {
    val dark = LocalStruqDark.current
    val reduce = LocalStruqReduceMotion.current
    val copy = StruqCopy.of(LocalStruqLocale.current)
    val scope = rememberCoroutineScope()
    val p = remember { Animatable(0f) }
    val dragY = remember { Animatable(0f) }
    var paused by remember { mutableStateOf(false) }
    var remaining by remember { mutableLongStateOf(item.lifeMs) }
    var closing by remember { mutableStateOf(false) }
    val finite = item.lifeMs != Long.MAX_VALUE && !center.keepOpen
    val closable = item.action != null || item.reason == StruqToastCenter.Reason.Failure || !finite
    val rise = with(androidx.compose.ui.platform.LocalDensity.current) { StruqTokens.Motion.Distances.panel.toPx() }
    val swipePx = with(androidx.compose.ui.platform.LocalDensity.current) { StruqTokens.Toast.swipeDistance.toPx() }
    val shape = RoundedCornerShape(StruqTokens.Radius.md)

    fun close() {
        if (closing) return
        closing = true
        scope.launch {
            p.animateTo(0f, if (reduce) StruqTokens.Motion.reducedFade() else StruqTokens.Motion.exitSurface())
            center.dismiss(item.id)
        }
    }

    LaunchedEffect(Unit) { p.animateTo(1f, if (reduce) StruqTokens.Motion.reducedFade() else StruqTokens.Motion.surface()) }

    // The life timer runs while nothing touches the card. A touch cancels it and keeps what is left (D-161).
    LaunchedEffect(paused, finite) {
        if (!finite || paused || closing) return@LaunchedEffect
        val began = SystemClock.elapsedRealtime()
        try {
            delay(remaining)
            close()
        } catch (e: CancellationException) {
            remaining -= SystemClock.elapsedRealtime() - began
            throw e
        }
    }

    Row(
        Modifier
            .widthIn(max = StruqTokens.Toast.width)
            .graphicsLayer {
                alpha = p.value
                scaleX = if (reduce) 1f else 0.98f + 0.02f * p.value
                scaleY = scaleX
                translationY = (if (reduce) 0f else (1f - p.value) * rise) + dragY.value
            }
            .background(StruqSurface.Elevated.colour.resolved(dark), shape)
            .border(StruqTokens.Line.hairline, StruqTokens.Colors.line.resolved(dark), shape)
            // A live region: TalkBack announces it politely and focus never moves into it.
            .semantics { liveRegion = LiveRegionMode.Polite; contentDescription = item.message }
            .pointerInput(Unit) {
                awaitEachGesture {
                    val down = awaitFirstDown(requireUnconsumed = false, pass = PointerEventPass.Initial)
                    paused = true
                    val tracker = VelocityTracker()
                    tracker.addPosition(down.uptimeMillis, down.position)
                    var total = 0f
                    val slop = awaitVerticalTouchSlopOrCancellation(down.id) { change, over ->
                        change.consume()
                        total += over
                    }
                    if (slop != null) {
                        verticalDrag(slop.id) { change ->
                            tracker.addPosition(change.uptimeMillis, change.position)
                            total += change.positionChange().y
                            change.consume()
                            scope.launch { dragY.snapTo(maxOf(0f, total)) }
                        }
                        val v = tracker.calculateVelocity().y
                        if (total >= swipePx || v >= StruqTokens.Toast.swipeVelocityPxMs * 1000f) close() else scope.launch { dragY.animateTo(0f, StruqTokens.Motion.Springs.move()) }
                    }
                    paused = false
                }
            }
            .padding(horizontal = StruqTokens.Space.s4, vertical = StruqTokens.Space.s2),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(StruqTokens.Gap.row),
    ) {
        StruqGlyph(item.glyph, size = StruqIconSize.Xl, color = if (item.danger) StruqTokens.Colors.danger else StruqTokens.Colors.ok)
        StruqText(item.message, StruqRole.Body, maxLines = 3, modifier = Modifier.weight(1f, fill = false).clearAndSetSemantics { })
        val action = item.action
        if (action != null) {
            StruqButton(label = action.label, glyph = action.glyph, variant = StruqButtonVariant.Quiet, onClick = { action.run(); close() })
        }
        if (closable) StruqIconButton("close", copy.close, onClick = { close() })
    }
}

/** Mount once near the app root, inside StruqTheme, as the last child of a Box that fills the screen. */
@Composable
fun StruqToastHost(center: StruqToastCenter, modifier: Modifier = Modifier, bottomInset: Dp = 0.dp) {
    Box(modifier.fillMaxSize(), contentAlignment = Alignment.BottomCenter) {
        Column(
            Modifier
                .navigationBarsPadding()
                .padding(start = StruqTokens.Toast.offset, end = StruqTokens.Toast.offset, bottom = StruqTokens.Toast.offset + bottomInset),
            verticalArrangement = Arrangement.spacedBy(StruqTokens.Gap.control),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            for (item in center.visible) key(item.id) { StruqToastCard(item, center) }
        }
    }
}
