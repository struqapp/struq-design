// struq-ui native kit (SwiftUI): StruqAuthFields.swift
// Implements D-271 (fields carry the right autofill: username, password, new password and one-time code, through textContentType; the
// first field has focus; Enter submits; an error sits under its field and names cause and fix; the password meter and the six box
// one-time code, where a paste fills all boxes and the sixth digit completes), D-029 (the meter says its level with a glyph and a word,
// never colour alone), D-273 (a wrong field gets the danger ground and its message, nothing shakes, and the form keeps what was typed
// except a wrong code) and D-063 (a field is at least 44pt tall). Input text is 16pt or more on a touch screen (type.fieldCoarseSize).
// The one-time code is ONE hidden text field behind six boxes, which is what lets the system offer the SMS code and lets a paste land
// in every box at once.
// Apple's names: textContentType(.username / .emailAddress / .password / .newPassword / .oneTimeCode), submitLabel, focused,
// textInputAutocapitalization, autocorrectionDisabled.

import SwiftUI

/// What a field is for. It sets the autofill type, the keyboard and the capitalisation.
enum StruqAuthFieldKind { case username, email, password, newPassword, oneTimeCode }

private struct StruqAutofill: ViewModifier {
    let kind: StruqAuthFieldKind

    func body(content: Content) -> some View {
        #if os(iOS)
        content
            .textContentType(contentType)
            .keyboardType(keyboard)
            .textInputAutocapitalization(.never)
            .autocorrectionDisabled()
        #else
        content.autocorrectionDisabled()
        #endif
    }

    #if os(iOS)
    private var contentType: UITextContentType {
        switch kind {
        case .username: .username
        case .email: .emailAddress
        case .password: .password
        case .newPassword: .newPassword
        case .oneTimeCode: .oneTimeCode
        }
    }

    private var keyboard: UIKeyboardType {
        switch kind {
        case .username, .email: .emailAddress
        case .oneTimeCode: .numberPad
        case .password, .newPassword: .default
        }
    }
    #endif
}

/// The text of an input: 16pt or more, the ink role, scaled with Dynamic Type.
private struct StruqFieldFont: ViewModifier {
    @ScaledMetric(relativeTo: .body) private var size: CGFloat = StruqTokens.Typography.fieldCoarseSize
    @Environment(\.colorScheme) private var scheme
    @Environment(\.struqTheme) private var theme

    func body(content: Content) -> some View {
        content
            .font(struqFont(.body, size: size, dark: scheme == .dark, variable: theme.variableFont))
            .foregroundStyle(StruqTokens.Colors.ink.resolved(for: scheme))
    }
}

/// The label, the box and the error under it. The box is the other surface of the one it sits on, so it reads as an input.
private struct StruqFieldShell<Field: View>: View {
    let label: String
    var error: String?
    var focused: Bool
    var accessory: AnyView?
    let field: Field
    @Environment(\.colorScheme) private var scheme
    @Environment(\.struqSurface) private var surface
    @Environment(\.struqTheme) private var theme

    init(label: String, error: String?, focused: Bool, accessory: AnyView? = nil, @ViewBuilder field: () -> Field) {
        self.label = label
        self.error = error
        self.focused = focused
        self.accessory = accessory
        self.field = field()
    }

    var body: some View {
        let inputSurface: StruqSurface = surface == .s0 ? .s1 : .s0
        let ground: Color = error != nil
            ? StruqTokens.Colors.danger.mixed(with: surface.colour, 0.92, scheme: scheme)
            : inputSurface.colour.resolved(for: scheme)
        let edge: Color = error != nil
            ? StruqTokens.Colors.danger.resolved(for: scheme)
            : (focused ? StruqTokens.Colors.focus.resolved(for: scheme) : StruqTokens.Colors.lineControl.resolved(for: scheme))
        VStack(alignment: .leading, spacing: StruqTokens.Gap.tight) {
            HStack(spacing: StruqTokens.Gap.control) {
                Text(label).struqText(.label).accessibilityHidden(true)
                Spacer(minLength: 0)
                if let accessory { accessory }
            }
            field
                .padding(.horizontal, StruqTokens.Space.s3)
                .frame(minHeight: max(StruqMetrics.minTarget, theme.density.control))
                .background(ground, in: RoundedRectangle(cornerRadius: StruqTokens.Radius.sm))
                .overlay(
                    RoundedRectangle(cornerRadius: StruqTokens.Radius.sm)
                        .strokeBorder(edge, lineWidth: (focused || error != nil) ? StruqTokens.Line.focus : StruqTokens.Line.hairline)
                )
            if let error {
                StruqFieldError(message: error)
            }
        }
    }
}

