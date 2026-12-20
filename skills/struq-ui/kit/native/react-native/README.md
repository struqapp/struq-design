# struq-ui React Native kit

The canon as React Native components in TypeScript, checked against React Native 0.89, Reanimated 4.8, Gesture Handler 3.5, react-native-svg 15 and expo-haptics 58. It reads `../../generated/tokens.ts`, so every
colour, size, spring and timing is the one the web kit uses. The decision behind it is D-270; each file opens with the D-numbers it
implements.

**Status: typechecked, not run.** `tsc --noEmit` is clean against the real React Native, Reanimated, Gesture Handler, SVG and Expo types
(see `../../../references/platforms.md` section 11). Nobody ran it on a device or a simulator yet, so animation feel, gesture thresholds
and haptics are unverified.

## Install

1. Dependencies: `react-native-svg`, `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler`,
   `react-native-safe-area-context` and `expo-haptics` (a bare app can swap `expo-haptics` for another haptics module by editing
   `haptics.ts`, the only file that imports it).
2. Copy this folder into the app (it needs nothing outside itself except the generated tokens). `tokens.ts` re-exports
   `../../generated/tokens`; if you copy the folder elsewhere, copy `generated/tokens.ts` next to it and change that one line. Do not
   edit the generated file; run `node skill/kit/build-tokens.mjs` to change it.
3. Bundle Onest as one variable font, `Onest[wght].ttf`, and load it under the family name `Onest` (expo-font, or the native font
   linking of a bare app). Per-theme weights (D-265, dark 460 and 425) use `fontVariationSettings`, which the React Native version it was checked
   against (0.89) supports on both platforms; confirm it on the version you ship. `StruqThemeProvider fontMode="static"` instead rounds each role to 400 or 500 and expects static files.
4. Icons need no SVG transformer: `glyph-data.ts` holds the drawings as data and `glyphs.tsx` draws them with react-native-svg. To add a
   glyph, run `node skill/kit/scripts/native-icons.mjs --glyphs a,b,c --only rn --rn-file <this folder>/glyph-data.ts` with the full list
   you want (the file is rewritten, not appended).
5. Wrap the root and mount the hosts once:

```tsx
<GestureHandlerRootView style={{ flex: 1 }}>
  <SafeAreaProvider>
    <StruqThemeProvider>
      <App />
      <ToastHost />
      <ConfirmHeavyHost />
    </StruqThemeProvider>
  </SafeAreaProvider>
</GestureHandlerRootView>
```

The scheme follows the OS; pass `scheme="dark"` or `"light"` for a saved pick. Reanimated needs its Babel plugin
(`react-native-worklets/plugin` in Reanimated 4) as in any Reanimated app.

## Files

- `theme.tsx`: `StruqThemeProvider`, `useStruqTheme()` (palette, density row, locale, `text(role)` with the per-theme weight, `ground(surface, kind)`),
  `SurfaceProvider`, `mix`, `rem`.
- `meanings.ts`, `copy.ts`: the registry (`kitMeanings`, `createRegistry`) and the words the kit prints (nl and en).
- `glyphs.tsx`, `glyph-data.ts`: `Icon`, the six status shapes and the exported drawings.
- `StatusMark.tsx`, `charts.tsx` (`Meter`, `Spark`), `curve.ts` (a copy of `skill/kit/curve.ts`, the monotone cubic of D-266).
- `KpiTile.tsx`, `Panel.tsx`, `ListRow.tsx`: the three data views.
- `Button.tsx`, `HoldButton.tsx`: buttons and the 600ms or 1000ms hold with its hint and success haptic.
- `ConfirmTakeover.tsx`: the full screen confirm (D-267) and `await confirmHeavy({...})`.
- `Toast.tsx`: `notify.undo`, `notify.result`, `notify.failure`; one toast at a time; swipe away; paused while touched.
- `Sheet.tsx`: detents medium and large, the canon drag thresholds, rubber band and release spring, dirty guard, focus restore.
- `motion.ts`, `haptics.ts`, `a11y.ts`: the timings, springs and easings from the tokens, the haptic table and the screen reader helpers.
- `AuthLayout.tsx`, `AuthStage.tsx`, `AuthFields.tsx`, `AuthParts.tsx`, `AuthScreens.tsx`, `authCopy.ts`, `reveal.tsx`: the auth screens and the sign in reveal (D-271 to D-274), see "Auth screens" below. `AuthExample.tsx`: the whole flow with fixture handlers.
- `index.ts`: the public surface. `ExampleScreen.tsx`: a screen that uses all of it.

## Notes for the app

- `HoldButton holdScale`: on Android pass the system long press timeout over 400 (React Native has no API for it, a native module does).
- Toasts: native shows one at a time (`toast.maxVisibleNative`); `<ToastHost maxVisible={3} />` restores the web's three.
- Parity with the web `curve.ts` is a byte copy; `node skill/kit/curve.selftest.mjs` tests the original.
- There is no shadow anywhere: elevation is a surface step (D-040). React Native's `boxShadow` is not used.
- Keyboard: Esc and the hardware back button are `onRequestClose` of the modal, and VoiceOver's escape gesture is `onAccessibilityEscape`.
  A hardware keyboard on iPad has no Esc hook in React Native itself.

