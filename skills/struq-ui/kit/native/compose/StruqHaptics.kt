// struq-ui native kit (Compose): StruqHaptics.kt
// Implements D-167: none on ordinary taps or navigation, one per action, throttled 50ms, always paired with a visual, a user toggle.
// Screens never call the platform: they call `LocalStruqHaptics.current.play(StruqHapticKind.Success)`. The mapping is platforms.md
// section 7, in Compose's own types (HapticFeedbackType, Compose UI 1.8 and newer): select is SegmentTick, toggle is ToggleOn or
// ToggleOff, threshold is GestureThresholdActivate, lift is LongPress, drop is GestureEnd, success is Confirm and error is Reject.
// Warning has no Android equivalent, so it plays nothing. The toggle `enabled` is plain state; the app persists it.

package struq.kit

import android.os.SystemClock
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.hapticfeedback.HapticFeedback
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import struq.tokens.StruqTokens

enum class StruqHapticKind { Select, ToggleOn, ToggleOff, Threshold, Lift, Drop, Success, Warning, Error }

class StruqHapticsController(private val feedback: HapticFeedback) {
    /** The user's setting "Haptiek". */
    var enabled by mutableStateOf(true)

    private var last = 0L

    fun play(kind: StruqHapticKind) {
        if (!enabled) return
        val type = when (kind) {
            StruqHapticKind.Select -> HapticFeedbackType.SegmentTick
            StruqHapticKind.ToggleOn -> HapticFeedbackType.ToggleOn
            StruqHapticKind.ToggleOff -> HapticFeedbackType.ToggleOff
            StruqHapticKind.Threshold -> HapticFeedbackType.GestureThresholdActivate
            StruqHapticKind.Lift -> HapticFeedbackType.LongPress
            StruqHapticKind.Drop -> HapticFeedbackType.GestureEnd
            StruqHapticKind.Success -> HapticFeedbackType.Confirm
            StruqHapticKind.Error -> HapticFeedbackType.Reject
            StruqHapticKind.Warning -> return
        }
        val now = SystemClock.elapsedRealtime()
        if (now - last < StruqTokens.Haptics.throttleMs) return
        last = now
        feedback.performHapticFeedback(type)
    }
}

val LocalStruqHaptics = staticCompositionLocalOf<StruqHapticsController> {
    error("StruqHaptics: wrap the screen in StruqTheme.")
}

@Composable
fun rememberStruqHaptics(): StruqHapticsController {
    val feedback = LocalHapticFeedback.current
    return remember(feedback) { StruqHapticsController(feedback) }
}
