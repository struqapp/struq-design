// struq-ui native kit (Compose): StruqAuthNotice.kt
// Implements D-271 (an account level failure is one banner above the form that names cause and fix: wrong details, locked with the
// time to wait, too many tries, offline, session expired; "Check je mail" shows the address in strong weight, a resend with a
// countdown, a way to change the address and, on a phone, an action that opens the mail app), D-029 (a glyph plus words, never colour
// alone) and D-141 (no exclamation marks). The banner is an assertive live region, so TalkBack reads it when it appears; the resend
// note is polite.

package struq.kit

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import struq.tokens.StruqColor
import struq.tokens.StruqTokens
import kotlinx.coroutines.delay

private fun StruqAuthFailureKind.glyph(): String = when (this) {
    StruqAuthFailureKind.Wrong -> "error"
    StruqAuthFailureKind.Locked -> "lock"
    StruqAuthFailureKind.TooMany -> "warning"
    StruqAuthFailureKind.Offline -> "offline"
    StruqAuthFailureKind.Expired -> "lock"
}

// A wrong detail is the person's to fix, so it is danger; the rest is the situation's, so it is a warning tone.
private fun StruqAuthFailureKind.tone(): StruqColor = if (this == StruqAuthFailureKind.Wrong) StruqTokens.Colors.danger else StruqTokens.Colors.warn

/** The one banner above the form for an account level failure (D-271). The glyph is the tone's, the words name cause and fix. */
@Composable
fun StruqAuthBanner(failure: StruqAuthFailure, modifier: Modifier = Modifier) {
    val copy = StruqAuthStrings.of(LocalStruqLocale.current)
    val dark = LocalStruqDark.current
    val tone = failure.kind.tone()
    val shape = RoundedCornerShape(StruqTokens.Radius.sm)
    Row(
        modifier
            .fillMaxWidth()
            .background(tone.resolved(dark).copy(alpha = 0.08f), shape)
            .border(StruqTokens.Line.hairline, tone.resolved(dark).copy(alpha = 0.4f), shape)
            .padding(StruqTokens.Space.s3)
            .semantics(mergeDescendants = true) { liveRegion = LiveRegionMode.Assertive },
        verticalAlignment = Alignment.Top,
        horizontalArrangement = Arrangement.spacedBy(StruqTokens.Gap.row),
    ) {
        StruqGlyph(failure.kind.glyph(), size = StruqIconSize.Lg, color = tone, modifier = Modifier.padding(top = 2.dp))
        Column(verticalArrangement = Arrangement.spacedBy(StruqTokens.Gap.tight)) {
            StruqText(copy.failureTitle(failure.kind), StruqRole.Strong)
            StruqText(copy.failureBody(failure.kind, failure.minutes), StruqRole.Body, color = StruqTokens.Colors.inkMuted)
        }
    }
}

/** Opens the mail app on the inbox. False when the device has none, so the caller can hide the action. */
fun struqOpenMailApp(context: Context): Boolean {
    val intent = Intent.makeMainSelectorActivity(Intent.ACTION_MAIN, Intent.CATEGORY_APP_EMAIL).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    return try {
        context.startActivity(intent)
        true
    } catch (e: ActivityNotFoundException) {
        false
    }
}

/**
 * Resend with a countdown, and a way back to the address. The countdown starts at `startSeconds` and the button is off until it ends;
 * a tap restarts it. Used by "Check je mail" and by the code screen.
 */
@Composable
fun StruqResendRow(
    onResend: () -> Unit,
    modifier: Modifier = Modifier,
    onChangeAddress: (() -> Unit)? = null,
    startSeconds: Int = 30,
) {
    val copy = StruqAuthStrings.of(LocalStruqLocale.current)
    var left by remember { mutableIntStateOf(startSeconds) }
    var round by remember { mutableIntStateOf(0) }
    var resent by remember { mutableStateOf(false) }
    LaunchedEffect(round) {
        left = startSeconds
        while (left > 0) {
            delay(1000)
            left -= 1
        }
    }
    Column(modifier, verticalArrangement = Arrangement.spacedBy(StruqTokens.Gap.tight)) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(StruqTokens.Gap.control)) {
            StruqButton(
                label = if (left > 0) copy.resendIn(left) else copy.resend,
                onClick = {
                    resent = true
                    round += 1
                    onResend()
                },
                variant = StruqButtonVariant.Quiet,
                enabled = left == 0,
            )
            if (onChangeAddress != null) StruqButton(label = copy.changeAddress, onClick = onChangeAddress, variant = StruqButtonVariant.Quiet)
        }
        if (resent) {
            Row(
                Modifier.semantics { liveRegion = LiveRegionMode.Polite },
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(StruqTokens.Gap.tight),
            ) {
                StruqGlyph("check", size = StruqIconSize.Sm, color = StruqTokens.Colors.ok)
                StruqText(copy.resent, StruqRole.Meta, color = StruqTokens.Colors.ok)
            }
        }
    }
}

/**
 * The "Check je mail" body: the lead, the address in strong weight, what to do next, and the resend row. "Open mail" is the screen's
 * primary button (see StruqCheckMailScreen), so it sits in the thumb zone.
 */
@Composable
fun StruqCheckMail(
    email: String,
    onResend: () -> Unit,
    onChangeAddress: () -> Unit,
    modifier: Modifier = Modifier,
    startSeconds: Int = 30,
) {
    val copy = StruqAuthStrings.of(LocalStruqLocale.current)
    Column(modifier, verticalArrangement = Arrangement.spacedBy(StruqTokens.Gap.control)) {
        StruqGlyph("mail", exact = StruqTokens.IconSize.xl2, color = StruqTokens.Colors.accent)
        StruqText(copy.checkMailLead, StruqRole.Body, color = StruqTokens.Colors.inkMuted)
        StruqText(email, StruqRole.Strong)
        StruqText(copy.checkMailNext, StruqRole.Meta, color = StruqTokens.Colors.inkFaint)
        StruqResendRow(onResend = onResend, onChangeAddress = onChangeAddress, startSeconds = startSeconds)
    }
}
