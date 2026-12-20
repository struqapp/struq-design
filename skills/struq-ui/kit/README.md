# struq-ui starter kit

The kit is the canon in code: tokens, a meaning registry, motion presets, one formatter per kind of number, state
fixtures, the components every dashboard needs, and the two gates that keep them honest. Copy it into an app, set the
accent, build the tokens, and render from fixtures on day one. The rules live in `../references/`; each file here opens
with the canon decisions it implements (the D-numbers; the references quote the rule behind each one).

## What is in it

- `tokens.json` is the one source of every value. `build-tokens.mjs` turns it into `generated/tokens.css`,
  `generated/tokens.ts`, `generated/StruqTokens.swift` and `generated/StruqTokens.kt`, and fails on any contrast, ground,
  damping or unit rule. Never edit `generated/`.
- `theme-boot.js` is a tiny script to inline in `<head>`. It reads the stored theme, density and motion choice and sets
  `data-theme`, `data-density` and `data-motion` before first paint. With nothing stored the app follows the OS for the
  theme, a fine pointer (a mouse) starts in compact density and a coarse pointer (touch) in touch density (D-253).
- `scripts/font-fallbacks.mjs` sets up the two fonts: it copies the Onest and JetBrains Mono latin variable files into
  `public/fonts` and writes `src/fonts.css` with their `@font-face` rules plus metric-matched local fallbacks. See step 3 below.
- `icons.css` is the canon layer over `@struq/icons` (live accent, loader loop, motion limits). Import it after the
  package's own `icons.css` and `states.css`. Never import the package's `tokens.css` or `tokens-neutral.css`.
- `motion.ts` is the only file that writes a duration or an easing into motion props: transitions, exits, springs,
  variants, `MotionRoot`, `useReducedMotionSafe`, `useFirstVisit`.
- `meanings.ts` is the registry: every status, entity, place and action has one glyph, tone, word and slot. It throws in
  development on an unknown meaning and validates itself. `identityColour` gives stable avatar colours. The index exports the
  registry API and its types (`createRegistry`, `defineMeanings`, `kitMeanings`, `MeaningId`, `Meaning`, `Registry`, `GlyphName`,
  `Tone`, `Slot`, `Kind`, `Locale`, `Words`): `type OrderStatus = MeaningId<typeof appMeanings>` gives an app its own id type.
  `wordOf(id)` and `glyphOf(id)` (on the registry, and as `useWord(id)` and `useGlyph(id)` inside the provider) give a section
  heading a status's own word and glyph, so "Te verzenden" is written once.
- `format.ts` makes the formatters (`makeFormat("nl-NL")`): numbers, money, percentages, dates, relative times, bytes,
  middle truncation. `money` and `money2` take euros; `moneyCents` and `money2Cents` take whole cents, for a model that stores
  cents (all of them should); `parseAmount("€ 1.234,56")` turns what a user typed into cents or null; `deltaPct(0.266)` gives
  "+26,6%"; `rowTime` is the timestamp of a row ("12:52", "gisteren 12:52", "ma 12:52", "5 dec"). `amountInput(18050)` gives
  "180,50": a cents value as an amount field shows it, no symbol and no thousands dots, the inverse of `parseAmount`.
  `counted(n, { one, other })` and `nounFor` write "1 stuk", "2 stuks", "0 stuks" and "1.250 stuks" (the `Noun` type is the
  same pair `FitList` and `ListInspector` take as `noun`); never glue `${n} stuks` by hand. The local-day helpers
  (`isToday`, `isYesterday`, `daysAgo`, `startOfDay`, `hourOfDay`, `minuteOfDay`, `dayKey`) work on the user's calendar day against the app
  clock (`now` option), never on the UTC date or on 24-hour spans, so "vandaag" and "gisteren" are right around midnight and across
  a daylight-saving change. `node format.selftest.mjs` checks them.
- `download.ts` is the one way to hand the user a generated file (an invoice PDF, a CSV export): `fileName({ kind, parts, date,
  ext })` names it, `useDownload()` gives a `pending` flag for the button and a toast that names the file only when the shell
  saves it where the user cannot see (a desktop shell, not a browser), `download({ name, make })` is the same thing as a plain
  function for an `Action.run` (no hook, no `pending`), and `saveFile` does the bare save. See `../references/interactions.md` section 2.
