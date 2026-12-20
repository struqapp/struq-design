# Platforms

How the canon lands on each platform: which generated file to use, what the platform owns, and where the canon bends. Every rule carries its decision ID. Values live in `kit/tokens.json`; never retype one here or in an app (D-003).

Platforms: **Web** (React, Next, Vite), **Desktop** (Tauri, Electron), **RN** (React Native, Expo), **iOS** (SwiftUI), **Android** (Jetpack Compose).

**What the kit has per platform (D-209).** The components in `kit/components` are React DOM: they run on web, Tauri and Electron. React Native, SwiftUI and Compose each have a starter kit in `kit/native/` (section 11: what it contains, how to adopt it, what was checked), plus the generated tokens, the motion and haptic specs and this file. Where a native kit has no component yet, build the "S" item in section 5 to its spec. The coverage table is in `SKILL.md`.

## 1. Generated outputs

One `tokens.json`, four outputs. Run `node kit/build-tokens.mjs`; it fails if any contrast floor is missed (D-002, D-003). Never hand-edit a generated file.

| Output | Platforms | Contains | How an app consumes it |
|---|---|---|---|
| `generated/tokens.css` | Web, Desktop renderer | Colour roles per `[data-theme]`, density per `[data-density]`, motion per `[data-motion]`, `@theme inline` for Tailwind v4, surface classes that set `--host` | `@import "tailwindcss"; @import "./generated/tokens.css";` then `bg-surface-1 text-ink` |
| `generated/tokens.ts` | RN, Expo, any JS | `colors.light` and `colors.dark` by role key, `grounds`, `font`, `type`, `space`, `radius`, `density`, `iconSize`, `motion`, `gesture`, `toast`, `haptics`, `shell`, `z` | `import { colors, motion } from "./generated/tokens"` |
| `generated/StruqTokens.swift` | iOS | `StruqTokens.Colors.surface0.resolved(for: scheme)`, `.Grounds`, `.Typography`, `.Motion`, `.Gestures`, `.Haptics` | Add to the target; read the scheme from `@Environment(\.colorScheme)` |
| `generated/StruqTokens.kt` | Android | `StruqTokens.Colors`, `.Grounds`, `.Typography`, `.Motion.Eases`, `.Motion.Springs`, `.Gestures`, `.Shell` | Add to the module; a `StruqTheme` picks light or dark |

- Surface classes set the surface and `--host` together, so every interaction ground resolves against the surface it sits on and stays visible (D-023). Never write a raw hover colour; read the ground variable. Native outputs carry the grounds per host surface (`grounds[theme].hosts[surface][ground]` in `tokens.ts`).
- Attributes live on `<html>`: `data-theme="light|dark"` (absent means follow the OS), `data-density="compact|comfortable|touch"`, `data-motion="reduced"` (D-022, D-062, D-081). `tokens.md` section 2 owns what each does.
- Every ramp is resolved to hex at build time on every platform; the only runtime colour mix is the web accent override `--app-accent` (D-020). An app sets only its accent (`color.inputs.accent`). The accent never becomes a primary fill, a focus colour or a status (D-025, D-027, D-028).

```ts
// RN: pick the role set by scheme. Role keys match the CSS variable names.
const c = colors[scheme];          // c["surface-1"], c.ink, c["ink-muted"]
```

## 2. Theme: follow the OS, decided before first paint

A new app follows the OS theme until the user picks one; the pick is saved and wins; it is made before the first frame, so there is never a flash (D-022, D-094). Fonts are self-hosted with metric-matched fallbacks.

### Web

Inline `kit/theme-boot.js` in `<head>`, before any stylesheet that paints, plus `<meta name="color-scheme" content="light dark">`. That file is the only copy of the script: it reads `struq-theme`, `struq-density` and `struq-motion` and sets `data-theme`, `data-density` (touch on a coarse pointer) and `data-motion` before paint. With no `data-theme`, `tokens.css` follows `prefers-color-scheme` on its own.

- Vite: paste it into `index.html` (or a plugin). Next: render it in the root layout `<head>` through `dangerouslySetInnerHTML`, and put `suppressHydrationWarning` on `<html>` only.
- Preload the self-hosted font files that paint above the fold and use `size-adjust` fallbacks (D-094, D-099). Chrome text is unselectable (`user-select: none`); content opts in with a class.

### Desktop

- Use the same script in the renderer, plus a window background that matches the theme before the webview paints. Create the window hidden and show it on `ready-to-show` (D-094).
- Electron: `nativeTheme.themeSource = "system" | "light" | "dark"` mirrors the in-app pick. Tauri: `window.setTheme("light" | "dark" | null)` (`null` follows the OS) and `backgroundColor` in the window config (D-022).

```ts
// Electron main process
const win = new BrowserWindow({
  show: false,
  backgroundColor: colors[nativeTheme.shouldUseDarkColors ? "dark" : "light"]["surface-floor"],   // from tokens.ts
});
win.once("ready-to-show", () => win.show());
```

### React Native and Expo

- `app.json`: `"userInterfaceStyle": "automatic"`. Read the saved pick synchronously (MMKV) before the first render, or hold the splash with `expo-splash-screen` `preventAutoHideAsync()` until it is read.
- `Appearance.setColorScheme("light" | "dark" | null)` applies the pick to native chrome; `null` follows the OS. `SystemUI.setBackgroundColorAsync(...)` (`expo-system-ui`) sets the root background so no white shows during start.

