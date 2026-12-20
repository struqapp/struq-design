// struq-ui native kit (SwiftUI): StruqGlyph.swift
// Implements D-110 and D-211 (the one icon family is @struq/icons; this is the one place it is drawn), D-187 (two tones: a base layer and
// an accent layer, both in the control's ink at rest, the accent layer in iconAccentLive when the control is current, selected or
// pressed) and D-204 (the six inline status shapes the package lacks are drawn here on a 16 grid, in a Canvas).
// The drawings are the asset catalog that `scripts/native-icons.mjs` writes (StruqIcons.xcassets, imagesets named struq-<glyph>, each
// "Preserve Vector Data" and a template image, so foregroundStyle tints them). Run it with --split to also get struq-<glyph>-base and
// struq-<glyph>-accent, which the live accent needs. Sizes are the IconSize tokens.

import SwiftUI

enum StruqIconSize {
    case xs, sm, md, lg, xl, xl2

    var points: CGFloat {
        switch self {
        case .xs: StruqTokens.IconSize.xs
        case .sm: StruqTokens.IconSize.sm
        case .md: StruqTokens.IconSize.md
        case .lg: StruqTokens.IconSize.lg
        case .xl: StruqTokens.IconSize.xl
        case .xl2: StruqTokens.IconSize.xl2
        }
    }
}

private let struqShapeNames: Set<String> = ["needs-you", "waiting", "working", "paused", "live", "unknown"]

struct StruqGlyph: View {
    let name: String
    var size: StruqIconSize = .md
    /// An exact size in points, only for the takeover glyph at 40 (D-267). Every other icon uses a size token.
    var points: CGFloat?
    var color: StruqColor = StruqTokens.Colors.inkMuted
    /// The control is current, selected or pressed: the accent layer draws in the live accent (D-111, D-187). Needs the split export.
    var live = false
    @Environment(\.colorScheme) private var scheme
    @Environment(\.struqSurface) private var surface

    var body: some View {
        let side = points ?? size.points
        Group {
            if struqShapeNames.contains(name) {
                StruqStatusShape(name: name, ink: color.resolved(for: scheme), knockout: surface.colour.resolved(for: scheme))
            } else if live {
                ZStack {
                    Image("struq-\(name)-base").renderingMode(.template).resizable().foregroundStyle(color.resolved(for: scheme))
                    Image("struq-\(name)-accent").renderingMode(.template).resizable().foregroundStyle(StruqTokens.Colors.iconAccentLive.resolved(for: scheme))
                }
            } else {
                Image("struq-\(name)").renderingMode(.template).resizable().foregroundStyle(color.resolved(for: scheme))
            }
        }
        .frame(width: side, height: side)
        .accessibilityHidden(true)
    }
}

// MARK: - The six status shapes (16 grid; paint rules as data-g in StatusShape.tsx)

private enum Paint { case ring, broken, fill, line, on }

private struct StruqStatusShape: View {
    let name: String
    let ink: Color
    let knockout: Color

