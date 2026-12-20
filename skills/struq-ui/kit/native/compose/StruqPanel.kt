// struq-ui native kit (Compose): StruqPanel.kt
// Implements D-229 (box only what has bounds: a module is surface-1 on the canvas with card radius 12, the inset as padding, no
// hairline and no shadow; a section has no box, its heading row sits straight on the canvas), D-259 (the header carries the section's
// entity glyph, bare, in the title's own ink), D-260 (a panel that summarises another screen links to it from its header, "Open
// Taken", with a chevron; navigation, not an action), D-140 (the title is at most 8 words) and D-011 (at glance depth: header, body).
// The panel marks its surface in a CompositionLocal, so every ground and knock-out inside resolves against it (D-023).

package struq.kit

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.sizeIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import struq.tokens.StruqTokens

class StruqPanelLink(val label: String, val onClick: () -> Unit)

enum class StruqPanelFrame { Module, Section }

@Composable
fun StruqPanel(
    title: String,
    /** The section's entity glyph (D-259). */
    glyph: String,
    modifier: Modifier = Modifier,
    count: Int? = null,
    /** One quiet phrase beside the title that every figure inside shares, such as the comparison basis. */
    meta: String? = null,
    link: StruqPanelLink? = null,
    frame: StruqPanelFrame = StruqPanelFrame.Module,
    content: @Composable () -> Unit,
) {
    require(title.trim().split(" ").size <= 8) { "Panel \"$title\": the title is over 8 words (D-140)." }
    val dark = LocalStruqDark.current
    val density = LocalStruqDensity.current
    val surface = if (frame == StruqPanelFrame.Module) StruqSurface.S1 else StruqSurface.S0
    val box = if (frame == StruqPanelFrame.Module) {
        Modifier.background(surface.colour.resolved(dark), RoundedCornerShape(StruqTokens.Radius.md)).padding(density.inset)
    } else {
        Modifier
    }
    CompositionLocalProvider(LocalStruqSurface provides surface) {
        Column(modifier.then(box), verticalArrangement = Arrangement.spacedBy(StruqTokens.Gap.control)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(StruqTokens.Gap.control)) {
                Row(
                    Modifier.weight(1f, fill = false),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(StruqTokens.Gap.control),
                ) {
                    StruqGlyph(glyph, size = StruqIconSize.Lg, color = StruqTokens.Colors.ink)
                    StruqText(title, StruqRole.Heading, maxLines = 1, modifier = Modifier.semantics { heading() }.weight(1f, fill = false))
                    if (count != null) StruqText("$count", StruqRole.Meta)
                    if (meta != null) StruqText(meta, StruqRole.Meta, color = StruqTokens.Colors.inkFaint, maxLines = 1, modifier = Modifier.weight(1f, fill = false))
                }
                if (link != null) {
                    Row(
                        Modifier
                            .sizeIn(minHeight = StruqMetrics.minTarget)
                            .semantics { contentDescription = link.label }
                            .clickable(role = Role.Button, onClick = link.onClick),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(StruqTokens.Gap.tight),
                    ) {
                        StruqText(link.label, StruqRole.Meta, color = StruqTokens.Colors.inkMuted)
                        StruqGlyph("chevron-right", size = StruqIconSize.Sm, color = StruqTokens.Colors.inkMuted)
                    }
                }
            }
            content()
        }
    }
}
