// struq-ui native kit (Compose): StruqConfirmTakeover.kt
// Implements D-267 (a heavy or irreversible decision gets a full screen takeover on touch: an opaque floor, the danger glyph at 40 in
// danger ink, the title, the consequence line, up to three affected items plus "en N meer", and in the thumb zone a dismiss twin and
// the heavy hold button; it never confirms on a single tap), D-126 and D-185 (the hold), D-141 and D-261 (the dismiss twin), D-173
// (reduced motion is a fade). Dismiss: the twin, the system back button or gesture, and Esc on a hardware keyboard (Dialog maps Esc
// to back). The least destructive control takes focus first, never the hold button.
//
//   if (asking) StruqConfirmTakeover(request, onDismiss = { asking = false }, onConfirm = { delete() })
// Or `center.ask(request)` from a coroutine with `StruqConfirmHost(center)` once at the app root.

package struq.kit

import androidx.compose.animation.core.Animatable
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.height
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.compose.ui.unit.dp
import struq.tokens.StruqTokens
import kotlinx.coroutines.CancellableContinuation
import kotlinx.coroutines.delay
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlin.coroutines.resume

class StruqConfirmRequest(
    val title: String,
    val consequence: String,
    /** Verb plus object: "Project verwijderen". It is also the label of the hold button. */
    val confirmLabel: String,
    val glyph: String = "delete",
    /** The names that go with it. Only the first three are drawn. */
    val items: List<String> = emptyList(),
    /** The real total when `items` is only a sample. */
    val total: Int? = null,
) {
    companion object {
        const val MAX_ITEMS = 3
    }
}

@Composable
fun StruqConfirmTakeover(request: StruqConfirmRequest, onDismiss: () -> Unit, onConfirm: () -> Unit) {
    val dark = LocalStruqDark.current
    val density = LocalStruqDensity.current
    val reduce = LocalStruqReduceMotion.current
    val copy = StruqCopy.of(LocalStruqLocale.current)
    val line = StruqTokens.Colors.line.resolved(dark)
    val shown = request.items.take(StruqConfirmRequest.MAX_ITEMS)
    val more = maxOf(0, (request.total ?: request.items.size) - shown.size)
    val p = remember { Animatable(0f) }
    val dismissFocus = remember { FocusRequester() }
    val liftPx = with(androidx.compose.ui.platform.LocalDensity.current) { StruqTokens.Motion.Distances.surface.toPx() }

    LaunchedEffect(Unit) {
        p.animateTo(1f, if (reduce) StruqTokens.Motion.reducedFade() else StruqTokens.Motion.surface())
        // After the screen is up, so TalkBack reads the title first and then lands on the dismiss twin (D-267).
        delay(100)
        runCatching { dismissFocus.requestFocus() }
    }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(dismissOnBackPress = true, dismissOnClickOutside = false, usePlatformDefaultWidth = false, decorFitsSystemWindows = false),
    ) {
        CompositionLocalProvider(LocalStruqSurface provides StruqSurface.Floor) {
            Column(
                Modifier
                    .fillMaxSize()
                    .background(StruqTokens.Colors.surfaceFloor.resolved(dark))
                    .systemBarsPadding()
                    .graphicsLayer { alpha = p.value; translationY = if (reduce) 0f else (1f - p.value) * liftPx }
                    .padding(horizontal = density.inset, vertical = StruqTokens.Space.s4),
            ) {
                Box(Modifier.weight(1f).fillMaxWidth(), contentAlignment = Alignment.Center) {
                    Column(
                        Modifier.widthIn(max = StruqTokens.Shell.column).fillMaxWidth(),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(StruqTokens.Space.s4),
                    ) {
                        StruqGlyph(request.glyph, exact = STRUQ_TAKEOVER_GLYPH, color = StruqTokens.Colors.danger)
                        StruqText(request.title, StruqRole.Title, textAlign = TextAlign.Center, modifier = Modifier.semantics { heading() })
                        StruqText("${request.consequence} ${copy.cannotUndo}", StruqRole.Body, color = StruqTokens.Colors.inkMuted, textAlign = TextAlign.Center)
                        if (shown.isNotEmpty()) {
                            Column(
                                Modifier
                                    .fillMaxWidth()
                                    .padding(top = StruqTokens.Space.s2)
                                    .semantics(mergeDescendants = true) { contentDescription = copy.affected },
                            ) {
                                Rule(line)
                                shown.forEachIndexed { i, name ->
                                    if (i > 0) Rule(line)
                                    StruqText(name, StruqRole.Body, maxLines = 1, modifier = Modifier.fillMaxWidth().padding(vertical = StruqTokens.Space.s2))
                                }
                                if (more > 0) {
                                    Rule(line)
                                    StruqText(copy.andMore(more), StruqRole.Meta, modifier = Modifier.fillMaxWidth().padding(vertical = StruqTokens.Space.s2))
                                }
                                Rule(line)
                            }
                        }
                    }
                }
                // The thumb zone: dismiss twin on the left, the heavy hold on the right, both tall.
                Row(
                    Modifier.fillMaxWidth().heightIn(min = StruqMetrics.minTarget),
                    horizontalArrangement = Arrangement.spacedBy(StruqTokens.Gap.control),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    StruqButton(
                        label = copy.dismissFor(request.confirmLabel),
                        onClick = onDismiss,
                        glyph = "close",
                        large = true,
                        modifier = Modifier.weight(1f).focusRequester(dismissFocus),
                    )
                    StruqHoldButton(
                        label = request.confirmLabel,
                        onConfirm = { onConfirm(); onDismiss() },
                        level = StruqHoldLevel.Heavy,
                        large = true,
                        modifier = Modifier.weight(1f),
                    )
                }
            }
        }
    }
}

private val STRUQ_TAKEOVER_GLYPH = 40.dp

@Composable
private fun Rule(colour: androidx.compose.ui.graphics.Color) {
    Box(Modifier.fillMaxWidth().height(StruqTokens.Line.hairline).background(colour))
}

// The async door: `val ok = center.ask(StruqConfirmRequest(...))`. Resolves true only when the hold completed. At most one asks at a
// time: a second ask settles the first with false.
class StruqConfirmCenter {
    var request by mutableStateOf<StruqConfirmRequest?>(null)
        private set
    private var pending: CancellableContinuation<Boolean>? = null

    suspend fun ask(request: StruqConfirmRequest): Boolean {
        settle(false)
        return suspendCancellableCoroutine { cont ->
            pending = cont
            this.request = request
            cont.invokeOnCancellation { if (pending === cont) { pending = null; this.request = null } }
        }
    }

    internal fun settle(ok: Boolean) {
        val p = pending
        pending = null
        request = null
        p?.resume(ok)
    }
}

/** Mount once near the root, inside StruqTheme. It draws the takeover for every `center.ask`. */
@Composable
fun StruqConfirmHost(center: StruqConfirmCenter) {
    // The host leaves the composition while an ask is open: nobody can answer it any more, so it settles as false.
    DisposableEffect(center) { onDispose { center.settle(false) } }
    val r = center.request ?: return
    // Keyed by the ask, so a second ask replaces the takeover and its hold button; a late confirm for an old ask is dropped.
    key(r) {
        StruqConfirmTakeover(
            r,
            onDismiss = { if (center.request === r) center.settle(false) },
            onConfirm = { if (center.request === r) center.settle(true) },
        )
    }
}
