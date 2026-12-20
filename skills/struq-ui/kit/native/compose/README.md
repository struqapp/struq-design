# struq-ui Compose kit

The canon as Jetpack Compose composables, restyling Material 3 (Compose UI 1.8 or newer, Material 3 1.3 or newer, minSdk 26, Kotlin 2.0
or newer). It reads `../../generated/StruqTokens.kt`, so every colour, size, spring and timing is the one the web kit uses. The decision
behind it is D-270; each file opens with the D-numbers it implements.

**Status: not compiled.** No Android build was possible when this was written (see `../../../references/platforms.md` section 11 for what
was checked and what was not). Treat the first Gradle build of a new app as the real test, and fix what it reports in the kit.

## Install

1. Copy `skill/kit/generated/StruqTokens.kt` (package `struq.tokens`) and every `.kt` file in this folder (package `struq.kit`) into your app
   module. Do not edit `StruqTokens.kt`; run `node skill/kit/build-tokens.mjs` to change it. If you change the package, change the imports.
2. Bundle Onest as a variable font at `res/font/onest.ttf` (the same file the web kit ships) and build the family once:
   `StruqTheme(fontFamily = struqFontFamily(R.font.onest))`. The kit adds one entry per weight the canon uses (400, 425, 460, 465, 500), each
   with its exact `wght` axis value. Without a font family the system font is used and the weights round to the system's.
3. Export the icons: `node skill/kit/scripts/native-icons.mjs --glyphs check,delete,timer,... --only android --out <dir> --split`, then copy
   `android/res/drawable/*.xml` into `res/drawable`. They are looked up by name (`deck_<glyph>`), `--split` adds the `_base` and `_accent`
   layers the live accent needs.
4. Wrap the root: `StruqTheme(density = StruqDensity.Touch, locale = StruqLocale.Nl) { ... }`. The scheme follows the system; pass `dark` to
   offer a saved pick. StruqTheme also fills `MaterialTheme`, so stock Material 3 components pick up the same colours, shapes and type.
5. Put `StruqToastHost(center)` as the last child of a `Box` that fills the screen, and `StruqConfirmHost(center)` once if you use the async
   door.

## Files

- `StruqTheme.kt`: `StruqTheme`, the CompositionLocals (dark, density, locale, registry, font, reduced motion, surface), the type roles with
  per-theme weights (D-265), `StruqText`, `struqFontFamily`, and the Material 3 mapping.
- `StruqMeanings.kt`: the registry (`StruqRegistry.Kit`, `adding(...)`), tones and the words the kit prints (`StruqCopy`).
- `StruqGlyph.kt`: icons from `res/drawable` plus the six status shapes drawn on a 16 grid with Compose's own SVG path parser.
- `StruqStatusMark.kt`: glyph plus word in the meaning's tone; a healthy meaning is quiet.
- `StruqCurve.kt`: the monotone cubic of `kit/curve.ts`, ported.
- `StruqCharts.kt`: `StruqMeter` and `StruqSpark`.
- `StruqKpiTile.kt`, `StruqPanel.kt`, `StruqListRow.kt`: the three data views.
- `StruqButton.kt`, `StruqHoldButton.kt`: buttons and the 600ms or 1000ms hold with its hint and success haptic.
- `StruqConfirmTakeover.kt`: the full screen confirm (D-267), as a composable and as `center.ask(...)`.
- `StruqToast.kt`: one toast at a time, undo, result and failure doors, swipe away, paused while touched.
- `StruqSheet.kt`: Material 3's `ModalBottomSheet` with canon detents, dirty guard and a visible Close button.
- `StruqHaptics.kt`: `LocalStruqHaptics.current.play(StruqHapticKind.Success)`, throttled 50ms, a user toggle.
- `StruqAuthCopy.kt`: the words of the auth screens (nl and en), `StruqAuthFailure`, `StruqAuthException`, `struqPasswordLevel`, `struqIsEmail`.
- `StruqAuthStage.kt`: the stage (`Product`, `Showcase`, `Field` as a still drawing), the one accent curve and the stage state.
- `StruqAuthLayout.kt`: the split, the full screen layout and the phone column with the stage strip, the keyboard and the thumb zone button.
- `StruqAuthFields.kt`: `StruqAuthField`, `StruqPasswordField`, `StruqPasswordMeter`, `StruqOtpField`.
- `StruqSsoButtons.kt`, `StruqAuthNotice.kt`: SSO buttons with brand marks as plain assets, the failure banner, "Check je mail" and the resend row.
- `StruqAuthScreens.kt`: `StruqSignInScreen`, `StruqSignUpScreen`, `StruqForgotPasswordScreen`, `StruqCheckMailScreen`, `StruqCodeScreen`, `StruqAuthSuccess`.
- `StruqSignInReveal.kt`: the sign in reveal (D-272) on shared element transitions.
- `ExampleScreen.kt`: a screen that uses all of it.

## A short screen

```kotlin
StruqPanel(title = "Openstaande facturen", glyph = "receipt", link = StruqPanelLink("Open facturen") { open() }) {
    StruqKpiTile(label = "Openstaand", glyph = "receipt", value = "€ 14.200",
        delta = StruqKpiDelta("+3,0%", StruqDirection.Up, good = false),
        spark = listOf(3.0, 4.0, 4.0, 6.0, 5.0, 8.0, 9.0), caption = "12 facturen")
    StruqListRow("Factuur 1042", meta = "Website Vermeer", status = "late", time = "5 min", onClick = open)
}
```

