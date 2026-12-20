// struq-ui native kit (Compose): ExampleScreen.kt
// A short screen built only from the kit: a panel with a KPI tile and a list, a heavy delete that opens the takeover, an undo toast
// and a sheet. Copy it as a starting point. Not compiled in this repo (see platforms.md section 11); read it as the usage contract.

package struq.kit

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Switch
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import struq.tokens.StruqTokens

@Composable
fun StruqExampleScreen() {
    val dark = LocalStruqDark.current
    val toasts = remember { StruqToastCenter() }
    var filters by remember { mutableStateOf(false) }
    var asking by remember { mutableStateOf(false) }
    var edited by remember { mutableStateOf(false) }

    Box(Modifier.fillMaxSize().background(StruqTokens.Colors.surface0.resolved(dark))) {
        Column(
            Modifier.verticalScroll(rememberScrollState()).padding(StruqTokens.Space.s4),
            verticalArrangement = Arrangement.spacedBy(StruqTokens.Gap.panel),
        ) {
            StruqPanel(title = "Openstaande facturen", glyph = "receipt", meta = "vs vorige maand", link = StruqPanelLink("Open facturen") { }) {
                StruqKpiTile(
                    label = "Openstaand", glyph = "receipt", value = "€ 14.200",
                    delta = StruqKpiDelta("+3,0%", StruqDirection.Up, good = false),
                    spark = listOf(3.0, 4.0, 4.0, 6.0, 5.0, 8.0, 9.0), sparkLabel = "Laatste zeven dagen", caption = "12 facturen",
                )
                StruqKpiTile(
                    label = "Betaald", glyph = "done", value = "27",
                    meter = StruqMeterSpec(27.0, 30.0, good = StruqMeterGood.Floor), caption = "27 van 30",
                )
                StruqListRow("Factuur 1042", meta = "Website Vermeer", status = "late", time = "5 min", onClick = { })
                StruqListRow("Factuur 1041", meta = "Studio Noord", status = "done", time = "gisteren", separator = false, onClick = { })
            }
            StruqButton("Project verwijderen", onClick = { asking = true }, glyph = "delete", danger = true)
            StruqButton("Filters", onClick = { filters = true }, glyph = "settings")
        }

        if (asking) {
            StruqConfirmTakeover(
                request = StruqConfirmRequest(
                    title = "Project Website verwijderen?",
                    consequence = "Alle taken en bestanden gaan mee.",
                    confirmLabel = "Project verwijderen",
                    items = listOf("Taken (42)", "Bestanden (118)", "Facturen (9)"),
                    total = 12,
                ),
                onDismiss = { asking = false },
                onConfirm = { toasts.undo("Project verwijderd") { /* restore it */ } },
            )
        }
        if (filters) {
            StruqSheet(onDismiss = { filters = false }, title = "Filters", dirty = edited) {
                Switch(checked = edited, onCheckedChange = { edited = it })
            }
        }
        StruqToastHost(toasts)
    }
}
