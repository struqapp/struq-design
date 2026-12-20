// struq-ui native kit (SwiftUI): StruqAuthScreens.swift
// Implements D-271 (the flow: sign in with address and password, a passkey, a magic link and SSO; sign up with a password meter;
// forgotten password; "Check je mail"; the six box one-time code that completes on the sixth digit; success; the failures wrong details,
// locked, too many tries, offline and session expired as one banner above the form), D-273 (a wrong field gets its message under it,
// nothing shakes, the form keeps every value the person typed except a wrong code) and D-167 (a success haptic on success, an error
// haptic on a wrong code). The screens are provider agnostic: they take async throwing handlers and show whatever a handler throws as
// a `StruqAuthError` (any other error becomes "offline" when it says so and "wrong details" otherwise). Wire Clerk, Firebase, Supabase or
// your own API inside the handlers; nothing here knows a provider.
// The stage answers the form: `valid` once the address is a valid address, `sent` while and after the form is sent, `valid` again when
// a handler throws. The first field takes focus when the screen appears; Enter on the last field submits.

import SwiftUI

// MARK: - Sign in

@MainActor
struct StruqSignInScreen: View {
    let brand: StruqAuthBrand
    /// Address and password. Throw a `StruqAuthError` to show a failure.
    var onSubmit: (_ email: String, _ password: String) async throws -> Void
    var onForgot: () -> Void = {}
    var onSignUp: () -> Void = {}
    /// nil hides the passkey button.
    var onPasskey: (() async throws -> Void)?
    /// nil hides the magic link option. Receives the address.
    var onMagicLink: ((_ email: String) async throws -> Void)?
    var sso: [StruqSsoProvider] = []
    var onSso: ((StruqSsoProvider) async throws -> Void)?

    @State private var email = ""
    @State private var password = ""
    @State private var emailError: String?
    @State private var passwordError: String?
    @State private var failure: StruqAuthError?
    @State private var busy = false
    @State private var sent = false
    @FocusState private var emailFocus: Bool
    @FocusState private var passwordFocus: Bool
    @Environment(\.struqTheme) private var theme

    private var stageState: StruqAuthStageState { sent ? .sent : (struqIsEmail(email) ? .valid : .idle) }

    var body: some View {
        let copy = StruqAuthStrings.of(theme.locale)
        StruqAuthLayout(
            brand: brand,
            title: copy.signInTitle,
            lead: copy.signInLead,
            stageState: stageState,
            fieldFocused: emailFocus || passwordFocus,
            failure: failure
        ) {
            VStack(alignment: .leading, spacing: StruqTokens.Gap.panel) {
                StruqAuthField(label: copy.email, text: $email, focus: $emailFocus, kind: .username, placeholder: copy.emailPlaceholder, error: emailError, submitLabel: .next) {
                    passwordFocus = true
                }
                StruqPasswordField(label: copy.password, text: $password, focus: $passwordFocus, kind: .password, error: passwordError, submitLabel: .go) {
                    submit()
                }
                StruqButton(label: copy.forgot, variant: .quiet, action: onForgot)
                if onPasskey != nil || !sso.isEmpty || onMagicLink != nil {
                    StruqAuthOrDivider()
                }
                if let onPasskey {
                    StruqButton(label: copy.passkey, glyph: "lock", variant: .secondary, fillWidth: true) {
                        run { try await onPasskey() }
                    }
                }
                if !sso.isEmpty {
                    StruqSsoButtons(providers: sso) { provider in
                        run { try await onSso?(provider) }
                    }
                }
                if let onMagicLink {
                    StruqButton(label: copy.magicLink, glyph: "mail", variant: .quiet, fillWidth: true) {
                        guard validEmail() else { return }
                        run { try await onMagicLink(email.trimmingCharacters(in: .whitespaces)) }
                    }
                }
                HStack(spacing: StruqTokens.Gap.tight) {
                    Text(copy.noAccount).struqText(.meta)
                    StruqButton(label: copy.createAccount, variant: .quiet, action: onSignUp)
                }
            }
            .disabled(busy)
        } footer: {
            StruqButton(label: copy.signIn, variant: .primary, large: true, fillWidth: true) { submit() }
                .disabled(busy)
        }
        .task {
            try? await Task.sleep(for: .milliseconds(250))
            emailFocus = true
        }
    }

