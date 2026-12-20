// struq-ui native kit (Compose): StruqAuthFields.kt
// Implements D-271 (the fields of the auth flow: errors sit under their field and name cause and fix, the field keeps what was typed,
// the right autofill content type per field: username, password, new password, one-time code; the first field has focus; Enter on the
// last field submits), D-029 (the strength of a password is a glyph and a word, never colour alone), D-063 (every control is 48dp
// tall at least) and D-273 (a wrong field gets the danger ground and its message, no shake).
// Autofill uses `Modifier.semantics { contentType = ... }` and `ContentType` from androidx.compose.ui.autofill (Compose UI 1.8 and newer).
// Older Compose versions have `Modifier.autofill(AutofillType...)` instead; swap the two lines in `struqAutofill` if you build on one.
// The six box code field is ONE hidden text field with six drawn boxes on top, so a paste or an SMS fill lands all six digits at once.
// For an SMS code on Android, the one tap suggestion above the keyboard comes from the content type; for a fully silent read use the
// SMS Retriever API in the app (it needs the hash of your app in the message), and pass the digits to `StruqOtpField`'s `onValueChange`.

package struq.kit

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.autofill.ContentType
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.contentType
import androidx.compose.ui.semantics.error as semanticsError
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import struq.tokens.StruqTokens

/** The error line under a field: the danger glyph and the message, so it never relies on colour alone (D-029, D-271). */
@Composable
internal fun StruqFieldError(message: String, modifier: Modifier = Modifier) {
    Row(
        modifier.semantics { liveRegion = LiveRegionMode.Polite },
        verticalAlignment = Alignment.Top,
        horizontalArrangement = Arrangement.spacedBy(StruqTokens.Gap.tight),
    ) {
        StruqGlyph("error", size = StruqIconSize.Sm, color = StruqTokens.Colors.danger, modifier = Modifier.padding(top = 2.dp))
        StruqText(message, StruqRole.Meta, color = StruqTokens.Colors.danger)
    }
}

/** The shared text box: a label above, a hairline edge, the danger ground and edge on an error, the focus edge on focus. */
@Composable
private fun StruqInputBox(
    label: String,
    value: String,
    onValueChange: (String) -> Unit,
    modifier: Modifier,
    keyboardType: KeyboardType,
    imeAction: ImeAction,
    onImeAction: () -> Unit,
    autofill: ContentType,
    error: String?,
    placeholder: String?,
    enabled: Boolean,
    trailing: (@Composable () -> Unit)?,
    visualTransformation: VisualTransformation,
    focusRequester: FocusRequester?,
) {
    val dark = LocalStruqDark.current
    var focused by remember { mutableStateOf(false) }
    val shape = RoundedCornerShape(StruqTokens.Radius.sm)
    val edge = when {
        error != null -> StruqTokens.Colors.danger
        focused -> StruqTokens.Colors.focus
        else -> StruqTokens.Colors.lineControl
    }.resolved(dark)
    val ground = if (error != null) StruqTokens.Colors.danger.resolved(dark).copy(alpha = 0.08f) else Color.Transparent
    // Fields are 16sp on a touch screen so the system never zooms or crops them (typeFieldCoarseSize).
    val style = struqTextStyle(StruqRole.Body).copy(fontSize = StruqTokens.Typography.fieldCoarseSize)
    val actions = KeyboardActions(onNext = { onImeAction() }, onGo = { onImeAction() }, onDone = { onImeAction() })
    Column(modifier, verticalArrangement = Arrangement.spacedBy(StruqTokens.Gap.tight)) {
        StruqText(label, StruqRole.Label)
        Row(
            Modifier
                .fillMaxWidth()
                .heightIn(min = StruqMetrics.minTarget)
                .background(ground, shape)
                .border(if (focused || error != null) StruqTokens.Line.focus else StruqTokens.Line.hairline, edge, shape)
                .padding(start = StruqTokens.Space.s3),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(Modifier.weight(1f).padding(vertical = StruqTokens.Space.s2)) {
                BasicTextField(
                    value = value,
                    onValueChange = onValueChange,
                    modifier = Modifier
                        .fillMaxWidth()
                        .then(if (focusRequester != null) Modifier.focusRequester(focusRequester) else Modifier)
                        .onFocusChanged { focused = it.isFocused }
                        .semantics {
                            contentDescription = label
                            contentType = autofill
                            if (error != null) semanticsError(error)
                        },
                    enabled = enabled,
                    singleLine = true,
                    textStyle = style,
                    cursorBrush = SolidColor(StruqTokens.Colors.ink.resolved(dark)),
                    keyboardOptions = KeyboardOptions(
                        capitalization = KeyboardCapitalization.None,
                        autoCorrectEnabled = false,
                        keyboardType = keyboardType,
                        imeAction = imeAction,
                    ),
                    keyboardActions = actions,
                    visualTransformation = visualTransformation,
                    decorationBox = { inner ->
                        Box {
                            if (value.isEmpty() && placeholder != null) {
                                StruqText(placeholder, StruqRole.Body, color = StruqTokens.Colors.inkFaint, maxLines = 1)
                            }
                            inner()
                        }
                    },
                )
            }
            if (trailing != null) trailing()
        }
        if (error != null) StruqFieldError(error)
    }
}

