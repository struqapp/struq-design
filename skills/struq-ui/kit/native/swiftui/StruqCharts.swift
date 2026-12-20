// struq-ui native kit (SwiftUI): StruqCharts.swift
// Implements D-160 and D-266 (a spark draws a monotone cubic through its points, so it never shows a peak or a dip that is not in the
// data; the point shows only at the end) and the meter of D-264 (it declares which way is good: .ceiling warns at the warn line and
// turns danger at the limit, .floor is a floor that never turns danger, .neutral is neutral). Drawn in chart-1 with a wash of
// washAlpha fading to nothing, and the muted fill for the meter track.

import SwiftUI

enum StruqMeterGood { case ceiling, floor, neutral }

struct StruqMeter: View {
    let value: Double
    let limit: Double
    /// The warn line. A ceiling warns at 80 percent of the limit unless told; a floor warns only when given.
    var warnAt: Double?
    var good: StruqMeterGood = .ceiling
    let label: String
    @Environment(\.colorScheme) private var scheme

    private var line: Double? {
        switch good {
        case .ceiling: warnAt ?? limit * 0.8
        case .floor: warnAt
        case .neutral: nil
        }
    }

    private var fillColour: StruqColor {
        switch good {
        case .ceiling:
            if value >= limit { return StruqTokens.Colors.danger }
            if let l = line, value >= l { return StruqTokens.Colors.warn }
            return StruqTokens.Colors.inkMuted
        case .floor:
            if let l = line, value <= l { return StruqTokens.Colors.warn }
            return StruqTokens.Colors.inkMuted
        case .neutral:
            return StruqTokens.Colors.inkMuted
        }
    }

    var body: some View {
        let f = limit > 0 ? min(1, max(0, value / limit)) : 0
        GeometryReader { g in
            ZStack(alignment: .leading) {
                Capsule().fill(StruqTokens.Colors.mutedFill.resolved(for: scheme))
                Capsule().fill(fillColour.resolved(for: scheme)).frame(width: g.size.width * f)
                if let l = line, limit > 0 {
                    Rectangle()
                        .fill(StruqTokens.Colors.ink.resolved(for: scheme))
                        .frame(width: StruqTokens.Line.focus)
                        .offset(x: min(1, max(0, l / limit)) * g.size.width)
                }
            }
            .clipShape(Capsule())
        }
        .frame(height: StruqTokens.Space.s2)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(label)
        .accessibilityValue("\(Int(value)) / \(Int(limit))")
    }
}

struct StruqSpark: View {
    /// The recent values, oldest first. Fewer than three draw nothing.
    let values: [Double]
    /// Names the line for assistive tech. Without it the line is hidden from them; the figure beside it says the number.
    var label: String?
    var height: CGFloat = StruqTokens.Space.s8 - StruqTokens.Space.s1
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        let pts = values.filter { $0.isFinite }
        Canvas { ctx, size in
            guard pts.count >= 3, size.width > 0 else { return }
            let pad = StruqTokens.Space.s1
            let lo = pts.min() ?? 0, hi = pts.max() ?? 0
            func x(_ i: Int) -> CGFloat { pad + CGFloat(i) / CGFloat(max(1, pts.count - 1)) * max(1, size.width - 2 * pad) }
            func y(_ v: Double) -> CGFloat {
                hi == lo ? size.height / 2 : size.height - pad - CGFloat((v - lo) / (hi - lo)) * (size.height - 2 * pad)
            }
            let points = pts.enumerated().map { CGPoint(x: x($0.offset), y: y($0.element)) }
            let ink = StruqTokens.Colors.chart1.resolved(for: scheme)
            let curve = StruqCurve.path(points)
            var wash = curve
            wash.addLine(to: CGPoint(x: x(pts.count - 1), y: size.height))
            wash.addLine(to: CGPoint(x: x(0), y: size.height))
            wash.closeSubpath()
            ctx.fill(wash, with: .linearGradient(
                Gradient(colors: [ink.opacity(StruqTokens.Chart.washAlpha), ink.opacity(0)]),
                startPoint: .zero,
                endPoint: CGPoint(x: 0, y: size.height)
            ))
            ctx.stroke(curve, with: .color(ink), style: StrokeStyle(lineWidth: 1.5, lineCap: .round, lineJoin: .round))
            if let end = points.last {
                ctx.fill(Path(ellipseIn: CGRect(x: end.x - 2.5, y: end.y - 2.5, width: 5, height: 5)), with: .color(ink))
            }
        }
        .frame(height: height)
        .frame(maxWidth: .infinity)
        .modifier(SparkAccessibility(label: label))
    }
}

private struct SparkAccessibility: ViewModifier {
    let label: String?
    func body(content: Content) -> some View {
        if let label {
            content.accessibilityElement(children: .ignore).accessibilityLabel(label).accessibilityAddTraits(.isImage)
        } else {
            content.accessibilityHidden(true)
        }
    }
}
