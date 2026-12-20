// struq-ui native kit (SwiftUI): StruqTheme.swift
// Implements D-022 (the scheme follows the OS; `.preferredColorScheme` carries the saved pick), D-265 (type weights per theme: light on
// dark reads one weight heavier, so every weight above 400 drops about 40 in dark, and a variable Onest renders the exact value from
// `axisLight` and `axisDark`), D-186 (type follows Dynamic Type through @ScaledMetric), D-224 (density is app wide; native starts in
// touch) and D-081 (reduced motion is read from the environment). One environment value, `struqTheme`, carries the app wide choices;
// the scheme comes from `colorScheme`. The tokens are StruqTokens.swift, which the generator writes; never edit it.
// Swift 5.9, iOS 17 and macOS 14.

import CoreText
import SwiftUI

enum StruqDensity {
    case compact, comfortable, touch

    var row: CGFloat {
        switch self {
        case .compact: StruqTokens.Density.Compact.row
        case .comfortable: StruqTokens.Density.Comfortable.row
        case .touch: StruqTokens.Density.Touch.row
        }
    }

    var control: CGFloat {
        switch self {
        case .compact: StruqTokens.Density.Compact.control
        case .comfortable: StruqTokens.Density.Comfortable.control
        case .touch: StruqTokens.Density.Touch.control
        }
    }

    var inset: CGFloat {
        switch self {
        case .compact: StruqTokens.Density.Compact.inset
        case .comfortable: StruqTokens.Density.Comfortable.inset
        case .touch: StruqTokens.Density.Touch.inset
        }
    }
}

enum StruqLocale { case nl, en }

/// The app wide choices. Set once near the root with `.struqTheme(StruqTheme(...))`.
struct StruqTheme {
    var density: StruqDensity = .touch
    var locale: StruqLocale = .nl
    /// true: a variable Onest is bundled, so the exact axis value is set (460 stays 460). false: a static family, so the nearest weight is used.
    var variableFont = true
    var registry = StruqRegistry.kit
}

private struct StruqThemeKey: EnvironmentKey {
    static let defaultValue = StruqTheme()
}

extension EnvironmentValues {
    var struqTheme: StruqTheme {
        get { self[StruqThemeKey.self] }
        set { self[StruqThemeKey.self] = newValue }
    }
}

extension View {
    func struqTheme(_ theme: StruqTheme) -> some View {
        environment(\.struqTheme, theme)
    }
}

// MARK: - Type roles

enum StruqRole {
    case display, title, heading, figure, body, strong, meta, label

    var style: StruqTextStyle {
        switch self {
        case .display: StruqTokens.Typography.display
        case .title: StruqTokens.Typography.title
        case .heading: StruqTokens.Typography.heading
        case .figure: StruqTokens.Typography.figure
        case .body: StruqTokens.Typography.body
        case .strong: StruqTokens.Typography.strong
        case .meta: StruqTokens.Typography.meta
        case .label: StruqTokens.Typography.label
        }
    }

    /// The Dynamic Type style each role scales with (platforms.md section 4).
    var relativeTo: Font.TextStyle {
        switch self {
        case .display: .largeTitle
        case .title: .title3
        case .heading: .headline
        case .figure: .title2
        case .body, .strong: .subheadline
        case .meta: .footnote
        case .label: .caption
        }
    }

    /// meta and label sit in the muted ink, every other role in the ink.
    var quiet: Bool { self == .meta || self == .label }
}

/// The font of a role for the scheme being drawn. A variable font gets the exact `wght` value; otherwise the nearest Font.Weight.
func struqFont(_ role: StruqRole, size: CGFloat, dark: Bool, variable: Bool) -> Font {
    let style = role.style
    if variable, let exact = struqVariableFont(family: style.family, size: size, weight: style.axis(dark: dark)) {
        return exact
    }
    return Font.custom(style.family, fixedSize: size).weight(style.weight(dark: dark))
}

private func struqVariableFont(family: String, size: CGFloat, weight: Int) -> Font? {
    let wght = NSNumber(value: 0x7767_6874) // the 'wght' axis tag
    let attributes: [String: Any] = [
        kCTFontFamilyNameAttribute as String: family,
        kCTFontVariationAttribute as String: [wght: NSNumber(value: weight)],
    ]
    let descriptor = CTFontDescriptorCreateWithAttributes(attributes as CFDictionary)
    let font = CTFontCreateWithFontDescriptor(descriptor, size, nil)
    // An unbundled family falls back to the system font; then the caller uses the static path and says so in its notes.
    guard (CTFontCopyFamilyName(font) as String) == family else { return nil }
    return Font(font)
}

/// `Text("Open facturen").struqText(.strong)`: size scaled with Dynamic Type, the per-theme weight, the tracking and line height of the role.
struct StruqTextModifier: ViewModifier {
    let role: StruqRole
    var color: StruqColor?
    var compact = false
    @Environment(\.colorScheme) private var scheme
    @Environment(\.struqTheme) private var theme
    @ScaledMetric private var size: CGFloat
    @ScaledMetric private var line: CGFloat

