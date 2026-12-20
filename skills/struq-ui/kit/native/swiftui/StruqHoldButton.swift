// struq-ui native kit (SwiftUI): StruqHoldButton.swift
// Implements D-126 (the confirm ladder: medium holds 600ms, heavy 1000ms; the fill is linear because it shows time; an early release
// drains over 200ms; a plain activation by a screen reader never needs a hold; completion fires the success haptic) and D-185 (a hold
// button shows its verb label plus a hold glyph; a plain tap fills 20 percent, drains, and shows the hint "Houd ingedrukt").
// D-217: it rests as a secondary button with danger ink; the danger fill grows only while held. Under reduced motion the fill stays,
// it is information (D-173). D-267: a heavy hold lives on the confirm takeover in the large size.
//
// VoiceOver and Switch Control activate without a hold: without `fallback` the button asks twice by itself (D-218): the first
// activation arms it for 3 seconds and the label becomes "Bevestigen", the second runs `onConfirm`.

import SwiftUI

enum StruqHoldLevel { case medium, heavy }

@MainActor
struct StruqHoldButton: View {
    var level: StruqHoldLevel = .medium
    /// Verb plus object: "Klus verwijderen".
    let label: String
    var danger = true
    var large = false
    var fillWidth = false
    let onConfirm: () -> Void
    /// A screen reader activates without a hold (WCAG 2.5.1). Optional, see above.
    var fallback: (() -> Void)?

    @State private var progress: Double = 0
    @State private var holding = false
    @State private var downAt = Date.distantPast
    @State private var hint = false
    @State private var armed = false
    @State private var holdTask: Task<Void, Never>?
    @State private var hintTask: Task<Void, Never>?
    @State private var armTask: Task<Void, Never>?
    @Environment(\.struqTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    @Environment(\.struqSurface) private var surface

    private static let fillOnTap = 0.2

    private var duration: TimeInterval {
        level == .heavy ? StruqTokens.Motion.Timing.holdHeavy : StruqTokens.Motion.Timing.holdMedium
    }

    var body: some View {
        let copy = StruqCopy.of(theme.locale)
        let ink: StruqColor = (danger || armed) ? StruqTokens.Colors.danger : StruqTokens.Colors.ink
        let control = theme.density.control
        let minHeight = large ? max(StruqMetrics.minTarget, (control * 1.4).rounded()) : max(StruqMetrics.minTarget, control)
        let fillColour: Color = (danger || armed)
            ? StruqTokens.Colors.danger.mixed(with: surface.colour, 0.26, scheme: scheme)
            : surface.grounds.press.resolved(for: scheme)
        ZStack(alignment: .bottom) {
            HStack(spacing: StruqTokens.Gap.control) {
                StruqGlyph(name: "timer", size: .md, color: ink)
                Text(armed ? copy.confirmVerb : label).struqText(.strong, color: ink).lineLimit(1)
            }
            .padding(.horizontal, large ? StruqTokens.Space.s6 : StruqTokens.Space.s4)
            .frame(minHeight: minHeight)
            .frame(maxWidth: fillWidth ? .infinity : nil)
            .background(alignment: .leading) {
                GeometryReader { g in
                    Rectangle().fill(fillColour).frame(width: g.size.width * progress)
                }
            }
            .clipShape(RoundedRectangle(cornerRadius: StruqTokens.Radius.sm))
            .overlay(RoundedRectangle(cornerRadius: StruqTokens.Radius.sm).strokeBorder(StruqTokens.Colors.lineControl.resolved(for: scheme), lineWidth: StruqTokens.Line.hairline))
            .contentShape(Rectangle())
            .simultaneousGesture(
                DragGesture(minimumDistance: 0)
                    .onChanged { value in
                        if !holding { start() }
                        // A finger that travels is a scroll, not a hold: cancel quietly (D-126).
                        if hypot(value.translation.width, value.translation.height) > StruqTokens.Gestures.LongPress.moveCancel { stop(cancelled: true) }
                    }
                    .onEnded { _ in stop(cancelled: false) }
            )
            .overlay(alignment: .top) {
                if hint {
                    Text(copy.holdHint)
                        .struqText(.meta, color: StruqTokens.Colors.ink)
                        .padding(.horizontal, StruqTokens.Space.s3)
                        .padding(.vertical, StruqTokens.Space.s1)
                        .background(StruqTokens.Colors.surfaceFloat.resolved(for: scheme), in: RoundedRectangle(cornerRadius: StruqTokens.Radius.sm))
                        .overlay(RoundedRectangle(cornerRadius: StruqTokens.Radius.sm).strokeBorder(StruqTokens.Colors.line.resolved(for: scheme), lineWidth: StruqTokens.Line.hairline))
                        .fixedSize()
                        .offset(y: -(minHeight / 2 + StruqTokens.Space.s6))
                        .allowsHitTesting(false)
                        .transition(.opacity)
                }
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(armed ? copy.confirmVerb : label)
        .accessibilityHint(copy.holdHint)
        .accessibilityAddTraits(.isButton)
        .accessibilityAction { activate() }
        .onDisappear {
            // A hold that is still running when the view goes away can never complete.
            holding = false
            holdTask?.cancel(); hintTask?.cancel(); armTask?.cancel()
        }
    }

    private func start() {
        guard !holding else { return }
        holding = true
        downAt = Date()
        StruqHaptics.prepare(.success)
        let remaining = duration * (1 - progress)
        withAnimation(StruqTokens.Motion.holdFill(remaining)) { progress = 1 }
        holdTask?.cancel()
        holdTask = Task { @MainActor in
            try? await Task.sleep(nanoseconds: UInt64(remaining * 1_000_000_000))
            if !Task.isCancelled && holding { complete() }
        }
    }

    private func complete() {
        holding = false
        StruqHaptics.play(.success)
        onConfirm()
        withAnimation(StruqTokens.Motion.exitControl) { progress = 0 }
    }

    private func stop(cancelled: Bool) {
        guard holding else { return }
        holding = false
        holdTask?.cancel()
        let held = Date().timeIntervalSince(downAt)
        if cancelled || held >= StruqTokens.Motion.Timing.tooltipSkip {
            withAnimation(StruqTokens.Motion.standard(StruqTokens.Motion.Timing.holdDrain)) { progress = 0 }
            return
        }
        // A plain tap: fill 20 percent, drain, and say how it works (D-185).
        withAnimation(StruqTokens.Motion.micro) { progress = Self.fillOnTap }
        Task { @MainActor in
            try? await Task.sleep(nanoseconds: UInt64(StruqTokens.Motion.Durations.micro * 1_000_000_000))
            withAnimation(StruqTokens.Motion.standard(StruqTokens.Motion.Timing.holdDrain)) { progress = 0 }
        }
        withAnimation(StruqTokens.Motion.micro) { hint = true }
        hintTask?.cancel()
        hintTask = Task { @MainActor in
            try? await Task.sleep(nanoseconds: UInt64((StruqTokens.Motion.Timing.holdHeavy + StruqTokens.Motion.Timing.holdDrain) * 1_000_000_000))
            if !Task.isCancelled { withAnimation(StruqTokens.Motion.exitMicro) { hint = false } }
        }
    }

    private func activate() {
        if let fallback { fallback(); return }
        if !armed {
            armed = true
            armTask?.cancel()
            armTask = Task { @MainActor in
                try? await Task.sleep(nanoseconds: UInt64(StruqTokens.Motion.Timing.askTwice * 1_000_000_000))
                if !Task.isCancelled { armed = false }
            }
            return
        }
        armTask?.cancel()
        armed = false
        StruqHaptics.play(.success)
        onConfirm()
    }
}
