// struq-ui native kit (SwiftUI): StruqSignInReveal.swift
// Implements D-272 (the sign-in reveal is the one choreographed entrance in the app: after a successful sign-in the success mark draws
// for 240ms, then the stage becomes the dashboard: the form column leaves to the end edge, the stage's tiles travel to their places in
// the real KPI band (a shared layout, matchedGeometryEffect, so only the frame moves and opacity), then the rest of the screen rises
// with the house stagger (25ms a step, capped at 8). At most 1100ms in all, on the heavy curve for the travel and the standard curve
// for the rest. Figures appear at their final values, so nothing claims a change that did not happen (D-024). Any tap completes it at
// once. It plays once per sign-in and never when the container is first shown with a signed-in session. Reduced motion replaces it
// with a 120ms crossfade) and D-267/D-167 (the success haptic).
//
// Use: `StruqSignInReveal(signedIn: session.isSignedIn) { auth } app: { dashboard }`. In `auth`, show `StruqAuthSuccess` instead of the
// form once `signedIn` is true. In `dashboard`, mark each KPI tile that the stage shows with `.struqRevealTarget("open")` (the same id as
// the `StruqAuthStageTile`) and wrap the rest of the first screen's blocks in `.struqRevealRise(index)`. Outside this container every
// modifier here does nothing, so the same views work in an app that skips the reveal.

import SwiftUI

/// The clock of the reveal. `auth` and `mark` show the form, `travel` swaps the tiles and sends the form away, `rise` brings the rest
/// up, `done` is the app alone.
enum StruqRevealStage: Int, Comparable {
    case auth, mark, travel, rise, done

    static func < (a: StruqRevealStage, b: StruqRevealStage) -> Bool { a.rawValue < b.rawValue }
}

private struct StruqRevealNamespaceKey: EnvironmentKey {
    static let defaultValue: Namespace.ID? = nil
}

private struct StruqRevealStageKey: EnvironmentKey {
    static let defaultValue = StruqRevealStage.auth
}

private struct StruqRevealInstantKey: EnvironmentKey {
    static let defaultValue = false
}

extension EnvironmentValues {
    /// Set by `StruqSignInReveal`. nil outside it, which turns every reveal modifier into a no-op.
    var struqRevealNamespace: Namespace.ID? {
        get { self[StruqRevealNamespaceKey.self] }
        set { self[StruqRevealNamespaceKey.self] = newValue }
    }

    var struqRevealStage: StruqRevealStage {
        get { self[StruqRevealStageKey.self] }
        set { self[StruqRevealStageKey.self] = newValue }
    }

    /// true once a tap has completed the reveal: the modifiers stop animating.
    var struqRevealInstant: Bool {
        get { self[StruqRevealInstantKey.self] }
        set { self[StruqRevealInstantKey.self] = newValue }
    }
}

// MARK: - Modifiers

/// The stage tile that travels. It leaves the stage at `travel`; its slot stays, so the stage does not reflow.
private struct StruqRevealSource: ViewModifier {
    let id: String
    @Environment(\.struqRevealNamespace) private var namespace
    @Environment(\.struqRevealStage) private var stage
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func body(content: Content) -> some View {
        if let namespace, !reduceMotion {
            ZStack {
                content.hidden()
                if stage < .travel {
                    content
                        .matchedGeometryEffect(id: id, in: namespace)
                        .transition(.identity)
                }
            }
        } else {
            content
        }
    }
}

/// The dashboard tile the stage tile lands on. It starts at the stage tile's frame and faint ink, and settles to full ink.
private struct StruqRevealTarget: ViewModifier {
    let id: String
    @Environment(\.struqRevealNamespace) private var namespace
    @Environment(\.struqRevealStage) private var stage
    @Environment(\.struqRevealInstant) private var instant
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func body(content: Content) -> some View {
        if let namespace, !reduceMotion {
            let landed = stage >= .rise
            content
                .matchedGeometryEffect(id: id, in: namespace)
                .opacity(landed ? 1 : StruqAuthMetrics.faint)
                .animation(instant ? nil : StruqTokens.Motion.surface, value: landed)
        } else {
            content
        }
    }
}

/// A block of the first screen that rises after the tiles have landed: 16pt and opacity, 240ms, 25ms a step, at most 8 steps.
private struct StruqRevealRise: ViewModifier {
    let index: Int
    @Environment(\.struqRevealNamespace) private var namespace
    @Environment(\.struqRevealStage) private var stage
    @Environment(\.struqRevealInstant) private var instant
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func body(content: Content) -> some View {
        if namespace != nil {
            let risen = stage >= .rise || reduceMotion
            let delay = Double(min(max(index, 0), StruqTokens.Motion.Stagger.cap)) * StruqTokens.Motion.Stagger.step
            content
                .opacity(risen ? 1 : 0)
                .offset(y: risen || reduceMotion ? 0 : StruqTokens.Motion.Distances.panel)
                .animation(instant ? nil : StruqTokens.Motion.surface.delay(delay), value: risen)
        } else {
            content
        }
    }
}

