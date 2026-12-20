// struq-ui native kit (SwiftUI): StruqAuthNotice.swift
// Implements D-271 (an account level failure is ONE banner above the form that names cause and fix: wrong details, locked with the time
// to wait, too many tries, offline, session expired; "Check je mail": the address in strong, a resend with a countdown, change the
// address, and on a phone open the mail app), D-029 (a glyph and words, never colour alone), D-273 (no shake, no motion on a failure)
// and D-141 (no exclamation marks). The banner is announced to VoiceOver when it appears.

import SwiftUI
#if canImport(UIKit)
import UIKit
#elseif canImport(AppKit)
import AppKit
#endif

/// Opens the system mail app: the inbox on iOS (`message://`), a new message window on the Mac (`mailto:`).
@MainActor
func struqOpenMailApp() {
    #if canImport(UIKit)
    if let url = URL(string: "message://") { UIApplication.shared.open(url) }
    #elseif canImport(AppKit)
    if let url = URL(string: "mailto:") { NSWorkspace.shared.open(url) }
    #endif
}

struct StruqAuthBanner: View {
    let error: StruqAuthError
    @Environment(\.struqTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    @Environment(\.struqSurface) private var surface

    private var glyph: String {
        switch error.kind {
        case .wrong: "error"
        case .locked: "lock"
        case .tooMany: "timer"
        case .offline: "offline"
        case .expired: "history"
        }
    }

    private var tone: StruqTone {
        switch error.kind {
        case .wrong, .locked, .tooMany: .danger
        case .offline, .expired: .warn
        }
    }

    var body: some View {
        let copy = StruqAuthStrings.of(theme.locale)
        let title = copy.failureTitle(error.kind)
        let message = copy.failureBody(error.kind, minutes: error.minutes)
        HStack(alignment: .top, spacing: StruqTokens.Gap.row) {
            StruqGlyph(name: glyph, size: .lg, color: tone.ink)
                .padding(.top, 2)
            VStack(alignment: .leading, spacing: StruqTokens.Gap.tight) {
                Text(title).struqText(.strong)
                Text(message).struqText(.body, color: StruqTokens.Colors.inkMuted)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .padding(StruqTokens.Space.s4)
        .background(tone.ink.mixed(with: surface.colour, 0.9, scheme: scheme), in: RoundedRectangle(cornerRadius: StruqTokens.Radius.md))
        .accessibilityElement(children: .combine)
        .onAppear { AccessibilityNotification.Announcement("\(title). \(message)").post() }
    }
}

/// "Opnieuw sturen over 29 s", then "Opnieuw sturen". Starts at 30 seconds and starts again after each resend. `onResend` is the app's
/// own send; the button only counts.
@MainActor
struct StruqResendButton: View {
    var onResend: () -> Void
    @State private var remaining = StruqAuthMetrics.resendSeconds
    @State private var round = 0
    @State private var sent = false
    @Environment(\.struqTheme) private var theme

    var body: some View {
        let copy = StruqAuthStrings.of(theme.locale)
        VStack(alignment: .leading, spacing: StruqTokens.Gap.tight) {
            StruqButton(label: remaining > 0 ? copy.resendIn(remaining) : copy.resend, variant: .quiet) {
                onResend()
                sent = true
                round += 1
            }
            .disabled(remaining > 0)
            if sent && remaining > 0 {
                Text(copy.resent).struqText(.meta, color: StruqTokens.Colors.ok)
            }
        }
        .task(id: round) {
            remaining = StruqAuthMetrics.resendSeconds
            while remaining > 0 {
                try? await Task.sleep(for: .seconds(1))
                if Task.isCancelled { return }
                remaining -= 1
            }
        }
    }
}

/// The body of "Check je mail": where the link went (the address in strong), what to do next, resend, and change the address.
/// "Open mail" is the primary button the screen puts in the footer.
struct StruqCheckMailNotice: View {
    let email: String
    var onResend: () -> Void
    var onChangeAddress: () -> Void
    @Environment(\.struqTheme) private var theme

    var body: some View {
        let copy = StruqAuthStrings.of(theme.locale)
        VStack(alignment: .leading, spacing: StruqTokens.Gap.panel) {
            VStack(alignment: .leading, spacing: StruqTokens.Gap.tight) {
                Text(copy.checkMailLead).struqText(.body, color: StruqTokens.Colors.inkMuted)
                Text(email).struqText(.strong).lineLimit(2)
            }
            .accessibilityElement(children: .combine)
            Text(copy.checkMailNext).struqText(.meta)
            VStack(alignment: .leading, spacing: StruqTokens.Gap.control) {
                StruqResendButton(onResend: onResend)
                StruqButton(label: copy.changeAddress, variant: .quiet, action: onChangeAddress)
            }
        }
    }
}
