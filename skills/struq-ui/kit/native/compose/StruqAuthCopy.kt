// struq-ui native kit (Compose): StruqAuthCopy.kt
// The words the auth screens print, nl first (D-143, D-174, D-271), and the two small rules every auth screen shares: the password
// level and the address check. The same strings and rules as react-native/authCopy.ts and StruqAuthCopy.swift; change one, change
// all three. Errors name the cause and the fix and sit under their field; an account level failure is one banner above the form.
// No dashes, no exclamation marks (D-141).

package struq.kit

enum class StruqAuthFailureKind { Wrong, Locked, TooMany, Offline, Expired }

/** An account level failure, shown as the one banner above the form (D-271). */
sealed class StruqAuthFailure(val kind: StruqAuthFailureKind, val minutes: Int? = null) {
    data object Wrong : StruqAuthFailure(StruqAuthFailureKind.Wrong)
    class Locked(minutes: Int = 15) : StruqAuthFailure(StruqAuthFailureKind.Locked, minutes)
    data object TooMany : StruqAuthFailure(StruqAuthFailureKind.TooMany)
    data object Offline : StruqAuthFailure(StruqAuthFailureKind.Offline)
    data object Expired : StruqAuthFailure(StruqAuthFailureKind.Expired)
}

/**
 * What an auth handler throws so the screen shows the right banner. The screens are provider agnostic: map your provider's error
 * (Clerk, Firebase, your own API) to one of these in the adapter, and throw it from the suspend handler.
 */
class StruqAuthException(val kind: StruqAuthFailureKind, val minutes: Int? = null, cause: Throwable? = null) : Exception("Auth failure: $kind", cause) {
    val failure: StruqAuthFailure
        get() = when (kind) {
            StruqAuthFailureKind.Wrong -> StruqAuthFailure.Wrong
            StruqAuthFailureKind.Locked -> StruqAuthFailure.Locked(minutes ?: 15)
            StruqAuthFailureKind.TooMany -> StruqAuthFailure.TooMany
            StruqAuthFailureKind.Offline -> StruqAuthFailure.Offline
            StruqAuthFailureKind.Expired -> StruqAuthFailure.Expired
        }
}