/// The message under a field: a glyph and the cause with the fix, in the danger ink.
struct StruqFieldError: View {
    let message: String

    var body: some View {
        HStack(alignment: .top, spacing: StruqTokens.Gap.tight) {
            StruqGlyph(name: "error", size: .sm, color: StruqTokens.Colors.danger)
                .padding(.top, 2)
            Text(message).struqText(.meta, color: StruqTokens.Colors.danger)
        }
        .accessibilityElement(children: .combine)
    }
}

/// A text field for an address or a name. Give it its own `@FocusState private var focus: Bool` and pass `$focus`.
struct StruqAuthField: View {
    let label: String
    @Binding var text: String
    var focus: FocusState<Bool>.Binding
    var kind: StruqAuthFieldKind = .email
    var placeholder = ""
    var error: String?
    var submitLabel: SubmitLabel = .next
    var onSubmit: () -> Void = {}

    var body: some View {
        StruqFieldShell(label: label, error: error, focused: focus.wrappedValue) {
            TextField(placeholder, text: $text)
                .modifier(StruqAutofill(kind: kind))
                .submitLabel(submitLabel)
                .focused(focus)
                .onSubmit(onSubmit)
                .modifier(StruqFieldFont())
                .accessibilityLabel(label)
        }
    }
}

/// A password field with a show toggle in the label row. `kind` is `.password` for a sign in and `.newPassword` for a sign up.
struct StruqPasswordField: View {
    let label: String
    @Binding var text: String
    var focus: FocusState<Bool>.Binding
    var kind: StruqAuthFieldKind = .password
    var error: String?
    var submitLabel: SubmitLabel = .go
    var onSubmit: () -> Void = {}
    @State private var shown = false
    @Environment(\.struqTheme) private var theme

    private func decorated(_ field: some View) -> some View {
        field
            .modifier(StruqAutofill(kind: kind))
            .submitLabel(submitLabel)
            .focused(focus)
            .onSubmit(onSubmit)
            .modifier(StruqFieldFont())
            .accessibilityLabel(label)
    }

    var body: some View {
        let copy = StruqAuthStrings.of(theme.locale)
        let toggle = Button {
            shown.toggle()
            // Swapping the field drops its focus; give it back so the keyboard stays.
            Task { @MainActor in focus.wrappedValue = true }
        } label: {
            Text(shown ? copy.hidePassword : copy.showPassword)
                .struqText(.meta, color: StruqTokens.Colors.inkMuted)
                .frame(minHeight: StruqMetrics.minTarget)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(shown ? copy.hidePassword : copy.showPassword)
        StruqFieldShell(label: label, error: error, focused: focus.wrappedValue, accessory: AnyView(toggle)) {
            if shown {
                decorated(TextField("", text: $text))
            } else {
                decorated(SecureField("", text: $text))
            }
        }
    }
}

/// Four segments and a word: the glyph and the word carry the level, the colour only repeats it (D-029).
struct StruqPasswordMeter: View {
    let password: String
    @Environment(\.colorScheme) private var scheme
    @Environment(\.struqTheme) private var theme

