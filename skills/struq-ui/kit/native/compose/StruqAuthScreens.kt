// struq-ui native kit (Compose): StruqAuthScreens.kt
// Implements D-271 (the auth flow: sign in with address and password, a passkey, a magic link and SSO buttons; sign up with a password
// meter; forgotten password; "Check je mail"; a six box one time code; success; and the failures), D-273 (a wrong field gets the
// danger ground and its message, no shake, and the form keeps every value typed except a wrong code) and D-167 (a success haptic on
// sign in, an error haptic on a wrong code).
// Provider agnostic: every screen takes suspend handlers. A handler that fails throws `StruqAuthException(kind, minutes)`; the screen
// shows the banner for it and keeps what was typed. Adapt your provider (Clerk, Firebase, your own API) in one small function that
// maps its errors to those kinds. Enter on the last field submits a sign in (it is not a heavy confirm, D-267 does not apply).
// The primary button is the screen's `footer`, so on a phone it sits in the thumb zone above the keyboard.

package struq.kit

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.Canvas
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusDirection
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathMeasure
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import struq.tokens.StruqTokens
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch

enum class StruqAuthSuccessKind { SignIn, SignUp, Reset }

/** Busy and failure of the handler in flight. A thrown `StruqAuthException` becomes the banner; any other throwable passes through. */
internal class StruqAuthRun {
    var busy by mutableStateOf(false)
    var failure by mutableStateOf<StruqAuthFailure?>(null)

    /** `onFailure` returns true when the screen showed the failure itself (a wrong code), so no banner is added. */
    fun start(scope: CoroutineScope, onFailure: (StruqAuthFailure) -> Boolean = { false }, block: suspend () -> Unit) {
        scope.launch {
            busy = true
            failure = null
            try {
                block()
            } catch (e: StruqAuthException) {
                val f = e.failure
                failure = if (onFailure(f)) null else f
            } finally {
                busy = false
            }
        }
    }
}

@Composable
internal fun rememberStruqAuthRun(): StruqAuthRun = remember { StruqAuthRun() }

private fun emailProblem(value: String, copy: StruqAuthStrings): String? = when {
    value.isBlank() -> copy.requiredField
    !struqIsEmail(value) -> copy.invalidEmail
    else -> null
}

private fun stageFor(email: String, sent: Boolean): StruqStageState = when {
    sent -> StruqStageState.Sent
    struqIsEmail(email) -> StruqStageState.Valid
    else -> StruqStageState.Idle
}

/** The title and the one line under it. The title is a heading for TalkBack. */
@Composable
private fun StruqAuthHeader(title: String, lead: String?) {
    Column(verticalArrangement = Arrangement.spacedBy(StruqTokens.Gap.tight)) {
        StruqText(title, StruqRole.Title, modifier = Modifier.semantics { heading() })
        if (lead != null) StruqText(lead, StruqRole.Body, color = StruqTokens.Colors.inkMuted)
    }
}

/** A line with a quiet button: "Nog geen account?" and "Maak er een". */
@Composable
private fun StruqAuthSwitch(prompt: String, action: String, onClick: () -> Unit) {
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.Center) {
        StruqText(prompt, StruqRole.Body, color = StruqTokens.Colors.inkMuted)
        StruqButton(label = action, onClick = onClick, variant = StruqButtonVariant.Quiet)
    }
}

/** A hairline with a word in the middle: "of". */
@Composable
private fun StruqAuthDivider(word: String) {
    val dark = LocalStruqDark.current
    val line = StruqTokens.Colors.line.resolved(dark)
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(StruqTokens.Space.s3)) {
        Box(Modifier.weight(1f).height(StruqTokens.Line.hairline).background(line))
        StruqText(word, StruqRole.Meta, color = StruqTokens.Colors.inkFaint)
        Box(Modifier.weight(1f).height(StruqTokens.Line.hairline).background(line))
    }
}