    private func validEmail() -> Bool {
        let copy = StruqAuthStrings.of(theme.locale)
        let value = email.trimmingCharacters(in: .whitespaces)
        if struqIsEmail(value) { emailError = nil; return true }
        emailError = value.isEmpty ? copy.requiredField : copy.invalidEmail
        emailFocus = true
        return false
    }

    private func submit() {
        guard !busy else { return }
        let copy = StruqAuthStrings.of(theme.locale)
        passwordError = nil
        guard validEmail() else { return }
        if password.isEmpty {
            passwordError = copy.requiredField
            passwordFocus = true
            return
        }
        let address = email.trimmingCharacters(in: .whitespaces)
        run { try await onSubmit(address, password) }
    }

    /// Busy while a handler runs; whatever it throws becomes the banner; the stage settles on `sent` while it runs and after it succeeds.
    private func run(_ operation: @escaping () async throws -> Void) {
        guard !busy else { return }
        busy = true
        failure = nil
        sent = true
        Task {
            do {
                try await operation()
            } catch {
                failure = StruqAuthError.from(error)
                sent = false
            }
            busy = false
        }
    }
}

// MARK: - Sign up

@MainActor
struct StruqSignUpScreen: View {
    let brand: StruqAuthBrand
    var onSubmit: (_ email: String, _ password: String) async throws -> Void
    var onSignIn: () -> Void = {}
    var sso: [StruqSsoProvider] = []
    var onSso: ((StruqSsoProvider) async throws -> Void)?

    @State private var email = ""
    @State private var password = ""
    @State private var emailError: String?
    @State private var passwordError: String?
    @State private var failure: StruqAuthError?
    @State private var busy = false
    @State private var sent = false
    @FocusState private var emailFocus: Bool
    @FocusState private var passwordFocus: Bool
    @Environment(\.struqTheme) private var theme

    private var stageState: StruqAuthStageState { sent ? .sent : (struqIsEmail(email) ? .valid : .idle) }

    var body: some View {
        let copy = StruqAuthStrings.of(theme.locale)
        StruqAuthLayout(
            brand: brand,
            title: copy.signUpTitle,
            lead: copy.signUpLead,
            stageState: stageState,
            fieldFocused: emailFocus || passwordFocus,
            failure: failure
        ) {
            VStack(alignment: .leading, spacing: StruqTokens.Gap.panel) {
                StruqAuthField(label: copy.email, text: $email, focus: $emailFocus, kind: .email, placeholder: copy.emailPlaceholder, error: emailError, submitLabel: .next) {
                    passwordFocus = true
                }
                VStack(alignment: .leading, spacing: StruqTokens.Gap.control) {
                    StruqPasswordField(label: copy.newPassword, text: $password, focus: $passwordFocus, kind: .newPassword, error: passwordError, submitLabel: .go) {
                        submit()
                    }
                    StruqPasswordMeter(password: password)
                }
                if !sso.isEmpty {
                    StruqAuthOrDivider()
                    StruqSsoButtons(providers: sso) { provider in
                        guard !busy else { return }
                        busy = true
                        failure = nil
                        Task {
                            do { try await onSso?(provider) } catch { failure = StruqAuthError.from(error) }
                            busy = false
                        }
                    }
                }
                HStack(spacing: StruqTokens.Gap.tight) {
                    Text(copy.haveAccount).struqText(.meta)
                    StruqButton(label: copy.signIn, variant: .quiet, action: onSignIn)
                }
            }
            .disabled(busy)
        } footer: {
            StruqButton(label: copy.signUp, variant: .primary, large: true, fillWidth: true) { submit() }
                .disabled(busy)
        }
        .task {
            try? await Task.sleep(for: .milliseconds(250))
            emailFocus = true
        }
    }

    private func submit() {
        guard !busy else { return }
        let copy = StruqAuthStrings.of(theme.locale)
        let address = email.trimmingCharacters(in: .whitespaces)
        emailError = nil
        passwordError = nil
        if !struqIsEmail(address) {
            emailError = address.isEmpty ? copy.requiredField : copy.invalidEmail
            emailFocus = true
            return
        }
        if password.utf16.count < 12 {
            passwordError = copy.passwordShort
            passwordFocus = true
            return
        }
        busy = true
        failure = nil
        sent = true
        Task {
            do {
                try await onSubmit(address, password)
            } catch {
                failure = StruqAuthError.from(error)
                sent = false
            }
            busy = false
        }
    }
}