```ts
const system = useColorScheme();                 // "light" | "dark" | null
const pick = storage.getString("struq-theme");    // synchronous read
const scheme = pick === "light" || pick === "dark" ? pick : system ?? "light";
```

### SwiftUI

```swift
@AppStorage("struq-theme") private var pick = "system"        // "system" | "light" | "dark"

WindowGroup { Root() }
    .preferredColorScheme(pick == "light" ? .light : pick == "dark" ? .dark : nil)  // nil follows the OS
```

Define the launch screen colour in the asset catalog with light and dark variants so the launch frame already matches.

### Compose

`isSystemInDarkTheme()` is the default; the saved pick overrides it. Read the pick from DataStore before `setContent`, holding the system splash with `installSplashScreen().setKeepOnScreenCondition { !prefsLoaded }`. Set `android:windowBackground` in `themes.xml` and `values-night/themes.xml`.

## 3. Density and hit areas

Density is app-wide: one setting for the whole app, never switched per screen (D-224). The values are in `tokens.md` section 9.

- Defaults: phones and any coarse pointer are touch; a fine pointer (desktop web and desktop apps) starts in compact until the user picks a density, and a stored choice always wins (D-189, D-224, D-253). `theme-boot.js` decides this before first paint; comfortable is a setting, never the starting point.
- A coarse pointer forces touch over any saved density, so a settings screen does not show the density control there (D-062, D-214). Rows use `min-height`, never `height`.
- Hit areas: web fine pointer at least 24px, web coarse 44px, iOS 44pt, Android 48dp. A native control may look 32 tall while its hit area grows (D-063).

| Platform | How to grow the hit area |
|---|---|
| Web | A transparent `::before` with `inset: -Npx`, or padding; 16px checkboxes get a 24px area |
| RN | `hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}` or a `minHeight: 44` wrapper |
| iOS | `.frame(minWidth: 44, minHeight: 44).contentShape(Rectangle())` |
| Android | `Modifier.minimumInteractiveComponentSize()` (Material does this; custom controls must add it) or `sizeIn(minWidth = 48.dp, minHeight = 48.dp)` |

## 4. Type

One family, Onest, self-hosted and bundled; the face is a token (D-050, D-246). The web stack is `font.ui` in `tokens.ts`; native uses the family name `font.uiNative` (`Onest`) in `tokens.ts` and `StruqTokens.Fonts.uiNative` in Swift, because a CSS stack is not a valid `fontFamily` on RN (D-209). Eight roles, nothing under 12, tabular numerals on every figure (D-051, D-052, D-054).

| Role | Size / line | Web | RN | iOS | Android |
|---|---|---|---|---|---|
| display | 32 / 40 | rem | `fontSize` scaled | `relativeTo: .largeTitle` | 32.sp |
| title | 20 / 28 | rem | scaled | `relativeTo: .title3` | 20.sp |
| heading | 16 / 24 | rem | scaled | `relativeTo: .headline` | 16.sp |
| figure | 24 / 32 | rem, tabular | scaled, `fontVariant: ["tabular-nums"]` | `relativeTo: .title2`, `.monospacedDigit()` | 24.sp, `fontFeatureSettings = "tnum"` |
| body | 15 / 22 (compact 14 / 20) | rem | scaled | `relativeTo: .subheadline` | 15.sp |
| strong | 15 / 22, 500 light, 460 dark | rem | scaled | `relativeTo: .subheadline`, medium weight | 15.sp, `FontWeight(500)` or `FontWeight(460)` |
| meta | 13 / 18 | rem | scaled | `relativeTo: .footnote` | 13.sp |
| label | 12 / 16, 465 light, 425 dark | rem | scaled | `relativeTo: .caption` | 12.sp |

The iOS column is D-186; Android sizes are `StruqTokens.Typography` in `sp`.

**Weights are per theme (D-265).** Light on dark reads one weight heavier, so the dark theme drops every weight above 400 by about 40 (strong, heading and figure 500 to 460, label 465 to 425; body, meta, title and display stay 400). Each platform reads the weight for the theme it is drawing, never one value for both: web `--text-<role>-weight` is set in each theme block; React Native and Expo read `type.<role>.weight.light` or `.dark` from `tokens.ts`; SwiftUI reads `StruqTextStyle.weightLight` and `weightDark` (the nearest `Font.Weight`, which has no in-between values) and `axisLight` and `axisDark` (the exact 100 to 900 value, for the variable font); Compose reads `weightLight` and `weightDark` as `FontWeight(460)` and so on. A variable Onest renders the in-between values exactly: bundle the variable file (RN, Android `res/font` with a `wght` axis, iOS via the variable font and `.weight` or a `wght` variation); with a static font only the 400 and 500 files exist, so pick the nearest (400 or 500) and keep the dark one at 400 or 500 by the same drop, and say in the app's notes that the weights are rounded.

- **Web.** rem and unitless line heights, so browser overrides work. Fields use 16px under a coarse pointer, or iOS Safari zooms the page (D-055).
- **RN.** Keep `allowFontScaling` on; `fontFamily: font.uiNative`; rows use `minHeight` (D-056, D-062).
- **iOS.** `Font.custom(_:size:relativeTo:)` so text follows Dynamic Type, and `@ScaledMetric(relativeTo: .subheadline)` for row heights. Bundle the font and list it in `UIAppFonts`.
- **Android.** Sizes and line heights in `sp`; bundle the font in `res/font`.
- Display text never truncates; truncated text keeps a line box of at least 1.3 and stays reachable by accessible name (D-055, D-098).

