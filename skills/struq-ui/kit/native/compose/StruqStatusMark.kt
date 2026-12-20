// struq-ui native kit (Compose): StruqStatusMark.kt
// Implements D-029 (a glyph in a solid tone plus the word, never colour alone), D-013 (screens read meanings from the registry),
// D-014 (healthy is quiet: only the screen reader word is drawn), D-092 (the glyph sits in a reserved slot, so a late swap never
// shifts a neighbour) and D-265 (inside a list row the word reads as meta at 400 in its tone; the glyph carries the meaning).

package struq.kit

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import struq.tokens.StruqTokens

enum class StruqMarkVariant { Label, Row }

@Composable
fun StruqStatusMark(
    meaning: String,
    modifier: Modifier = Modifier,
    showWord: Boolean = true,
    size: StruqIconSize = StruqIconSize.Md,
    variant: StruqMarkVariant = StruqMarkVariant.Label,
) {
    val locale = LocalStruqLocale.current
    val m = LocalStruqRegistry.current.meaning(meaning)
    if (m.quiet) {
        Spacer(modifier.size(size.dp).semantics { contentDescription = m.sr.of(locale) })
        return
    }
    Row(
        modifier.clearAndSetSemantics { contentDescription = if (showWord) m.word.of(locale) else m.sr.of(locale) },
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(StruqTokens.Gap.tight),
    ) {
        StruqGlyph(m.glyph, size = size, color = m.tone.ink)
        if (showWord) StruqText(m.word.of(locale), if (variant == StruqMarkVariant.Row) StruqRole.Meta else StruqRole.Label, color = m.tone.ink, maxLines = 1)
    }
}