## Not covered yet

Swipe rows, pull to refresh, the search field, settings layouts and the desktop views of the web kit are not here. The registry keeps the
kit meanings only; add the app's own with `createRegistry({ ...kitMeanings, ...yours })`.

## Auth screens (D-271 to D-274)

Sign in (address, password with a show toggle, a passkey, SSO buttons, a magic link), sign up with a password meter, forgotten password,
"Check je mail" (the address in strong, resend with a 30 second countdown, change the address, "Open mail"), the six box one time
code, success, and the failure banner. Provider agnostic: each screen takes async handlers, and a handler that fails throws
`new AuthError("wrong" | "locked" | "tooMany" | "offline" | "expired", minutes?)`. Any other error reads as wrong details, a network
`TypeError` as offline. A Clerk, Supabase or Firebase flow is a few lines inside each handler. The extra dependency is none: the
keyboard uses the built in `KeyboardAvoidingView`.

**Layout.** Width decides, at the lg breakpoint (1024). Below it the form fills the screen: a compact stage strip on top (the app's own
KPI tiles, a smooth spark in faint ink and one accent curve that draws once over 1200ms), the primary button in the thumb zone above the
keyboard (`KeyboardAvoidingView behavior="padding"` on both platforms, because React Native draws edge to edge on Android), and the
fields in a `ScrollView` that dismisses the keyboard on drag. At 1024 or more it splits: the stage on the start side (55 percent), the
form column on the end side at most 22rem wide on `surface-1`. `mode="full"` centres the form at 24rem on the floor with the stage
behind it at half ink. Autofill: `textContentType` and `autoComplete` per field kind (`username`, `emailAddress`, `password`,
`newPassword`, `oneTimeCode`, with `sms-otp` on Android); the first field takes focus; the keyboard's Go key submits a sign in.

**The code field** is six boxes over one hidden input, so a paste, the iOS suggestion above the keyboard and the Android SMS suggestion
fill every box at once and the code completes on the sixth digit. A wrong code clears, names the cause and plays the error haptic. On
Android, the SMS Retriever API (which reads the message without a permission) needs a native module such as
`react-native-otp-verify`; the field does not need it, the keyboard suggestion works without.

**Stage variants (D-274).** `brand.variant`: `product` (default) is the only one whose tiles travel in the reveal. `showcase` is up to
three slides (`slides`, each a title of at most eight words, one line, and an `image` or `tiles`) that advance every 7 seconds with a
hairline progress line and a "1 van 3" count, crossfade in 440ms, wait while the software keyboard is up or the app is in the
background, and never advance on their own under reduced motion (the next button still works). `field` is a still drawing of contour
lines in faint ink with one accent line. There is no WebGL or shader on native.

**The reveal (D-272).** `<SignInReveal signedIn auth={...}>` mounts the app under the auth screens when `signedIn` turns true. The
success mark draws (240ms), the form leaves to the end edge, the stage tiles travel onto the app's KPI tiles by one shared value
(measured in window coordinates, transform and opacity only), and `RevealRise` elements rise with the 25ms stagger, capped at 8. It ends
by 1000ms, any tap completes it at once, reduced motion makes it a 120ms crossfade, and it plays once per sign in (not when the app
starts already signed in). Mark each KPI tile of the app with `<RevealTarget id>` and each stage tile with the same `id`; a stage tile
without a target simply fades.

```tsx
const brand: AuthBrand = {
  appName: "Studio Noord",
  promise: "Je werk, je cijfers en je volgende stap op een plek.",
  tiles: [{ id: "open", label: "Openstaand", glyph: "receipt", value: "€ 14.200", spark: [3, 4, 4, 6, 5, 8, 9] }],
};

<SignInReveal
  signedIn={signedIn}
  auth={
    <SignInScreen
      brand={brand}
      onForgot={() => setStep("forgot")}
      onSignUp={() => setStep("signUp")}
      onSubmit={async (email, password) => {
        await api.signIn(email, password); // throws new AuthError("wrong") when the details are wrong
        setSignedIn(true);                 // the success mark and the reveal start here
      }}
      sso={[{ id: "google", label: "Google", mark: require("./assets/google.png"), onPress: signInWithGoogle }]}
    />
  }
>
  <RevealRise index={0}>
    <RevealTarget id="open"><KpiTile label="Openstaand" glyph="receipt" value="€ 14.200" spark={[3, 4, 4, 6, 5, 8, 9]} /></RevealTarget>
  </RevealRise>
</SignInReveal>
```

The SSO brand marks are plain image assets the app supplies in each provider's own artwork; the kit ships none. The stage sits outside
every scroll view on purpose: a scroll view clips the tiles that travel out of it. The haptics are the table of platforms.md section 7:
success on sign in, error on a wrong code.