- `fixtures.ts` names the nine states every screen can render (normal, stress, empty, loading, stale, unreachable,
  unauthorised, rejected, no-reading), the `?state=` deep link, a frozen clock and a dev-only `FixtureSwitcher`. A screen
  declares the ids that apply to it and reads its fixture through `useScreenFixture(applies)`; the others show "Niet van
  toepassing" in the switcher and are skipped by the proof spec (D-223).
- `env.ts` answers "is this development" for the dev-only guards.
- `components/` is the React 19 component set. Foundations: Button, IconButton, Tooltip, Panel, Figure, Skeleton and
  ReadState, FitList, `FoldContext` and `useFold` (`fold.ts`), StatusGlyph and Mark, StatusShape, ResultFace and EmptyState, Toaster and `notify`, Sheet, HoldButton, `ConfirmTakeover` with `confirmHeavy` and `ConfirmHeavyHost` (the full-screen confirm for heavy decisions, D-267), AskTwiceButton,
  FreshnessControl, Banner, Avatar, Kbd, Tabs and `PANEL_LIMITS` (with Panel). Appearance: `useAppearance`, `setTheme`,
  `setDensity` and friends (`appearance.ts`). Shell: AppShell (sidebar, drawer, header with slots, tab bar), `HeaderSlot`, the nav
  helpers in `nav.ts`, CommandPalette, the key table and HelpSheet (`keys.tsx`), `undo.ts`. Inputs: Switch, Segmented,
  Field, TextArea (a Field for more than a line), ChoiceGroup, Select, SettingsRow and SettingsSection (`Controls.tsx`; `card` and `glyph` for a card per group, `danger` for the danger group), SettingsLayout (`SettingsLayout.tsx`, a section list beside grouped cards) with the row variants SettingsFieldRow, SettingsActions, SettingsDangerButton and `useSettingsTest` (D-268), FilterSelect, Popup, Menu, Dialog, Wizard,
  SwipeRow, InlineEdit and `useAutosave` (`Autosave.tsx`). Data: Line (with its `ChartTwin`), Bars, Ring, Heatmap, Meter (`good="up" | "down" | "none"` says which way is good), ActivityList (an object's history, a line may wrap to two), Spark and SplitMeter
  (`Charts.tsx`), RankList and RankRow (`RankList.tsx`), KpiBand (with its `KpiTwin`; `layout="tiles"` for figure tiles), CapacityBar and Chip, `useChangedMark` and `useChangedKeys` (`changed.ts`). Rev 4 canvas and conversation: SplitView (a
  side pane with the header toggle, a drawer below lg), ObjectHead, ActionCluster and ObjectSwitcher, Thread, Turn, ArtifactCard and
  Composer, and `useScrollFade` (`scrollFade.ts`, writes `data-fade` for the edge mask). Plus `RegistryProvider`, `kit.css` for all their
  paint (it starts with a base layer: border-box sizing, no body margin, the body face, size, ink and ground, form controls
  that inherit the font), `copy.ts` for the words they print (with `dismissLabel`, the dismiss twin of a confirm button, D-261) and `haptics.ts`.
  The auth screens live in `components/auth/` (AuthLayout, AuthStage with the product, showcase and field variants, AuthForm, PasswordField, OtpField, SsoButtons, AuthNotice, AuthSuccess and the SignInReveal; D-271 to D-277; rules in `../references/auth.md`). The desktop layer lives in `components/desktop/` (next section): ListInspector, ListView, ListContext, NextList, FilterMenu, BulkBar, ContextMenu and RecordPage, plus the three reference CRM patterns of D-269: `Reader` (three panes for mail, messages and notes), `EntityCards` (a grid of cards when there is no table to scan) and `WeekAgenda` (day columns by hours, with a day view on a phone); their words are in `patternsCopy.ts` and their rules in `../references/patterns.md`.
- `canon-check.mjs` is the static gate (no dependencies); it also bans the magic-wand glyphs (`banned-glyph`) and any
  import of `@struq/icons` outside `components/glyphs.tsx` (`direct-icons`, D-227). `canon-proof.spec.ts` is the
  Playwright proof gate for a mouse; `canon-touch.spec.ts` is its twin for a coarse pointer (tab bar, swipe rows,
  hold buttons, sheets). Both are app-neutral templates: you fill in your routes and labels (step 9).

## First hour in a new app

**Start from the scaffold, not by hand.** `node scaffold/create.mjs <target-dir> --name "<App name>"` (from the skill
folder) makes a complete app: this kit already copied to `src/kit`, tokens, fonts, theme boot, the desktop shell, four sample
screens (Taken, Projecten, Overzicht, Instellingen) plus the task record page, and the proof setup, and it builds with no edits. `scaffold/SCAFFOLD.md` says what to replace. The numbered steps
below are what that scaffold already did, for an existing app that adopts the kit.

1. Copy this folder to `src/kit/`, but leave out `native/` (the React Native, SwiftUI and Compose kits are not web code and need
   react-native types, so `scaffold/create.mjs` skips them and the scaffold tsconfig excludes them). Install what it imports:
   - runtime: `react`, `react-dom`, `motion`, `sonner`, `@struq/icons`, `@radix-ui/react-tooltip`,
     `@radix-ui/react-dialog`, `@radix-ui/react-popover`, `@radix-ui/react-dropdown-menu`, `@radix-ui/react-switch`;
   - fonts: `@fontsource-variable/onest` and `@fontsource-variable/jetbrains-mono`;
   - dev: `@capsizecss/metrics` (the fallback metrics), `@playwright/test` and `@axe-core/playwright` (the proof specs).
2. Set the accent in `tokens.json` (`color.inputs.accent`), then run `node src/kit/build-tokens.mjs`. Commit the
   generated files. If a check fails it writes nothing and prints which pair failed and which way to move the accent; a
   failure is a bug to fix, never to silence.
3. Fonts. From the app root run `node src/kit/scripts/font-fallbacks.mjs` once. It copies the two latin variable files to
   `public/fonts/` and writes `src/fonts.css` (faces with `font-display: optional` and a metric-matched local fallback after
   each); it prints the two `<link rel="preload">` lines for `index.html`. Options: `--css`, `--public`, `--url`. Commit the
   output. The family names are the ones in `tokens.json`, so you write no `--font-ui` of your own.
4. In your CSS entry import, in this order: `kit/generated/tokens.css`, `@struq/icons/icons.css`,
   `@struq/icons/states.css`, `kit/icons.css`, `kit/components/kit.css`, then `./fonts.css`. `kit.css` starts with a base
   layer, so the app needs no reset of its own: no page margin, the right face and colours, forms that inherit the font.
5. Inline `theme-boot.js` in `index.html` (a plugin or a plain script tag), and add
   `<meta name="color-scheme" content="light dark">`. With nothing stored it follows the OS theme and starts a mouse in
   compact density (D-253).
6. Wrap the app: `MotionRoot`, then `RegistryProvider` (with the app's registry), then `TooltipProvider`, then `AppShell`
   around your routes, and mount `Toaster` once (`aboveTabBar` while the shell is in tab bar mode).
7. Register the app's own meanings with `createRegistry` (extend `kitMeanings`), and write every status through `Mark`.
   The places for the nav are meanings too (kind `place`); derive the `Place[]` from them.
8. Build each screen from `Panel`, give it the fixtures that apply, and put `FixtureSwitcher` in a dev menu. Header
   controls (tabs, status, actions) are declared by the screen with `HeaderSlot`, so the shell holds no copy of their state.
   Loading: `KpiBand` and `Line` take `pending` and show their twins themselves. A whole screen that is unreachable or stale
   says so once with one `Banner`, and its panels keep their last data. A settings screen uses `useAppearance()` for theme
   and density.
9. Add the scripts `"tokens"`, `"canon": "node src/kit/canon-check.mjs src"` and a `check` that runs typecheck and canon.
   Copy `canon-proof.spec.ts` and `canon-touch.spec.ts` into `e2e/` (not `src/`, so the app's typecheck and lint never see
   them), fill in `ROUTES` in the first and `TOUCH` in the second, build the app, serve it with `npx vite preview` (port
   4173) and run `npx playwright test` before each release.

## The desktop layer (D-254, D-255, D-257, D-258)

`components/desktop/` is the working surface of a desktop app: `ListInspector` (toolbar, full-height `ListView`, resizable
inspector pane), `ListView` (grid, roving focus, selection, sorting, virtualised above 200 rows), `BulkBar`, `ContextMenu`
(right-click and long press, D-164) and the action registry in `keys.tsx`. An `Action` has an id, label, glyph, `keys`, `danger`,
`applies` ("none", "one", "some") and `run(targets)`, which may return `{ message, undo }`: the undo toast and Ctrl+Z answer
the same entry (`reportAction`, `undo.ts`). `shownKeys` draws a key the list handles itself (Enter). Click a header or press
Ctrl+Shift+S to sort (`sortValue` on a column). Props worth knowing on `ListInspector`: `menuTitle` (the menu's heading when the first column is not the name), `focusInitial` (the list takes focus on every arrival, default true), `heading={false}` (the screen header
names the list; the toolbar shows a tally), `noun`, `initialSelection`, `select`, `banner` (`null` reserves the slot so a banner
pushes nothing), `defaultSort`. Space toggles a row in the selection; `ListView space="preview"` with `onPreview` is for a list
with no inspector. D-260 adds: `context` on `ListInspector` (`ListContext`, `NextList`, a `KpiBand layout="tiles"`), `FilterMenu`, a select-all box in the toolbar, `quick` actions at the row end (they apply to that one row; Openen is built in on Enter, never declared), `bulk` on an action to choose what the bulk bar shows as buttons, grouped menus (`Action.section`: open, create, edit, move, send, copy; the danger action last, a heading with the object's name), and `RecordPage` for a record as its own page (it fills the header's `centre` slot with the sub-views). There is no status bar (D-257): counts live in the toolbar and the nav, sync in the header
`FreshnessControl`. Sizes come from the `shell.pane-min` and `shell.pane-max` tokens.

## Native apps (D-270)

`native/` holds one starter kit per native platform. Each reads the generated tokens (`generated/tokens.ts`, `StruqTokens.swift`,
`StruqTokens.kt`) and matches the web kit's look and behaviour: the type roles with per-theme weights (D-265), the status mark, KPI
tile, panel and list row, the hold button and the full screen confirm takeover (D-267), the toast, the sheet, haptics, and the smooth
monotone spark (a port of `curve.ts`). They are separate from the React DOM kit above and are never copied into a web app.

- `native/react-native/`: TypeScript for React Native and Expo (react-native-svg, Reanimated, Gesture Handler, expo-haptics). Typechecked
  clean against the real types; not run on a device. Start with its `README.md`.
- `native/swiftui/`: Swift 5.9 for iOS 17 and macOS 14. Not compiled (no Swift toolchain was available). Start with its `README.md`.
- `native/compose/`: Kotlin for Jetpack Compose with Material 3. Not compiled (no Android build was available). Start with its `README.md`.
- `scripts/native-icons.mjs` exports the @struq/icons glyphs an app picks: `--only ios` writes an Xcode asset catalog (vector data
  preserved, template rendering), `--only android` writes VectorDrawables, `--only rn` writes the data file the React Native kit draws.
  `--split` adds the base and accent layers for the live accent. Example:
  `node skill/kit/scripts/native-icons.mjs --glyphs check,delete,timer --out ./native-icons --split`.

What each kit contains, how to adopt it and exactly what was and was not checked per file is in `../references/platforms.md` section 11.

## Notes on resolution

The kit is plain TypeScript with no path aliases of its own: it imports `./generated/tokens`, `./env` and the
packages above by name. Inside `src/kit/` it needs nothing special. If you keep the kit outside the app's package root
(a shared folder in a monorepo), make the bundler and `tsc` resolve bare imports from kit files against the app's
`node_modules` (a Vite `resolve.alias` or `resolve.dedupe` for the packages, and `paths` in `tsconfig.json`).

Keep the kit erasable (no enums, namespaces or constructor parameter properties) so `format.ts` and
`format.selftest.mjs` run directly under Node; `curve.ts` (the monotone curve of D-266) and `curve.selftest.mjs` do the same. `confirmHeavy.selftest.mjs` checks the takeover queue (an ask settles false when its host unmounts, one ask at a time); `canon-check.selftest.mjs` checks the `unsafe-danger` rule; the scaffold's `npm run selftest` checks that stored settings are sanitised per field.

## Rules of thumb

- A value that is not in `tokens.json` does not belong in a component. Colours, durations, curves, radii and
  z-indexes arrive as CSS variables or from `tokens.ts`.
- Screens never import an icon. They ask the registry for a glyph name and render it through `Icon` or `Mark`.
- A toast is for exactly three reasons: undo, a result out of view, a failure. Use `notify.undo`, `notify.result`,
  `notify.failure` and nothing else.
- Disabled is ink, never opacity, and it keeps a tooltip that says why (`disabledReason`).

## Glyphs

All 235 glyphs of `@struq/icons` are registered. List them with `node src/kit/scripts/glyphs.mjs`; after an upgrade,
`--check` and `--write` regenerate both kit files (`PACKAGE_GLYPHS` in `meanings.ts` and the imports in
`components/glyphs.tsx`, the only file allowed to import the package: `canon-check` fails any other with `direct-icons`,
D-211, D-227). A missing glyph is drawn in the icon factory behind `@struq/icons`, never borrowed.

Declare a meaning in the app registry that points at the glyph's name. `RegistryProvider` hands that registry to every
kit component, so a screen renders `Mark` or reads its meaning, never the package. `glyphOf("meaning-id")` is a helper of
the scaffold's `domain/registry.ts`, not a kit export.

## Notes on specific components

- **FreshnessControl** needs `staleAfter`, twice the refresh interval in milliseconds (D-213). Past it the control says
  "Verouderd"; with no reading it says "Geen meting", never "Onbekend"; while the first load runs, pass `pending` and it says
  "Laden" with the loader. It reserves the width of the formatter's widest
  output ("59 minuten geleden") so the time never moves its neighbours, and shows the live glyph only with
  `streaming`; otherwise it shows the relative time from `since` ("2 minuten geleden"), and "Gepauzeerd" while paused.
- **FitList** needs `noun={{ one, other }}`: the overflow row reads "Nog {n} {meervoud}" (D-212).
- **HoldButton** rests as a secondary button with danger ink and fills with danger only while held; it works on touch
  (D-217). The confirm ladder: reversible actions run at once with an undo toast (`notifyUndo`), medium ones hold 600
  ms, heavy ones open the confirm takeover (`await confirmHeavy({ ... })`, D-267; mount one `ConfirmHeavyHost` beside the Toaster) with a 1000 ms hold, and an action that reaches other people asks twice. An `Action` marks itself heavy with `heavy(targets)` and every surface, the bulk bar included, follows. The routing of a danger action is one rule (D-275): on more than one target it always opens the takeover, whatever its `safe` says; on one target `safe: "undo"` runs at once and `safe: "hold"` opens the takeover with the medium 600 ms hold, since only a `HoldButton`'s own `onConfirm` may run it (`runHeld`).
- **AskTwiceButton** is the outward verb of a decision queue (D-218): the first press arms it for 3 seconds
  (`ARM_MS`) and swaps the label for `confirmLabel` ("Versturen naar klant"), the second press runs `onConfirm`. No
  dialog. The current queue item carries its verbs inline, outside the panel action limits (2 in the bar, 3 in the header).
- **Surfaces** follow D-228: the canvas (AppShell body) is `.s-0`; the sidebar, rail, drawer, tab bar and side pane are `.s-1`;
  the window background is `.s-floor`; dialogs, sheets, menus, popovers, toasts and the palette are `.s-float`. `Panel` has a
  `frame`: "module" (default) is a `.s-1` card with no hairline, "section" has no box, only a heading row over its content (D-229).
- **AppShell** decides its mode on the first render from the saved choice, the width and the pointer, so there is no flash
  (D-094). A coarse pointer below md gets the tab bar (at most four places plus Meer, 56 tall, every target 44 or more);
  a fine one gets the drawer. The density control is not rendered on a coarse pointer (D-214).
- **Wizard** is one screen: Close leads on step 1 and Back after it, Close stays reachable, errors show on blur or on
  Volgende, and the state survives a reload (sessionStorage and `?stap=`).
- **Banner** is the one line for a whole screen that is unreachable or stale ("Gegevens van 14:05, geen verbinding"). Mount it
  on every screen that can be in that state and pass the text only while it applies (`null` otherwise: the slot stays, so
  nothing moves). The panels under it keep their last data; do not give each panel its own "Geen verbinding" face.
- **KpiBand** and **Line** take `pending` for the first load and show `KpiTwin` and `ChartTwin` themselves (exported too, for a
  Panel `skeleton`). A KPI past its warn or critical line sets `status: "warn" | "danger"` and reads "Boven grens" or "Boven
  limiet", never the timing words "Te laat" or "Mislukt".
- **Line** takes its x range from every series, so a full previous period never runs outside the plot. "Today so far": the lead
  series stops at now, the previous period runs on; `inProgress={{ open, end?, bucket? }}` hatches only the bucket still filling
  (from `open`, one `bucket` wide) and runs the plot on to `end`, with the future after it plain empty plot (`partialFrom` is the
  old form and deprecated); `y: null` is for a real gap inside the data.
- **Appearance**: `useAppearance()` returns `theme` (`system`, `light`, `dark`), `density`, `reducedMotion`, their setters and
  `densityChoosable` (false on touch: hide the density row there). The setters update the `<html>` attributes at once and
  store the choice under the keys `theme-boot.js` reads. `getTheme`, `setTheme`, `getDensity` and `setDensity` work outside React.
