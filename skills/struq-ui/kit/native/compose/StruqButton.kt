// struq-ui native kit (Compose): StruqButton.kt
// Implements D-012 (one ink primary per place; a secondary has a hairline edge, a quiet button has none), D-063 (a control may look
// 32 tall while its hit area grows to 48dp on Android), D-023 (the pressed ground resolves against the surface under the control) and
// D-141 (the dismiss twin of a confirm). A button is a label with an optional glyph; the pressed state is a ground, never a transform
// that moves the layout.

package struq.kit

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.sizeIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import struq.tokens.StruqColor
import struq.tokens.StruqTokens

enum class StruqButtonVariant { Primary, Secondary, Quiet }

object StruqMetrics {
    /** The smallest hit target on Android: 48dp. */
    val minTarget: Dp = StruqTokens.Density.androidMinTarget

    /** The control height of the density, grown to the hit target, and 1.4 times that for the takeover's large button (D-267). */
    fun controlHeight(density: StruqDensity, large: Boolean): Dp =
        if (large) maxOf(minTarget, density.control * 1.4f) else maxOf(minTarget, density.control)
}

@Composable
fun StruqButton(
    label: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    glyph: String? = null,
    variant: StruqButtonVariant = StruqButtonVariant.Secondary,
    /** Danger ink for the label and glyph (D-217). */
    danger: Boolean = false,
    /** The takeover's button (D-267): taller, so a thumb never misses. */
    large: Boolean = false,
    enabled: Boolean = true,
) {
    val dark = LocalStruqDark.current
    val surface = LocalStruqSurface.current
    val density = LocalStruqDensity.current
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val ink: StruqColor = when {
        !enabled -> StruqTokens.Colors.inkDisabled
        variant == StruqButtonVariant.Primary -> if (danger) StruqTokens.Colors.dangerOn else StruqTokens.Colors.primaryOn
        variant == StruqButtonVariant.Quiet -> if (danger) StruqTokens.Colors.danger else StruqTokens.Colors.inkMuted
        else -> if (danger) StruqTokens.Colors.danger else StruqTokens.Colors.ink
    }
    val background: Color = when (variant) {
        StruqButtonVariant.Primary -> when {
            !enabled -> StruqTokens.Colors.mutedFill.resolved(dark)
            danger -> (if (pressed) StruqTokens.Colors.dangerFillHover else StruqTokens.Colors.dangerFill).resolved(dark)
            else -> (if (pressed) StruqTokens.Colors.primaryPress else StruqTokens.Colors.primary).resolved(dark)
        }
        else -> if (pressed && enabled) surface.grounds.press.resolved(dark) else Color.Transparent
    }
    val shape = RoundedCornerShape(StruqTokens.Radius.sm)
    Row(
        modifier
            .heightIn(min = StruqMetrics.controlHeight(density, large))
            .background(background, shape)
            .then(if (variant == StruqButtonVariant.Secondary) Modifier.border(StruqTokens.Line.hairline, StruqTokens.Colors.lineControl.resolved(dark), shape) else Modifier)
            .semantics(mergeDescendants = true) { contentDescription = label }
            .clickable(interactionSource = interaction, indication = null, enabled = enabled, role = Role.Button, onClick = onClick)
            .padding(horizontal = if (large) StruqTokens.Space.s6 else StruqTokens.Space.s4),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(StruqTokens.Gap.control, Alignment.CenterHorizontally),
    ) {
        if (glyph != null) StruqGlyph(glyph, color = ink)
        StruqText(label, StruqRole.Strong, color = ink, maxLines = 1)
    }
}

/** An icon only button. The label is required: it is the name a screen reader says. */
@Composable
fun StruqIconButton(glyph: String, label: String, onClick: () -> Unit, modifier: Modifier = Modifier) {
    val dark = LocalStruqDark.current
    val surface = LocalStruqSurface.current
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    Box(
        modifier
            .sizeIn(minWidth = StruqMetrics.minTarget, minHeight = StruqMetrics.minTarget)
            .background(if (pressed) surface.grounds.press.resolved(dark) else Color.Transparent, RoundedCornerShape(StruqTokens.Radius.sm))
            .semantics { contentDescription = label }
            .clickable(interactionSource = interaction, indication = null, role = Role.Button, onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        StruqGlyph(glyph, size = StruqIconSize.Xl)
    }
}