```swift
Text("Open facturen")
    .font(.custom(StruqTokens.Fonts.uiNative, size: 15, relativeTo: .subheadline))
    .frame(minHeight: rowHeight)           // @ScaledMetric(relativeTo: .subheadline) var rowHeight = 44
```

## 5. Platform component, kit component or spec

**K** = the kit component (React DOM: web, Tauri, Electron). **P** = the platform component, styled with canon colours where the platform allows. **S** = spec only: no kit component covers it, so build it to the cited rule and the generated tokens (D-209). The native kits of section 11 cover the confirm, sheet and toast rows for React Native, SwiftUI and Compose. Native apps use platform components wherever the platform has an idiom; system chrome keeps the system material (iOS 26 Liquid Glass); D-040 governs app content only (D-106).

| Pattern | Web, Desktop | RN, Expo | iOS | Android |
|---|---|---|---|---|
| Dialog | K `Dialog` | S on RN `Modal` | P `.alert`, `.confirmationDialog`, `.sheet` | P M3 Dialog in canon colours |
| Bottom sheet | K `Sheet` (one height, its content capped at 90dvh; D-162, D-183). Desktop may use a dialog instead | S on `@gorhom/bottom-sheet`, canon spring, clamped | P `.sheet` with `presentationDetents` (`.medium`, `.large`), `presentationDragIndicator(.visible)`, `interactiveDismissDisabled(dirty)` | P `ModalBottomSheet` (system detents) |
| Toast | K `Toaster` and `notify` on Sonner; desktop adds an OS notification when hidden (D-182, D-199) | S one-at-a-time undo bar | No toast idiom: inline status, or an undo bar that posts `AccessibilityNotification.Announcement` | P `SnackbarHost`, one at a time |
| Swipe row | K `SwipeRow`, touch only, plus overflow menu (D-163). Desktop: hover actions and a context menu | P RNGH `ReanimatedSwipeable` | P `.swipeActions` | P `SwipeToDismissBox`, one action per edge, plus overflow |
| Context menu | K `Menu` plus a visible "more" button | P native menu (zeego) | P `.contextMenu` | P `DropdownMenu` |
| Pull to refresh | None: a button plus freshness (D-166) | P `RefreshControl` | P `.refreshable` | P `PullToRefreshBox` |
| Tooltip | K `Tooltip` (Radix) | None: long press shows the label | `.help` (pointer only) | P `TooltipBox` |
| Tab bar | K `AppShell` tab bar (web); desktop has none | S React Navigation tabs | P `TabView` | P `NavigationBar` |
| Switch, segmented, field, settings row | K `Switch`, `Segmented`, `Field`, `SettingsRow` | S to `states-and-components.md` section 15 | P `Toggle`, `Picker(.segmented)`, `TextField`, `Form` | P `Switch`, `SingleChoiceSegmentedButtonRow`, `TextField`, list items |
| Title bar | Electron `titleBarOverlay`; Tauri decorum | n/a | n/a | n/a |

- Tab bar: at most 4 places plus "Meer", 56 tall plus safe area, on mobile web and RN. Native defers to the platform bar (D-104).
- Sheets replace popovers and menus on a coarse pointer below `md` (48rem), never by width alone; a narrow desktop window keeps its popover and gets the drawer (D-104, D-193, D-225). There is no shell change at `sm` or `xl`; inside a panel, container queries decide.
- Below 480px of height the header stays and the tab bar hides (D-190).
- Primary lists virtualise above 200 rows: `@tanstack/react-virtual` on web, FlashList on React Native, `List` or `LazyColumn` natively (D-191).
- Where a pattern is P, the canon still sets what it contains: word budgets, one primary, verbs, icon family (D-140, D-012, D-110).

**Where the canon bends per platform (D-106):** navigation push, present and predictive-back transitions stay system-timed; type follows Dynamic Type and sp (D-056); theme follows the OS with an in-app override (D-022); haptics are none on iPad or Mac (D-167); system sheets at partial detents and tab bars render the system material on iOS 26, so do not override `presentationBackground` for them. A native wizard is one screen with steps swapping in place, not stack pushes (D-222).

## 6. Desktop: Tauri and Electron

The renderer is the web build (`tokens.css`). These rules cover the window around it (D-105).

### Window bounds

- Set a minimum size at which the shell still works: 390 by 480 (D-194); below the minimum the rail layout must hold, never a broken sidebar.
- Persist the restored bounds and the maximized flag. On start, check that the saved bounds still intersect a connected display, else fall back to centred defaults.
- Tauri: `minWidth` and `minHeight` in `tauri.conf.json`, and `tauri-plugin-window-state`. Electron: `minWidth`, `minHeight`, save `win.getNormalBounds()` (not `getBounds()`, which is the maximized size) and `win.isMaximized()`, debounced on resize and move.

### Tray apps hide on close

Closing the window hides it. Quit lives in the tray menu and the app menu.

```ts
// Electron
let quitting = false;
app.on("before-quit", () => { quitting = true; });
win.on("close", (e) => { if (!quitting) { e.preventDefault(); win.hide(); } });
```

```rust
// Tauri v2
.on_window_event(|window, event| {
    if let tauri::WindowEvent::CloseRequested { api, .. } = event {
        api.prevent_close();
        let _ = window.hide();
    }
})
```

The tray icon needs the `tray-icon` Cargo feature in Tauri (`TrayIconBuilder`) and a `Tray` in Electron.

### Overlay windows never take focus

