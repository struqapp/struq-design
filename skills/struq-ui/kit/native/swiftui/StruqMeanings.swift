// struq-ui native kit (SwiftUI): StruqMeanings.swift
// Implements D-013 (one registry: every status has one glyph, tone, word and screen reader text), D-014 (healthy is quiet),
// D-015 (unknown is a meaning) and D-029 (a glyph in a solid tone plus the word, never colour alone). The same data as
// kit/meanings.ts, the kit meanings only. An app adds its own: `StruqRegistry.kit.adding([...])` and pass it in `StruqTheme.registry`.

import SwiftUI

enum StruqTone { case neutral, ok, warn, danger, info, accent, muted }

extension StruqTone {
    /// The solid triad ink of a tone (kit.css data-tone): neutral is the muted ink, muted is the faint ink.
    var ink: StruqColor {
        switch self {
        case .ok: StruqTokens.Colors.ok
        case .warn: StruqTokens.Colors.warn
        case .danger: StruqTokens.Colors.danger
        case .info: StruqTokens.Colors.info
        case .accent: StruqTokens.Colors.accent
        case .muted: StruqTokens.Colors.inkFaint
        case .neutral: StruqTokens.Colors.inkMuted
        }
    }
}

struct StruqWords {
    let nl: String
    let en: String
    func text(for locale: StruqLocale) -> String { locale == .nl ? nl : en }
}

struct StruqMeaning {
    /// A drawing name from the icon export, or one of the six inline shapes (needs-you, waiting, working, paused, live, unknown).
    let glyph: String
    let tone: StruqTone
    let word: StruqWords
    let sr: StruqWords
    /// Healthy is quiet: only the screen reader word is drawn (D-014).
    var quiet = false
}

struct StruqRegistry {
    var meanings: [String: StruqMeaning]

    /// An unregistered id is a programmer error in a debug build and renders `unknown` in release (D-013).
    func meaning(_ id: String) -> StruqMeaning {
        if let m = meanings[id] { return m }
        assertionFailure("Meaning \"\(id)\" is not in the registry (D-013).")
        return StruqRegistry.kit.meanings["unknown"]!
    }

    func adding(_ more: [String: StruqMeaning]) -> StruqRegistry {
        StruqRegistry(meanings: meanings.merging(more) { _, new in new })
    }