    var body: some View {
        Canvas { ctx, size in
            let s = size.width / 16
            let scale = CGAffineTransform(scaleX: s, y: s)
            func draw(_ path: Path, _ paint: Paint) {
                let p = path.applying(scale)
                let round = { (w: CGFloat, dash: [CGFloat]) in StrokeStyle(lineWidth: w * s, lineCap: .round, lineJoin: .round, dash: dash.map { $0 * s }) }
                switch paint {
                case .fill: ctx.fill(p, with: .color(ink))
                case .ring, .line: ctx.stroke(p, with: .color(ink), style: round(1.5, []))
                case .broken: ctx.stroke(p, with: .color(ink), style: round(1.5, [3, 2.4]))
                case .on: ctx.stroke(p, with: .color(knockout), style: round(1.6, []))
                }
            }
            let ring = Path(ellipseIn: CGRect(x: 1.5, y: 1.5, width: 13, height: 13))
            switch name {
            case "needs-you":
                var d = Path()
                d.move(to: CGPoint(x: 8, y: 0.9)); d.addLine(to: CGPoint(x: 15.1, y: 8)); d.addLine(to: CGPoint(x: 8, y: 15.1)); d.addLine(to: CGPoint(x: 0.9, y: 8)); d.closeSubpath()
                draw(d, .fill)
                var on = Path()
                on.move(to: CGPoint(x: 8, y: 4.8)); on.addLine(to: CGPoint(x: 8, y: 8.5))
                on.move(to: CGPoint(x: 8, y: 11.1)); on.addLine(to: CGPoint(x: 8, y: 11.2))
                draw(on, .on)
            case "waiting":
                draw(ring, .ring)
                var half = Path()
                half.move(to: CGPoint(x: 8, y: 13.1))
                for deg in stride(from: 90.0, through: 270.0, by: 6.0) {
                    let a = deg * .pi / 180
                    half.addLine(to: CGPoint(x: 8 + 5.1 * cos(a), y: 8 + 5.1 * sin(a)))
                }
                half.closeSubpath()
                draw(half, .fill)
            case "working":
                draw(ring, .ring)
                draw(Path(ellipseIn: CGRect(x: 5.4, y: 5.4, width: 5.2, height: 5.2)), .fill)
            case "paused":
                draw(ring, .ring)
                var bars = Path()
                bars.move(to: CGPoint(x: 6.3, y: 5.7)); bars.addLine(to: CGPoint(x: 6.3, y: 10.3))
                bars.move(to: CGPoint(x: 9.7, y: 5.7)); bars.addLine(to: CGPoint(x: 9.7, y: 10.3))
                draw(bars, .line)
            case "live":
                draw(Path(ellipseIn: CGRect(x: 6.3, y: 6.3, width: 3.4, height: 3.4)), .fill)
                var waves = Path()
                waves.addArcPolyline(from: CGPoint(x: 5, y: 5.4), to: CGPoint(x: 5, y: 10.6), radius: 4.1, clockwise: false)
                waves.addArcPolyline(from: CGPoint(x: 11, y: 5.4), to: CGPoint(x: 11, y: 10.6), radius: 4.1, clockwise: true)
                waves.addArcPolyline(from: CGPoint(x: 2.9, y: 3.4), to: CGPoint(x: 2.9, y: 12.6), radius: 7, clockwise: false)
                waves.addArcPolyline(from: CGPoint(x: 13.1, y: 3.4), to: CGPoint(x: 13.1, y: 12.6), radius: 7, clockwise: true)
                draw(waves, .line)
            default: // unknown: a broken ring with a cross, never a zero (D-015)
                draw(ring, .broken)
                var cross = Path()
                cross.move(to: CGPoint(x: 6.2, y: 6.2)); cross.addLine(to: CGPoint(x: 9.8, y: 9.8))
                cross.move(to: CGPoint(x: 9.8, y: 6.2)); cross.addLine(to: CGPoint(x: 6.2, y: 9.8))
                draw(cross, .line)
            }
        }
    }
}

extension Path {
    /// The small circular arc between two points, as a polyline, for an SVG `a r r 0 0 sweep dx dy`. `clockwise` is the SVG sweep flag as seen on screen.
    mutating func addArcPolyline(from p0: CGPoint, to p1: CGPoint, radius r: CGFloat, clockwise: Bool, steps: Int = 24) {
        let dx = p1.x - p0.x, dy = p1.y - p0.y
        let length = (dx * dx + dy * dy).squareRoot()
        let d = max(0, r * r - (length / 2) * (length / 2)).squareRoot()
        let ux = dx / length, uy = dy / length
        // The right hand side of the direction of travel on screen (y down) is (-uy, ux); a clockwise arc has its centre there.
        let nx = -uy, ny = ux
        let k: CGFloat = clockwise ? 1 : -1
        let c = CGPoint(x: (p0.x + p1.x) / 2 + k * nx * d, y: (p0.y + p1.y) / 2 + k * ny * d)
        let a0 = atan2(p0.y - c.y, p0.x - c.x)
        var a1 = atan2(p1.y - c.y, p1.x - c.x)
        if clockwise { while a1 < a0 { a1 += 2 * .pi } } else { while a1 > a0 { a1 -= 2 * .pi } }
        move(to: p0)
        for i in 1...steps {
            let a = a0 + (a1 - a0) * CGFloat(i) / CGFloat(steps)
            addLine(to: CGPoint(x: c.x + r * cos(a), y: c.y + r * sin(a)))
        }
    }
}