class StruqAuthStrings(
    val signInTitle: String,
    val signInLead: String,
    val signUpTitle: String,
    val signUpLead: String,
    val forgotTitle: String,
    val forgotLead: String,
    val email: String,
    val emailPlaceholder: String,
    val password: String,
    val newPassword: String,
    val showPassword: String,
    val hidePassword: String,
    val signIn: String,
    val signUp: String,
    val sendResetLink: String,
    val passkey: String,
    val magicLink: String,
    val or: String,
    val continueWith: (String) -> String,
    val noAccount: String,
    val createAccount: String,
    val haveAccount: String,
    val forgot: String,
    val backToSignIn: String,
    val strengthLabel: String,
    /** Weak, fair, good, strong: index 0 is level 1. */
    val strength: List<String>,
    val passwordRule: String,
    val checkMailTitle: String,
    val checkMailLead: String,
    val checkMailNext: String,
    val resend: String,
    val resendIn: (Int) -> String,
    val resent: String,
    val changeAddress: String,
    val openMail: String,
    val codeTitle: String,
    val codeLead: String,
    val codeBox: (Int, Int) -> String,
    val codeField: String,
    val codeWrong: String,
    val codeSending: String,
    val successSignIn: String,
    val successSignUp: String,
    val successReset: String,
    val successLead: String,
    val invalidEmail: String,
    val requiredField: String,
    val passwordShort: String,
    private val failureTitles: Map<StruqAuthFailureKind, String>,
    val failureBody: (StruqAuthFailureKind, Int?) -> String,
    val slideCount: (Int, Int) -> String,
    val slideshow: String,
) {
    fun failureTitle(kind: StruqAuthFailureKind): String = failureTitles.getValue(kind)

    companion object {
        val Nl = StruqAuthStrings(
            signInTitle = "Inloggen",
            signInLead = "Welkom terug. Log in om verder te gaan.",
            signUpTitle = "Account maken",
            signUpLead = "Een paar gegevens en je kunt beginnen.",
            forgotTitle = "Wachtwoord vergeten",
            forgotLead = "Vul je e-mailadres in. We sturen een link om een nieuw wachtwoord te kiezen.",
            email = "E-mailadres",
            emailPlaceholder = "naam@bedrijf.nl",
            password = "Wachtwoord",
            newPassword = "Nieuw wachtwoord",
            showPassword = "Toon wachtwoord",
            hidePassword = "Verberg wachtwoord",
            signIn = "Inloggen",
            signUp = "Account maken",
            sendResetLink = "Stuur link",
            passkey = "Inloggen met passkey",
            magicLink = "Mail me een inloglink",
            or = "of",
            continueWith = { provider -> "Doorgaan met $provider" },
            noAccount = "Nog geen account?",
            createAccount = "Maak er een",
            haveAccount = "Al een account?",
            forgot = "Wachtwoord vergeten?",
            backToSignIn = "Terug naar inloggen",
            strengthLabel = "Sterkte",
            strength = listOf("Zwak", "Matig", "Goed", "Sterk"),
            passwordRule = "Minstens 12 tekens. Een zin werkt goed.",
            checkMailTitle = "Check je mail",
            checkMailLead = "We stuurden een link naar",
            checkMailNext = "Open de link om door te gaan. Zie je niets, kijk dan ook in je spam.",
            resend = "Opnieuw sturen",
            resendIn = { s -> "Opnieuw sturen over $s s" },
            resent = "Nieuwe mail onderweg",
            changeAddress = "Ander adres gebruiken",
            openMail = "Open mail",
            codeTitle = "Voer je code in",
            codeLead = "We stuurden een code van zes cijfers naar",
            codeBox = { i, n -> "Cijfer $i van $n" },
            codeField = "Code van zes cijfers",
            codeWrong = "Die code klopt niet. Controleer de mail of vraag een nieuwe code aan.",
            codeSending = "Code controleren",
            successSignIn = "Je bent ingelogd",
            successSignUp = "Je account staat klaar",
            successReset = "Je wachtwoord is aangepast",
            successLead = "We openen je dashboard.",
            invalidEmail = "Vul een geldig e-mailadres in, zoals naam@bedrijf.nl.",
            requiredField = "Vul dit veld in om door te gaan.",
            passwordShort = "Kies een wachtwoord van minstens 12 tekens.",
            failureTitles = mapOf(
                StruqAuthFailureKind.Wrong to "Inloggen is niet gelukt",
                StruqAuthFailureKind.Locked to "Account tijdelijk vergrendeld",
                StruqAuthFailureKind.TooMany to "Te veel pogingen",
                StruqAuthFailureKind.Offline to "Geen verbinding",
                StruqAuthFailureKind.Expired to "Je sessie is verlopen",
            ),
            failureBody = { kind, minutes ->
                when (kind) {
                    StruqAuthFailureKind.Wrong -> "Het e-mailadres of wachtwoord klopt niet. Controleer allebei of kies Wachtwoord vergeten."
                    StruqAuthFailureKind.Locked -> "Na te veel pogingen is dit account vergrendeld. Probeer het over ${minutes ?: 15} minuten opnieuw."
                    StruqAuthFailureKind.TooMany -> "Je probeerde het te vaak achter elkaar. Wacht een minuut en probeer het dan opnieuw."
                    StruqAuthFailureKind.Offline -> "We kunnen de server niet bereiken. Controleer je verbinding en probeer het opnieuw."
                    StruqAuthFailureKind.Expired -> "Log opnieuw in om verder te gaan."
                }
            },
            slideCount = { i, n -> "$i van $n" },
            slideshow = "Over dit product",
        )

        val En = StruqAuthStrings(
            signInTitle = "Sign in",
            signInLead = "Welcome back. Sign in to continue.",
            signUpTitle = "Create account",
            signUpLead = "A few details and you can start.",
            forgotTitle = "Forgot password",
            forgotLead = "Enter your email address. We send a link to choose a new password.",
            email = "Email address",
            emailPlaceholder = "name@company.com",
            password = "Password",
            newPassword = "New password",
            showPassword = "Show password",
            hidePassword = "Hide password",
            signIn = "Sign in",
            signUp = "Create account",
            sendResetLink = "Send link",
            passkey = "Sign in with a passkey",
            magicLink = "Email me a sign in link",
            or = "or",
            continueWith = { provider -> "Continue with $provider" },
            noAccount = "No account yet?",
            createAccount = "Create one",
            haveAccount = "Already have an account?",
            forgot = "Forgot password?",
            backToSignIn = "Back to sign in",
            strengthLabel = "Strength",
            strength = listOf("Weak", "Fair", "Good", "Strong"),
            passwordRule = "At least 12 characters. A sentence works well.",
            checkMailTitle = "Check your mail",
            checkMailLead = "We sent a link to",
            checkMailNext = "Open the link to continue. If you see nothing, look in your spam folder too.",
            resend = "Send again",
            resendIn = { s -> "Send again in $s s" },
            resent = "A new mail is on its way",
            changeAddress = "Use another address",
            openMail = "Open mail",
            codeTitle = "Enter your code",
            codeLead = "We sent a six digit code to",
            codeBox = { i, n -> "Digit $i of $n" },
            codeField = "Six digit code",
            codeWrong = "That code is not right. Check the mail or ask for a new code.",
            codeSending = "Checking the code",
            successSignIn = "You are signed in",
            successSignUp = "Your account is ready",
            successReset = "Your password is changed",
            successLead = "Opening your dashboard.",
            invalidEmail = "Enter a valid email address, such as name@company.com.",
            requiredField = "Fill in this field to continue.",
            passwordShort = "Choose a password of at least 12 characters.",
            failureTitles = mapOf(
                StruqAuthFailureKind.Wrong to "Sign in did not work",
                StruqAuthFailureKind.Locked to "Account locked for now",
                StruqAuthFailureKind.TooMany to "Too many tries",
                StruqAuthFailureKind.Offline to "No connection",
                StruqAuthFailureKind.Expired to "Your session expired",
            ),
            failureBody = { kind, minutes ->
                when (kind) {
                    StruqAuthFailureKind.Wrong -> "The email address or password is not right. Check both or choose Forgot password."
                    StruqAuthFailureKind.Locked -> "After too many tries this account is locked. Try again in ${minutes ?: 15} minutes."
                    StruqAuthFailureKind.TooMany -> "You tried too often in a row. Wait a minute and try again."
                    StruqAuthFailureKind.Offline -> "We cannot reach the server. Check your connection and try again."
                    StruqAuthFailureKind.Expired -> "Sign in again to continue."
                }
            },
            slideCount = { i, n -> "$i of $n" },
            slideshow = "About this product",
        )

        fun of(locale: StruqLocale): StruqAuthStrings = if (locale == StruqLocale.Nl) Nl else En
    }
}

private val lowerRule = Regex("[a-z]")
private val upperRule = Regex("[A-Z]")
private val digitRule = Regex("[0-9]")
private val otherRule = Regex("[^a-zA-Z0-9]")
private val emailRule = Regex("[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}")

/** Password strength 0 to 4 (0 only for an empty field). The same rule on all three native kits. */
fun struqPasswordLevel(password: String): Int {
    val len = password.length
    if (len == 0) return 0
    val classes = listOf(lowerRule, upperRule, digitRule, otherRule).count { it.containsMatchIn(password) }
    var points = 0
    if (len >= 8) points += 1
    if (len >= 12) points += 1
    if (classes >= 3) points += 1
    if (len >= 16 && classes >= 2) points += 1
    return maxOf(1, points)
}

/** A syntactic check only: one at sign, something on both sides, a dot in the domain. The server decides if it exists. */
fun struqIsEmail(value: String): Boolean = emailRule.matches(value.trim())
