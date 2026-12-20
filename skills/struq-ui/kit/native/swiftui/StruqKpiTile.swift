// struq-ui native kit (SwiftUI): StruqKpiTile.swift
// Implements D-151, D-152, D-260 and D-264 (a tile is the label with the metric's entity glyph, one tabular figure with its delta
// beside it, ONE visual slot that is a meter or a smooth spark, and one caption line), D-178 (a metric past its warn line shows its
// status glyph, never colour alone), D-015 (an unknown value is "Geen meting" with a broken ring, never a zero), D-152 (a delta is an
// arrow plus text against a named basis), D-221 (the label is at most two words). The figure arrives formatted, so the app's number
// format and locale stay in one place.

import SwiftUI

struct StruqKpiDelta {
    enum Direction { case up, down, flat }
    /// The text with its sign: "+3,0%", "+ € 14.200".
    let text: String
    let direction: Direction
    /// Whether this direction is good for this metric. nil: neutral (no tone).
    let good: Bool?
    /// The named basis: "vs vorig uur".
    var basis: String?
}

struct StruqKpiTile: View {
    enum Status { case warn, danger }
    struct MeterSpec {
        let value: Double
        let limit: Double
        var warnAt: Double?
        var good: StruqMeterGood = .ceiling
    }

    /// At most 2 words.
    let label: String
    /// The metric's entity glyph: the same one the nav and the palette use for it (D-259).
    let glyph: String
    /// The figure, already formatted. nil is an unknown value.
    let value: String?
    var delta: StruqKpiDelta?
    /// One visual: a meter against a limit or a spark of recent values. Never both.
    var meter: MeterSpec?
    var spark: [Double]?
    var sparkLabel: String?
    var caption: String?
    var status: Status?
    /// Evidence behind the number: makes the tile a doorway.
    var onTap: (() -> Void)?
    @Environment(\.struqTheme) private var theme

    var body: some View {
        let _ = assert(!(meter != nil && spark != nil), "KpiTile \"\(label)\": one visual per tile, a meter or a spark (D-260).")
        let _ = assert(label.split(separator: " ").count <= 2, "KpiTile label \"\(label)\" exceeds 2 words (D-140).")
        let content = VStack(alignment: .leading, spacing: StruqTokens.Space.s2) {
            labelRow
            figureRow
            visual.frame(height: StruqTokens.Space.s8)
            Text(caption ?? " ").struqText(.meta).lineLimit(1)
        }
        .padding(.vertical, StruqTokens.Space.s3)
        .padding(.horizontal, StruqTokens.Space.s4)
        .frame(maxWidth: .infinity, alignment: .leading)
        if let onTap {
            Button(action: onTap) { content.contentShape(Rectangle()) }
                .buttonStyle(.plain)
                .accessibilityLabel(label)
        } else {
            content
        }
    }

    private var labelRow: some View {
        HStack(spacing: StruqTokens.Gap.tight) {
            StruqGlyph(name: glyph, size: .sm, color: StruqTokens.Colors.inkMuted)
            Text(label).struqText(.meta).lineLimit(1)
            if let status {
                StruqStatusMark(meaning: status == .warn ? "over-warn" : "over-limit", showWord: false, size: .sm)
            }
            if onTap != nil {
                Spacer(minLength: 0)
                StruqGlyph(name: "chevron-right", size: .sm, color: StruqTokens.Colors.inkFaint)
            }
        }
    }

    private var figureRow: some View {
        let unknown = value == nil
        let copy = StruqCopy.of(theme.locale)
        let figure = Text(unknown ? "\u{2009}" : (value ?? ""))
            .struqText(.figure)
            .lineLimit(1)
            .accessibilityLabel(unknown ? copy.noReading : "\(label) \(value ?? "")")
        return ViewThatFits(in: .horizontal) {
            HStack(alignment: .firstTextBaseline, spacing: StruqTokens.Space.s2) { figure; deltaView(unknown: unknown) }
            VStack(alignment: .leading, spacing: StruqTokens.Gap.tight) { figure; deltaView(unknown: unknown) }
        }
    }

    @ViewBuilder
    private func deltaView(unknown: Bool) -> some View {
        if unknown {
            StruqStatusMark(meaning: "unknown", size: .sm, variant: .row)
        } else if let delta {
            let ink: StruqColor = delta.good == nil ? StruqTokens.Colors.inkMuted : (delta.good == true ? StruqTokens.Colors.ok : StruqTokens.Colors.danger)
            let arrow = delta.direction == .up ? "arrow-up" : (delta.direction == .down ? "arrow-down" : "chevron-right")
            HStack(spacing: StruqTokens.Gap.tight) {
                StruqGlyph(name: arrow, size: .sm, color: ink)
                Text(delta.text).struqText(.meta, color: ink).lineLimit(1)
                if let basis = delta.basis { Text(basis).struqText(.meta, color: StruqTokens.Colors.inkFaint).lineLimit(1) }
            }
        }
    }

    @ViewBuilder
    private var visual: some View {
        if value == nil {
            Color.clear
        } else if let spark {
            StruqSpark(values: spark, label: sparkLabel)
        } else if let meter {
            StruqMeter(value: meter.value, limit: meter.limit, warnAt: meter.warnAt, good: meter.good, label: label)
        } else {
            Color.clear
        }
    }
}
