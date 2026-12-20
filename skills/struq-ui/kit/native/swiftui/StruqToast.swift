// struq-ui native kit (SwiftUI): StruqToast.swift
// Implements D-144 (a toast shows for three reasons only: undo for an action that just ran, a result that happened out of view, a
// failure; saving shows nothing unless it fails) and D-161 (life 4000ms, 10000ms with an action, a failure that needs a decision stays
// until closed; a close button on every action and error toast; paused while a finger is down; bottom centre with offset 16, width
// min(24rem, screen minus 32); announced politely, focus never moves into a toast; swipe away at 56 points or 0.3 points per ms).
// D-172: it enters with a rise over the surface duration and leaves over 170ms; reduced motion is a 120ms fade. Native shows ONE
// toast at a time (Toast.maxVisibleNative); the rest wait their turn. `center.maxVisible` raises it where an app wants the web's
// three. The only doors in are the three functions on the center. Every toast action must also exist elsewhere (the row, the trash,
// a shake), because a time-limited action that lives only in a toast breaks WCAG 2.2.1.
//
//   .struqToastHost()                         once, near the app root, inside the theme
//   StruqToastCenter.shared.undo("Taak verwijderd") { restore() }

import SwiftUI

struct StruqToastAction {
    let label: String
    let glyph: String
    let run: () -> Void
}

@MainActor
final class StruqToastCenter: ObservableObject {
    static let shared = StruqToastCenter()

    enum Reason { case undo, result, failure }

    struct Item: Identifiable {
        let id: Int
        let reason: Reason
        let message: String
        let glyph: String
        let danger: Bool
        let action: StruqToastAction?
        /// Seconds. Infinity stays until closed.
        let life: TimeInterval
    }

    @Published private(set) var visible: [Item] = []
    private var waiting: [Item] = []
    private var nextId = 1
    /// Native shows one at a time. Raise it only where the app wants the web's three.
    var maxVisible = StruqTokens.Toast.maxVisibleNative
    /// The setting "Meldingen open houden": turns auto-dismiss off (WCAG 2.2.1). The app persists it.
    var keepOpen = false

    private func lifeOf(_ withAction: Bool) -> TimeInterval {
        withAction ? StruqTokens.Toast.lifeAction : StruqTokens.Toast.life
    }

    @discardableResult
    private func push(reason: Reason, message: String, glyph: String, danger: Bool, action: StruqToastAction?, life: TimeInterval) -> Int {
        let id = nextId
        nextId += 1
        let item = Item(id: id, reason: reason, message: message, glyph: glyph, danger: danger, action: action, life: life)
        if visible.count < maxVisible { visible.append(item) } else { waiting.append(item) }
        return id
    }

    func dismiss(_ id: Int) {
        visible.removeAll { $0.id == id }
        waiting.removeAll { $0.id == id }
        while visible.count < maxVisible, !waiting.isEmpty { visible.append(waiting.removeFirst()) }
    }

    /// Undo for an action that just ran. 10000ms. The action also exists in the row or the trash.
    @discardableResult
    func undo(_ message: String, locale: StruqLocale = .nl, undo: @escaping () -> Void) -> Int {
        push(reason: .undo, message: message, glyph: "done", danger: false, action: StruqToastAction(label: StruqCopy.of(locale).undo, glyph: "undo", run: undo), life: lifeOf(true))
    }

    /// A result that happened out of view. 4000ms, 10000ms with an action.
    @discardableResult
    func result(_ message: String, action: StruqToastAction? = nil) -> Int {
        push(reason: .result, message: message, glyph: "done", danger: false, action: action, life: lifeOf(action != nil))
    }

    /// A failure. With `decision` it stays until closed.
    @discardableResult
    func failure(_ message: String, locale: StruqLocale = .nl, decision: Bool = false, retry: (() -> Void)? = nil) -> Int {
        let action = retry.map { StruqToastAction(label: StruqCopy.of(locale).retry, glyph: "retry", run: $0) }
        return push(reason: .failure, message: message, glyph: "error", danger: true, action: action, life: decision ? .infinity : lifeOf(retry != nil))
    }
}

