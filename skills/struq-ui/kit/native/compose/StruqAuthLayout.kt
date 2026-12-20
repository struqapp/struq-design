// struq-ui native kit (Compose): StruqAuthLayout.kt
// Implements D-271 (two layouts: split, a stage of about 55 percent on the start side and the form column on the end side at most
// 22rem wide, centred on the raised surface; full, the form centred at 24rem on the floor with the stage behind it at faint contrast.
// Below the lg breakpoint it is one column: a compact stage strip on top, the form fills the screen, stays above the keyboard and
// puts its primary button in the thumb zone) and D-272 (the form column leaves to the end edge in the reveal).
// The width decides the layout (BoxWithConstraints against the lg breakpoint), so a tablet in landscape, a foldable and a desktop
// window get the split, and a phone or a narrow window gets the strip. No window size class dependency.
// Keyboard: `imePadding` on the column and `navigationBarsPadding` on the pinned button; call `enableEdgeToEdge()` in the activity
// so the insets arrive. The form scrolls, and the field in focus is brought into view by the text field itself.

package struq.kit

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.unit.dp
import struq.tokens.StruqTokens

private val PhoneColumnMax = 400.dp

/** The form column of the split: 22rem. The full layout uses 24rem. */
private val SplitFormMax = 352.dp
private val FullFormMax = 384.dp

/**
 * The frame of every auth screen. `content` is the form (fields, links); `footer` is the primary button, which is pinned to the
 * bottom of a phone (the thumb zone) and follows the form on a wide window. `failure` shows the one banner above the form.
 * `state` is how the stage answers the form (idle, address valid, sent).
 */
@Composable
fun StruqAuthLayout(
    stage: StruqAuthStageSpec,
    state: StruqStageState,
    modifier: Modifier = Modifier,
    failure: StruqAuthFailure? = null,
    footer: (@Composable () -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit,
) {
    val dark = LocalStruqDark.current
    val inset = LocalStruqDensity.current.inset
    var formFocused by remember { mutableStateOf(false) }
    BoxWithConstraints(modifier.fillMaxSize()) {
        val wide = maxWidth >= StruqTokens.Breakpoints.lg
        if (!wide) {
            Column(
                Modifier
                    .fillMaxSize()
                    .background(StruqSurface.S0.colour.resolved(dark))
                    .imePadding(),
            ) {
                Box(Modifier.fillMaxWidth().background(StruqSurface.S1.colour.resolved(dark))) {
                    StruqAuthStage(stage, state, Modifier.fillMaxWidth(), compact = true, paused = formFocused)
                }
                CompositionLocalProvider(LocalStruqSurface provides StruqSurface.S0) {
                    Column(
                        Modifier
                            .weight(1f)
                            .fillMaxWidth()
                            .struqRevealLeave()
                            .onFocusChanged { formFocused = it.hasFocus },
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        Column(
                            Modifier
                                .weight(1f)
                                .widthIn(max = PhoneColumnMax)
                                .fillMaxWidth()
                                .verticalScroll(rememberScrollState())
                                .padding(horizontal = inset, vertical = StruqTokens.Space.s4),
                            verticalArrangement = Arrangement.spacedBy(StruqTokens.Gap.panel),
                        ) {
                            if (failure != null) StruqAuthBanner(failure)
                            content()
                        }
                        if (footer != null) {
                            Box(
                                Modifier
                                    .widthIn(max = PhoneColumnMax)
                                    .fillMaxWidth()
                                    .navigationBarsPadding()
                                    .padding(horizontal = inset, vertical = StruqTokens.Space.s3),
                            ) { footer() }
                        }
                    }
                }
            }
        } else if (stage.mode == StruqAuthMode.Split) {
            Row(Modifier.fillMaxSize()) {
                Box(Modifier.weight(0.55f).fillMaxHeight().background(StruqSurface.S0.colour.resolved(dark))) {
                    StruqAuthStage(stage, state, Modifier.fillMaxSize(), paused = formFocused)
                }
                CompositionLocalProvider(LocalStruqSurface provides StruqSurface.S1) {
                    Box(
                        Modifier
                            .weight(0.45f)
                            .fillMaxHeight()
                            .background(StruqSurface.S1.colour.resolved(dark))
                            .struqRevealLeave()
                            .onFocusChanged { formFocused = it.hasFocus },
                        contentAlignment = Alignment.Center,
                    ) {
                        FormColumn(SplitFormMax, failure, footer, content)
                    }
                }
            }
        } else {
            Box(Modifier.fillMaxSize().background(StruqSurface.Floor.colour.resolved(dark))) {
                StruqAuthStage(stage, state, Modifier.fillMaxSize(), paused = formFocused, faint = 0.3f)
                Box(
                    Modifier
                        .fillMaxSize()
                        .struqRevealLeave()
                        .onFocusChanged { formFocused = it.hasFocus },
                    contentAlignment = Alignment.Center,
                ) {
                    CompositionLocalProvider(LocalStruqSurface provides StruqSurface.Floor) {
                        FormColumn(FullFormMax, failure, footer, content)
                    }
                }
            }
        }
    }
}

/** The centred form of a wide window: scrolls when the window is short, keeps the keyboard clear, the button follows the fields. */
@Composable
private fun FormColumn(
    maxWidth: androidx.compose.ui.unit.Dp,
    failure: StruqAuthFailure?,
    footer: (@Composable () -> Unit)?,
    content: @Composable ColumnScope.() -> Unit,
) {
    Column(
        Modifier
            .widthIn(max = maxWidth)
            .fillMaxWidth()
            .systemBarsPadding()
            .imePadding()
            .verticalScroll(rememberScrollState())
            .padding(StruqTokens.Space.s6),
        verticalArrangement = Arrangement.spacedBy(StruqTokens.Gap.panel),
    ) {
        if (failure != null) StruqAuthBanner(failure)
        content()
        if (footer != null) footer()
    }
}
