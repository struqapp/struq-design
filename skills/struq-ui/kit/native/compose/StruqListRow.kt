// struq-ui native kit (Compose): StruqListRow.kt
// Implements D-265 (one emphasis per row: only the primary cell is strong; the meta text, the status word and the time read at body or
// meta weight, the glyph carries the meaning), D-092 (a row is at least one row tall, from the density tokens, and the text beside the
// status never pushes the time), D-063 (a row on touch is at least 48dp), D-023 (the pressed ground resolves against the surface under
// the row), D-164 (a long press opens the row's context menu) and D-097 (never a silent cut: the primary ends in an ellipsis only
// after its line is spent). A row uses a minimum height, never a height, so the system font scale can grow it.

package struq.kit

import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.text.style.TextAlign
import struq.tokens.StruqTokens

@OptIn(ExperimentalFoundationApi::class)
@Composable
fun StruqListRow(
    /** The one strong run of the row. */
    primary: String,
    modifier: Modifier = Modifier,
    /** Quiet context beside the primary: the owner, the customer, the project. */
    meta: String? = null,
    /** A registered meaning id: "done", "late", "needs-you". Drawn as the glyph plus its word at meta weight. */
    status: String? = null,
    /** The trailing time, already formatted ("5 min", "gisteren"). */
    time: String? = null,
    selected: Boolean = false,
    /** Draw the hairline under the row. The last row of a list turns it off. */
    separator: Boolean = true,
    onClick: (() -> Unit)? = null,
    onLongClick: (() -> Unit)? = null,
    leading: (@Composable () -> Unit)? = null,
) {
    val dark = LocalStruqDark.current
    val density = LocalStruqDensity.current
    val surface = LocalStruqSurface.current
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val minHeight = if (onClick != null) maxOf(density.row, StruqMetrics.minTarget) else density.row
    val ground: Color = when {
        pressed -> surface.grounds.press.resolved(dark)
        selected -> surface.grounds.selected.resolved(dark)
        else -> Color.Transparent
    }
    val line = StruqTokens.Colors.line.resolved(dark)
    val hairline = StruqTokens.Line.hairline
    Row(
        modifier
            .fillMaxWidth()
            .heightIn(min = minHeight)
            .background(ground)
            .drawBehind {
                if (separator) drawLine(line, Offset(0f, size.height - hairline.toPx() / 2f), Offset(size.width, size.height - hairline.toPx() / 2f), hairline.toPx())
            }
            .semantics(mergeDescendants = true) { this.selected = selected }
            .then(
                if (onClick != null || onLongClick != null) {
                    Modifier.combinedClickable(interactionSource = interaction, indication = null, role = Role.Button, onClick = onClick ?: {}, onLongClick = onLongClick)
                } else {
                    Modifier
                },
            )
            .padding(vertical = StruqTokens.Space.s2),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(StruqTokens.Gap.row),
    ) {
        if (leading != null) Box { leading() }
        Row(
            Modifier.weight(1f),
            verticalAlignment = Alignment.Bottom,
            horizontalArrangement = Arrangement.spacedBy(StruqTokens.Gap.control),
        ) {
            StruqText(primary, StruqRole.Strong, maxLines = 1, modifier = Modifier.weight(1f, fill = false))
            if (meta != null) StruqText(meta, StruqRole.Meta, maxLines = 1, modifier = Modifier.weight(1f, fill = false))
        }
        if (status != null) StruqStatusMark(status, variant = StruqMarkVariant.Row)
        if (time != null) StruqText(time, StruqRole.Meta, maxLines = 1, textAlign = TextAlign.End, modifier = Modifier.widthIn(min = StruqTokens.Space.s10))
    }
}
