// struq-ui native kit (Compose): StruqTheme.kt
// Implements D-022 (the scheme follows the system unless the app passes `dark`), D-265 (type weights per theme: light on dark reads
// one weight heavier, so every weight above 400 drops about 40 in dark; a variable Onest renders the exact value through
// FontVariation), D-186 (type is in sp, so it follows the system font scale), D-224 (density is app wide; native starts in touch),
// D-081 (reduced motion) and D-023 (grounds resolve against the surface they sit on). StruqTheme provides the canon through
// CompositionLocals and also maps it onto MaterialTheme, so a stock Material 3 component picks up the same colours, shapes and type.
// The tokens are struq.tokens.StruqTokens, which the generator writes; never edit that file. Compose UI 1.8 or newer, minSdk 26.

package struq.kit

import android.provider.Settings
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Text
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontVariation
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import struq.tokens.StruqColor
import struq.tokens.StruqGrounds
import struq.tokens.StruqTextStyle
import struq.tokens.StruqTokens

enum class StruqDensity { Compact, Comfortable, Touch }

enum class StruqLocale { Nl, En }

val StruqDensity.row: Dp
    get() = when (this) {
        StruqDensity.Compact -> StruqTokens.Density.Compact.row
        StruqDensity.Comfortable -> StruqTokens.Density.Comfortable.row
        StruqDensity.Touch -> StruqTokens.Density.Touch.row
    }

val StruqDensity.control: Dp
    get() = when (this) {
        StruqDensity.Compact -> StruqTokens.Density.Compact.control
        StruqDensity.Comfortable -> StruqTokens.Density.Comfortable.control
        StruqDensity.Touch -> StruqTokens.Density.Touch.control
    }

val StruqDensity.inset: Dp
    get() = when (this) {
        StruqDensity.Compact -> StruqTokens.Density.Compact.inset
        StruqDensity.Comfortable -> StruqTokens.Density.Comfortable.inset
        StruqDensity.Touch -> StruqTokens.Density.Touch.inset
    }

/** The surface a composable sits on, so grounds resolve against it (D-023). StruqPanel and the screen root set it. */
enum class StruqSurface(val colour: StruqColor, val grounds: StruqGrounds) {
    Floor(StruqTokens.Colors.surfaceFloor, StruqTokens.Grounds.surfaceFloor),
    S0(StruqTokens.Colors.surface0, StruqTokens.Grounds.surface0),
    S1(StruqTokens.Colors.surface1, StruqTokens.Grounds.surface1),
    S2(StruqTokens.Colors.surface2, StruqTokens.Grounds.surface2),
    S3(StruqTokens.Colors.surface3, StruqTokens.Grounds.surface3),
    Elevated(StruqTokens.Colors.surfaceFloat, StruqTokens.Grounds.surfaceFloat),
}

val LocalStruqDark = staticCompositionLocalOf { false }
val LocalStruqDensity = staticCompositionLocalOf { StruqDensity.Touch }
val LocalStruqLocale = staticCompositionLocalOf { StruqLocale.Nl }
val LocalStruqRegistry = staticCompositionLocalOf { StruqRegistry.Kit }
val LocalStruqFont = staticCompositionLocalOf<FontFamily?> { null }
val LocalStruqReduceMotion = staticCompositionLocalOf { false }
val LocalStruqSurface = compositionLocalOf { StruqSurface.S0 }

/** What the kit calls "the colour of a token in the scheme being drawn". */
@Composable
fun StruqColor.current(): androidx.compose.ui.graphics.Color = resolved(LocalStruqDark.current)

/**
 * Onest as a variable font, one resource (`res/font/onest.ttf`). One Font entry per weight the canon uses, each with its exact
 * `wght` axis value, so 460 and 465 render as 460 and 465 and not as the nearest hundred (API 26 and up).
 */
fun struqFontFamily(onestResId: Int): FontFamily = FontFamily(
    listOf(400, 425, 460, 465, 500).map { w ->
        Font(
            resId = onestResId,
            weight = FontWeight(w),
            style = FontStyle.Normal,
            variationSettings = FontVariation.Settings(FontVariation.weight(w)),
        )
    },
)

enum class StruqRole { Display, Title, Heading, Figure, Body, Strong, Meta, Label }

private fun StruqRole.style(): StruqTextStyle = when (this) {
    StruqRole.Display -> StruqTokens.Typography.display
    StruqRole.Title -> StruqTokens.Typography.title
    StruqRole.Heading -> StruqTokens.Typography.heading
    StruqRole.Figure -> StruqTokens.Typography.figure
    StruqRole.Body -> StruqTokens.Typography.body
    StruqRole.Strong -> StruqTokens.Typography.strong
    StruqRole.Meta -> StruqTokens.Typography.meta
    StruqRole.Label -> StruqTokens.Typography.label
}

/** meta and label sit in the muted ink, every other role in the ink. */
private val StruqRole.quiet: Boolean get() = this == StruqRole.Meta || this == StruqRole.Label