    init(role: StruqRole, color: StruqColor? = nil, compact: Bool = false) {
        self.role = role
        self.color = color
        self.compact = compact
        let s = role.style
        _size = ScaledMetric(wrappedValue: compact ? (s.compactSize ?? s.size) : s.size, relativeTo: role.relativeTo)
        _line = ScaledMetric(wrappedValue: compact ? (s.compactLine ?? s.line) : s.line, relativeTo: role.relativeTo)
    }

    func body(content: Content) -> some View {
        let dark = scheme == .dark
        let ink = color ?? (role.quiet ? StruqTokens.Colors.inkMuted : StruqTokens.Colors.ink)
        content
            .font(struqFont(role, size: size, dark: dark, variable: theme.variableFont))
            .tracking(role.style.trackingEm * size)
            // A system line is about 1.2 times the size; the role asks for `line`, so the rest is line spacing.
            .lineSpacing(max(0, line - size * 1.2))
            .foregroundStyle(ink.resolved(for: scheme))
            .modifier(TabularFigures(on: role == .figure))
    }
}

private struct TabularFigures: ViewModifier {
    let on: Bool
    func body(content: Content) -> some View {
        if on { content.monospacedDigit() } else { content }
    }
}

extension View {
    func struqText(_ role: StruqRole, color: StruqColor? = nil, compact: Bool = false) -> some View {
        modifier(StruqTextModifier(role: role, color: color, compact: compact))
    }
}

// MARK: - Colour helpers

extension View {
    /// Fills a background with a token colour resolved for the current scheme.
    func struqBackground(_ colour: StruqColor) -> some View {
        modifier(StruqBackground(colour: colour))
    }
}

private struct StruqBackground: ViewModifier {
    let colour: StruqColor
    @Environment(\.colorScheme) private var scheme
    func body(content: Content) -> some View {
        content.background(colour.resolved(for: scheme))
    }
}

/// The surface a view sits on, so grounds resolve against it (D-023). Set by StruqPanel and by the screen root.
enum StruqSurface {
    case floor, s0, s1, s2, s3, float

    var colour: StruqColor {
        switch self {
        case .floor: StruqTokens.Colors.surfaceFloor
        case .s0: StruqTokens.Colors.surface0
        case .s1: StruqTokens.Colors.surface1
        case .s2: StruqTokens.Colors.surface2
        case .s3: StruqTokens.Colors.surface3
        case .float: StruqTokens.Colors.surfaceFloat
        }
    }

    var grounds: StruqGrounds {
        switch self {
        case .floor: StruqTokens.Grounds.surfaceFloor
        case .s0: StruqTokens.Grounds.surface0
        case .s1: StruqTokens.Grounds.surface1
        case .s2: StruqTokens.Grounds.surface2
        case .s3: StruqTokens.Grounds.surface3
        case .float: StruqTokens.Grounds.surfaceFloat
        }
    }
}

private struct StruqSurfaceKey: EnvironmentKey {
    static let defaultValue = StruqSurface.s0
}

extension EnvironmentValues {
    var struqSurface: StruqSurface {
        get { self[StruqSurfaceKey.self] }
        set { self[StruqSurfaceKey.self] = newValue }
    }
}

extension StruqColor {
    /// Opaque mix of two colours in one scheme: `t` of `other`. Used for the hold fill (a danger tint on its surface).
    func mixed(with other: StruqColor, _ t: Double, scheme: ColorScheme) -> Color {
        #if canImport(UIKit)
        var a: (CGFloat, CGFloat, CGFloat, CGFloat) = (0, 0, 0, 0)
        var b: (CGFloat, CGFloat, CGFloat, CGFloat) = (0, 0, 0, 0)
        UIColor(resolved(for: scheme)).getRed(&a.0, green: &a.1, blue: &a.2, alpha: &a.3)
        UIColor(other.resolved(for: scheme)).getRed(&b.0, green: &b.1, blue: &b.2, alpha: &b.3)
        #else
        var a: (CGFloat, CGFloat, CGFloat, CGFloat) = (0, 0, 0, 0)
        var b: (CGFloat, CGFloat, CGFloat, CGFloat) = (0, 0, 0, 0)
        (NSColor(resolved(for: scheme)).usingColorSpace(.sRGB) ?? .black).getRed(&a.0, green: &a.1, blue: &a.2, alpha: &a.3)
        (NSColor(other.resolved(for: scheme)).usingColorSpace(.sRGB) ?? .black).getRed(&b.0, green: &b.1, blue: &b.2, alpha: &b.3)
        #endif
        return Color(.sRGB, red: a.0 * (1 - t) + b.0 * t, green: a.1 * (1 - t) + b.1 * t, blue: a.2 * (1 - t) + b.2 * t, opacity: 1)
    }
}
