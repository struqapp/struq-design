// struq-ui native kit (Compose): StruqSignInReveal.kt
// Implements D-272 (the sign in reveal is the one choreographed entrance in the app) on Compose's shared element transitions
// (SharedTransitionLayout and AnimatedContent, Compose UI 1.7 and newer). After a successful sign in the success mark draws (240ms),
// then the stage becomes the dashboard: the form column leaves to the end edge, the stage's tiles travel to their places in the real
// KPI band on the heavy ease (440ms, transform and opacity only), the sidebar enters from the start edge and the rest of the canvas
// rises with the house stagger (25ms, cap 8, 240ms each, 16dp). The whole entrance ends by 1100ms. Figures appear at their final
// values, so nothing claims a change that did not happen (D-024 holds). A tap completes it at once. It plays once per sign in and
// never when the screen is first composed with a signed in session. Reduced motion replaces it with a 120ms crossfade (D-081).
//
//   StruqSignInReveal(
//       signedIn = session != null,
//       auth = { success -> StruqSignInScreen(stage, onSignIn = ..., success = if (success) StruqAuthSuccessKind.SignIn else null) },
//       app = { Dashboard() },   // its KPI tiles use Modifier.struqRevealTarget("open"), a sidebar Modifier.struqRevealSidebar()
//   )
//
// The same id on `StruqStageTile.id` (the stage) and `Modifier.struqRevealTarget(id)` (the dashboard) is what links a tile to its place.
// Skipping by tap composes the app again without the transition, which is fine this early: nothing in it has been used yet.

package struq.kit

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibilityScope
import androidx.compose.animation.BoundsTransform
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.ExperimentalSharedTransitionApi
import androidx.compose.animation.SharedTransitionLayout
import androidx.compose.animation.SharedTransitionScope
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.platform.LocalLayoutDirection
import struq.tokens.StruqTokens
import kotlinx.coroutines.delay

private const val SuccessMs = 240L
private const val RevealMs = 860L

// The rise starts while the tiles are still travelling, so the whole entrance ends by 1100ms (240 + 300 + 8 * 25 + 240 = 980).
private const val RiseDelayMs = 300

private enum class RevealPhase { Auth, Success, Reveal, App }

@OptIn(ExperimentalSharedTransitionApi::class)
internal class StruqRevealScope(val shared: SharedTransitionScope, val visibility: AnimatedVisibilityScope)

internal val LocalStruqReveal = compositionLocalOf<StruqRevealScope?> { null }

@OptIn(ExperimentalSharedTransitionApi::class)
@Composable
private fun Modifier.struqShared(id: String): Modifier {
    val reveal = LocalStruqReveal.current ?: return this
    if (LocalStruqReduceMotion.current) return this
    val travel = remember {
        BoundsTransform { _, _ -> tween(StruqTokens.Motion.Durations.travel, easing = StruqTokens.Motion.Eases.Heavy) }
    }
    val crossfade = tween<Float>(StruqTokens.Motion.Durations.travel, easing = StruqTokens.Motion.Eases.Heavy)
    return with(reveal.shared) {
        this@struqShared.sharedBounds(
            sharedContentState = rememberSharedContentState(key = "struq-tile-$id"),
            animatedVisibilityScope = reveal.visibility,
            boundsTransform = travel,
            enter = fadeIn(crossfade),
            exit = fadeOut(crossfade),
        )
    }
}

/** A tile of the stage: it travels to the dashboard tile that has the same id. Without a reveal around it, it does nothing. */
@Composable
fun Modifier.struqRevealSource(id: String): Modifier = struqShared(id)

/** A tile of the dashboard's KPI band: where the stage tile of the same id lands. */
@Composable
fun Modifier.struqRevealTarget(id: String): Modifier = struqShared(id)

/** The form column: it leaves to the end edge over the surface duration while the stage becomes the dashboard. */
@Composable
fun Modifier.struqRevealLeave(): Modifier {
    val reveal = LocalStruqReveal.current ?: return this
    if (LocalStruqReduceMotion.current) return this
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    val spec = tween<Float>(StruqTokens.Motion.Durations.surface, easing = StruqTokens.Motion.Eases.Standard)
    val slide = tween<androidx.compose.ui.unit.IntOffset>(StruqTokens.Motion.Durations.surface, easing = StruqTokens.Motion.Eases.Standard)
    return with(reveal.visibility) {
        this@struqRevealLeave.animateEnterExit(
            enter = EnterTransition.None,
            exit = slideOutHorizontally(slide) { full -> if (rtl) -full else full } + fadeOut(spec),
        )
    }
}