/**
 * The success mark: a ring that draws, then a check, over 240ms, with a success haptic (D-272, D-167). Reduced motion shows it drawn.
 * It sits in the same layout as the form (the screens swap their content for it), so the stage and its tiles stay composed.
 */
@Composable
fun StruqAuthSuccess(kind: StruqAuthSuccessKind, modifier: Modifier = Modifier) {
    val copy = StruqAuthStrings.of(LocalStruqLocale.current)
    val dark = LocalStruqDark.current
    val reduce = LocalStruqReduceMotion.current
    val haptics = LocalStruqHaptics.current
    val draw = remember { Animatable(if (reduce) 1f else 0f) }
    LaunchedEffect(Unit) {
        haptics.play(StruqHapticKind.Success)
        if (!reduce) draw.animateTo(1f, tween(StruqTokens.Motion.Durations.surface, easing = StruqTokens.Motion.Eases.Standard))
    }
    val title = when (kind) {
        StruqAuthSuccessKind.SignIn -> copy.successSignIn
        StruqAuthSuccessKind.SignUp -> copy.successSignUp
        StruqAuthSuccessKind.Reset -> copy.successReset
    }
    val ok = StruqTokens.Colors.ok.resolved(dark)
    Column(
        modifier
            .fillMaxWidth()
            .semantics(mergeDescendants = true) { liveRegion = LiveRegionMode.Polite },
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(StruqTokens.Gap.control),
    ) {
        Canvas(Modifier.size(56.dp)) {
            val p = draw.value
            val stroke = 2.5.dp.toPx()
            val inset = stroke / 2f
            drawArc(
                color = ok,
                startAngle = -90f,
                sweepAngle = 360f * minOf(1f, p * 1.6f),
                useCenter = false,
                topLeft = Offset(inset, inset),
                size = Size(size.width - stroke, size.height - stroke),
                style = Stroke(width = stroke, cap = StrokeCap.Round),
            )
            val s = size.width / 56f
            val check = Path().apply {
                moveTo(17f * s, 29f * s)
                lineTo(25f * s, 37f * s)
                lineTo(39f * s, 21f * s)
            }
            val measure = PathMeasure()
            measure.setPath(check, false)
            val part = Path()
            measure.getSegment(0f, measure.length * ((p - 0.5f) / 0.5f).coerceIn(0f, 1f), part, true)
            drawPath(part, ok, style = Stroke(width = stroke, cap = StrokeCap.Round, join = StrokeJoin.Round))
        }
        StruqText(title, StruqRole.Title, textAlign = TextAlign.Center, modifier = Modifier.semantics { heading() })
        StruqText(copy.successLead, StruqRole.Body, color = StruqTokens.Colors.inkMuted, textAlign = TextAlign.Center)
    }
}

/**
 * Sign in: address, password with its show toggle, a passkey, SSO buttons and a magic link, each only when its handler is given.
 * `failure` shows an account level failure the app knows about (a session that expired). `success` swaps the form for the success mark.
 */
