// struq-ui native kit (SwiftUI): StruqButton.swift
// Implements D-012 (one ink primary per place; a secondary has a hairline edge, a quiet button has none), D-063 (a control may look
// 32 tall while its hit area grows to 44pt), D-023 (the pressed ground resolves against the surface under the control) and D-141
// (the dismiss twin of a confirm). A button is a label with an optional glyph; the pressed state is a ground, never a transform that
// moves the layout.

import SwiftUI

enum StruqButtonVariant { case primary, secondary, quiet }

enum StruqMetrics {
    /// The smallest hit target on touch (iOS 44pt).
    static let minTarget = StruqTokens.Density.coarseMinTarget
}

struct StruqButton: View {
    let label: String
    var glyph: String?
    var variant: StruqButtonVariant = .secondary
    /// Danger ink for the label and glyph (D-217).
    var danger = false
    /// The takeover's button (D-267): taller, so a thumb never misses.
    var large = false
    var fillWidth = false
    let action: () -> Void
    @Environment(\.struqTheme) private var theme
    @Environment(\.isEnabled) private var enabled

    private var ink: StruqColor {
        if !enabled { return StruqTokens.Colors.inkDisabled }
        switch variant {
        case .primary: return danger ? StruqTokens.Colors.dangerOn : StruqTokens.Colors.primaryOn
        case .quiet: return danger ? StruqTokens.Colors.danger : StruqTokens.Colors.inkMuted
        case .secondary: return danger ? StruqTokens.Colors.danger : StruqTokens.Colors.ink
        }
    }

    var body: some View {
        let control = theme.density.control
        let minHeight = large ? max(StruqMetrics.minTarget, (control * 1.4).rounded()) : max(StruqMetrics.minTarget, control)
        Button(action: action) {
            HStack(spacing: StruqTokens.Gap.control) {
                if let glyph { StruqGlyph(name: glyph, size: .md, color: ink) }
                Text(label).struqText(.strong, color: ink).lineLimit(1)
            }
            .padding(.horizontal, large ? StruqTokens.Space.s6 : StruqTokens.Space.s4)
            .frame(minHeight: minHeight)
            .frame(maxWidth: fillWidth ? .infinity : nil)
            .contentShape(Rectangle())
        }
        .buttonStyle(StruqButtonStyle(variant: variant, danger: danger, enabled: enabled))
        .accessibilityLabel(label)
    }
}

struct StruqButtonStyle: ButtonStyle {
    let variant: StruqButtonVariant
    let danger: Bool
    let enabled: Bool

    func makeBody(configuration: Configuration) -> some View {
        StruqButtonFace(configuration: configuration, variant: variant, danger: danger, enabled: enabled)
    }
}

private struct StruqButtonFace: View {
    let configuration: ButtonStyleConfiguration
    let variant: StruqButtonVariant
    let danger: Bool
    let enabled: Bool
    @Environment(\.colorScheme) private var scheme
    @Environment(\.struqSurface) private var surface

    private var background: Color {
        let pressed = configuration.isPressed
        switch variant {
        case .primary:
            if !enabled { return StruqTokens.Colors.mutedFill.resolved(for: scheme) }
            if danger { return (pressed ? StruqTokens.Colors.dangerFillHover : StruqTokens.Colors.dangerFill).resolved(for: scheme) }
            return (pressed ? StruqTokens.Colors.primaryPress : StruqTokens.Colors.primary).resolved(for: scheme)
        default:
            return pressed && enabled ? surface.grounds.press.resolved(for: scheme) : .clear
        }
    }

    var body: some View {
        configuration.label
            .background(background, in: RoundedRectangle(cornerRadius: StruqTokens.Radius.sm))
            .overlay(
                RoundedRectangle(cornerRadius: StruqTokens.Radius.sm)
                    .strokeBorder(variant == .secondary ? StruqTokens.Colors.lineControl.resolved(for: scheme) : .clear, lineWidth: StruqTokens.Line.hairline)
            )
    }
}

/// An icon only button. The label is required: it is the name a screen reader says.
struct StruqIconButton: View {
    let glyph: String
    let label: String
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            StruqGlyph(name: glyph, size: .xl, color: StruqTokens.Colors.inkMuted)
                .frame(minWidth: StruqMetrics.minTarget, minHeight: StruqMetrics.minTarget)
                .contentShape(Rectangle())
        }
        .buttonStyle(StruqButtonStyle(variant: .quiet, danger: false, enabled: true))
        .accessibilityLabel(label)
    }
}
