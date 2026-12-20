// struq-ui native kit (SwiftUI): StruqListRow.swift
// Implements D-265 (one emphasis per row: only the primary cell is strong; the meta text, the status word and the time read at body or
// meta weight, the glyph carries the meaning), D-092 (a row is at least one row tall, from the density tokens, and the text beside the
// status never pushes the time), D-063 (a row on touch is at least 44pt), D-023 (the pressed ground resolves against the surface under
// the row) and D-097 (never a silent cut: the primary ends in an ellipsis only after its line is spent). A row uses a minimum height,
// never a height, so Dynamic Type can grow it.

import SwiftUI

struct StruqListRow<Leading: View>: View {
    /// The one strong run of the row.
    let primary: String
    /// Quiet context beside the primary: the owner, the customer, the project.
    var meta: String?
    /// A registered meaning id: "done", "late", "needs-you". Drawn as the glyph plus its word at meta weight.
    var status: String?
    /// The trailing time, already formatted ("5 min", "gisteren").
    var time: String?
    var selected = false
    /// Draw the hairline under the row. The last row of a list turns it off.
    var separator = true
    var onTap: (() -> Void)?
    var onLongPress: (() -> Void)?
    @ViewBuilder var leading: () -> Leading
    @Environment(\.struqTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    @Environment(\.struqSurface) private var surface

    var body: some View {
        let minHeight = max(theme.density.row, onTap != nil ? StruqMetrics.minTarget : 0)
        let row = HStack(spacing: StruqTokens.Gap.row) {
            leading()
            HStack(alignment: .firstTextBaseline, spacing: StruqTokens.Gap.control) {
                Text(primary).struqText(.strong).lineLimit(1)
                if let meta { Text(meta).struqText(.meta).lineLimit(1).layoutPriority(-1) }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            if let status { StruqStatusMark(meaning: status, variant: .row) }
            if let time {
                Text(time).struqText(.meta).monospacedDigit().lineLimit(1)
                    .frame(minWidth: StruqTokens.Space.s10, alignment: .trailing)
            }
        }
        .padding(.vertical, StruqTokens.Space.s2)
        .frame(minHeight: minHeight)
        .overlay(alignment: .bottom) {
            if separator { Rectangle().fill(StruqTokens.Colors.line.resolved(for: scheme)).frame(height: StruqTokens.Line.hairline) }
        }
        .background(selected ? surface.grounds.selected.resolved(for: scheme) : .clear)
        .contentShape(Rectangle())
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(selected ? .isSelected : [])
        if let onTap {
            Button(action: onTap) { row }
                .buttonStyle(StruqRowStyle())
                .simultaneousGesture(LongPressGesture().onEnded { _ in onLongPress?() })
        } else {
            row
        }
    }
}

extension StruqListRow where Leading == EmptyView {
    init(primary: String, meta: String? = nil, status: String? = nil, time: String? = nil, selected: Bool = false, separator: Bool = true, onTap: (() -> Void)? = nil, onLongPress: (() -> Void)? = nil) {
        self.init(primary: primary, meta: meta, status: status, time: time, selected: selected, separator: separator, onTap: onTap, onLongPress: onLongPress, leading: { EmptyView() })
    }
}

private struct StruqRowStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        StruqRowFace(configuration: configuration)
    }
}

private struct StruqRowFace: View {
    let configuration: ButtonStyleConfiguration
    @Environment(\.colorScheme) private var scheme
    @Environment(\.struqSurface) private var surface
    var body: some View {
        configuration.label.background(configuration.isPressed ? surface.grounds.press.resolved(for: scheme) : .clear)
    }
}
