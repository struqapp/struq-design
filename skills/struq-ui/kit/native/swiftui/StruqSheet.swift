// struq-ui native kit (SwiftUI): StruqSheet.swift
// Implements D-162 and D-183 on top of the system sheet: detents medium and large, the grabber, a tap outside or a drag down
// dismisses, a visible Close button, and a dirty sheet asks before it closes (the swipe and the scrim tap are switched off while it is
// dirty, the Close button asks). D-106: a platform component keeps the system's motion, so the drag thresholds, the rubber band and the
// release spring are the system's; the canon numbers (96 points or a quarter of the height, 0.5 points per ms, 0.22 band capped at 48)
// are what the React Native and Compose kits implement by hand. D-040: the sheet is a float: one surface step, no shadow. Focus goes
// back to the control that opened it by itself.
//
//   .struqSheet(isPresented: $open, title: "Filters", dirty: edited) { FilterForm() }

import SwiftUI

struct StruqSheetBody<Content: View, Footer: View>: View {
    @Binding var isPresented: Bool
    let title: String
    var description: String?
    var detents: Set<PresentationDetent>
    var dirty: Bool
    @ViewBuilder var content: () -> Content
    @ViewBuilder var footer: () -> Footer
    @Environment(\.struqTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    @State private var asking = false

    var body: some View {
        let copy = StruqCopy.of(theme.locale)
        VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .top, spacing: StruqTokens.Gap.control) {
                VStack(alignment: .leading, spacing: StruqTokens.Gap.tight) {
                    Text(title).struqText(.heading).accessibilityAddTraits(.isHeader)
                    if let description { Text(description).struqText(.meta) }
                }
                .padding(.top, StruqTokens.Space.s1)
                Spacer(minLength: 0)
                StruqIconButton(glyph: "close", label: copy.close) {
                    if dirty { asking = true } else { isPresented = false }
                }
            }
            .padding(.top, StruqTokens.Space.s4)
            .padding(.horizontal, StruqTokens.Space.s4)
            .padding(.bottom, StruqTokens.Space.s2)
            content()
                .padding(.horizontal, StruqTokens.Space.s4)
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            if Footer.self != EmptyView.self { footerBar }
        }
        .environment(\.struqSurface, .float)
        .frame(maxWidth: StruqTokens.Shell.sheetMaxWidth)
        .presentationDetents(detents)
        .presentationDragIndicator(.visible)
        .presentationCornerRadius(StruqTokens.Radius.lg)
        .presentationBackground(StruqSurface.float.colour.resolved(for: scheme))
        .interactiveDismissDisabled(dirty)
        .accessibilityAction(.escape) { if dirty { asking = true } else { isPresented = false } }
        .confirmationDialog(copy.discardCause, isPresented: $asking, titleVisibility: .visible) {
            Button(copy.discard, role: .destructive) { isPresented = false }
            Button(copy.keepEditing, role: .cancel) {}
        }
    }

    private var footerBar: some View {
        HStack(spacing: StruqTokens.Gap.control) { Spacer(minLength: 0); footer() }
            .padding(StruqTokens.Space.s4)
            .overlay(alignment: .top) { Rectangle().fill(StruqTokens.Colors.line.resolved(for: scheme)).frame(height: StruqTokens.Line.hairline) }
    }
}

extension View {
    func struqSheet<Content: View, Footer: View>(
        isPresented: Binding<Bool>,
        title: String,
        description: String? = nil,
        detents: Set<PresentationDetent> = [.medium, .large],
        dirty: Bool = false,
        @ViewBuilder content: @escaping () -> Content,
        @ViewBuilder footer: @escaping () -> Footer
    ) -> some View {
        sheet(isPresented: isPresented) {
            StruqSheetBody(isPresented: isPresented, title: title, description: description, detents: detents, dirty: dirty, content: content, footer: footer)
        }
    }

    func struqSheet<Content: View>(
        isPresented: Binding<Bool>,
        title: String,
        description: String? = nil,
        detents: Set<PresentationDetent> = [.medium, .large],
        dirty: Bool = false,
        @ViewBuilder content: @escaping () -> Content
    ) -> some View {
        struqSheet(isPresented: isPresented, title: title, description: description, detents: detents, dirty: dirty, content: content, footer: { EmptyView() })
    }
}
