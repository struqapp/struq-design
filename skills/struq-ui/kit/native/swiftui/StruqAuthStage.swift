// struq-ui native kit (SwiftUI): StruqAuthStage.swift
// Implements D-271 (the auth stage is the product itself: the app's own KPI tiles and smooth sparks from fixture data in faint ink, one
// accent curve, the app name in the display role and one line of promise; never a stock photo, a gradient, glass or blur; the stage
// answers the form without looping: the accent curve extends a step when the address is valid and settles when the form is sent),
// D-273 (it composes in once, the accent curve draws over 1200ms, then it stays still: no ambient loop, no parallax, no shake) and D-274
// (three variants: `product` is the default and the only one whose tiles travel in the reveal, `showcase` is a slideshow of at most
// three slides that advances every 7 seconds with a hairline progress line and a "1 van 3" count, crossfades in 440ms, pauses while a
// field has focus and while the app is not active, and never advances on its own under reduced motion; `field` is, on native, a still
// drawing of a few contour lines in faint ink with one accent line, never a shader). Reduced motion (D-081): the curve does not draw,
// it fades in at its resting reach in 120ms.

import SwiftUI

enum StruqAuthStageVariant { case product, showcase, field }

/// "split": the stage on the start side, the form on the end side. "full": the form centred on the floor with the stage behind it.
enum StruqAuthMode { case split, full }

/// What the form has told the stage so far: nothing, a valid address, or sent.
enum StruqAuthStageState { case idle, valid, sent }

/// One of the app's own tiles, from fixture data. At most two words in `label` (D-221); `spark` needs three values or more.
struct StruqAuthStageTile: Identifiable {
    /// Names the tile in the reveal: the app's KPI tile with `.struqRevealTarget(id)` is where this one travels to.
    let id: String
    let label: String
    let glyph: String
    let value: String
    var spark: [Double]?
    var caption: String?
}

/// One slide of the showcase: a product still (`image`, an asset name) or a composition of tiles, a title of at most eight words and one line.
struct StruqAuthSlide: Identifiable {
    let id: String
    let title: String
    let line: String
    var image: String?
    var tiles: [StruqAuthStageTile] = []
}

/// Everything the five screens share about the app: its name, its promise and what the stage shows.
struct StruqAuthBrand {
    var appName: String
    /// One line, at the bottom of the stage.
    var promise: String
    var variant: StruqAuthStageVariant = .product
    var mode: StruqAuthMode = .split
    var tiles: [StruqAuthStageTile] = []
    var slides: [StruqAuthSlide] = []
}

struct StruqAuthStage: View {
    let brand: StruqAuthBrand
    var state: StruqAuthStageState = .idle
    /// The strip on top of a phone form (about 120pt) instead of the full stage.
    var compact = false
    /// A field has focus: the showcase waits.
    var paused = false

    var body: some View {
        Group {
            switch brand.variant {
            case .product: StruqAuthProductStage(brand: brand, state: state, compact: compact)
            case .showcase: StruqAuthShowcaseStage(brand: brand, state: state, compact: compact, paused: paused)
            case .field: StruqAuthFieldStage(brand: brand, state: state, compact: compact)
            }
        }
        // The product and field stages are decoration. The showcase carries words, so a screen reader keeps them.
        .accessibilityHidden(brand.variant != .showcase)
    }
}

// MARK: - The accent curve (one, draws once)

private let struqAccentAnchors: [CGPoint] = [
    CGPoint(x: 0.00, y: 0.82), CGPoint(x: 0.12, y: 0.72), CGPoint(x: 0.24, y: 0.76), CGPoint(x: 0.36, y: 0.54), CGPoint(x: 0.48, y: 0.58),
    CGPoint(x: 0.60, y: 0.36), CGPoint(x: 0.72, y: 0.40), CGPoint(x: 0.84, y: 0.22), CGPoint(x: 1.00, y: 0.10),
]

private func struqAccentPath(in rect: CGRect) -> Path {
    StruqCurve.path(struqAccentAnchors.map { CGPoint(x: rect.minX + $0.x * rect.width, y: rect.minY + $0.y * rect.height) })
}

private struct StruqAccentLine: Shape {
    var reach: Double
    var animatableData: Double {
        get { reach }
        set { reach = newValue }
    }

    func path(in rect: CGRect) -> Path {
        struqAccentPath(in: rect).trimmedPath(from: 0, to: CGFloat(min(1, max(0.0001, reach))))
    }
}