/** The TextStyle of a role for a scheme: the per-theme weight (D-265), the tracking in em and the line height of the role. */
fun struqTextStyle(role: StruqRole, dark: Boolean, family: FontFamily?, ink: StruqColor? = null, compact: Boolean = false): TextStyle {
    val s = role.style()
    val colour = ink ?: if (role.quiet) StruqTokens.Colors.inkMuted else StruqTokens.Colors.ink
    return TextStyle(
        fontFamily = family,
        fontSize = (if (compact) s.compactSize else null) ?: s.size,
        lineHeight = (if (compact) s.compactLine else null) ?: s.line,
        fontWeight = if (dark) s.weightDark else s.weightLight,
        letterSpacing = s.tracking,
        color = colour.resolved(dark),
        // Tabular figures: a column of numbers lines up (D-152).
        fontFeatureSettings = if (role == StruqRole.Figure) "tnum" else null,
    )
}

@Composable
fun struqTextStyle(role: StruqRole, ink: StruqColor? = null, compact: Boolean = false): TextStyle =
    struqTextStyle(role, LocalStruqDark.current, LocalStruqFont.current, ink, compact)

/** Text in a canon role. One line by default only where `maxLines` says so; it never cuts silently (D-097). */
@Composable
fun StruqText(
    text: String,
    role: StruqRole,
    modifier: Modifier = Modifier,
    color: StruqColor? = null,
    maxLines: Int = Int.MAX_VALUE,
    textAlign: TextAlign? = null,
    compact: Boolean = false,
) {
    Text(
        text = text,
        modifier = modifier,
        style = struqTextStyle(role, color, compact),
        maxLines = maxLines,
        overflow = TextOverflow.Ellipsis,
        textAlign = textAlign ?: TextAlign.Unspecified,
    )
}

@Composable
private fun rememberReduceMotion(): Boolean {
    val resolver = LocalContext.current.contentResolver
    // The animator duration scale is how Android says "no animation" (Remove animations in developer and accessibility settings).
    return remember(resolver) { Settings.Global.getFloat(resolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f }
}

@Composable
fun StruqTheme(
    dark: Boolean = isSystemInDarkTheme(),
    density: StruqDensity = StruqDensity.Touch,
    locale: StruqLocale = StruqLocale.Nl,
    fontFamily: FontFamily? = null,
    registry: StruqRegistry = StruqRegistry.Kit,
    content: @Composable () -> Unit,
) {
    val c = StruqTokens.Colors
    val scheme = remember(dark) {
        val on = { t: StruqColor -> t.resolved(dark) }
        (if (dark) darkColorScheme() else lightColorScheme()).copy(
            primary = on(c.primary),
            onPrimary = on(c.primaryOn),
            primaryContainer = on(c.mutedFill),
            onPrimaryContainer = on(c.mutedOn),
            secondary = on(c.inkMuted),
            onSecondary = on(c.surface0),
            background = on(c.surface0),
            onBackground = on(c.ink),
            surface = on(c.surface1),
            onSurface = on(c.ink),
            surfaceVariant = on(c.surface2),
            onSurfaceVariant = on(c.inkMuted),
            surfaceContainer = on(c.surface1),
            surfaceContainerHigh = on(c.surfaceFloat),
            outline = on(c.lineControl),
            outlineVariant = on(c.line),
            error = on(c.dangerFill),
            onError = on(c.dangerOn),
            scrim = on(c.scrim),
        )
    }
    val typography = remember(dark, fontFamily) {
        fun roleStyle(r: StruqRole) = struqTextStyle(r, dark, fontFamily)
        Typography(
            displaySmall = roleStyle(StruqRole.Display),
            titleLarge = roleStyle(StruqRole.Title),
            titleMedium = roleStyle(StruqRole.Heading),
            titleSmall = roleStyle(StruqRole.Strong),
            bodyLarge = roleStyle(StruqRole.Body),
            bodyMedium = roleStyle(StruqRole.Body),
            bodySmall = roleStyle(StruqRole.Meta),
            labelLarge = roleStyle(StruqRole.Strong),
            labelMedium = roleStyle(StruqRole.Label),
            labelSmall = roleStyle(StruqRole.Label),
        )
    }
    val shapes = remember {
        Shapes(
            extraSmall = RoundedCornerShape(StruqTokens.Radius.xs),
            small = RoundedCornerShape(StruqTokens.Radius.sm),
            medium = RoundedCornerShape(StruqTokens.Radius.md),
            large = RoundedCornerShape(StruqTokens.Radius.lg),
            extraLarge = RoundedCornerShape(StruqTokens.Radius.lg),
        )
    }
    val reduce = rememberReduceMotion()
    val haptics = rememberStruqHaptics()
    CompositionLocalProvider(
        LocalStruqDark provides dark,
        LocalStruqDensity provides density,
        LocalStruqLocale provides locale,
        LocalStruqRegistry provides registry,
        LocalStruqFont provides fontFamily,
        LocalStruqReduceMotion provides reduce,
        LocalStruqHaptics provides haptics,
        LocalContentColor provides c.ink.resolved(dark),
    ) {
        MaterialTheme(colorScheme = scheme, typography = typography, shapes = shapes, content = content)
    }
}