@Composable
fun StruqSignInScreen(
    stage: StruqAuthStageSpec,
    onSignIn: suspend (email: String, password: String) -> Unit,
    onForgot: () -> Unit,
    onSignUp: () -> Unit,
    modifier: Modifier = Modifier,
    initialEmail: String = "",
    failure: StruqAuthFailure? = null,
    onPasskey: (suspend () -> Unit)? = null,
    onMagicLink: (suspend (email: String) -> Unit)? = null,
    sso: List<StruqSsoProvider> = emptyList(),
    onSso: (suspend (providerId: String) -> Unit)? = null,
    success: StruqAuthSuccessKind? = null,
) {
    val copy = StruqAuthStrings.of(LocalStruqLocale.current)
    val scope = rememberCoroutineScope()
    val focus = LocalFocusManager.current
    val first = remember { FocusRequester() }
    val run = rememberStruqAuthRun()
    var email by remember { mutableStateOf(initialEmail) }
    var password by remember { mutableStateOf("") }
    var emailError by remember { mutableStateOf<String?>(null) }
    var passwordError by remember { mutableStateOf<String?>(null) }

    fun submit() {
        if (run.busy) return
        emailError = emailProblem(email, copy)
        passwordError = if (password.isEmpty()) copy.requiredField else null
        if (emailError != null || passwordError != null) return
        run.start(scope) { onSignIn(email.trim(), password) }
    }

    fun magic() {
        if (run.busy || onMagicLink == null) return
        emailError = emailProblem(email, copy)
        if (emailError != null) return
        run.start(scope) { onMagicLink(email.trim()) }
    }

    StruqAuthLayout(
        stage = stage,
        state = stageFor(email, run.busy || success != null),
        modifier = modifier,
        failure = run.failure ?: failure,
        footer = if (success != null) null else ({
            StruqButton(
                label = copy.signIn,
                onClick = { submit() },
                modifier = Modifier.fillMaxWidth(),
                variant = StruqButtonVariant.Primary,
                enabled = !run.busy,
            )
        }),
    ) {
        if (success != null) {
            StruqAuthSuccess(success)
        } else {
            StruqAuthHeader(copy.signInTitle, copy.signInLead)
            StruqAuthField(
                label = copy.email,
                value = email,
                onValueChange = { email = it; emailError = null },
                error = emailError,
                placeholder = copy.emailPlaceholder,
                imeAction = ImeAction.Next,
                onImeAction = { focus.moveFocus(FocusDirection.Down) },
                focusRequester = first,
            )
            // The first field has focus. The effect sits inside the layout content, which is composed during measure, so the field is attached.
            LaunchedEffect(Unit) { first.requestFocus() }
            StruqPasswordField(
                label = copy.password,
                value = password,
                onValueChange = { password = it; passwordError = null },
                error = passwordError,
                imeAction = ImeAction.Go,
                onImeAction = { submit() },
            )
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                StruqButton(label = copy.forgot, onClick = onForgot, variant = StruqButtonVariant.Quiet)
            }
            if (onPasskey != null) {
                StruqButton(
                    label = copy.passkey,
                    onClick = { run.start(scope) { onPasskey() } },
                    modifier = Modifier.fillMaxWidth(),
                    glyph = "lock",
                    enabled = !run.busy,
                )
            }
            if (onMagicLink != null) {
                StruqButton(
                    label = copy.magicLink,
                    onClick = { magic() },
                    modifier = Modifier.fillMaxWidth(),
                    glyph = "mail",
                    variant = StruqButtonVariant.Quiet,
                    enabled = !run.busy,
                )
            }
            if (sso.isNotEmpty() && onSso != null) {
                StruqAuthDivider(copy.or)
                StruqSsoButtons(sso, onClick = { id -> run.start(scope) { onSso(id) } }, enabled = !run.busy)
            }
            StruqAuthSwitch(copy.noAccount, copy.createAccount, onSignUp)
        }
    }
}