private struct StruqAccentTip: Shape {
    var reach: Double
    var animatableData: Double {
        get { reach }
        set { reach = newValue }
    }

    func path(in rect: CGRect) -> Path {
        let end = struqAccentPath(in: rect).trimmedPath(from: 0, to: CGFloat(min(1, max(0.0001, reach)))).currentPoint ?? .zero
        return Path(ellipseIn: CGRect(x: end.x - 3, y: end.y - 3, width: 6, height: 6))
    }
}

/// The accent curve: draws to 0.62 of its length over 1200ms, extends to 0.82 when the address is valid, reaches its end when sent.
struct StruqAuthAccentCurve: View {
    let state: StruqAuthStageState
    @State private var reach = 0.0
    @State private var shown = false
    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    private func target(_ s: StruqAuthStageState) -> Double {
        switch s {
        case .idle: 0.62
        case .valid: 0.82
        case .sent: 1
        }
    }

    var body: some View {
        let accent = StruqTokens.Colors.accent.resolved(for: scheme)
        ZStack {
            StruqAccentLine(reach: reach).stroke(accent, style: StrokeStyle(lineWidth: 2, lineCap: .round, lineJoin: .round))
            StruqAccentTip(reach: reach).fill(accent)
        }
        .opacity(shown ? 1 : 0)
        .onAppear {
            if reduceMotion {
                reach = target(state)
                withAnimation(StruqTokens.Motion.reducedFade) { shown = true }
            } else {
                shown = true
                withAnimation(StruqTokens.Motion.standard(1.2)) { reach = target(state) }
            }
        }
        .onChange(of: state) { _, next in
            if reduceMotion {
                reach = target(next)
            } else {
                withAnimation(StruqTokens.Motion.travel) { reach = target(next) }
            }
        }
        .accessibilityHidden(true)
    }
}

// MARK: - Product stage

private struct StruqAuthTileView: View {
    let tile: StruqAuthStageTile

    var body: some View {
        StruqKpiTile(label: tile.label, glyph: tile.glyph, value: tile.value, spark: tile.spark, caption: tile.caption)
            .opacity(StruqAuthMetrics.faint)
            .struqRevealSource(tile.id)
    }
}

private struct StruqAuthMiniTile: View {
    let tile: StruqAuthStageTile

