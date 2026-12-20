// struq-ui native kit (SwiftUI): StruqAuthCopy.swift
// The words the auth screens print, nl first (D-143, D-174, D-271), the failure model and two small rules shared by every auth view.
// Errors name the cause and the fix and sit under their field; an account level failure is one banner above the form. No dashes, no
// exclamation marks (D-141). The strings are the ones in react-native/authCopy.ts and compose/StruqAuthCopy.kt: change one, change
// all three. `nextSlide` is the one string only the native showcase stage needs (a button that stands in for the timer).

import Foundation

/// The account level failures of D-271. `locked` carries the time to wait in `StruqAuthError.minutes`.
enum StruqAuthFailure: Hashable { case wrong, locked, tooMany, offline, expired }

/// What an auth handler throws. The screens show it as the banner above the form (or under the code for a wrong code).
struct StruqAuthError: Error {
    let kind: StruqAuthFailure
    var minutes: Int?

    /// Any other error becomes the nearest honest failure: no connection for a URL error that says so, otherwise wrong details.
    static func from(_ error: Error) -> StruqAuthError {
        if let e = error as? StruqAuthError { return e }
        if let url = error as? URLError {
            switch url.code {
            case .notConnectedToInternet, .networkConnectionLost, .timedOut, .cannotConnectToHost, .cannotFindHost, .dataNotAllowed:
                return StruqAuthError(kind: .offline)
            default:
                break
            }
        }
        return StruqAuthError(kind: .wrong)
    }
}

/// Numbers every auth view shares.
enum StruqAuthMetrics {
    /// The one-time code length.
    static let codeLength = 6
    /// The resend countdown in seconds.
    static let resendSeconds = 30
    /// A slide of the showcase stays this long (D-274).
    static let slideSeconds: TimeInterval = 7
    /// The ink of the stage: the app's own tiles, faint. The same value is the tile's start contrast in the reveal.
    static let faint = 0.5
    /// Form column widths in points: 22rem and 24rem (D-271).
    static let columnWidth: CGFloat = 352
    static let fullWidth: CGFloat = 384
}

/// Password strength 0 to 4 (0 only for an empty field). The same rule as authCopy.ts `passwordLevel`.
func struqPasswordLevel(_ password: String) -> Int {
    let len = password.utf16.count
    if len == 0 { return 0 }
    var lower = false, upper = false, digit = false, other = false
    for scalar in password.unicodeScalars {
        switch scalar.value {
        case 97...122: lower = true
        case 65...90: upper = true
        case 48...57: digit = true
        default: other = true
        }
    }
    let classes = [lower, upper, digit, other].filter { $0 }.count
    var points = 0
    if len >= 8 { points += 1 }
    if len >= 12 { points += 1 }
    if classes >= 3 { points += 1 }
    if len >= 16 && classes >= 2 { points += 1 }
    return max(1, points)
}

/// A syntactic check only: one at sign, something on both sides, a dot in the domain. The server decides if it exists.
/// The same pattern as authCopy.ts `isEmail`.
func struqIsEmail(_ value: String) -> Bool {
    let trimmed = value.trimmingCharacters(in: .whitespacesAndNewlines)
    return trimmed.range(of: "^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$", options: .regularExpression) != nil
}

struct StruqAuthStrings {
    let locale: StruqLocale

    static func of(_ locale: StruqLocale) -> StruqAuthStrings { StruqAuthStrings(locale: locale) }

    private func t(_ nl: String, _ en: String) -> String { locale == .nl ? nl : en }

