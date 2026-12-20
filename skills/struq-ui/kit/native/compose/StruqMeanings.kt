// struq-ui native kit (Compose): StruqMeanings.kt
// Implements D-013 (one registry: every status has one glyph, tone, word and screen reader text), D-014 (healthy is quiet),
// D-015 (unknown is a meaning) and D-029 (a glyph in a solid tone plus the word, never colour alone). The same data as
// kit/meanings.ts, the kit meanings only. An app adds its own: `StruqRegistry.Kit.adding(mapOf(...))` and passes it to StruqTheme.

package struq.kit

import struq.tokens.StruqColor
import struq.tokens.StruqTokens

enum class StruqTone(val ink: StruqColor) {
    Neutral(StruqTokens.Colors.inkMuted),
    Ok(StruqTokens.Colors.ok),
    Warn(StruqTokens.Colors.warn),
    Danger(StruqTokens.Colors.danger),
    Info(StruqTokens.Colors.info),
    Accent(StruqTokens.Colors.accent),
    Muted(StruqTokens.Colors.inkFaint),
}

class StruqWords(val nl: String, val en: String) {
    fun of(locale: StruqLocale): String = if (locale == StruqLocale.Nl) nl else en
}

class StruqMeaning(
    /** A drawable name from the icon export, or one of the six inline shapes (needs-you, waiting, working, paused, live, unknown). */
    val glyph: String,
    val tone: StruqTone,
    val word: StruqWords,
    val sr: StruqWords,
    /** Healthy is quiet: only the screen reader word is drawn (D-014). */
    val quiet: Boolean = false,
)

class StruqRegistry(val meanings: Map<String, StruqMeaning>) {
    /** An unregistered id is a programmer error in a debug build and renders `unknown` in release (D-013). */
    fun meaning(id: String): StruqMeaning =
        meanings[id] ?: run {
            assert(false) { "Meaning \"$id\" is not in the registry (D-013)." }
            Kit.meanings.getValue("unknown")
        }

    fun adding(more: Map<String, StruqMeaning>) = StruqRegistry(meanings + more)

    companion object {
        val Kit = StruqRegistry(
            mapOf(
                "needs-you" to StruqMeaning("needs-you", StruqTone.Accent, StruqWords("Aan jou", "Yours"), StruqWords("Wacht op jouw besluit", "Waiting for your decision")),
                "waiting" to StruqMeaning("waiting", StruqTone.Warn, StruqWords("Wacht", "Waiting"), StruqWords("Wacht op iemand anders", "Waiting for someone else")),
                "working" to StruqMeaning("working", StruqTone.Info, StruqWords("Bezig", "Working"), StruqWords("Er wordt aan gewerkt", "Work is under way")),
                "paused" to StruqMeaning("paused", StruqTone.Muted, StruqWords("Gepauzeerd", "Paused"), StruqWords("Gepauzeerd door jou", "Paused by you")),
                "live" to StruqMeaning("live", StruqTone.Accent, StruqWords("Live", "Live"), StruqWords("Wordt live bijgewerkt", "Updating live")),
                "done" to StruqMeaning("done", StruqTone.Ok, StruqWords("Klaar", "Done"), StruqWords("Afgerond", "Completed")),
                "healthy" to StruqMeaning("check", StruqTone.Ok, StruqWords("Op schema", "On track"), StruqWords("Op schema", "On track"), quiet = true),
                "stale" to StruqMeaning("history", StruqTone.Muted, StruqWords("Verouderd", "Stale"), StruqWords("De gegevens zijn verouderd", "The data is stale")),
                "loading" to StruqMeaning("loader", StruqTone.Muted, StruqWords("Laden", "Loading"), StruqWords("De gegevens worden geladen", "The data is loading")),
                "polled" to StruqMeaning("clock", StruqTone.Neutral, StruqWords("Bijgewerkt", "Updated"), StruqWords("Gegevens worden periodiek opgehaald", "Data is fetched periodically")),
                "late" to StruqMeaning("warning", StruqTone.Warn, StruqWords("Te laat", "Late"), StruqWords("Later dan afgesproken", "Later than agreed")),
                "failed" to StruqMeaning("error", StruqTone.Danger, StruqWords("Mislukt", "Failed"), StruqWords("Dit is mislukt", "This failed")),
                // Threshold words are about a number, never about timing (KpiTile status).
                "over-warn" to StruqMeaning("warning", StruqTone.Warn, StruqWords("Boven grens", "Over the line"), StruqWords("Boven de waarschuwingsgrens", "Past the warning line")),
                "over-limit" to StruqMeaning("error", StruqTone.Danger, StruqWords("Boven limiet", "Over the limit"), StruqWords("Boven de kritieke grens", "Past the critical line")),
                "info" to StruqMeaning("info", StruqTone.Info, StruqWords("Info", "Info"), StruqWords("Ter informatie", "For your information")),
                "unknown" to StruqMeaning("unknown", StruqTone.Muted, StruqWords("Geen meting", "No reading"), StruqWords("Er is nog geen meting", "No reading yet")),
                "empty" to StruqMeaning("inbox", StruqTone.Muted, StruqWords("Leeg", "Empty"), StruqWords("Hier staat nog niets", "Nothing here yet")),
                "unreachable" to StruqMeaning("offline", StruqTone.Warn, StruqWords("Geen verbinding", "Offline"), StruqWords("De server is niet bereikbaar", "The server is unreachable")),
                "unauthorised" to StruqMeaning("lock", StruqTone.Warn, StruqWords("Geen toegang", "No access"), StruqWords("Je hebt hier geen toegang", "You do not have access")),
                "rejected" to StruqMeaning("blocked", StruqTone.Danger, StruqWords("Geweigerd", "Rejected"), StruqWords("De server weigerde dit", "The server rejected this")),
            ),
        )
    }
}

// The words the kit prints itself (D-143, D-174). The same strings as kit/components/copy.ts.
class StruqCopy(
    val close: String,
    val undo: String,
    val retry: String,
    val holdHint: String,
    val confirmVerb: String,
    val cancel: String,
    val back: String,
    val cannotUndo: String,
    val affected: String,
    val grabber: String,
    val discardCause: String,
    val discard: String,
    val keepEditing: String,
    val noReading: String,
    val andMore: (Int) -> String,
) {
    /** The dismiss twin of a confirm button (D-141, D-261): "Annuleren", except when the verb itself is annuleren: then "Terug". */
    fun dismissFor(confirm: String): String {
        val last = confirm.trim().lowercase().split(" ").lastOrNull().orEmpty()
        return if (last == "annuleren" || last == "cancel") back else cancel
    }

    companion object {
        val Nl = StruqCopy("Sluiten", "Ongedaan maken", "Opnieuw proberen", "Houd ingedrukt", "Bevestigen", "Annuleren", "Terug", "Dit kan niet ongedaan worden gemaakt.", "Dit gaat mee", "Sleep om te sluiten", "Wijzigingen gaan verloren", "Weggooien", "Verder bewerken", "Geen meting") { "en $it meer" }
        val En = StruqCopy("Close", "Undo", "Try again", "Press and hold", "Confirm", "Cancel", "Back", "This cannot be undone.", "Goes with it", "Drag to close", "Changes will be lost", "Discard", "Keep editing", "No reading") { "and $it more" }
        fun of(locale: StruqLocale): StruqCopy = if (locale == StruqLocale.Nl) Nl else En
    }
}