    var body: some View {
        VStack(alignment: .leading, spacing: StruqTokens.Gap.tight) {
            HStack(spacing: StruqTokens.Gap.tight) {
                StruqGlyph(name: tile.glyph, size: .sm, color: StruqTokens.Colors.inkFaint)
                Text(tile.label).struqText(.meta, color: StruqTokens.Colors.inkFaint).lineLimit(1)
            }
            Text(tile.value).struqText(.figure, color: StruqTokens.Colors.inkMuted).lineLimit(1)
            if let spark = tile.spark, spark.count >= 3 {
                StruqSpark(values: spark, height: StruqTokens.Space.s6)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .opacity(StruqAuthMetrics.faint)
        .struqRevealSource(tile.id)
    }
}

private struct StruqAuthProductStage: View {
    let brand: StruqAuthBrand
    let state: StruqAuthStageState
    let compact: Bool

    var body: some View {
        if compact {
            VStack(alignment: .leading, spacing: StruqTokens.Gap.row) {
                Text(brand.appName).struqText(.heading).lineLimit(1).struqRevealFade()
                HStack(alignment: .top, spacing: StruqTokens.Gap.panel) {
                    ForEach(Array(brand.tiles.prefix(2))) { tile in StruqAuthMiniTile(tile: tile) }
                }
            }
            .padding(.horizontal, StruqTokens.Space.s4)
            .padding(.vertical, StruqTokens.Space.s4)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(alignment: .bottomTrailing) {
                StruqAuthAccentCurve(state: state)
                    .frame(width: 150, height: 48)
                    .padding(.trailing, StruqTokens.Space.s4)
                    .padding(.bottom, StruqTokens.Space.s2)
                    .struqRevealFade()
            }
        } else {
            VStack(alignment: .leading, spacing: StruqTokens.Gap.region) {
                Text(brand.appName).struqText(.display).lineLimit(1).struqRevealFade()
                LazyVGrid(
                    columns: [
                        GridItem(.flexible(), spacing: StruqTokens.Gap.panel, alignment: .top),
                        GridItem(.flexible(), spacing: StruqTokens.Gap.panel, alignment: .top),
                    ],
                    spacing: StruqTokens.Gap.panel
                ) {
                    ForEach(Array(brand.tiles.prefix(4))) { tile in StruqAuthTileView(tile: tile) }
                }
                StruqAuthAccentCurve(state: state)
                    .frame(maxWidth: .infinity)
                    .frame(height: 160)
                    .struqRevealFade()
                Spacer(minLength: 0)
                Text(brand.promise).struqText(.title, color: StruqTokens.Colors.inkMuted).struqRevealFade()
            }
            .padding(StruqTokens.Space.s10)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        }
    }
}

// MARK: - Showcase stage (D-274)

@MainActor
private struct StruqAuthShowcaseStage: View {
    let brand: StruqAuthBrand
    let state: StruqAuthStageState
    let compact: Bool
    let paused: Bool
    @State private var index = 0
    @State private var progress = 0.0
    @Environment(\.scenePhase) private var scenePhase
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.struqTheme) private var theme
    @Environment(\.colorScheme) private var scheme

    private struct LoopKey: Hashable {
        let running: Bool
        let index: Int
    }

    private var slides: [StruqAuthSlide] { Array(brand.slides.prefix(3)) }
    private var current: Int { slides.isEmpty ? 0 : min(index, slides.count - 1) }
    private var running: Bool { !paused && scenePhase == .active && !reduceMotion && slides.count > 1 }

    var body: some View {
        let copy = StruqAuthStrings.of(theme.locale)
        let _ = slides.forEach { assert($0.title.split(separator: " ").count <= 8, "Slide \"\($0.title)\": the title is over 8 words (D-274).") }
        VStack(alignment: .leading, spacing: compact ? StruqTokens.Gap.row : StruqTokens.Gap.region) {
            if !compact {
                Text(brand.appName).struqText(.heading).lineLimit(1).struqRevealFade()
            }
            if !slides.isEmpty {
                ZStack(alignment: .topLeading) {
                    slideView(slides[current])
                        .id(slides[current].id)
                        .transition(.opacity)
                }
                .frame(maxWidth: .infinity, maxHeight: compact ? nil : .infinity, alignment: .topLeading)
            }
            if slides.count > 1 {
                HStack(spacing: StruqTokens.Gap.row) {
                    progressLine
                    Text(copy.slideCount(current + 1, slides.count)).struqText(.meta, color: StruqTokens.Colors.inkFaint).monospacedDigit()
                    StruqIconButton(glyph: "chevron-right", label: copy.nextSlide) { advance() }
                }
            }
        }
        .padding(compact ? StruqTokens.Space.s4 : StruqTokens.Space.s10)
        .frame(maxWidth: .infinity, maxHeight: compact ? nil : .infinity, alignment: .topLeading)
        .task(id: LoopKey(running: running, index: current)) { await tick() }
        .struqRevealFade()
    }

    private var progressLine: some View {
        GeometryReader { g in
            ZStack(alignment: .leading) {
                Rectangle().fill(StruqTokens.Colors.line.resolved(for: scheme)).frame(height: StruqTokens.Line.hairline)
                Rectangle().fill(StruqTokens.Colors.ink.resolved(for: scheme)).frame(width: g.size.width * progress, height: StruqTokens.Line.hairline)
            }
            .frame(maxHeight: .infinity, alignment: .center)
        }
        .frame(height: StruqTokens.Space.s4)
        .accessibilityHidden(true)
    }

    @ViewBuilder
    private func slideView(_ slide: StruqAuthSlide) -> some View {
        VStack(alignment: .leading, spacing: StruqTokens.Gap.panel) {
            if !compact {
                if let image = slide.image {
                    Image(image)
                        .resizable()
                        .scaledToFit()
                        .clipShape(RoundedRectangle(cornerRadius: StruqTokens.Radius.md))
                        .accessibilityHidden(true)
                } else if !slide.tiles.isEmpty {
                    LazyVGrid(
                        columns: [GridItem(.flexible(), spacing: StruqTokens.Gap.panel, alignment: .top), GridItem(.flexible(), spacing: StruqTokens.Gap.panel, alignment: .top)],
                        spacing: StruqTokens.Gap.panel
                    ) {
                        ForEach(Array(slide.tiles.prefix(4))) { tile in
                            StruqKpiTile(label: tile.label, glyph: tile.glyph, value: tile.value, spark: tile.spark, caption: tile.caption).opacity(StruqAuthMetrics.faint)
                        }
                    }
                    .accessibilityHidden(true)
                }
            }
            Text(slide.title).struqText(compact ? .title : .display)
            Text(slide.line).struqText(.body, color: StruqTokens.Colors.inkMuted)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private func setProgress(_ value: Double) {
        let t = Transaction(animation: nil)
        withTransaction(t) { progress = value }
    }

    /// One slide of waiting. The key of the task holds the index and `running`, so any change restarts it with the line at zero.
    private func tick() async {
        setProgress(0)
        guard running else { return }
        withAnimation(.linear(duration: StruqAuthMetrics.slideSeconds)) { progress = 1 }
        try? await Task.sleep(for: .seconds(StruqAuthMetrics.slideSeconds))
        if Task.isCancelled { return }
        advance()
    }

    private func advance() {
        guard slides.count > 1 else { return }
        withAnimation(reduceMotion ? StruqTokens.Motion.reducedFade : StruqTokens.Motion.standard(0.44)) {
            index = (current + 1) % slides.count
        }
    }
}

// MARK: - Field stage (a still drawing on native)

/// A closed, wobbling ring: contour `k` of `count` around a centre. Fixed numbers, no noise, no motion.
private func struqContour(_ k: Int, in size: CGSize) -> Path {
    let centre = CGPoint(x: size.width * 0.62, y: size.height * 0.46)
    let base = Double(min(size.width, size.height)) * (0.10 + 0.085 * Double(k))
    var path = Path()
    let steps = 120
    for i in 0...steps {
        let theta = Double(i) / Double(steps) * 2 * Double.pi
        let wobble = 1 + 0.09 * sin(2 * theta + Double(k) * 0.7) + 0.05 * sin(3 * theta - Double(k) * 0.4) + 0.03 * sin(5 * theta + Double(k))
        let r = base * wobble
        let p = CGPoint(x: centre.x + CGFloat(cos(theta) * r) * 1.35, y: centre.y + CGFloat(sin(theta) * r))
        if i == 0 { path.move(to: p) } else { path.addLine(to: p) }
    }
    path.closeSubpath()
    return path
}

/// The contour lines: six in faint ink and one in the accent. It firms (full opacity) when the address is valid; it never moves.
struct StruqAuthContours: View {
    let state: StruqAuthStageState
    var accentIndex = 4
    private let count = 7
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        ZStack {
            Canvas { ctx, size in
                let ink = StruqTokens.Colors.inkFaint.resolved(for: scheme).opacity(0.4)
                for k in 0..<count where k != accentIndex {
                    ctx.stroke(struqContour(k, in: size), with: .color(ink), lineWidth: StruqTokens.Line.hairline)
                }
            }
            Canvas { ctx, size in
                ctx.stroke(struqContour(accentIndex, in: size), with: .color(StruqTokens.Colors.accent.resolved(for: scheme)), lineWidth: 1.5)
            }
            .opacity(state == .idle ? 0.6 : 1)
            .animation(StruqTokens.Motion.surface, value: state)
        }
        .accessibilityHidden(true)
    }
}

private struct StruqAuthFieldStage: View {
    let brand: StruqAuthBrand
    let state: StruqAuthStageState
    let compact: Bool

    var body: some View {
        if compact {
            VStack(alignment: .leading, spacing: StruqTokens.Gap.tight) {
                Text(brand.appName).struqText(.heading).lineLimit(1).struqRevealFade()
                Text(brand.promise).struqText(.meta, color: StruqTokens.Colors.inkMuted).lineLimit(2).struqRevealFade()
            }
            .padding(StruqTokens.Space.s4)
            .frame(maxWidth: .infinity, minHeight: 96, alignment: .leading)
            .background { StruqAuthContours(state: state).struqRevealFade() }
            .clipped()
        } else {
            VStack(alignment: .leading) {
                Text(brand.appName).struqText(.display).lineLimit(1).struqRevealFade()
                Spacer(minLength: 0)
                Text(brand.promise).struqText(.title, color: StruqTokens.Colors.inkMuted).struqRevealFade()
            }
            .padding(StruqTokens.Space.s10)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            .background { StruqAuthContours(state: state).struqRevealFade() }
            .clipped()
        }
    }
}
