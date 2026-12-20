// struq-ui native kit (SwiftUI): StruqStatusMark.swift
// Implements D-029 (a glyph in a solid tone plus the word, never colour alone), D-013 (screens read meanings from the registry),
// D-014 (healthy is quiet: only the screen reader word is drawn), D-092 (the glyph sits in a reserved slot, so a late swap never shifts
// a neighbour) and D-265 (inside a list row the word reads as meta at 400 in its tone; the glyph carries the meaning).

import SwiftUI

struct StruqStatusMark: View {
    enum Variant { case label, row }

    let meaning: String
    var showWord = true
    var size: StruqIconSize = .md
    var variant: Variant = .label
    @Environment(\.struqTheme) private var theme
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        let m = theme.registry.meaning(meaning)
        if m.quiet {
            Color.clear
                .frame(width: size.points, height: size.points)
                .accessibilityElement()
                .accessibilityLabel(m.sr.text(for: theme.locale))
        } else {
            HStack(spacing: StruqTokens.Gap.tight) {
                StruqGlyph(name: m.glyph, size: size, color: m.tone.ink)
                if showWord {
                    Text(m.word.text(for: theme.locale))
                        .struqText(variant == .row ? .meta : .label, color: m.tone.ink)
                        .lineLimit(1)
                }
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(showWord ? m.word.text(for: theme.locale) : m.sr.text(for: theme.locale))
        }
    }
}