    static let kit = StruqRegistry(meanings: [
        "needs-you": StruqMeaning(glyph: "needs-you", tone: .accent, word: StruqWords(nl: "Aan jou", en: "Yours"), sr: StruqWords(nl: "Wacht op jouw besluit", en: "Waiting for your decision")),
        "waiting": StruqMeaning(glyph: "waiting", tone: .warn, word: StruqWords(nl: "Wacht", en: "Waiting"), sr: StruqWords(nl: "Wacht op iemand anders", en: "Waiting for someone else")),
        "working": StruqMeaning(glyph: "working", tone: .info, word: StruqWords(nl: "Bezig", en: "Working"), sr: StruqWords(nl: "Er wordt aan gewerkt", en: "Work is under way")),
        "paused": StruqMeaning(glyph: "paused", tone: .muted, word: StruqWords(nl: "Gepauzeerd", en: "Paused"), sr: StruqWords(nl: "Gepauzeerd door jou", en: "Paused by you")),
        "live": StruqMeaning(glyph: "live", tone: .accent, word: StruqWords(nl: "Live", en: "Live"), sr: StruqWords(nl: "Wordt live bijgewerkt", en: "Updating live")),
        "done": StruqMeaning(glyph: "done", tone: .ok, word: StruqWords(nl: "Klaar", en: "Done"), sr: StruqWords(nl: "Afgerond", en: "Completed")),
        "healthy": StruqMeaning(glyph: "check", tone: .ok, word: StruqWords(nl: "Op schema", en: "On track"), sr: StruqWords(nl: "Op schema", en: "On track"), quiet: true),
        "stale": StruqMeaning(glyph: "history", tone: .muted, word: StruqWords(nl: "Verouderd", en: "Stale"), sr: StruqWords(nl: "De gegevens zijn verouderd", en: "The data is stale")),
        "loading": StruqMeaning(glyph: "loader", tone: .muted, word: StruqWords(nl: "Laden", en: "Loading"), sr: StruqWords(nl: "De gegevens worden geladen", en: "The data is loading")),
        "polled": StruqMeaning(glyph: "clock", tone: .neutral, word: StruqWords(nl: "Bijgewerkt", en: "Updated"), sr: StruqWords(nl: "Gegevens worden periodiek opgehaald", en: "Data is fetched periodically")),
        "late": StruqMeaning(glyph: "warning", tone: .warn, word: StruqWords(nl: "Te laat", en: "Late"), sr: StruqWords(nl: "Later dan afgesproken", en: "Later than agreed")),
        "failed": StruqMeaning(glyph: "error", tone: .danger, word: StruqWords(nl: "Mislukt", en: "Failed"), sr: StruqWords(nl: "Dit is mislukt", en: "This failed")),
        // Threshold words are about a number, never about timing (StruqKpiTile status).
        "over-warn": StruqMeaning(glyph: "warning", tone: .warn, word: StruqWords(nl: "Boven grens", en: "Over the line"), sr: StruqWords(nl: "Boven de waarschuwingsgrens", en: "Past the warning line")),
        "over-limit": StruqMeaning(glyph: "error", tone: .danger, word: StruqWords(nl: "Boven limiet", en: "Over the limit"), sr: StruqWords(nl: "Boven de kritieke grens", en: "Past the critical line")),
        "info": StruqMeaning(glyph: "info", tone: .info, word: StruqWords(nl: "Info", en: "Info"), sr: StruqWords(nl: "Ter informatie", en: "For your information")),
        "unknown": StruqMeaning(glyph: "unknown", tone: .muted, word: StruqWords(nl: "Geen meting", en: "No reading"), sr: StruqWords(nl: "Er is nog geen meting", en: "No reading yet")),
        "empty": StruqMeaning(glyph: "inbox", tone: .muted, word: StruqWords(nl: "Leeg", en: "Empty"), sr: StruqWords(nl: "Hier staat nog niets", en: "Nothing here yet")),
        "unreachable": StruqMeaning(glyph: "offline", tone: .warn, word: StruqWords(nl: "Geen verbinding", en: "Offline"), sr: StruqWords(nl: "De server is niet bereikbaar", en: "The server is unreachable")),
        "unauthorised": StruqMeaning(glyph: "lock", tone: .warn, word: StruqWords(nl: "Geen toegang", en: "No access"), sr: StruqWords(nl: "Je hebt hier geen toegang", en: "You do not have access")),
        "rejected": StruqMeaning(glyph: "blocked", tone: .danger, word: StruqWords(nl: "Geweigerd", en: "Rejected"), sr: StruqWords(nl: "De server weigerde dit", en: "The server rejected this")),
    ])
}

// MARK: - Words the kit prints itself (D-143, D-174)

struct StruqCopy {
    let close, undo, retry, holdHint, confirmVerb, cancel, back, cannotUndo, affected, grabber, discardCause, discard, keepEditing, noReading: String
    let andMore: (Int) -> String

    static func of(_ locale: StruqLocale) -> StruqCopy {
        locale == .nl ? nl : en
    }

    static let nl = StruqCopy(close: "Sluiten", undo: "Ongedaan maken", retry: "Opnieuw proberen", holdHint: "Houd ingedrukt", confirmVerb: "Bevestigen", cancel: "Annuleren", back: "Terug", cannotUndo: "Dit kan niet ongedaan worden gemaakt.", affected: "Dit gaat mee", grabber: "Sleep om te sluiten", discardCause: "Wijzigingen gaan verloren", discard: "Weggooien", keepEditing: "Verder bewerken", noReading: "Geen meting", andMore: { "en \($0) meer" })
    static let en = StruqCopy(close: "Close", undo: "Undo", retry: "Try again", holdHint: "Press and hold", confirmVerb: "Confirm", cancel: "Cancel", back: "Back", cannotUndo: "This cannot be undone.", affected: "Goes with it", grabber: "Drag to close", discardCause: "Changes will be lost", discard: "Discard", keepEditing: "Keep editing", noReading: "No reading", andMore: { "and \($0) more" })

    /// The dismiss twin of a confirm button (D-141, D-261): "Annuleren", except when the verb itself is annuleren: then "Terug".
    func dismiss(for confirm: String) -> String {
        let last = confirm.trimmingCharacters(in: .whitespaces).lowercased().split(separator: " ").last.map(String.init) ?? ""
        return last == "annuleren" || last == "cancel" ? back : cancel
    }
}
