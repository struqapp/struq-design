// struq-ui native kit (SwiftUI): StruqPanel.swift
// Implements D-229 (box only what has bounds: a module is surface-1 on the canvas with card radius 12, the inset as padding, no
// hairline and no shadow; a section has no box, its heading row sits straight on the canvas), D-259 (the header carries the section's
// entity glyph, bare, in the title's own ink), D-260 (a panel that summarises another screen links to it from its header, "Open
// Taken", with a chevron; navigation, not an action), D-140 (the title is at most 8 words) and D-011 (at glance depth: header, body).
// The panel marks its surface in the environment, so every ground and knock-out inside resolves against it (D-023).

import SwiftUI

struct StruqPanelLink {
    let label: String
    let action: () -> Void
}

struct StruqPanel<Content: View>: View {
    enum Frame { case module, section }

    let title: String
    /// The section's entity glyph (D-259).
    let glyph: String
    var count: Int?
    /// One quiet phrase beside the title that every figure inside shares, such as the comparison basis.
    var meta: String?
    var link: StruqPanelLink?
    var frame: Frame = .module
    @ViewBuilder var content: () -> Content
    @Environment(\.struqTheme) private var theme
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        let _ = assert(title.split(separator: " ").count <= 8, "Panel \"\(title)\": the title is over 8 words (D-140).")
        let surface: StruqSurface = frame == .module ? .s1 : .s0
        VStack(alignment: .leading, spacing: StruqTokens.Gap.control) {
            HStack(spacing: StruqTokens.Gap.control) {
                HStack(spacing: StruqTokens.Gap.control) {
                    StruqGlyph(name: glyph, size: .lg, color: StruqTokens.Colors.ink)
                    Text(title).struqText(.heading).lineLimit(1).accessibilityAddTraits(.isHeader)
                    if let count { Text("\(count)").struqText(.meta) }
                    if let meta { Text(meta).struqText(.meta, color: StruqTokens.Colors.inkFaint).lineLimit(1) }
                }
                Spacer(minLength: StruqTokens.Gap.control)
                if let link {
                    Button(action: link.action) {
                        HStack(spacing: StruqTokens.Gap.tight) {
                            Text(link.label).struqText(.meta, color: StruqTokens.Colors.inkMuted)
                            StruqGlyph(name: "chevron-right", size: .sm, color: StruqTokens.Colors.inkMuted)
                        }
                        .padding(StruqTokens.Space.s2)
                        .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel(link.label)
                    .accessibilityAddTraits(.isLink)
                }
            }
            content()
        }
        .padding(frame == .module ? theme.density.inset : 0)
        .background(frame == .module ? surface.colour.resolved(for: scheme) : .clear, in: RoundedRectangle(cornerRadius: StruqTokens.Radius.md))
        .environment(\.struqSurface, surface)
    }
}