A pill, a toast window or a paste trace that steals focus breaks whatever the user was typing into.

```ts
// Electron
const pill = new BrowserWindow({ focusable: false, skipTaskbar: true, alwaysOnTop: true, show: false, frame: false, transparent: true });
pill.showInactive();
```

```rust
// Tauri v2: .focused(false) is long-standing; .focusable(false) needs Tauri 2.8 or newer
WebviewWindowBuilder::new(app, "pill", WebviewUrl::App("pill.html".into()))
    .focused(false).focusable(false).skip_taskbar(true).always_on_top(true).decorations(false).build()?;
```

### Title bar and Windows 11 snap layouts

- The desktop title bar is 44 tall (D-101). Keep real OS caption buttons so the snap layout flyout on the maximize button keeps working.
- Electron: `titleBarStyle: "hidden"` plus `titleBarOverlay`; re-colour it on a theme change with `win.setTitleBarOverlay()`. Tauri: `tauri-plugin-decorum`, `create_overlay_titlebar()`, with the `decorum:allow-show-snap-overlay` permission; on macOS `titleBarStyle: Overlay` and a hidden title.
- Draw the drag area with `-webkit-app-region: drag` (Electron) or `data-tauri-drag-region` (Tauri), and mark every button, tab and field inside it `no-drag`.

```ts
new BrowserWindow({
  titleBarStyle: "hidden",
  titleBarOverlay: { color: surface0, symbolColor: ink, height: 44 },   // values from tokens.ts, per theme
});
```

Desktop uses the fine-pointer rules: 24px hit areas, hover and tooltips on, no pull to refresh (D-063, D-127, D-166).

## 7. Haptics per platform (D-167)

The rules (none on ordinary taps, one per action, throttled 50ms, paired with a visual, a user toggle, none on iPad or Mac) and the web helper `haptic(kind)` are in `interactions.md` section 8 and `kit/components/haptics.ts`. The per-platform mapping is generated into `tokens.ts` (`haptics.events`), `StruqTokens.swift` (`StruqTokens.Haptics`) and `StruqTokens.kt`:

| Event | iOS (UIKit / SwiftUI) | Android (View / Compose) | Expo (iOS / Android) | Web |
|---|---|---|---|---|
| select | `UISelectionFeedbackGenerator` / `.selection` | `SEGMENT_TICK` / `SegmentTick` | `selectionAsync()` / `AndroidHaptics.Segment_Tick` | none |
| toggle | impact light | `TOGGLE_ON`, `TOGGLE_OFF` / `ToggleOn`, `ToggleOff` | `impactAsync(Light)` / `Toggle_On`, `Toggle_Off` | none |
| threshold | impact medium | `GESTURE_THRESHOLD_ACTIVATE` / `GestureThresholdActivate` | `impactAsync(Medium)` / `Segment_Tick` | `[12]` |
| lift | impact medium | `LONG_PRESS` / `LongPress` | `impactAsync(Medium)` / `Long_Press` or `Drag_Start` | none |
| drop | impact light | `GESTURE_END` / `GestureEnd` | `impactAsync(Light)` / `Gesture_End` | none |
| success | `.success` | `CONFIRM` / `Confirm` | `notificationAsync(Success)` / `Confirm` | `[10, 40, 10]` |
| warning | `.warning` | none | `notificationAsync(Warning)` / none | none |
| error | `.error` | `REJECT` / `Reject` | `notificationAsync(Error)` / `Reject` | `[30, 60, 30]` |

- **Expo on Android.** Call `performAndroidHapticsAsync(AndroidHaptics.X)`; `impactAsync` is simulated with the vibrator. The Expo list has no `Gesture_Threshold_Activate`, so threshold uses `Segment_Tick`.
- **Compose.** `LocalHapticFeedback.current.performHapticFeedback(HapticFeedbackType.X)` (Compose UI 1.8 or newer; older versions use `view.performHapticFeedback(HapticFeedbackConstants.X)`).
- **iOS.** SwiftUI `.sensoryFeedback(.selection, trigger: value)` (iOS 17). Prepare a UIKit generator ahead of a gesture that needs it.
- **Android settings.** View-based haptics honour the system touch-feedback setting; never bypass it.
- Every platform exposes one `haptic(kind)` that checks the toggle, the throttle and the platform, so screens never call a generator directly.

```ts
// RN / Expo
import { haptics } from "./generated/tokens";
let last = 0;
export function haptic(kind: "select" | "toggle" | "threshold" | "lift" | "drop" | "success" | "warning" | "error") {
  const now = Date.now();
  if (!hapticsEnabled() || now - last < haptics.throttleMs || (Platform.OS === "ios" && Platform.isPad)) return;
  last = now;
  if (Platform.OS === "ios") {
    if (kind === "select") return Haptics.selectionAsync();
    if (kind === "success" || kind === "warning" || kind === "error")
      return Haptics.notificationAsync(Haptics.NotificationFeedbackType[kind === "success" ? "Success" : kind === "warning" ? "Warning" : "Error"]);
    return Haptics.impactAsync(kind === "toggle" || kind === "drop" ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium);
  }
  const A = Haptics.AndroidHaptics;
  const map = { select: A.Segment_Tick, toggle: A.Toggle_On, threshold: A.Segment_Tick, lift: A.Long_Press, drop: A.Gesture_End, success: A.Confirm, error: A.Reject } as const;
  if (kind !== "warning") return Haptics.performAndroidHapticsAsync(map[kind]);
}
```

## 8. Icons per platform