/// The form column: leaves to the end edge (and fades) when the tiles start to travel.
private struct StruqRevealLeave: ViewModifier {
    let distance: CGFloat
    @Environment(\.struqRevealNamespace) private var namespace
    @Environment(\.struqRevealStage) private var stage
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.layoutDirection) private var layoutDirection

    func body(content: Content) -> some View {
        if namespace != nil && !reduceMotion {
            let gone = stage >= .travel
            content
                .offset(x: gone ? (layoutDirection == .rightToLeft ? -distance : distance) : 0)
                .opacity(gone ? 0 : 1)
                .animation(StruqTokens.Motion.surface, value: gone)
        } else {
            content
        }
    }
}

/// The rest of the stage (name, curve, promise): fades while the tiles leave it.
private struct StruqRevealFade: ViewModifier {
    @Environment(\.struqRevealNamespace) private var namespace
    @Environment(\.struqRevealStage) private var stage
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func body(content: Content) -> some View {
        if namespace != nil && !reduceMotion {
            let gone = stage >= .travel
            content
                .opacity(gone ? 0 : 1)
                .animation(StruqTokens.Motion.surface, value: gone)
        } else {
            content
        }
    }
}

extension View {
    /// Marks a stage tile that travels into the dashboard in the reveal (D-272). `StruqAuthStage` does this for its tiles.
    func struqRevealSource(_ id: String) -> some View { modifier(StruqRevealSource(id: id)) }

    /// Marks the dashboard KPI tile a stage tile with the same id lands on.
    func struqRevealTarget(_ id: String) -> some View { modifier(StruqRevealTarget(id: id)) }

    /// A block of the dashboard that rises after the tiles have landed. `index` orders the stagger (25ms a step, capped at 8).
    func struqRevealRise(_ index: Int = 0) -> some View { modifier(StruqRevealRise(index: index)) }

    /// The form column of the auth layout: leaves to the end edge.
    func struqRevealLeave(distance: CGFloat) -> some View { modifier(StruqRevealLeave(distance: distance)) }

    /// A part of the stage that is not a tile: fades out in the reveal.
    func struqRevealFade() -> some View { modifier(StruqRevealFade()) }
}

// MARK: - The container

/// Holds the auth screens and the app and plays the reveal once when `signedIn` turns true.
@MainActor
struct StruqSignInReveal<Auth: View, Dashboard: View>: View {
    let signedIn: Bool
    let auth: Auth
    let app: Dashboard
    @Namespace private var namespace
    @State private var stage: StruqRevealStage
    @State private var instant = false
    @State private var run: Task<Void, Never>?
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    /// A container first shown with `signedIn` already true goes straight to the app: a reload of a session never replays the reveal.
    init(signedIn: Bool, @ViewBuilder auth: () -> Auth, @ViewBuilder app: () -> Dashboard) {
        self.signedIn = signedIn
        self.auth = auth()
        self.app = app()
        _stage = State(initialValue: signedIn ? .done : .auth)
    }

    var body: some View {
        ZStack {
            if stage >= .travel {
                app.transition(reduceMotion ? .opacity : .identity)
            }
            if stage <= .travel {
                auth.transition(reduceMotion ? .opacity : .identity)
            }
            if stage > .auth && stage < .done {
                // Any tap completes the reveal at once.
                Color.clear
                    .contentShape(Rectangle())
                    .onTapGesture { finish() }
                    .accessibilityHidden(true)
            }
        }
        .environment(\.struqRevealNamespace, namespace)
        .environment(\.struqRevealStage, stage)
        .environment(\.struqRevealInstant, instant)
        .onChange(of: signedIn) { _, now in
            if now {
                start()
            } else {
                run?.cancel()
                instant = false
                stage = .auth
            }
        }
    }

    private func start() {
        guard stage == .auth else { return }
        StruqHaptics.play(.success)
        instant = false
        run?.cancel()
        if reduceMotion {
            withAnimation(StruqTokens.Motion.reducedFade) { stage = .done }
            return
        }
        stage = .mark
        run = Task {
            // 0 to 240ms: the success mark draws, on the form.
            try? await Task.sleep(for: .milliseconds(240))
            if Task.isCancelled { return }
            // 240ms: the form leaves, the tiles travel (440ms, heavy).
            withAnimation(StruqTokens.Motion.travel) { stage = .travel }
            try? await Task.sleep(for: .milliseconds(240))
            if Task.isCancelled { return }
            // 480ms: the stage is gone, the rest rises: at most 8 steps of 25ms and 240ms for the last one ends before 1100ms.
            withAnimation(StruqTokens.Motion.surface) { stage = .rise }
            try? await Task.sleep(for: .milliseconds(620))
            if Task.isCancelled { return }
            stage = .done
        }
    }

    private func finish() {
        run?.cancel()
        instant = true
        withTransaction(Transaction(animation: nil)) { stage = .done }
    }
}
