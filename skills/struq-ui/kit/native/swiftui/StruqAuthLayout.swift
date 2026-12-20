// struq-ui native kit (SwiftUI): StruqAuthLayout.swift
// Implements D-271 (two layouts. Split: the stage on the start side, about 55 percent, and the form column on the end side, the form at
// most 22rem wide and centred in its column on the raised surface. Full: the form centred at 24rem on the floor, the stage behind it at
// faint contrast. Below the lg breakpoint the split becomes one column with a compact stage strip on top; on a phone the form fills the
// screen, stays above the keyboard and puts its primary button in the thumb zone; an account level failure is one banner above the
// form; the first field has focus) and D-272 (the form column is what leaves to the end edge in the sign-in reveal).
// Thumb zone: the footer is a `safeAreaInset` on the bottom edge, so it rides above the keyboard; the form scrolls and dismisses the
// keyboard with the drag (`scrollDismissesKeyboard(.interactively)`). Width, not device, decides: a window of 1024pt or more splits.

import SwiftUI

struct StruqAuthLayout<Content: View, Footer: View>: View {
    let brand: StruqAuthBrand
    var title: String?
    var lead: String?
    var stageState: StruqAuthStageState
    /// A field of the form has focus: the showcase stage waits.
    var fieldFocused: Bool
    /// The account level failure, shown as one banner above the form.
    var failure: StruqAuthError?
    let content: Content
    let footer: Footer
    @Environment(\.colorScheme) private var scheme

    init(
        brand: StruqAuthBrand,
        title: String? = nil,
        lead: String? = nil,
        stageState: StruqAuthStageState = .idle,
        fieldFocused: Bool = false,
        failure: StruqAuthError? = nil,
        @ViewBuilder content: () -> Content,
        @ViewBuilder footer: () -> Footer
    ) {
        self.brand = brand
        self.title = title
        self.lead = lead
        self.stageState = stageState
        self.fieldFocused = fieldFocused
        self.failure = failure
        self.content = content()
        self.footer = footer()
    }

    private var hasFooter: Bool { Footer.self != EmptyView.self }

    var body: some View {
        GeometryReader { g in
            if g.size.width >= StruqTokens.Breakpoints.lg {
                if brand.mode == .full { fullBody(g.size) } else { splitBody(g.size) }
            } else {
                phoneBody(g.size)
            }
        }
        .struqBackground(StruqTokens.Colors.surface0)
    }

    // MARK: Pieces

    /// The title, the lead, the failure banner and the fields: the form without its primary button.
    private var formStack: some View {
        VStack(alignment: .leading, spacing: StruqTokens.Gap.section) {
            if title != nil || lead != nil {
                VStack(alignment: .leading, spacing: StruqTokens.Gap.control) {
                    if let title { Text(title).struqText(.title).accessibilityAddTraits(.isHeader) }
                    if let lead { Text(lead).struqText(.body, color: StruqTokens.Colors.inkMuted) }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            if let failure { StruqAuthBanner(error: failure) }
            content
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private func stage(compact: Bool) -> some View {
        StruqAuthStage(brand: brand, state: stageState, compact: compact, paused: fieldFocused)
    }

    // MARK: Phone and narrow windows

    private func phoneBody(_ size: CGSize) -> some View {
        ScrollView {
            VStack(spacing: 0) {
                stage(compact: true)
                formStack
                    .padding(.horizontal, StruqTokens.Space.s4)
                    .padding(.top, StruqTokens.Space.s6)
                    .padding(.bottom, StruqTokens.Space.s6)
                    .frame(maxWidth: StruqAuthMetrics.fullWidth + 2 * StruqTokens.Space.s4)
                    .frame(maxWidth: .infinity)
                    .struqRevealLeave(distance: size.width)
            }
        }
        .scrollDismissesKeyboard(.interactively)
        .safeAreaInset(edge: .bottom, spacing: 0) {
            if hasFooter {
                footer
                    .padding(.horizontal, StruqTokens.Space.s4)
                    .padding(.vertical, StruqTokens.Space.s3)
                    .frame(maxWidth: StruqAuthMetrics.fullWidth + 2 * StruqTokens.Space.s4)
                    .frame(maxWidth: .infinity)
                    .struqBackground(StruqTokens.Colors.surface0)
                    .overlay(alignment: .top) {
                        Rectangle().fill(StruqTokens.Colors.line.resolved(for: scheme)).frame(height: StruqTokens.Line.hairline)
                    }
                    .struqRevealLeave(distance: size.width)
            }
        }
        .environment(\.struqSurface, .s0)
    }

    // MARK: Split

    private func splitBody(_ size: CGSize) -> some View {
        HStack(spacing: 0) {
            stage(compact: false)
                .frame(width: size.width * 0.55)
                .frame(maxHeight: .infinity)
                .struqBackground(StruqTokens.Colors.surface0)
            ScrollView {
                VStack(alignment: .leading, spacing: StruqTokens.Gap.section) {
                    formStack
                    if hasFooter { footer }
                }
                .frame(maxWidth: StruqAuthMetrics.columnWidth)
                .padding(StruqTokens.Space.s8)
                .frame(maxWidth: .infinity, minHeight: size.height, alignment: .center)
            }
            .scrollDismissesKeyboard(.interactively)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .struqBackground(StruqTokens.Colors.surface1)
            .environment(\.struqSurface, .s1)
            .struqRevealLeave(distance: size.width * 0.45)
        }
    }

    // MARK: Full

    private func fullBody(_ size: CGSize) -> some View {
        ZStack {
            Color.clear.struqBackground(StruqTokens.Colors.surfaceFloor)
            stage(compact: false).opacity(0.6)
            ScrollView {
                VStack(alignment: .leading, spacing: StruqTokens.Gap.section) {
                    formStack
                    if hasFooter { footer }
                }
                .padding(StruqTokens.Space.s6)
                .frame(maxWidth: StruqAuthMetrics.fullWidth)
                .struqBackground(StruqTokens.Colors.surface1)
                .clipShape(RoundedRectangle(cornerRadius: StruqTokens.Radius.lg))
                .environment(\.struqSurface, .s1)
                .padding(StruqTokens.Space.s8)
                .frame(maxWidth: .infinity, minHeight: size.height, alignment: .center)
            }
            .scrollDismissesKeyboard(.interactively)
            .struqRevealLeave(distance: size.width)
        }
    }
}

extension StruqAuthLayout where Footer == EmptyView {
    init(
        brand: StruqAuthBrand,
        title: String? = nil,
        lead: String? = nil,
        stageState: StruqAuthStageState = .idle,
        fieldFocused: Bool = false,
        failure: StruqAuthError? = nil,
        @ViewBuilder content: () -> Content
    ) {
        self.init(brand: brand, title: title, lead: lead, stageState: stageState, fieldFocused: fieldFocused, failure: failure, content: content) { EmptyView() }
    }
}