`@struq/icons` is the one family (D-110); the rules, the registry and the two-tone native export are in `icons.md`. Per platform:

| Platform | Source |
|---|---|
| Web, Desktop | `@struq/icons` through `kit/components/glyphs.tsx` only |
| RN, Expo | `react-native-svg`, two tones, from the `glyph-data.ts` that `scripts/native-icons.mjs --only rn` writes (section 11) |
| iOS | `scripts/native-icons.mjs --only ios`: an asset catalog, "Preserve Vector Data", template rendering, two template layers with `--split` (a custom SF Symbol is a follow-up, D-187) |
| Android | `scripts/native-icons.mjs --only android`: VectorDrawables, a base and an accent drawable with `--split` for the two tinted layers (D-187) |

The native export script is `kit/scripts/native-icons.mjs` (D-270); the icon factory still owns the drawings (D-207). Touch has no hover, so the live accent follows pressed and current there.

## 9. Focus rendering

The rule is D-121: the focus ground plus a 2px line in the cool focus colour, never the accent, at 0ms, drawn with `outline` on web so it survives forced colours. A text field is the one quiet exception (D-241): it keeps its ground, its own edge turns the focus colour and a 3px halo sits outside. The per-control table and the CSS are in `states-and-components.md` section 1.1; `kit.css` implements them. Test with Windows contrast themes or Chrome's forced-colors emulation. Tauri on macOS and Linux uses WebKit: verify `:focus-visible` and `outline-offset` there.

Native (D-188, D-106):

- **iOS and iPadOS:** the hardware keyboard and Full Keyboard Access use the system focus effect, which is not recoloured. `.focusable()` and `@FocusState` for custom controls.
- **Android:** `Modifier.focusable()` plus `onFocusChanged`, drawing the focus ground and `Modifier.border(2.dp, StruqTokens.Colors.focus)` only when `LocalInputModeManager.current.inputMode == InputMode.Keyboard`. Material components keep their own focus indication.
- **RN:** `Pressable` `onFocus` and `onBlur` for keyboard focus where the platform delivers them.

## 10. First hour, per platform

### Web (React, Next, Vite) and desktop renderer

Follow `kit/README.md` "First hour in a new app" and `SKILL.md` "Starting a new app". Then check at 360, 768, 1280 and 1920, both themes and follow-the-OS, the app's density (touch on a coarse pointer), reduced motion, keyboard only and forced colours.

### Desktop (Tauri, Electron), on top of the web steps

Set minimum and restored bounds with an on-screen check; hidden window until `ready-to-show` with a background from tokens; title bar at 44 with real caption buttons; tray app hides on close; overlay windows are non-focusable and shown inactive; chrome text is unselectable (D-094, D-105).

### React Native and Expo

Start from `kit/native/react-native/` (section 11); the steps below are what it already does.

1. Import `tokens.ts`; `userInterfaceStyle: "automatic"`, read the saved theme synchronously, set the root background (section 2).
2. Reanimated 4 and Gesture Handler; the bezier once at module scope; subscribe to `reduceMotion` (`motion.md` section 7).
3. Keep font scaling on; `fontFamily: font.uiNative`; rows use `minHeight`.
4. `react-native-svg` icons from `@struq/icons/svg`; `haptic(kind)` with the throttle and a settings toggle.
5. Bottom tab bar of at most 4 plus "Meer". Build the "S" items of section 5 to their specs.

### SwiftUI

Start from `kit/native/swiftui/` (section 11); the line below is what it already does.

Add `StruqTokens.swift` and colour asset variants for the launch screen; `.preferredColorScheme` from the saved pick; bundle Onest and use `Font.custom(..., relativeTo:)`; `TabView`, `.sheet`, `.swipeActions`, `.refreshable`, `.contextMenu`; branch on `accessibilityReduceMotion`; hit areas 44pt with `contentShape`; haptics through `.sensoryFeedback`, none on iPad.

### Compose

Start from `kit/native/compose/` (section 11); the line below is what it already does.

Add `StruqTokens.kt`; hold the splash until the saved theme is read and set `windowBackground` in day and night themes; a `StruqTheme` maps `StruqTokens.Colors` onto `MaterialTheme` roles, then overrides shape and elevation for app content (D-040, D-106); bundle Onest in `res/font`, sizes in `sp`; `NavigationBar`, `ModalBottomSheet`, `SnackbarHost`, `SwipeToDismissBox`, `PullToRefreshBox`, `TooltipBox`; reduced motion follows the system scale; hit areas 48dp; haptics through `LocalHapticFeedback`.

## 11. Native starter kits (D-270)

`kit/native/` holds one starter kit per native platform. Each reads the generated tokens, so colours, sizes, springs and timings are the web kit's, and each follows the web kit's behaviour for the same component. They are not React DOM and are never copied into a web app (`scaffold/create.mjs` skips `native/`, and the gallery and scaffold tsconfigs exclude it). Each kit has a `README.md` with install, files, fonts, icons and a short screen; read that first. This section says what is in them, how to adopt them and, per file, what was and was not checked.

### What each kit contains

