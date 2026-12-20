// struq-ui native kit (Compose): StruqKpiTile.kt
// Implements D-151, D-152, D-260 and D-264 (a tile is the label with the metric's entity glyph, one tabular figure with its delta
// beside it, ONE visual slot that is a meter or a smooth spark, and one caption line), D-178 (a metric past its warn line shows its
// status glyph, never colour alone), D-015 (an unknown value is "Geen meting" with a broken ring, never a zero), D-152 (a delta is an
// arrow plus text against a named basis), D-221 (the label is at most two words). The figure arrives formatted, so the app's number
// format and locale stay in one place.

package struq.kit

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import struq.tokens.StruqColor
import struq.tokens.StruqTokens

enum class StruqDirection { Up, Down, Flat }

class StruqKpiDelta(
    /** The text with its sign: "+3,0%", "+ € 14.200". */
    val text: String,
    val direction: StruqDirection,
    /** Whether this direction is good for this metric. null: neutral (no tone). */
    val good: Boolean?,
    /** The named basis: "vs vorig uur". */
    val basis: String? = null,
)

class StruqMeterSpec(val value: Double, val limit: Double, val warnAt: Double? = null, val good: StruqMeterGood = StruqMeterGood.Ceiling)

enum class StruqKpiStatus { Warn, Danger }

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun StruqKpiTile(
    /** At most 2 words. */
    label: String,
    /** The metric's entity glyph: the same one the nav and the palette use for it (D-259). */
    glyph: String,
    /** The figure, already formatted. null is an unknown value. */
    value: String?,
    modifier: Modifier = Modifier,
    delta: StruqKpiDelta? = null,
    /** One visual: a meter against a limit or a spark of recent values. Never both. */
    meter: StruqMeterSpec? = null,
    spark: List<Double>? = null,
    sparkLabel: String? = null,
    caption: String? = null,
    status: StruqKpiStatus? = null,
    /** Evidence behind the number: makes the tile a doorway. */
    onClick: (() -> Unit)? = null,
) {
    require(!(meter != null && spark != null)) { "KpiTile \"$label\": one visual per tile, a meter or a spark (D-260)." }
    require(label.trim().split(" ").size <= 2) { "KpiTile label \"$label\" exceeds 2 words (D-140)." }
    val copy = StruqCopy.of(LocalStruqLocale.current)
    val unknown = value == null
    val tile = modifier
        .fillMaxWidth()
        .let { if (onClick != null) it.semantics(mergeDescendants = true) { contentDescription = label }.clickable(role = Role.Button, onClick = onClick) else it }
        .padding(vertical = StruqTokens.Space.s3, horizontal = StruqTokens.Space.s4)
    Column(tile, verticalArrangement = Arrangement.spacedBy(StruqTokens.Space.s2)) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(StruqTokens.Gap.tight)) {
            StruqGlyph(glyph, size = StruqIconSize.Sm)
            StruqText(label, StruqRole.Meta, maxLines = 1)
            if (status != null) StruqStatusMark(if (status == StruqKpiStatus.Warn) "over-warn" else "over-limit", showWord = false, size = StruqIconSize.Sm)
            if (onClick != null) {
                Box(Modifier.weight(1f))
                StruqGlyph("chevron-right", size = StruqIconSize.Sm, color = StruqTokens.Colors.inkFaint)
            }
        }
        FlowRow(horizontalArrangement = Arrangement.spacedBy(StruqTokens.Space.s2), verticalArrangement = Arrangement.spacedBy(StruqTokens.Gap.tight)) {
            StruqText(
                if (unknown) "\u2009" else value.orEmpty(),
                StruqRole.Figure,
                maxLines = 1,
                modifier = Modifier.semantics { contentDescription = if (unknown) copy.noReading else "$label $value" },
            )
            if (unknown) {
                StruqStatusMark("unknown", size = StruqIconSize.Sm, variant = StruqMarkVariant.Row)
            } else if (delta != null) {
                val ink: StruqColor = when (delta.good) {
                    null -> StruqTokens.Colors.inkMuted
                    true -> StruqTokens.Colors.ok
                    false -> StruqTokens.Colors.danger
                }
                val arrow = when (delta.direction) {
                    StruqDirection.Up -> "arrow-up"
                    StruqDirection.Down -> "arrow-down"
                    StruqDirection.Flat -> "chevron-right"
                }
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(StruqTokens.Gap.tight)) {
                    StruqGlyph(arrow, size = StruqIconSize.Sm, color = ink)
                    StruqText(delta.text, StruqRole.Meta, color = ink, maxLines = 1)
                    if (delta.basis != null) StruqText(delta.basis, StruqRole.Meta, color = StruqTokens.Colors.inkFaint, maxLines = 1)
                }
            }
        }
        Box(Modifier.fillMaxWidth().height(StruqTokens.Space.s8), contentAlignment = Alignment.CenterStart) {
            when {
                unknown -> Unit
                spark != null -> StruqSpark(spark, label = sparkLabel)
                meter != null -> StruqMeter(meter.value, meter.limit, label, warnAt = meter.warnAt, good = meter.good)
            }
        }
        StruqText(caption ?: " ", StruqRole.Meta, maxLines = 1)
    }
}
