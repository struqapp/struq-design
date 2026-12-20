# struq-ui SwiftUI kit

The canon as SwiftUI views for iOS 17 and macOS 14 (Swift 5.9 or newer). It reads `../../generated/StruqTokens.swift`, so every colour,
size, spring and timing is the one the web kit uses. The decision behind it is D-270; each file opens with the D-numbers it implements.

**Status: not compiled.** No Swift toolchain was available when this was written (see `../../../references/platforms.md` section 11 for
what was checked and what was not). Treat the first Xcode build of a new app as the real test, and fix what it reports in the kit.

## Install

1. Copy `skill/kit/generated/StruqTokens.swift` and every file in this folder except `README.md` into your app target. Do not edit
   `StruqTokens.swift`; run `node skill/kit/build-tokens.mjs` to change it.
2. Bundle Onest as a variable font (`Onest[wght].ttf`, the same file the web kit ships) and list it under "Fonts provided by application"
   in Info.plist. Set `StruqTheme(variableFont: false)` if you ship only static weights; the kit then rounds each role to the nearest
   Font.Weight (the dark 460 reads as medium, which is why the variable file is worth shipping).
3. Export the icons: `node skill/kit/scripts/native-icons.mjs --glyphs check,delete,timer,... --only ios --out <dir> --split` writes
   `StruqIcons.xcassets`. Drag it into the target. `--split` also writes the `-base` and `-accent` layers that the live accent needs.
4. Wrap the root: `ContentView().struqTheme(StruqTheme(density: .touch, locale: .nl))`. The scheme follows the system through
   `colorScheme`; to offer a saved pick, apply `.preferredColorScheme` yourself.
5. Mount `.struqToastHost()` once near the root and, if you use the async door, `.struqConfirmHost()`.

## Files

- `StruqTheme.swift`: the `struqTheme` environment value (density, locale, registry, variable font), the type roles with per-theme
  weights (D-265; a variable Onest gets the exact `wght` axis value), `.struqText(role)`, surfaces and the `mixed` helper.
- `StruqMeanings.swift`: the registry (`StruqRegistry.kit`, `adding([...])`), tones and the words the kit prints (`StruqCopy`).
- `StruqGlyph.swift`: icons from the asset catalog plus the six status shapes drawn in a `Canvas` on a 16 grid.
- `StruqStatusMark.swift`: glyph plus word in the meaning's tone; a healthy meaning is quiet.
- `StruqCurve.swift`: the monotone cubic of `kit/curve.ts`, ported.
- `StruqCharts.swift`: `StruqMeter` and `StruqSpark`.
- `StruqKpiTile.swift`, `StruqPanel.swift`, `StruqListRow.swift`: the three data views.
- `StruqButton.swift`, `StruqHoldButton.swift`: buttons and the 600ms or 1000ms hold with its hint and success haptic.
- `StruqConfirmTakeover.swift`: the full screen confirm (D-267), as a modifier and as `await StruqConfirmCenter.shared.ask(...)`.
- `StruqToast.swift`: one toast at a time, undo, result and failure doors, swipe away, paused while touched.
- `StruqSheet.swift`: the system sheet with canon detents, dirty guard and a visible Close button.
- `StruqHaptics.swift`: `StruqHaptics.play(.success)`, throttled 50ms, none on iPad and Mac, a user toggle in UserDefaults.
- `ExampleScreen.swift`: a screen that uses all of it.
- `StruqAuthCopy.swift`, `StruqAuthStage.swift`, `StruqAuthLayout.swift`, `StruqAuthFields.swift`, `StruqSsoButtons.swift`, `StruqAuthNotice.swift`,
  `StruqAuthScreens.swift`, `StruqSignInReveal.swift`: the auth screens and the sign-in reveal (D-271 to D-274), see "Auth screens" below.

## A short screen

```swift
StruqPanel(title: "Openstaande facturen", glyph: "receipt", link: StruqPanelLink(label: "Open facturen") { open() }) {
    StruqKpiTile(label: "Openstaand", glyph: "receipt", value: "€ 14.200",
                delta: StruqKpiDelta(text: "+3,0%", direction: .up, good: false),
                spark: [3, 4, 4, 6, 5, 8, 9], caption: "12 facturen")
    StruqListRow(primary: "Factuur 1042", meta: "Website Vermeer", status: "late", time: "5 min", onTap: open)
}
```

Memberwise initialisers follow the declaration order of each struct, so pass arguments in the order the properties are listed.

## Where it follows the system on purpose (D-106)

The sheet, the confirm dialog, the keyboard and the scroll physics are the system's. So the sheet's drag thresholds, rubber band and
release spring are the system's, not the canon numbers; the React Native and Compose kits implement those by hand. Dirty guard: the
swipe and the scrim tap are switched off while `dirty`; iOS 17 has no callback for a blocked swipe, so only the Close button asks.

## Not covered yet