| Part | React Native | SwiftUI | Compose |
|---|---|---|---|
| Folder | `native/react-native/` | `native/swiftui/` | `native/compose/` |
| Language, floor | TypeScript, React Native 0.89 checked | Swift 5.9, iOS 17, macOS 14 | Kotlin 2, Compose UI 1.8, Material 3, minSdk 26 |
| Theme | `StruqThemeProvider`, `useStruqTheme()`, follows the OS scheme, density, locale, live reduced motion | `.struqTheme(StruqTheme(...))`, scheme from `colorScheme` | `StruqTheme { }` with CompositionLocals, also fills `MaterialTheme` |
| Type roles, per-theme weights (D-265) | `text(role)`, exact `wght` through `fontVariationSettings` | `.struqText(role)`, exact `wght` through a CoreText variation, Dynamic Type through `ScaledMetric` | `StruqText`, `struqFontFamily(R.font.onest)` with one entry per weight, `sp` |
| Registry and words | `meanings.ts`, `copy.ts` | `StruqMeanings.swift` | `StruqMeanings.kt` |
| Icons | `Icon` over `glyph-data.ts` (react-native-svg, two tones) | `StruqGlyph` over the asset catalog | `StruqGlyph` over `res/drawable` |
| Status mark | `StatusMark` | `StruqStatusMark` | `StruqStatusMark` |
| KPI tile, panel, list row | `KpiTile`, `Panel`, `ListRow` | `StruqKpiTile`, `StruqPanel`, `StruqListRow` | `StruqKpiTile`, `StruqPanel`, `StruqListRow` |
| Meter and spark (monotone curve of D-266) | `charts.tsx`, `curve.ts` (a byte copy) | `StruqCharts.swift`, `StruqCurve.swift` (a port) | `StruqCharts.kt`, `StruqCurve.kt` (a port) |
| Hold button (D-126, D-185) | `HoldButton` | `StruqHoldButton` | `StruqHoldButton` |
| Confirm takeover (D-267) | `ConfirmTakeover`, `confirmHeavy()` | `.struqConfirmTakeover`, `StruqConfirmCenter` | `StruqConfirmTakeover`, `StruqConfirmCenter` |
| Toast (D-144, D-161) | `notify.*`, `ToastHost` | `StruqToastCenter`, `.struqToastHost()` | `StruqToastCenter`, `StruqToastHost` |
| Sheet (D-162, D-183) | `Sheet`, hand built with the canon thresholds | `.struqSheet`, system sheet | `StruqSheet`, Material `ModalBottomSheet` |
| Haptics (section 7, D-167) | `haptic(kind)` over expo-haptics | `StruqHaptics.play` | `LocalStruqHaptics` |
| Auth screens (D-271 to D-274): layout, stage (`product`, `showcase`, `field` as a still drawing), sign in, sign up, forgotten password, "Check je mail", six box code, success, failure banner | `AuthLayout`, `AuthStage`, `AuthFields`, `AuthParts`, `AuthScreens`, `authCopy.ts` | `StruqAuthLayout`, `StruqAuthStage`, `StruqAuthFields`, `StruqSsoButtons`, `StruqAuthNotice`, `StruqAuthScreens`, `StruqAuthCopy` | `StruqAuthLayout`, `StruqAuthStage`, `StruqAuthFields`, `StruqSsoButtons`, `StruqAuthNotice`, `StruqAuthScreens`, `StruqAuthCopy` |
| Sign in reveal (D-272) | `SignInReveal`, `RevealSource`, `RevealTarget`, `RevealRise` over Reanimated shared values (`reveal.tsx`) | `StruqSignInReveal`, `matchedGeometryEffect` | `StruqSignInReveal`, `SharedTransitionLayout` |
| Keyboard and autofill on the auth form | `KeyboardAvoidingView`, `textContentType` and `autoComplete` | `safeAreaInset`, `scrollDismissesKeyboard`, `textContentType` | `imePadding`, `ContentType` semantics |

All three: one toast at a time on native (`toast.maxVisibleNative`, D-161; the web shows up to three, and each kit has a `maxVisible` setting for an app that wants three), a hold button that asks twice by itself for a screen reader (D-218), the dismiss twin first in focus on the takeover, no shadow anywhere (elevation is a surface step, D-040), and the registry holds the kit meanings only.

Where each kit follows the platform (D-106): SwiftUI and Compose use the system sheet, so the drag thresholds, rubber band and release spring there are the system's; the React Native sheet implements the canon numbers (dismiss at min(96, 25 percent) or 0.5 per ms, slop 8, rubber band 0.22 capped at 48, the move spring with its value clamped). On SwiftUI a dirty sheet blocks the swipe and the scrim tap; iOS 17 has no callback for a blocked swipe, so only the Close button asks.

### How to adopt one

1. Copy the kit folder and the matching generated tokens file into the app (`generated/tokens.ts`, `StruqTokens.swift` or `StruqTokens.kt`). Never edit the generated file; change `tokens.json` and run `node skill/kit/build-tokens.mjs`.
2. Bundle Onest as one variable font. A static family works too, but the in-between dark weights (460 and 425) then round to the nearest file and the app's notes should say so.
3. Export the icons the app uses with `node skill/kit/scripts/native-icons.mjs --glyphs a,b,c --out <dir> [--only ios,android,rn] [--split]`. iOS gets `StruqIcons.xcassets` (SVG per imageset, vector data preserved, template rendering), Android gets `deck_<name>.xml` VectorDrawables, React Native gets `glyph-data.ts`. `--split` adds the base and accent layers for the live accent (D-187). The icon rules and registry are in `icons.md`.
4. Wrap the root in the theme and mount the toast and confirm hosts once (each README shows the lines).
5. Build screens from the kit components; for what the kit does not have (swipe rows, pull to refresh, the search field, settings layouts, the desktop views), build to the specs in sections 5 and 7 and the cited references.

### What was checked, per file