/** The address field: email keyboard, no autocorrect, and the username and email autofill types. */
@Composable
fun StruqAuthField(
    label: String,
    value: String,
    onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    error: String? = null,
    placeholder: String? = null,
    imeAction: ImeAction = ImeAction.Next,
    onImeAction: () -> Unit = {},
    focusRequester: FocusRequester? = null,
    enabled: Boolean = true,
) {
    StruqInputBox(
        label = label,
        value = value,
        onValueChange = onValueChange,
        modifier = modifier,
        keyboardType = KeyboardType.Email,
        imeAction = imeAction,
        onImeAction = onImeAction,
        autofill = ContentType.EmailAddress + ContentType.Username,
        error = error,
        placeholder = placeholder,
        enabled = enabled,
        trailing = null,
        visualTransformation = VisualTransformation.None,
        focusRequester = focusRequester,
    )
}

/**
 * The password field with its show toggle. `newPassword` switches the autofill type to new password (sign up and reset), so the
 * password manager offers to generate and save one instead of filling an old one.
 */
@Composable
fun StruqPasswordField(
    label: String,
    value: String,
    onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    error: String? = null,
    newPassword: Boolean = false,
    imeAction: ImeAction = ImeAction.Go,
    onImeAction: () -> Unit = {},
    focusRequester: FocusRequester? = null,
    enabled: Boolean = true,
) {
    val copy = StruqAuthStrings.of(LocalStruqLocale.current)
    var shown by remember { mutableStateOf(false) }
    StruqInputBox(
        label = label,
        value = value,
        onValueChange = onValueChange,
        modifier = modifier,
        keyboardType = KeyboardType.Password,
        imeAction = imeAction,
        onImeAction = onImeAction,
        autofill = if (newPassword) ContentType.NewPassword else ContentType.Password,
        error = error,
        placeholder = null,
        enabled = enabled,
        trailing = {
            // The visible word is the first word of the screen reader name: "Toon", "Verberg", "Show", "Hide".
            val word = (if (shown) copy.hidePassword else copy.showPassword).substringBefore(' ')
            Box(
                Modifier
                    .widthIn(min = StruqMetrics.minTarget)
                    .heightIn(min = StruqMetrics.minTarget)
                    .semantics { contentDescription = if (shown) copy.hidePassword else copy.showPassword }
                    .clickable(role = Role.Button) { shown = !shown },
                contentAlignment = Alignment.Center,
            ) {
                StruqText(word, StruqRole.Meta, color = StruqTokens.Colors.inkMuted, maxLines = 1, modifier = Modifier.padding(horizontal = StruqTokens.Space.s3))
            }
        },
        visualTransformation = if (shown) VisualTransformation.None else PasswordVisualTransformation(),
        focusRequester = focusRequester,
    )
}