// MARK: - Forgotten password

@MainActor
struct StruqForgotPasswordScreen: View {
    let brand: StruqAuthBrand
    /// Sends the reset link to the address. On success the app shows `StruqCheckMailScreen`.
    var onSubmit: (_ email: String) async throws -> Void
    var onBack: () -> Void = {}

    @State private var email = ""
    @State private var emailError: String?
    @State private var failure: StruqAuthError?
    @State private var busy = false
    @State private var sent = false
    @FocusState private var emailFocus: Bool
    @Environment(\.struqTheme) private var theme

    private var stageState: StruqAuthStageState { sent ? .sent : (struqIsEmail(email) ? .valid : .idle) }

    var body: some View {
        let copy = StruqAuthStrings.of(theme.locale)
        StruqAuthLayout(
            brand: brand,
            title: copy.forgotTitle,
            lead: copy.forgotLead,
            stageState: stageState,
            fieldFocused: emailFocus,
            failure: failure
        ) {
            VStack(alignment: .leading, spacing: StruqTokens.Gap.panel) {
                StruqAuthField(label: copy.email, text: $email, focus: $emailFocus, kind: .username, placeholder: copy.emailPlaceholder, error: emailError, submitLabel: .send) {
                    submit()
                }
                StruqButton(label: copy.backToSignIn, variant: .quiet, action: onBack)
            }
            .disabled(busy)
        } footer: {
            StruqButton(label: copy.sendResetLink, variant: .primary, large: true, fillWidth: true) { submit() }
                .disabled(busy)
        }
        .task {
            try? await Task.sleep(for: .milliseconds(250))
            emailFocus = true
        }
    }

    private func submit() {
        guard !busy else { return }
        let copy = StruqAuthStrings.of(theme.locale)
        let address = email.trimmingCharacters(in: .whitespaces)
        emailError = nil
        if !struqIsEmail(address) {
            emailError = address.isEmpty ? copy.requiredField : copy.invalidEmail
            emailFocus = true
            return
        }
        busy = true
        failure = nil
        sent = true
        Task {
            do {
                try await onSubmit(address)
            } catch {
                failure = StruqAuthError.from(error)
                sent = false
            }
            busy = false
        }
    }
}

// MARK: - Check je mail

@MainActor
struct StruqCheckMailScreen: View {
    let brand: StruqAuthBrand
    let email: String
    /// Sends the mail again. The countdown (30 seconds) is the screen's.
    var onResend: () async throws -> Void = {}
    var onChangeAddress: () -> Void = {}
    /// nil opens the system mail app.
    var onOpenMail: (() -> Void)?
    @State private var failure: StruqAuthError?
    @Environment(\.struqTheme) private var theme

    var body: some View {
        let copy = StruqAuthStrings.of(theme.locale)
        StruqAuthLayout(brand: brand, title: copy.checkMailTitle, stageState: .sent, failure: failure) {
            StruqCheckMailNotice(
                email: email,
                onResend: {
                    failure = nil
                    Task {
                        do { try await onResend() } catch { failure = StruqAuthError.from(error) }
                    }
                },
                onChangeAddress: onChangeAddress
            )
        } footer: {
            StruqButton(label: copy.openMail, glyph: "mail", variant: .primary, large: true, fillWidth: true) {
                if let onOpenMail { onOpenMail() } else { struqOpenMailApp() }
            }
        }
    }
}

// MARK: - One-time code

@MainActor
struct StruqCodeScreen: View {
    let brand: StruqAuthBrand
    /// The address the code went to, shown in strong.
    let email: String
    /// Called with the six digits when the sixth is typed or pasted. Throw `StruqAuthError(kind: .wrong)` for a wrong code.
    var onSubmit: (_ code: String) async throws -> Void
    var onResend: () async throws -> Void = {}
    var onChangeAddress: () -> Void = {}

    @State private var code = ""
    @State private var codeError: String?
    @State private var failure: StruqAuthError?
    @State private var busy = false
    @FocusState private var focus: Bool
    @Environment(\.struqTheme) private var theme