Swipe rows, pull to refresh, the search field, settings layouts and the desktop views of the web kit are not here. The registry keeps the
kit meanings only; add the app's own with `StruqRegistry.kit.adding`.

## Auth screens (D-271 to D-274)

A sign in, sign up, forgotten password, "Check je mail", six box code and success screen, plus the reveal that carries the sign in into
the app's first screen. Provider agnostic: every screen takes async throwing handlers and shows whatever a handler throws as a
`StruqAuthError` (`kind`: `.wrong`, `.locked`, `.tooMany`, `.offline`, `.expired`; `minutes` for locked). Clerk, Firebase, Supabase or your
own API are wired inside the handlers.

**Layout.** Width decides, at the lg breakpoint (1024pt). Below it the form fills the screen with a compact stage strip on top (the app's
own tiles, a smooth spark in faint ink and one accent curve that draws once over 1200ms), the primary button pinned in the thumb zone with
`safeAreaInset(edge: .bottom)` so it rides above the keyboard, and `scrollDismissesKeyboard(.interactively)`. At 1024pt or more it splits:
the stage on the start side (55 percent), the form at most 352pt wide, centred on `surface-1`. `StruqAuthBrand(mode: .full)` centres the
form at 384pt on the floor with the stage behind it. Autofill is `textContentType` per field kind (`.username`, `.emailAddress`,
`.password`, `.newPassword`, `.oneTimeCode`); the first field takes focus; Enter submits.

**Stage variants (D-274).** `product` (default) shows the app's tiles and is the only one whose tiles travel in the reveal. `showcase` is
up to three slides (a title of at most eight words, one line, an image asset or tiles) that advance every 7 seconds with a hairline
progress line and a "1 van 3" count, crossfade in 440ms, wait while a field has focus or the app is not active, and never advance on their
own under reduced motion (the next button still works). `field` is a still drawing of contour lines in faint ink with one accent line;
there is no shader on native.

```swift
let brand = StruqAuthBrand(
    appName: "Studio Noord", promise: "Alles wat je bedrijf nodig heeft, op een plek.",
    tiles: [
        StruqAuthStageTile(id: "open", label: "Openstaand", glyph: "receipt", value: "€ 14.200", spark: [3, 4, 4, 6, 5, 8, 9]),
        StruqAuthStageTile(id: "paid", label: "Betaald", glyph: "done", value: "27", spark: [2, 3, 5, 4, 6, 7, 9]),
    ]
)

StruqSignInReveal(signedIn: session.isSignedIn) {
    if session.isSignedIn {
        StruqAuthSuccess(brand: brand)
    } else {
        StruqSignInScreen(
            brand: brand,
            onSubmit: { email, password in try await api.signIn(email, password) },   // throw StruqAuthError(kind: .wrong) on bad details
            onForgot: { route = .forgot },
            onSignUp: { route = .signUp },
            onPasskey: { try await api.signInWithPasskey() },
            onMagicLink: { email in try await api.sendMagicLink(email) },
            sso: [StruqSsoProvider(id: "google", name: "Google", mark: "sso-google")],   // an image asset you supply
            onSso: { provider in try await api.signIn(with: provider.id) }
        )
    }
} app: {
    Dashboard()   // its KPI tiles carry .struqRevealTarget("open"), its blocks .struqRevealRise(0), (1), ...
}
```

**Screens.** `StruqSignInScreen`, `StruqSignUpScreen` (with `StruqPasswordMeter`), `StruqForgotPasswordScreen`, `StruqCheckMailScreen` (the
address in strong, a 30 second resend countdown, change the address, "Open mail" through `message://` on iOS and `mailto:` on the Mac),
`StruqCodeScreen` (one hidden text field behind six boxes, so a paste fills all and the sixth digit completes; a wrong code clears, names the
cause and plays the error haptic), `StruqAuthSuccess` (the mark draws in 240ms and plays the success haptic). The pieces are public too:
`StruqAuthLayout`, `StruqAuthStage`, `StruqAuthField`, `StruqPasswordField`, `StruqOtpField`, `StruqSsoButtons`, `StruqAuthBanner`.

**Reveal (D-272).** Mark the dashboard KPI tiles with `.struqRevealTarget(id)` (the same id as the stage tile) and its blocks with
`.struqRevealRise(index)`. When `signedIn` turns true: 0 to 240ms the success mark draws, then the form leaves to the end edge and the stage
tiles travel into the tiles (`matchedGeometryEffect`, 440ms on the heavy curve), then the rest rises with the 25ms stagger (capped at 8),
all done by 1100ms. A tap completes it at once. It plays once per sign in, never when the container first appears already signed in.
Under reduced motion it is a 120ms crossfade. Outside `StruqSignInReveal` every reveal modifier does nothing.

**Assets.** Icons used: `error`, `warning`, `check`, `lock`, `mail`, `timer`, `offline`, `history`, `chevron-right` (export them with
`native-icons.mjs`). SSO brand marks are plain image assets you add to your catalog; the kit ships none.