/** Sign up: address and a new password with its meter. Autofill offers a generated password. */
@Composable
fun StruqSignUpScreen(
    stage: StruqAuthStageSpec,
    onSignUp: suspend (email: String, password: String) -> Unit,
    onSignIn: () -> Unit,
    modifier: Modifier = Modifier,
    initialEmail: String = "",
    failure: StruqAuthFailure? = null,
    sso: List<StruqSsoProvider> = emptyList(),
    onSso: (suspend (providerId: String) -> Unit)? = null,
    success: StruqAuthSuccessKind? = null,
) {
    val copy = StruqAuthStrings.of(LocalStruqLocale.current)
    val scope = rememberCoroutineScope()
    val focus = LocalFocusManager.current
    val first = remember { FocusRequester() }
    val run = rememberStruqAuthRun()
    var email by remember { mutableStateOf(initialEmail) }
    var password by remember { mutableStateOf("") }
    var emailError by remember { mutableStateOf<String?>(null) }
    var passwordError by remember { mutableStateOf<String?>(null) }

    fun submit() {
        if (run.busy) return
        emailError = emailProblem(email, copy)
        passwordError = if (password.length < 12) copy.passwordShort else null
        if (emailError != null || passwordError != null) return
        run.start(scope) { onSignUp(email.trim(), password) }
    }

    StruqAuthLayout(
        stage = stage,
        state = stageFor(email, run.busy || success != null),
        modifier = modifier,
        failure = run.failure ?: failure,
        footer = if (success != null) null else ({
            StruqButton(
                label = copy.signUp,
                onClick = { submit() },
                modifier = Modifier.fillMaxWidth(),
                variant = StruqButtonVariant.Primary,
                enabled = !run.busy,
            )
        }),
    ) {
        if (success != null) {
            StruqAuthSuccess(success)
        } else {
            StruqAuthHeader(copy.signUpTitle, copy.signUpLead)
            StruqAuthField(
                label = copy.email,
                value = email,
                onValueChange = { email = it; emailError = null },
                error = emailError,
                placeholder = copy.emailPlaceholder,
                imeAction = ImeAction.Next,
                onImeAction = { focus.moveFocus(FocusDirection.Down) },
                focusRequester = first,
            )
            // The first field has focus. The effect sits inside the layout content, which is composed during measure, so the field is attached.
            LaunchedEffect(Unit) { first.requestFocus() }
            StruqPasswordField(
                label = copy.newPassword,
                value = password,
                onValueChange = { password = it; passwordError = null },
                error = passwordError,
                newPassword = true,
                imeAction = ImeAction.Go,
                onImeAction = { submit() },
            )
            StruqPasswordMeter(password)
            if (sso.isNotEmpty() && onSso != null) {
                StruqAuthDivider(copy.or)
                StruqSsoButtons(sso, onClick = { id -> run.start(scope) { onSso(id) } }, enabled = !run.busy)
            }
            StruqAuthSwitch(copy.haveAccount, copy.signIn, onSignIn)
        }
    }
}

/** Forgotten password: the address, and a link sent to it. The handler returns when the mail is on its way; then show "Check je mail". */
@Composable
fun StruqForgotPasswordScreen(
    stage: StruqAuthStageSpec,
    onSend: suspend (email: String) -> Unit,
    onBack: () -> Unit,
    modifier: Modifier = Modifier,
    initialEmail: String = "",
    failure: StruqAuthFailure? = null,
) {
    val copy = StruqAuthStrings.of(LocalStruqLocale.current)
    val scope = rememberCoroutineScope()
    val first = remember { FocusRequester() }
    val run = rememberStruqAuthRun()
    var email by remember { mutableStateOf(initialEmail) }
    var emailError by remember { mutableStateOf<String?>(null) }
    fun submit() {
        if (run.busy) return
        emailError = emailProblem(email, copy)
        if (emailError != null) return
        run.start(scope) { onSend(email.trim()) }
    }

    StruqAuthLayout(
        stage = stage,
        state = stageFor(email, run.busy),
        modifier = modifier,
        failure = run.failure ?: failure,
        footer = {
            StruqButton(
                label = copy.sendResetLink,
                onClick = { submit() },
                modifier = Modifier.fillMaxWidth(),
                variant = StruqButtonVariant.Primary,
                enabled = !run.busy,
            )
        },
    ) {
        StruqAuthHeader(copy.forgotTitle, copy.forgotLead)
        StruqAuthField(
            label = copy.email,
            value = email,
            onValueChange = { email = it; emailError = null },
            error = emailError,
            placeholder = copy.emailPlaceholder,
            imeAction = ImeAction.Go,
            onImeAction = { submit() },
            focusRequester = first,
        )
        LaunchedEffect(Unit) { first.requestFocus() }
        StruqButton(label = copy.backToSignIn, onClick = onBack, variant = StruqButtonVariant.Quiet)
    }
}

/**
 * "Check je mail": the address in strong weight, a resend with a countdown, a way to change the address and "Open mail", the primary
 * button, which opens the mail app on the inbox (it is hidden on a device that has none).
 */
