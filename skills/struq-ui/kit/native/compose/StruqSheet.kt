// struq-ui native kit (Compose): StruqSheet.kt
// Implements D-162 and D-183 on top of Material 3's ModalBottomSheet: the half and full detents, a grabber with a 48dp hit height, a
// scrim tap or a drag down dismisses, a visible Close button, and a dirty sheet asks before it closes (the drag is refused through
// confirmValueChange, the scrim tap and the back gesture ask, the Close button asks). D-106: a platform component keeps the system's
// motion, so the drag thresholds, the rubber band and the release spring are Material's; the canon numbers (96dp or a quarter of the
// height, 0.5dp per ms, 0.22 band capped at 48) are what the React Native kit implements by hand. D-040: the sheet is a float: one
// surface step, no tonal elevation, no shadow.
//
//   if (open) StruqSheet(onDismiss = { open = false }, title = "Filters", dirty = edited) { FilterForm() }

package struq.kit

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.SheetValue
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import struq.tokens.StruqTokens
import kotlinx.coroutines.launch

private class SheetFlags {
    var finished = false
    var forced = false
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun StruqSheet(
    onDismiss: () -> Unit,
    title: String,
    modifier: Modifier = Modifier,
    /** One line under the title. Optional. */
    description: String? = null,
    /** Unsaved edits: every way of closing asks first (D-162). */
    dirty: Boolean = false,
    /** Skip the half detent: the sheet opens full height. */
    fullOnly: Boolean = false,
    /** The sheet's one primary and its siblings, pinned under the body. */
    footer: (@Composable () -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit,
) {
    val dark = LocalStruqDark.current
    val copy = StruqCopy.of(LocalStruqLocale.current)
    val scope = rememberCoroutineScope()
    val flags = remember { SheetFlags() }
    val dirtyNow by rememberUpdatedState(dirty)
    val finish by rememberUpdatedState(onDismiss)
    var asking by remember { mutableStateOf(false) }
    val sheetState = rememberModalBottomSheetState(
        skipPartiallyExpanded = fullOnly,
        confirmValueChange = { target ->
            // A drag down on a dirty sheet springs back and asks instead (D-162).
            if (target == SheetValue.Hidden && dirtyNow && !flags.forced) { asking = true; false } else true
        },
    )

    fun done() {
        if (!flags.finished) { flags.finished = true; finish() }
    }

    fun requestClose() {
        if (dirtyNow && !flags.forced) { asking = true; return }
        scope.launch { sheetState.hide() }.invokeOnCompletion { done() }
    }

    ModalBottomSheet(
        onDismissRequest = { if (dirtyNow && !flags.forced) asking = true else done() },
        modifier = modifier,
        sheetState = sheetState,
        sheetMaxWidth = StruqTokens.Shell.sheetMaxWidth,
        shape = RoundedCornerShape(topStart = StruqTokens.Radius.lg, topEnd = StruqTokens.Radius.lg),
        containerColor = StruqSurface.Elevated.colour.resolved(dark),
        contentColor = StruqTokens.Colors.ink.resolved(dark),
        tonalElevation = 0.dp,
        scrimColor = StruqTokens.Colors.scrim.resolved(dark),
        dragHandle = {
            Box(
                Modifier
                    .fillMaxWidth()
                    .heightIn(min = StruqTokens.Gestures.Sheet.grabberHitAndroid)
                    .semantics { contentDescription = copy.grabber },
                contentAlignment = Alignment.Center,
            ) {
                Box(Modifier.size(width = StruqTokens.Space.s10, height = StruqTokens.Space.s1).background(StruqTokens.Colors.lineStrong.resolved(dark), RoundedCornerShape(StruqTokens.Radius.pill)))
            }
        },
    ) {
        CompositionLocalProvider(LocalStruqSurface provides StruqSurface.Elevated) {
            Column(Modifier.fillMaxWidth()) {
                Row(
                    Modifier.fillMaxWidth().padding(horizontal = StruqTokens.Space.s4),
                    horizontalArrangement = Arrangement.spacedBy(StruqTokens.Gap.control),
                    verticalAlignment = Alignment.Top,
                ) {
                    Column(Modifier.weight(1f).padding(top = StruqTokens.Space.s1), verticalArrangement = Arrangement.spacedBy(StruqTokens.Gap.tight)) {
                        StruqText(title, StruqRole.Heading, modifier = Modifier.semantics { heading() })
                        if (description != null) StruqText(description, StruqRole.Meta)
                    }
                    StruqIconButton("close", copy.close, onClick = { requestClose() })
                }
                Column(Modifier.fillMaxWidth().padding(horizontal = StruqTokens.Space.s4), content = content)
                if (footer != null) {
                    Row(
                        Modifier.fillMaxWidth().padding(StruqTokens.Space.s4),
                        horizontalArrangement = Arrangement.spacedBy(StruqTokens.Gap.control, Alignment.End),
                        verticalAlignment = Alignment.CenterVertically,
                    ) { footer() }
                }
                Box(Modifier.navigationBarsPadding())
            }
        }
    }

    if (asking) {
        AlertDialog(
            onDismissRequest = { asking = false },
            containerColor = StruqSurface.Elevated.colour.resolved(dark),
            title = { StruqText(copy.discardCause, StruqRole.Heading) },
            confirmButton = {
                StruqButton(copy.discard, onClick = { asking = false; flags.forced = true; requestClose() }, danger = true)
            },
            dismissButton = { StruqButton(copy.keepEditing, onClick = { asking = false }) },
        )
    }
}
