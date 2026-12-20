// struq-ui native kit (SwiftUI): StruqConfirmTakeover.swift
// Implements D-267 (a heavy or irreversible decision gets a full screen takeover on touch: an opaque floor, the danger glyph at 40 in
// danger ink, the title, the consequence line, up to three affected items plus "en N meer", and in the thumb zone a dismiss twin and
// the heavy hold button; it never confirms on a single tap), D-126 and D-185 (the hold), D-141 and D-261 (the dismiss twin), D-173
// (reduced motion is a fade). Dismiss: the twin, the VoiceOver escape gesture, Esc on a hardware keyboard, and the system back or
// swipe where the presentation allows it. The least destructive control takes accessibility focus first, never the hold button.
//
//   .struqConfirmTakeover(isPresented: $asking, request: StruqConfirmRequest(...)) { delete() }
// Or `await StruqConfirmCenter.shared.ask(...)` with `.struqConfirmHost()` once at the app root.

import SwiftUI

struct StruqConfirmRequest {
    var glyph = "delete"
    let title: String
    let consequence: String
    /// The names that go with it. Only the first three are drawn.
    var items: [String] = []
    /// The real total when `items` is only a sample.
    var total: Int?
    /// Verb plus object: "Project verwijderen". It is also the label of the hold button.
    let confirmLabel: String

    static let maxItems = 3
}

struct StruqConfirmTakeoverView: View {
    let request: StruqConfirmRequest
    let onConfirm: () -> Void
    let onDismiss: () -> Void
    @Environment(\.struqTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @AccessibilityFocusState private var dismissFocused: Bool
    @State private var shown = false

    var body: some View {
        let copy = StruqCopy.of(theme.locale)
        let items = Array(request.items.prefix(StruqConfirmRequest.maxItems))
        let more = max(0, (request.total ?? request.items.count) - items.count)
        VStack(spacing: 0) {
            VStack(spacing: StruqTokens.Space.s4) {
                StruqGlyph(name: request.glyph, points: 40, color: StruqTokens.Colors.danger)
                Text(request.title).struqText(.title).multilineTextAlignment(.center).accessibilityAddTraits(.isHeader)
                Text("\(request.consequence) \(copy.cannotUndo)")
                    .struqText(.body, color: StruqTokens.Colors.inkMuted)
                    .multilineTextAlignment(.center)
                if !items.isEmpty {
                    VStack(spacing: 0) {
                        ForEach(Array(items.enumerated()), id: \.offset) { index, name in
                            Text(name).struqText(.body).lineLimit(1)
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .padding(.vertical, StruqTokens.Space.s2)
                                .overlay(alignment: .top) { if index > 0 { rule } }
                        }
                        if more > 0 {
                            Text(copy.andMore(more)).struqText(.meta)
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .padding(.vertical, StruqTokens.Space.s2)
                                .overlay(alignment: .top) { rule }
                        }
                    }
                    .overlay(alignment: .top) { rule }
                    .overlay(alignment: .bottom) { rule }
                    .padding(.top, StruqTokens.Space.s2)
                    .accessibilityElement(children: .combine)
                    .accessibilityLabel(copy.affected)
                    .accessibilityValue(items.joined(separator: ", ") + (more > 0 ? ", " + copy.andMore(more) : ""))
                }
            }
            .frame(maxWidth: StruqTokens.Shell.column)
            .frame(maxWidth: .infinity, maxHeight: .infinity)

            // The thumb zone: dismiss twin on the left, the heavy hold on the right, both tall.
            HStack(spacing: StruqTokens.Gap.control) {
                StruqButton(label: copy.dismiss(for: request.confirmLabel), glyph: "close", variant: .secondary, large: true, fillWidth: true, action: onDismiss)
                    .keyboardShortcut(.cancelAction)
                    .accessibilityFocused($dismissFocused)
                StruqHoldButton(level: .heavy, label: request.confirmLabel, large: true, fillWidth: true) {
                    onConfirm()
                }
            }
            .frame(minHeight: StruqMetrics.minTarget)
        }
        .padding(.horizontal, theme.density.inset)
        .padding(.vertical, StruqTokens.Space.s4)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(StruqTokens.Colors.surfaceFloor.resolved(for: scheme).ignoresSafeArea())
        .environment(\.struqSurface, .floor)
        .opacity(shown || reduceMotion ? 1 : 0)
        .offset(y: shown || reduceMotion ? 0 : StruqTokens.Motion.Distances.surface)
        .accessibilityAction(.escape) { onDismiss() }
        .onAppear {
            withAnimation(reduceMotion ? StruqTokens.Motion.reducedFade : StruqTokens.Motion.surface) { shown = true }
            // After the screen is up, so VoiceOver announces the title first and then lands on the dismiss twin.
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.1) { dismissFocused = true }
        }
    }