@Composable
fun StruqCheckMailScreen(
    stage: StruqAuthStageSpec,
    email: String,
    onResend: suspend () -> Unit,
    onChangeAddress: () -> Unit,
    modifier: Modifier = Modifier,
    failure: StruqAuthFailure? = null,
    /** Replace the default `struqOpenMailApp`, for an app that opens a specific mail client. Return false when nothing could open. */
    onOpenMail: ((android.content.Context) -> Boolean)? = null,
) {
    val copy = StruqAuthStrings.of(LocalStruqLocale.current)
    val scope = rememberCoroutineScope()
    val context = LocalContext.current
    val run = rememberStruqAuthRun()
    var canOpen by remember { mutableStateOf(true) }
    StruqAuthLayout(
        stage = stage,
        state = StruqStageState.Valid,
        modifier = modifier,
        failure = run.failure ?: failure,
        footer = if (canOpen) ({
            StruqButton(
                label = copy.openMail,
                onClick = { canOpen = (onOpenMail ?: ::struqOpenMailApp)(context) },
                modifier = Modifier.fillMaxWidth(),
                glyph = "mail",
                variant = StruqButtonVariant.Primary,
            )
        }) else null,
    ) {
        StruqAuthHeader(copy.checkMailTitle, null)
        StruqCheckMail(
            email = email,
            onResend = { run.start(scope) { onResend() } },
            onChangeAddress = onChangeAddress,
        )
    }
}

/**
 * The one time code: six boxes, paste fills all, it completes on the sixth digit. A wrong code (the handler throws
 * `StruqAuthException(StruqAuthFailureKind.Wrong)`) clears the boxes, names the cause under them and plays the error haptic; any other
 * failure is the banner. The code screen has no button: the sixth digit is the action, so a thumb never hunts for one.
 */
@Composable
fun StruqCodeScreen(
    stage: StruqAuthStageSpec,
    email: String,
    onVerify: suspend (code: String) -> Unit,
    onResend: suspend () -> Unit,
    onChangeAddress: () -> Unit,
    modifier: Modifier = Modifier,
    failure: StruqAuthFailure? = null,
    success: StruqAuthSuccessKind? = null,
) {
    val copy = StruqAuthStrings.of(LocalStruqLocale.current)
    val scope = rememberCoroutineScope()
    val haptics = LocalStruqHaptics.current
    val first = remember { FocusRequester() }
    val run = rememberStruqAuthRun()
    var code by remember { mutableStateOf("") }
    var codeError by remember { mutableStateOf<String?>(null) }

    fun verify(digits: String) {
        if (run.busy) return
        run.start(
            scope,
            onFailure = { f ->
                if (f.kind == StruqAuthFailureKind.Wrong) {
                    code = ""
                    codeError = copy.codeWrong
                    haptics.play(StruqHapticKind.Error)
                    true
                } else {
                    false
                }
            },
        ) { onVerify(digits) }
    }

    StruqAuthLayout(
        stage = stage,
        state = if (success != null || run.busy) StruqStageState.Sent else StruqStageState.Valid,
        modifier = modifier,
        failure = run.failure ?: failure,
    ) {
        if (success != null) {
            StruqAuthSuccess(success)
        } else {
            StruqAuthHeader(copy.codeTitle, copy.codeLead)
            StruqText(email, StruqRole.Strong)
            StruqOtpField(
                value = code,
                onValueChange = { if (!run.busy) { code = it; codeError = null } },
                onComplete = { verify(it) },
                error = codeError,
                focusRequester = first,
            )
            // The first field has focus. The effect sits inside the layout content, which is composed during measure, so the field is attached.
            LaunchedEffect(Unit) { first.requestFocus() }
            LaunchedEffect(codeError) { if (codeError != null) first.requestFocus() }
            if (run.busy) StruqText(copy.codeSending, StruqRole.Meta, color = StruqTokens.Colors.inkFaint)
            StruqResendRow(onResend = { run.start(scope) { onResend() } }, onChangeAddress = onChangeAddress)
        }
    }
}