    var signInTitle: String { t("Inloggen", "Sign in") }
    var signInLead: String { t("Welkom terug. Log in om verder te gaan.", "Welcome back. Sign in to continue.") }
    var signUpTitle: String { t("Account maken", "Create account") }
    var signUpLead: String { t("Een paar gegevens en je kunt beginnen.", "A few details and you can start.") }
    var forgotTitle: String { t("Wachtwoord vergeten", "Forgot password") }
    var forgotLead: String { t("Vul je e-mailadres in. We sturen een link om een nieuw wachtwoord te kiezen.", "Enter your email address. We send a link to choose a new password.") }
    var email: String { t("E-mailadres", "Email address") }
    var emailPlaceholder: String { t("naam@bedrijf.nl", "name@company.com") }
    var password: String { t("Wachtwoord", "Password") }
    var newPassword: String { t("Nieuw wachtwoord", "New password") }
    var showPassword: String { t("Toon wachtwoord", "Show password") }
    var hidePassword: String { t("Verberg wachtwoord", "Hide password") }
    var signIn: String { t("Inloggen", "Sign in") }
    var signUp: String { t("Account maken", "Create account") }
    var sendResetLink: String { t("Stuur link", "Send link") }
    var passkey: String { t("Inloggen met passkey", "Sign in with a passkey") }
    var magicLink: String { t("Mail me een inloglink", "Email me a sign in link") }
    var or: String { t("of", "or") }
    func continueWith(_ provider: String) -> String { t("Doorgaan met \(provider)", "Continue with \(provider)") }
    var noAccount: String { t("Nog geen account?", "No account yet?") }
    var createAccount: String { t("Maak er een", "Create one") }
    var haveAccount: String { t("Al een account?", "Already have an account?") }
    var forgot: String { t("Wachtwoord vergeten?", "Forgot password?") }
    var backToSignIn: String { t("Terug naar inloggen", "Back to sign in") }
    var strengthLabel: String { t("Sterkte", "Strength") }
    /// The word for a level 1 to 4. Level 0 has none.
    func strength(_ level: Int) -> String {
        let words = locale == .nl ? ["Zwak", "Matig", "Goed", "Sterk"] : ["Weak", "Fair", "Good", "Strong"]
        return words[min(max(level, 1), 4) - 1]
    }
    var passwordRule: String { t("Minstens 12 tekens. Een zin werkt goed.", "At least 12 characters. A sentence works well.") }
    var checkMailTitle: String { t("Check je mail", "Check your mail") }
    var checkMailLead: String { t("We stuurden een link naar", "We sent a link to") }
    var checkMailNext: String { t("Open de link om door te gaan. Zie je niets, kijk dan ook in je spam.", "Open the link to continue. If you see nothing, look in your spam folder too.") }
    var resend: String { t("Opnieuw sturen", "Send again") }
    func resendIn(_ seconds: Int) -> String { t("Opnieuw sturen over \(seconds) s", "Send again in \(seconds) s") }
    var resent: String { t("Nieuwe mail onderweg", "A new mail is on its way") }
    var changeAddress: String { t("Ander adres gebruiken", "Use another address") }
    var openMail: String { t("Open mail", "Open mail") }
    var codeTitle: String { t("Voer je code in", "Enter your code") }
    var codeLead: String { t("We stuurden een code van zes cijfers naar", "We sent a six digit code to") }
    func codeBox(_ index: Int, _ count: Int) -> String { t("Cijfer \(index) van \(count)", "Digit \(index) of \(count)") }
    var codeField: String { t("Code van zes cijfers", "Six digit code") }
    var codeWrong: String { t("Die code klopt niet. Controleer de mail of vraag een nieuwe code aan.", "That code is not right. Check the mail or ask for a new code.") }
    var codeSending: String { t("Code controleren", "Checking the code") }
    var successSignIn: String { t("Je bent ingelogd", "You are signed in") }
    var successSignUp: String { t("Je account staat klaar", "Your account is ready") }
    var successReset: String { t("Je wachtwoord is aangepast", "Your password is changed") }
    var successLead: String { t("We openen je dashboard.", "Opening your dashboard.") }
    var invalidEmail: String { t("Vul een geldig e-mailadres in, zoals naam@bedrijf.nl.", "Enter a valid email address, such as name@company.com.") }
    var requiredField: String { t("Vul dit veld in om door te gaan.", "Fill in this field to continue.") }
    var passwordShort: String { t("Kies een wachtwoord van minstens 12 tekens.", "Choose a password of at least 12 characters.") }

    func failureTitle(_ kind: StruqAuthFailure) -> String {
        switch kind {
        case .wrong: t("Inloggen is niet gelukt", "Sign in did not work")
        case .locked: t("Account tijdelijk vergrendeld", "Account locked for now")
        case .tooMany: t("Te veel pogingen", "Too many tries")
        case .offline: t("Geen verbinding", "No connection")
        case .expired: t("Je sessie is verlopen", "Your session expired")
        }
    }

    func failureBody(_ kind: StruqAuthFailure, minutes: Int? = nil) -> String {
        switch kind {
        case .wrong:
            t("Het e-mailadres of wachtwoord klopt niet. Controleer allebei of kies Wachtwoord vergeten.", "The email address or password is not right. Check both or choose Forgot password.")
        case .locked:
            t("Na te veel pogingen is dit account vergrendeld. Probeer het over \(minutes ?? 15) minuten opnieuw.", "After too many tries this account is locked. Try again in \(minutes ?? 15) minutes.")
        case .tooMany:
            t("Je probeerde het te vaak achter elkaar. Wacht een minuut en probeer het dan opnieuw.", "You tried too often in a row. Wait a minute and try again.")
        case .offline:
            t("We kunnen de server niet bereiken. Controleer je verbinding en probeer het opnieuw.", "We cannot reach the server. Check your connection and try again.")
        case .expired:
            t("Log opnieuw in om verder te gaan.", "Sign in again to continue.")
        }
    }

    func slideCount(_ index: Int, _ count: Int) -> String { t("\(index) van \(count)", "\(index) of \(count)") }
    var slideshow: String { t("Over dit product", "About this product") }
    /// Native only: the button that moves the showcase on when the timer does not (reduced motion) or the person wants to.
    var nextSlide: String { t("Volgende slide", "Next slide") }
}