// MARK: - The card

private struct StruqToastCard: View {
    let item: StruqToastCenter.Item
    @ObservedObject var center: StruqToastCenter
    @Environment(\.struqTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    @State private var remaining: TimeInterval
    @State private var paused = false
    @State private var dragY: CGFloat = 0

    init(item: StruqToastCenter.Item, center: StruqToastCenter) {
        self.item = item
        self.center = center
        _remaining = State(initialValue: item.life)
    }

    private var finite: Bool { item.life.isFinite && !center.keepOpen }
    private var closable: Bool { item.action != nil || item.reason == .failure || !finite }

    var body: some View {
        let copy = StruqCopy.of(theme.locale)
        HStack(spacing: StruqTokens.Gap.row) {
            StruqGlyph(name: item.glyph, size: .xl, color: item.danger ? StruqTokens.Colors.danger : StruqTokens.Colors.ok)
            Text(item.message).struqText(.body).lineLimit(3).frame(maxWidth: .infinity, alignment: .leading)
            if let action = item.action {
                StruqButton(label: action.label, glyph: action.glyph, variant: .quiet) {
                    action.run()
                    center.dismiss(item.id)
                }
            }
            if closable {
                StruqIconButton(glyph: "close", label: copy.close) { center.dismiss(item.id) }
            }
        }
        .padding(.horizontal, StruqTokens.Space.s4)
        .padding(.vertical, StruqTokens.Space.s2)
        .frame(maxWidth: StruqTokens.Toast.width)
        .background(StruqSurface.float.colour.resolved(for: scheme), in: RoundedRectangle(cornerRadius: StruqTokens.Radius.md))
        .overlay(RoundedRectangle(cornerRadius: StruqTokens.Radius.md).strokeBorder(StruqTokens.Colors.line.resolved(for: scheme), lineWidth: StruqTokens.Line.hairline))
        .environment(\.struqSurface, .float)
        .offset(y: dragY)
        .simultaneousGesture(
            DragGesture(minimumDistance: 0)
                .onChanged { value in
                    paused = true
                    dragY = max(0, value.translation.height)
                }
                .onEnded { value in
                    paused = false
                    if value.translation.height >= StruqTokens.Toast.swipeDistance || value.velocity.height >= StruqTokens.Toast.swipeVelocityPxMs * 1000 {
                        center.dismiss(item.id)
                    } else {
                        withAnimation(StruqTokens.Motion.moveSpring) { dragY = 0 }
                    }
                }
        )
        // Polite, and focus never moves into the toast (D-161).
        .onAppear { AccessibilityNotification.Announcement(item.message).post() }
        .task(id: paused) {
            guard finite, !paused else { return }
            let began = Date()
            try? await Task.sleep(nanoseconds: UInt64(max(0, remaining) * 1_000_000_000))
            if Task.isCancelled {
                remaining -= Date().timeIntervalSince(began)
            } else {
                center.dismiss(item.id)
            }
        }
        .accessibilityElement(children: .contain)
    }
}

struct StruqToastHost: ViewModifier {
    @ObservedObject var center: StruqToastCenter
    /// Lift the toasts above a tab bar that is not part of the safe area.
    var bottomInset: CGFloat = 0
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func body(content: Content) -> some View {
        content.overlay(alignment: .bottom) {
            VStack(spacing: StruqTokens.Gap.control) {
                ForEach(center.visible) { item in
                    StruqToastCard(item: item, center: center)
                        .transition(reduceMotion ? .opacity : .move(edge: .bottom).combined(with: .opacity))
                }
            }
            .padding(.horizontal, StruqTokens.Toast.offset)
            .padding(.bottom, StruqTokens.Toast.offset + bottomInset)
            .animation(reduceMotion ? StruqTokens.Motion.reducedFade : StruqTokens.Motion.surface, value: center.visible.map(\.id))
        }
    }
}

extension View {
    func struqToastHost(_ center: StruqToastCenter = .shared, bottomInset: CGFloat = 0) -> some View {
        modifier(StruqToastHost(center: center, bottomInset: bottomInset))
    }
}