## Android specifics

- The hold scales with the system long press timeout over its 400ms default (D-126), read from `LocalViewConfiguration`.
- Haptics use Compose's `HapticFeedbackType` (Confirm, Reject, SegmentTick, GestureThresholdActivate, ToggleOn, ToggleOff, LongPress,
  GestureEnd). A warning has no Android equivalent and plays nothing. Compose UI before 1.8 does not have these types.
- Reduced motion is read from the animator duration scale (0 means no animation); the kit then swaps its rises for a 120ms fade.
- TalkBack activates a hold button through its click semantics, with no hold; the button asks twice by itself unless you pass `onFallback`.
- The toast is not a Material Snackbar on purpose; it keeps a polite live region so TalkBack announces it and focus never moves in.

## Auth screens (D-271 to D-274)

Sign in, sign up, forgotten password, "Check je mail", a six box one time code, success and the failure banner, plus the reveal that turns
the auth screen into the dashboard. Needs Compose UI 1.8 (the `ContentType` autofill API), Compose animation 1.7 (shared elements) and
lifecycle-runtime-compose 2.8. Call `enableEdgeToEdge()` in the activity so `imePadding` and `navigationBarsPadding` get their insets.
Export the glyphs the screens use: `lock, mail, error, warning, check, offline`. **Not compiled**, like the rest of this kit.

- **Phone** (under 1024dp): a compact stage strip on top (the app's own KPI tiles and one accent curve that draws once over 1200ms), the form
  fills the screen above the keyboard, the primary button is pinned in the thumb zone. **Tablet or wide window**: the split, a stage of
  55 percent on the start side and the form at most 352dp on the raised surface. `StruqAuthMode.Full` centres the form at 384dp on the floor
  with the stage behind it, faint.
- **Stage variants** (D-274): `Product` (default, the only one whose tiles travel in the reveal), `Showcase` (up to three slides, a title of
  at most eight words and one line, 7 seconds each with a hairline progress line and "1 van 3", a 440ms crossfade; it pauses while a field has
  focus or the app is in the background and never advances on its own under reduced motion; a tap on it goes to the next slide) and `Field`,
  which on native is a **still drawing** of contour lines in faint ink with one accent line. There is no shader on native.
- **Autofill**: email is username plus email address, the password field is password or new password, the code is one time code. The code field
  is one hidden text field with six boxes on top, so a paste or the keyboard's SMS suggestion fills all six, and it completes on the sixth
  digit. For a silent read of the SMS use the SMS Retriever API in the app (the message must carry your app hash) and feed the digits to
  `StruqOtpField(onValueChange)`.
- **Failures**: handlers are `suspend` and throw `StruqAuthException(StruqAuthFailureKind.Wrong | Locked | TooMany | Offline | Expired, minutes)`.
  The screen shows the one banner, keeps what was typed, and a wrong code clears the boxes, says why and plays the error haptic.
- **Haptics**: success on sign in (`StruqAuthSuccess`), error on a wrong code. Both go through `LocalStruqHaptics`, so `StruqTheme` must wrap the screens.

```kotlin
val stage = StruqAuthStageSpec(
    appName = "Studio Noord",
    promise = "Alles wat je klanten nodig hebben, op een plek.",
    tiles = listOf(
        StruqStageTile("open", "Openstaand", "receipt", "€ 14.200", spark = listOf(3.0, 4.0, 4.0, 6.0, 5.0, 8.0, 9.0)),
        StruqStageTile("paid", "Betaald", "done", "27", spark = listOf(5.0, 5.0, 6.0, 7.0, 9.0, 9.0, 12.0)),
    ),
)

StruqSignInReveal(
    signedIn = session != null,
    auth = { success ->
        StruqSignInScreen(
            stage = stage,
            onSignIn = { email, password -> auth.signIn(email, password) },   // throws StruqAuthException on a failure
            onForgot = { nav.to("forgot") },
            onSignUp = { nav.to("sign-up") },
            onPasskey = { auth.passkey() },
            sso = listOf(StruqSsoProvider("google", "Google", R.drawable.sso_google)),
            onSso = { id -> auth.sso(id) },
            success = if (success) StruqAuthSuccessKind.SignIn else null,
        )
    },
    app = {
        Dashboard(
            band = { StruqKpiTile(label = "Openstaand", glyph = "receipt", value = "€ 14.200", modifier = Modifier.struqRevealTarget("open")) },
        )
    },
)
```

The reveal: the success mark draws (240ms), the form leaves to the end edge, the stage tiles travel to the dashboard tiles that carry the same
id (`Modifier.struqRevealTarget(id)`, 440ms on the heavy ease), the sidebar enters from the start edge (`Modifier.struqRevealSidebar()`) and the
rest rises with the 25ms stagger (`Modifier.struqRevealRise(index)`), all by 1100ms. A tap completes it at once, reduced motion makes it a 120ms
crossfade, and a session that is already signed in at the first composition never plays it.

## Where it follows the system on purpose (D-106)

The sheet, the dialog and the scroll physics are Material's. So the sheet's drag thresholds, rubber band and release spring are
Material's, not the canon numbers; the React Native kit implements those by hand. Dirty guard: a drag down, the scrim tap and the back
gesture ask before they close.

## Not covered yet

Swipe rows, pull to refresh, the search field, settings layouts and the desktop views of the web kit are not here. The registry keeps the
kit meanings only; add the app's own with `StruqRegistry.Kit.adding(...)`.