/** Four segments and a word (D-029). Level 1 is danger, 2 warn, 3 and 4 ok; the rule line stays below until the password is strong. */
@Composable
fun StruqPasswordMeter(password: String, modifier: Modifier = Modifier) {
    val copy = StruqAuthStrings.of(LocalStruqLocale.current)
    val dark = LocalStruqDark.current
    val level = struqPasswordLevel(password)
    val tone = when (level) {
        1 -> StruqTokens.Colors.danger
        2 -> StruqTokens.Colors.warn
        else -> StruqTokens.Colors.ok
    }
    val glyph = when (level) {
        1 -> "error"
        2 -> "warning"
        else -> "check"
    }
    val word = if (level == 0) "" else copy.strength[level - 1]
    Column(
        modifier.semantics(mergeDescendants = true) {
            contentDescription = if (level == 0) copy.passwordRule else "${copy.strengthLabel}: $word"
        },
        verticalArrangement = Arrangement.spacedBy(StruqTokens.Space.s2),
    ) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(StruqTokens.Gap.tight)) {
            for (i in 1..4) {
                Box(
                    Modifier
                        .weight(1f)
                        .heightIn(min = 4.dp)
                        .background(if (i <= level) tone.resolved(dark) else StruqTokens.Colors.mutedFill.resolved(dark), RoundedCornerShape(StruqTokens.Radius.pill)),
                )
            }
        }
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(StruqTokens.Gap.tight)) {
            if (level > 0) {
                StruqGlyph(glyph, size = StruqIconSize.Sm, color = tone)
                StruqText(word, StruqRole.Label, color = tone, maxLines = 1)
            }
            StruqText(copy.passwordRule, StruqRole.Meta, color = StruqTokens.Colors.inkFaint, modifier = Modifier.weight(1f))
        }
    }
}

/**
 * Six boxes over ONE hidden text field (D-271). Paste or an SMS suggestion fills all six, the digits are the only thing it accepts,
 * and `onComplete` fires the moment the sixth digit lands. On a wrong code the screen clears `value` and passes `error`; the field
 * keeps focus so the person can type again at once.
 */
@Composable
fun StruqOtpField(
    value: String,
    onValueChange: (String) -> Unit,
    onComplete: (String) -> Unit,
    modifier: Modifier = Modifier,
    error: String? = null,
    length: Int = 6,
    focusRequester: FocusRequester? = null,
    enabled: Boolean = true,
) {
    val copy = StruqAuthStrings.of(LocalStruqLocale.current)
    val dark = LocalStruqDark.current
    var focused by remember { mutableStateOf(false) }
    val shape = RoundedCornerShape(StruqTokens.Radius.sm)
    val danger = error != null
    Column(modifier, verticalArrangement = Arrangement.spacedBy(StruqTokens.Gap.control)) {
        Box(Modifier.fillMaxWidth()) {
            Row(Modifier.fillMaxWidth().clearAndSetSemantics { }, horizontalArrangement = Arrangement.spacedBy(StruqTokens.Gap.control)) {
                for (i in 0 until length) {
                    val here = focused && i == minOf(value.length, length - 1)
                    val edge = when {
                        danger -> StruqTokens.Colors.danger
                        here -> StruqTokens.Colors.focus
                        else -> StruqTokens.Colors.lineControl
                    }.resolved(dark)
                    Box(
                        Modifier
                            .weight(1f)
                            .heightIn(min = 56.dp)
                            .background(if (danger) StruqTokens.Colors.danger.resolved(dark).copy(alpha = 0.08f) else Color.Transparent, shape)
                            .border(if (here || danger) StruqTokens.Line.focus else StruqTokens.Line.hairline, edge, shape),
                        contentAlignment = Alignment.Center,
                    ) {
                        StruqText(value.getOrNull(i)?.toString() ?: "", StruqRole.Figure, textAlign = TextAlign.Center, maxLines = 1)
                    }
                }
            }
            // The real field sits on top of the boxes, invisible. A tap anywhere on the boxes focuses it; a long press on it pastes.
            BasicTextField(
                value = value,
                onValueChange = { raw ->
                    val digits = raw.filter { it in '0'..'9' }.take(length)
                    onValueChange(digits)
                    if (digits.length == length) onComplete(digits)
                },
                modifier = Modifier
                    .matchParentSize()
                    .alpha(0f)
                    .then(if (focusRequester != null) Modifier.focusRequester(focusRequester) else Modifier)
                    .onFocusChanged { focused = it.isFocused }
                    .semantics {
                        contentDescription = copy.codeField
                        contentType = ContentType.SmsOtpCode
                        if (error != null) semanticsError(error)
                    },
                enabled = enabled,
                singleLine = true,
                textStyle = struqTextStyle(StruqRole.Body).copy(fontSize = StruqTokens.Typography.fieldCoarseSize),
                cursorBrush = SolidColor(Color.Transparent),
                keyboardOptions = KeyboardOptions(
                    autoCorrectEnabled = false,
                    keyboardType = KeyboardType.NumberPassword,
                    imeAction = ImeAction.Done,
                ),
            )
        }
        if (error != null) StruqFieldError(error)
    }
}