    private var rule: some View {
        Rectangle().fill(StruqTokens.Colors.line.resolved(for: scheme)).frame(height: StruqTokens.Line.hairline)
    }
}

extension View {
    /// Presents the confirm takeover full screen on iOS and as a sheet on macOS. `onConfirm` runs once, after a completed hold.
    func struqConfirmTakeover(isPresented: Binding<Bool>, request: StruqConfirmRequest, onConfirm: @escaping () -> Void) -> some View {
        modifier(StruqConfirmTakeoverModifier(isPresented: isPresented, request: request, onConfirm: onConfirm))
    }
}

private struct StruqConfirmTakeoverModifier: ViewModifier {
    @Binding var isPresented: Bool
    let request: StruqConfirmRequest
    let onConfirm: () -> Void
    @Environment(\.struqTheme) private var theme

    private var takeover: some View {
        StruqConfirmTakeoverView(
            request: request,
            onConfirm: { onConfirm(); isPresented = false },
            onDismiss: { isPresented = false }
        )
        .environment(\.struqTheme, theme)
    }

    func body(content: Content) -> some View {
        #if os(iOS)
        content.fullScreenCover(isPresented: $isPresented) { takeover }
        #else
        content.sheet(isPresented: $isPresented) { takeover.frame(minWidth: 480, minHeight: 420) }
        #endif
    }
}

// MARK: - The async door

/// `let ok = await StruqConfirmCenter.shared.ask(StruqConfirmRequest(...))`. Resolves true only when the hold completed. At most one asks
/// at a time: a second ask settles the first with false. Mount `.struqConfirmHost()` once at the app root.
@MainActor
final class StruqConfirmCenter: ObservableObject {
    static let shared = StruqConfirmCenter()
    @Published fileprivate var request: StruqConfirmRequest?
    private var continuation: CheckedContinuation<Bool, Never>?
    /// Counts the asks. A confirm carries the ticket of the ask it was started for, so a hold begun for one ask never answers the next.
    fileprivate private(set) var ticket = 0

    func ask(_ request: StruqConfirmRequest) async -> Bool {
        settle(false)
        return await withCheckedContinuation { continuation in
            ticket += 1
            self.continuation = continuation
            self.request = request
        }
    }

    fileprivate func settle(_ ok: Bool, ticket expected: Int? = nil) {
        if let expected, expected != ticket { return }
        let pending = continuation
        continuation = nil
        request = nil
        pending?.resume(returning: ok)
    }
}

private struct StruqConfirmHost: ViewModifier {
    @ObservedObject var center: StruqConfirmCenter

    func body(content: Content) -> some View {
        let ticket = center.ticket
        return content.struqConfirmTakeover(
            isPresented: Binding(get: { center.request != nil }, set: { if !$0 { center.settle(false, ticket: ticket) } }),
            request: center.request ?? StruqConfirmRequest(title: "", consequence: "", confirmLabel: ""),
            onConfirm: { center.settle(true, ticket: ticket) }
        )
    }
}

extension View {
    func struqConfirmHost(_ center: StruqConfirmCenter = .shared) -> some View {
        modifier(StruqConfirmHost(center: center))
    }
}