    var body: some View {
        let copy = StruqAuthStrings.of(theme.locale)
        StruqAuthLayout(
            brand: brand,
            title: copy.codeTitle,
            stageState: busy ? .sent : .valid,
            fieldFocused: focus,
            failure: failure
        ) {
            VStack(alignment: .leading, spacing: StruqTokens.Gap.panel) {
                VStack(alignment: .leading, spacing: StruqTokens.Gap.tight) {
                    Text(copy.codeLead).struqText(.body, color: StruqTokens.Colors.inkMuted)
                    Text(email).struqText(.strong).lineLimit(2)
                }
                .accessibilityElement(children: .combine)
                StruqOtpField(code: $code, focus: $focus, error: codeError) { digits in
                    complete(digits)
                }
                if busy {
                    Text(copy.codeSending).struqText(.meta)
                }
                StruqResendButton {
                    failure = nil
                    Task {
                        do { try await onResend() } catch { failure = StruqAuthError.from(error) }
                    }
                }
                StruqButton(label: copy.changeAddress, variant: .quiet, action: onChangeAddress)
            }
        }
        .onChange(of: code) { _, now in
            if !now.isEmpty { codeError = nil }
        }
        .task {
            try? await Task.sleep(for: .milliseconds(250))
            focus = true
        }
    }

    private func complete(_ digits: String) {
        guard !busy else { return }
        let copy = StruqAuthStrings.of(theme.locale)
        busy = true
        failure = nil
        codeError = nil
        Task {
            do {
                try await onSubmit(digits)
            } catch {
                let e = StruqAuthError.from(error)
                // A wrong code clears and names the cause; every other failure is the banner. The person types again either way.
                code = ""
                if e.kind == .wrong { codeError = copy.codeWrong } else { failure = e }
                StruqHaptics.play(.error)
                focus = true
            }
            busy = false
        }
    }
}

// MARK: - Success

enum StruqAuthSuccessKind { case signIn, signUp, reset }

private struct StruqSuccessCheck: Shape {
    func path(in rect: CGRect) -> Path {
        var p = Path()
        p.move(to: CGPoint(x: rect.minX + rect.width * 0.30, y: rect.minY + rect.height * 0.52))
        p.addLine(to: CGPoint(x: rect.minX + rect.width * 0.45, y: rect.minY + rect.height * 0.66))
        p.addLine(to: CGPoint(x: rect.minX + rect.width * 0.72, y: rect.minY + rect.height * 0.36))
        return p
    }
}

/// The success screen: the mark draws in 240ms and the success haptic fires once. Put it where the form was when the session
/// turns signed in; inside `StruqSignInReveal` the reveal takes over from here.
@MainActor
struct StruqAuthSuccess: View {
    let brand: StruqAuthBrand
    var kind: StruqAuthSuccessKind = .signIn
    /// false when the container already played the success haptic.
    var haptic = true
    @State private var drawn = 0.0
    @Environment(\.struqTheme) private var theme
    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        let copy = StruqAuthStrings.of(theme.locale)
        let title: String = switch kind {
        case .signIn: copy.successSignIn
        case .signUp: copy.successSignUp
        case .reset: copy.successReset
        }
        let ink = StruqTokens.Colors.ok.resolved(for: scheme)
        StruqAuthLayout(brand: brand, stageState: .sent) {
            VStack(spacing: StruqTokens.Gap.panel) {
                ZStack {
                    Circle()
                        .trim(from: 0, to: drawn)
                        .stroke(ink, style: StrokeStyle(lineWidth: 2.5, lineCap: .round, lineJoin: .round))
                        .rotationEffect(.degrees(-90))
                        .padding(2)
                    StruqSuccessCheck()
                        .trim(from: 0, to: drawn)
                        .stroke(ink, style: StrokeStyle(lineWidth: 2.5, lineCap: .round, lineJoin: .round))
                }
                .frame(width: StruqTokens.Space.s16, height: StruqTokens.Space.s16)
                .accessibilityHidden(true)
                Text(title)
                    .struqText(.title)
                    .multilineTextAlignment(.center)
                    .accessibilityAddTraits(.isHeader)
                Text(copy.successLead)
                    .struqText(.body, color: StruqTokens.Colors.inkMuted)
                    .multilineTextAlignment(.center)
            }
            .frame(maxWidth: .infinity)
            .padding(.vertical, StruqTokens.Space.s8)
        }
        .onAppear {
            if haptic { StruqHaptics.play(.success) }
            withAnimation(reduceMotion ? StruqTokens.Motion.reducedFade : StruqTokens.Motion.standard(0.24)) { drawn = 1 }
        }
    }
}