/** The sidebar of the dashboard: it enters from the start edge. Phones have none; use `struqRevealRise` there. */
@Composable
fun Modifier.struqRevealSidebar(): Modifier {
    val reveal = LocalStruqReveal.current ?: return this
    if (LocalStruqReduceMotion.current) return this
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    val slide = tween<androidx.compose.ui.unit.IntOffset>(StruqTokens.Motion.Durations.surface, delayMillis = 60, easing = StruqTokens.Motion.Eases.Standard)
    val spec = tween<Float>(StruqTokens.Motion.Durations.surface, delayMillis = 60, easing = StruqTokens.Motion.Eases.Standard)
    return with(reveal.visibility) {
        this@struqRevealSidebar.animateEnterExit(
            enter = slideInHorizontally(slide) { full -> if (rtl) full else -full } + fadeIn(spec),
            exit = ExitTransition.None,
        )
    }
}

/** The rest of the canvas: it rises 16dp with the house stagger (25ms a step, at most 8 steps). `index` is the part's place in order. */
@Composable
fun Modifier.struqRevealRise(index: Int = 0): Modifier {
    val reveal = LocalStruqReveal.current ?: return this
    if (LocalStruqReduceMotion.current) return this
    val rise = with(LocalDensity.current) { StruqTokens.Motion.Distances.panel.roundToPx() }
    val delay = RiseDelayMs + minOf(index, StruqTokens.Motion.Stagger.cap) * StruqTokens.Motion.Stagger.stepMs
    val fade = tween<Float>(StruqTokens.Motion.Durations.surface, delayMillis = delay, easing = StruqTokens.Motion.Eases.Standard)
    val move = tween<androidx.compose.ui.unit.IntOffset>(StruqTokens.Motion.Durations.surface, delayMillis = delay, easing = StruqTokens.Motion.Eases.Standard)
    return with(reveal.visibility) {
        this@struqRevealRise.animateEnterExit(
            enter = fadeIn(fade) + slideInVertically(move) { rise },
            exit = ExitTransition.None,
        )
    }
}

/**
 * Plays the reveal between the auth screens and the app. `auth` receives `success`, true from the moment `signedIn` turns true until
 * the stage becomes the dashboard, so the screen can show its success mark in the same layout (the stage tiles must stay composed to
 * travel). `app` is the dashboard.
 */
@OptIn(ExperimentalSharedTransitionApi::class)
@Composable
fun StruqSignInReveal(
    signedIn: Boolean,
    auth: @Composable (success: Boolean) -> Unit,
    app: @Composable () -> Unit,
    modifier: Modifier = Modifier,
) {
    val reduce = LocalStruqReduceMotion.current
    // A session that is already there at the first composition never plays it (D-272: once per sign in, not on a reload).
    var phase by remember { mutableStateOf(if (signedIn) RevealPhase.App else RevealPhase.Auth) }
    var skipped by remember { mutableStateOf(false) }
    LaunchedEffect(signedIn) {
        if (signedIn) {
            if (phase == RevealPhase.Auth) {
                phase = RevealPhase.Success
                if (!reduce) delay(SuccessMs)
                phase = RevealPhase.Reveal
                delay(RevealMs)
                phase = RevealPhase.App
            }
        } else {
            phase = RevealPhase.Auth
            skipped = false
        }
    }
    Box(modifier.fillMaxSize()) {
        if (skipped) {
            app()
        } else {
            SharedTransitionLayout {
                AnimatedContent(
                    targetState = phase == RevealPhase.Reveal || phase == RevealPhase.App,
                    modifier = Modifier.fillMaxSize(),
                    transitionSpec = {
                        val fade = StruqTokens.Motion.Durations.reducedFade
                        val t = when {
                            reduce -> fadeIn(tween(fade)) togetherWith fadeOut(tween(fade))
                            // Into the app: the auth screen stays on top while it leaves, the app is composed under it and fades in at once,
                            // its own parts wait for their rise. The auth screen fades out while the tiles are still travelling.
                            targetState -> fadeIn(tween(1)) togetherWith fadeOut(
                                tween(
                                    StruqTokens.Motion.Durations.surface,
                                    delayMillis = StruqTokens.Motion.Durations.travel - StruqTokens.Motion.Durations.surface,
                                    easing = StruqTokens.Motion.Eases.Standard,
                                ),
                            )
                            else -> fadeIn(tween(StruqTokens.Motion.Durations.surface)) togetherWith fadeOut(tween(StruqTokens.Motion.Durations.surface))
                        }
                        if (targetState && !reduce) t.targetContentZIndex = -1f
                        t
                    },
                    label = "struq-sign-in-reveal",
                ) { showApp ->
                    CompositionLocalProvider(LocalStruqReveal provides StruqRevealScope(this@SharedTransitionLayout, this)) {
                        if (showApp) app() else auth(phase == RevealPhase.Success)
                    }
                }
            }
            if (phase == RevealPhase.Success || phase == RevealPhase.Reveal) {
                // Any tap completes it at once.
                Box(
                    Modifier
                        .fillMaxSize()
                        .pointerInput(Unit) {
                            detectTapGestures(onPress = {
                                skipped = true
                                phase = RevealPhase.App
                            })
                        },
                )
            }
        }
    }
}