The checking tools were: `tsc` 7.1.2 in strict mode with `noUnusedLocals` and `skipLibCheck`, run in a scratch project against the real installed types (react 19.3, react-native 0.89.1, react-native-svg 15.16, react-native-reanimated 4.8, react-native-worklets 0.14, react-native-gesture-handler 3.5, react-native-safe-area-context 5.11, expo-haptics 58); a bracket balance script over the Swift and Kotlin files; `node` well-formedness checks of the icon export; and reading each port against the TypeScript or token file it follows. No Swift or Kotlin compiler was available: the machine had no Swift toolchain, no Kotlin or Java on the path, no Compose artifacts in the Gradle cache, and a Docker daemon that was not running with the machine short of memory. So "not compiled" below means exactly that: the first Xcode or Gradle build of a new app is the real test, and compile errors found there are fixes to make in the kit.

React Native (30 source files), all of them: `tsc --noEmit` clean (exit 0 after the last edit, with the auth files, the hold and takeover fixes and `AuthExample.tsx` included). Not checked for any of them: running on a device or simulator, so animation feel, haptics, Android back and focus behaviour and the screen reader flow are untested.

| File | Checked | Not checked |
|---|---|---|
| `tokens.ts`, `index.ts`, `copy.ts`, `meanings.ts` | tsc | the registry against every app status |
| `curve.ts` | tsc; identical to `kit/curve.ts` below the two header lines; `node kit/curve.selftest.mjs` passes on the original | |
| `glyph-data.ts` | generated by `native-icons.mjs` for 41 glyphs; tsc | rendering of each glyph |
| `theme.tsx` | tsc | variable font weights on a device, static fallback |
| `glyphs.tsx`, `StatusMark.tsx`, `charts.tsx` | tsc | drawing of the six shapes and the gradient on a device |
| `Button.tsx`, `KpiTile.tsx`, `Panel.tsx`, `ListRow.tsx` | tsc | layout under large font scale, long Dutch strings |
| `HoldButton.tsx` | tsc | the 600 and 1000ms feel, the tap hint, Android long press scale, TalkBack and VoiceOver activation |
| `ConfirmTakeover.tsx` | tsc | first focus on the dismiss twin, hardware back, VoiceOver escape |
| `Toast.tsx` | tsc | swipe thresholds, the announcement, the queue of more than one |
| `Sheet.tsx` | tsc | drag thresholds, rubber band, detent settling, keyboard avoidance, focus restore |
| `motion.ts`, `haptics.ts`, `a11y.ts` | tsc | the easing match to the web, expo-haptics on Android API levels |
| `ExampleScreen.tsx` | tsc | running it |
| `authCopy.ts` | tsc; the same strings, `passwordLevel` and `isEmail` as `StruqAuthCopy.swift` and `StruqAuthCopy.kt` by reading | the Dutch and English wording read by a native speaker on a device |
| `AuthLayout.tsx`, `AuthStage.tsx` | tsc | the phone layout above a real keyboard on both platforms (`KeyboardAvoidingView` padding on an edge to edge Android), the split on a tablet, the accent curve dash drawing, the showcase timer, pause and crossfade, the 144pt strip on a small phone |
| `AuthFields.tsx`, `AuthParts.tsx`, `AuthScreens.tsx` | tsc | the iOS one time code suggestion and the Android SMS suggestion filling the hidden input, password manager autofill, the show toggle keeping focus, VoiceOver and TalkBack reading, the resend countdown, `Linking` to the mail app |
| `reveal.tsx` | tsc | the whole reveal: window coordinates from `measureInWindow` on both platforms, the tile travel landing on the KPI tiles, the 1000ms total, the tap to skip, the reduced motion crossfade, a reload already signed in |
| `AuthExample.tsx` | tsc | running it |
| `HoldButton.tsx`, `ConfirmTakeover.tsx` (changed) | tsc after the changes | the changes on a device: a hold captures its `onConfirm` when it starts and a stale completion or a hold cancelled by release or unmount can never confirm (`holdId`, `cancelAnimation` on unmount); the host registers in `useLayoutEffect` and settles an open ask as false when it unmounts |

SwiftUI (24 files), all of them: bracket balance script clean; names checked against `StruqTokens.swift` by reading. Not compiled by anything.