    var body: some View {
        let copy = StruqAuthStrings.of(theme.locale)
        let level = struqPasswordLevel(password)
        let tone: StruqTone = level <= 1 ? .danger : (level == 2 ? .warn : .ok)
        let glyph = level <= 1 ? "error" : (level == 2 ? "warning" : "check")
        let ink = tone.ink
        VStack(alignment: .leading, spacing: StruqTokens.Gap.control) {
            HStack(spacing: StruqTokens.Gap.tight) {
                ForEach(1...4, id: \.self) { i in
                    Capsule()
                        .fill(i <= level ? ink.resolved(for: scheme) : StruqTokens.Colors.mutedFill.resolved(for: scheme))
                        .frame(height: StruqTokens.Space.s1)
                }
            }
            if level > 0 {
                HStack(spacing: StruqTokens.Gap.tight) {
                    StruqGlyph(name: glyph, size: .sm, color: ink)
                    Text("\(copy.strengthLabel): \(copy.strength(level))").struqText(.meta, color: ink)
                }
            } else {
                Text(copy.passwordRule).struqText(.meta, color: StruqTokens.Colors.inkFaint)
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(copy.strengthLabel)
        .accessibilityValue(level > 0 ? copy.strength(level) : copy.passwordRule)
    }
}

/// Six boxes over one hidden text field. A paste fills every box; the sixth digit calls `onComplete` once. The caller clears `code`
/// after a wrong code and passes `error`.
struct StruqOtpField: View {
    @Binding var code: String
    var focus: FocusState<Bool>.Binding
    var error: String?
    var onComplete: (String) -> Void
    @Environment(\.colorScheme) private var scheme
    @Environment(\.struqSurface) private var surface
    @Environment(\.struqTheme) private var theme

    private let length = StruqAuthMetrics.codeLength
    private let boxHeight: CGFloat = 52

    var body: some View {
        let copy = StruqAuthStrings.of(theme.locale)
        let digits = Array(code)
        let active = min(digits.count, length - 1)
        let inputSurface: StruqSurface = surface == .s0 ? .s1 : .s0
        VStack(alignment: .leading, spacing: StruqTokens.Gap.control) {
            ZStack {
                HStack(spacing: StruqTokens.Gap.control) {
                    ForEach(0..<length, id: \.self) { i in
                        let isActive = focus.wrappedValue && i == active
                        Text(i < digits.count ? String(digits[i]) : "")
                            .struqText(.figure)
                            .frame(maxWidth: .infinity)
                            .frame(height: boxHeight)
                            .background(
                                error != nil ? StruqTokens.Colors.danger.mixed(with: surface.colour, 0.92, scheme: scheme) : inputSurface.colour.resolved(for: scheme),
                                in: RoundedRectangle(cornerRadius: StruqTokens.Radius.sm)
                            )
                            .overlay(
                                RoundedRectangle(cornerRadius: StruqTokens.Radius.sm)
                                    .strokeBorder(
                                        error != nil ? StruqTokens.Colors.danger.resolved(for: scheme) : (isActive ? StruqTokens.Colors.focus.resolved(for: scheme) : StruqTokens.Colors.lineControl.resolved(for: scheme)),
                                        lineWidth: (isActive || error != nil) ? StruqTokens.Line.focus : StruqTokens.Line.hairline
                                    )
                            )
                    }
                }
                .accessibilityHidden(true)
                TextField("", text: $code)
                    .modifier(StruqAutofill(kind: .oneTimeCode))
                    .focused(focus)
                    .textFieldStyle(.plain)
                    .foregroundStyle(Color.clear)
                    .tint(Color.clear)
                    .frame(maxWidth: .infinity)
                    .frame(height: boxHeight)
                    .accessibilityLabel(copy.codeField)
                    .onChange(of: code) { _, raw in normalise(raw) }
            }
            if let error { StruqFieldError(message: error) }
        }
    }

    private func normalise(_ raw: String) {
        let digits = String(raw.filter { $0.isASCII && $0.isNumber }.prefix(length))
        // Setting `code` runs this again with clean digits; completion happens on that pass, so it fires once.
        if digits != raw {
            code = digits
            return
        }
        if digits.count == length { onComplete(digits) }
    }
}
