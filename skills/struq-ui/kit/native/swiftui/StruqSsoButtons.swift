// struq-ui native kit (SwiftUI): StruqSsoButtons.swift
// Implements D-271 (SSO buttons with brand marks, under the form or above it, each a full width secondary button "Doorgaan met
// Google"; the divider reads "of"). The brand mark is a plain image asset the app supplies in its own asset catalog, drawn as it is
// (original rendering, never tinted); the kit ships no brand marks. Each button is 44pt or taller (D-063) and names its provider for a
// screen reader.

import SwiftUI

struct StruqSsoProvider: Identifiable {
    let id: String
    /// "Google", "Apple", "Microsoft": the word after "Doorgaan met".
    let name: String
    /// The asset name of the brand mark in the app's catalog.
    let mark: String
}

struct StruqSsoButtons: View {
    let providers: [StruqSsoProvider]
    let action: (StruqSsoProvider) -> Void
    @Environment(\.struqTheme) private var theme
    @Environment(\.isEnabled) private var enabled

    var body: some View {
        let copy = StruqAuthStrings.of(theme.locale)
        VStack(spacing: StruqTokens.Gap.control) {
            ForEach(providers) { provider in
                Button { action(provider) } label: {
                    HStack(spacing: StruqTokens.Gap.row) {
                        Image(provider.mark)
                            .renderingMode(.original)
                            .resizable()
                            .scaledToFit()
                            .frame(width: StruqTokens.IconSize.xl, height: StruqTokens.IconSize.xl)
                            .accessibilityHidden(true)
                        Text(copy.continueWith(provider.name))
                            .struqText(.strong, color: enabled ? StruqTokens.Colors.ink : StruqTokens.Colors.inkDisabled)
                            .lineLimit(1)
                    }
                    .padding(.horizontal, StruqTokens.Space.s4)
                    .frame(maxWidth: .infinity, minHeight: max(StruqMetrics.minTarget, theme.density.control))
                    .contentShape(Rectangle())
                }
                .buttonStyle(StruqButtonStyle(variant: .secondary, danger: false, enabled: enabled))
                .accessibilityLabel(copy.continueWith(provider.name))
            }
        }
    }
}

/// A hairline, the word "of" and a hairline: separates the password form from the other ways in.
struct StruqAuthOrDivider: View {
    @Environment(\.struqTheme) private var theme
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        let line = StruqTokens.Colors.line.resolved(for: scheme)
        HStack(spacing: StruqTokens.Gap.row) {
            Rectangle().fill(line).frame(height: StruqTokens.Line.hairline)
            Text(StruqAuthStrings.of(theme.locale).or).struqText(.meta, color: StruqTokens.Colors.inkFaint)
            Rectangle().fill(line).frame(height: StruqTokens.Line.hairline)
        }
        .accessibilityHidden(true)
    }
}
