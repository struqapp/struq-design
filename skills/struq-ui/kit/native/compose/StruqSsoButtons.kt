// struq-ui native kit (Compose): StruqSsoButtons.kt
// Implements D-271 (the sign in offers SSO buttons with brand marks). A mark is a plain asset the app supplies, never drawn or tinted by
// the kit: a brand owns its colours and its clear space, so the kit only places it at 18dp in front of the word. The buttons are
// secondary buttons (a hairline edge, no fill), each at least 48dp tall, one per row, full width. The word is "Doorgaan met Google";
// the app passes the provider name, the kit adds the verb.

package struq.kit

import androidx.annotation.DrawableRes
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import struq.tokens.StruqTokens

/** One SSO provider. `mark` is the app's own drawable (the brand's official asset, in colour); `label` is the provider name. */
class StruqSsoProvider(val id: String, val label: String, @DrawableRes val mark: Int)

@Composable
fun StruqSsoButtons(
    providers: List<StruqSsoProvider>,
    onClick: (providerId: String) -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
) {
    Column(modifier, verticalArrangement = Arrangement.spacedBy(StruqTokens.Gap.control)) {
        providers.forEach { StruqSsoButton(it, enabled) { onClick(it.id) } }
    }
}

@Composable
private fun StruqSsoButton(provider: StruqSsoProvider, enabled: Boolean, onClick: () -> Unit) {
    val copy = StruqAuthStrings.of(LocalStruqLocale.current)
    val dark = LocalStruqDark.current
    val surface = LocalStruqSurface.current
    val density = LocalStruqDensity.current
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val shape = RoundedCornerShape(StruqTokens.Radius.sm)
    val label = copy.continueWith(provider.label)
    Row(
        Modifier
            .fillMaxWidth()
            .heightIn(min = StruqMetrics.controlHeight(density, large = false))
            .background(if (pressed && enabled) surface.grounds.press.resolved(dark) else Color.Transparent, shape)
            .border(StruqTokens.Line.hairline, StruqTokens.Colors.lineControl.resolved(dark), shape)
            .semantics(mergeDescendants = true) { contentDescription = label }
            .clickable(interactionSource = interaction, indication = null, enabled = enabled, role = Role.Button, onClick = onClick)
            .padding(horizontal = StruqTokens.Space.s4),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(StruqTokens.Gap.row, Alignment.CenterHorizontally),
    ) {
        Image(painter = painterResource(provider.mark), contentDescription = null, modifier = Modifier.size(StruqTokens.IconSize.lg))
        StruqText(label, StruqRole.Strong, color = if (enabled) StruqTokens.Colors.ink else StruqTokens.Colors.inkDisabled, maxLines = 1)
    }
}