| File | Checked | Not checked |
|---|---|---|
| `StruqTheme.swift` | read against `StruqTokens.swift` | the CoreText `wght` variation on a bundled Onest, `ScaledMetric` scaling, `mixed` on macOS |
| `StruqMeanings.swift`, `StruqStatusMark.swift` | read against `meanings.ts` | compile |
| `StruqGlyph.swift` | read; the arc helper reasoned against the SVG sweep flags | compile, the Canvas drawing, the asset catalog from the export in Xcode |
| `StruqCurve.swift` | read line by line against `curve.ts` | compile, numeric agreement with the TypeScript |
| `StruqCharts.swift`, `StruqKpiTile.swift`, `StruqPanel.swift`, `StruqListRow.swift`, `StruqButton.swift` | read | compile, layout, memberwise initialiser order in the app |
| `StruqHoldButton.swift` | read | compile, the drag gesture inside a ScrollView, VoiceOver activation |
| `StruqConfirmTakeover.swift` | read | compile, first accessibility focus, the macOS sheet branch |
| `StruqToast.swift` | read | compile, `DragGesture.Value.velocity`, the announcement |
| `StruqSheet.swift` | read | compile, the dirty guard, `presentationBackground` on iOS 26 |
| `StruqHaptics.swift` | read against section 7 | compile, the feel on a phone |
| `ExampleScreen.swift` | read | compile, run |
| `StruqAuthCopy.swift` | read against `authCopy.ts` (strings, `struqPasswordLevel`, `struqIsEmail`); `nextSlide` exists only here | compile |
| `StruqAuthStage.swift`, `StruqAuthLayout.swift` | read; every `StruqTokens` path and `Struq*` type used checked to exist by script and by hand; bracket balance | compile, the `trimmedPath` curve and `currentPoint` tip, the `GeometryReader` strip, the `scenePhase` pause, the keyboard and `safeAreaInset` layout |
| `StruqAuthFields.swift`, `StruqSsoButtons.swift`, `StruqAuthNotice.swift`, `StruqAuthScreens.swift` | read; same checks | compile, the hidden `TextField` behind the code boxes (paste, one time code autofill), refocus after the show toggle, `AccessibilityNotification.Announcement`, `message://` on a device |
| `StruqSignInReveal.swift` | read; same checks | compile, `matchedGeometryEffect` between a removed stage tile and an inserted app tile, the `.hidden()` placeholder, one `content` used twice in a modifier body, the whole timeline |
| `StruqHoldButton.swift`, `StruqConfirmTakeover.swift` (changed) | read | compile; `StruqConfirmCenter` now carries a ticket, so a confirm started for one ask never answers the next; a hold that disappears can no longer complete |

Compose (24 files), all of them: bracket balance script clean; names checked against `StruqTokens.kt` by reading. Not compiled by anything.

| File | Checked | Not checked |
|---|---|---|
| `StruqTheme.kt` | read against `StruqTokens.kt` | compile, `FontVariation` on API 26 to 30, the Material mapping |
| `StruqMeanings.kt`, `StruqStatusMark.kt` | read against `meanings.ts` | compile |
| `StruqGlyph.kt` | read; the status shapes use Compose's own SVG path parser on the same path strings as the React Native kit | compile, drawable lookup by name, the exported VectorDrawables in Android Studio or aapt |
| `StruqCurve.kt` | read line by line against `curve.ts` | compile, numeric agreement with the TypeScript |
| `StruqCharts.kt`, `StruqKpiTile.kt`, `StruqPanel.kt`, `StruqListRow.kt`, `StruqButton.kt` | read | compile, layout, `FlowRow` opt in on the Compose version in use |
| `StruqHoldButton.kt` | read | compile, pointer input against a scrolling parent, TalkBack activation |
| `StruqConfirmTakeover.kt` | read | compile, Dialog window insets, first focus |
| `StruqToast.kt` | read | compile, the drag and velocity gesture, the live region announcement |
| `StruqSheet.kt` | read | compile, `confirmValueChange` and scrim tap paths on the Material 3 version in use |
| `StruqHaptics.kt` | read against section 7 | compile, `HapticFeedbackType` names on Compose UI before 1.8 |
| `ExampleScreen.kt` | read | compile, run |
| `StruqAuthCopy.kt` | read against `authCopy.ts` (strings, `struqPasswordLevel`, `struqIsEmail`) | compile |
| `StruqAuthStage.kt`, `StruqAuthLayout.kt` | read; every `Struq*` function, token and parameter used checked to exist by grep; bracket balance; imports checked by script | compile, `BoxWithConstraints` split at 1024dp, `imePadding` with the thumb zone footer, the first field focus inside the layout, the curve and showcase timers, `LocalLifecycleOwner` from lifecycle-runtime-compose 2.8 or newer |
| `StruqAuthFields.kt`, `StruqSsoButtons.kt`, `StruqAuthNotice.kt`, `StruqAuthScreens.kt` | read; same checks | compile, `ContentType` semantics and `KeyboardOptions(autoCorrectEnabled)` on the Compose version in use, the hidden `BasicTextField` (paste, SMS suggestion, focus), the mail app intent |
| `StruqSignInReveal.kt` | read; same checks | compile, `SharedTransitionLayout` with `sharedBounds` and `animateEnterExit`, the `BoundsTransform` SAM, `ContentTransform.targetContentZIndex`, the whole timeline (a tap that skips recomposes without the transition) |
| `StruqHoldButton.kt`, `StruqConfirmTakeover.kt` (changed) | read | compile; a hold captures its handler when it starts, `StruqConfirmHost` keys the takeover by the ask, drops a late confirm for an old ask and settles an open ask as false when it leaves the composition |

Icon export (`scripts/native-icons.mjs`): run for six glyphs (delete, timer, check, warning, search, settings) with `--split`, output in a scratch folder (git ignored): 16 imagesets with their `Contents.json` and 16 VectorDrawables. Every SVG and XML file parsed as well-formed XML and every `Contents.json` parsed as JSON. The catalog was not opened in Xcode and the drawables were not built by aapt. The React Native data file was generated for the 41 glyphs the kit uses.

The auth screens use these glyphs, so export them with `native-icons.mjs` for the iOS and Android kits: `lock`, `mail`, `error`, `warning`, `check`, `offline`, `timer`, `history`, `chevron-right`, `close`. The SSO brand marks are plain image assets the app supplies; the kits ship none. The Swift and Kotlin auth files and the changes to the hold and takeover files there are not compiled.

Known gaps to build next: swipe rows, pull to refresh, the search field on phone, settings layouts and the desktop views on native; the Android hold scale on React Native needs a native module for the system long press timeout (the `holdScale` prop takes it); `icons.md` section 11 still says the export script does not exist.
