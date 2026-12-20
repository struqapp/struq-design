---
name: struq-ui
description: A design system for app and dashboard UI on web (React), desktop (Tauri, Electron), React Native/Expo, SwiftUI and Compose. Use whenever building, restyling, reviewing or critiquing any app screen, dashboard, admin panel, KPI view, settings page, list, table, form, wizard, onboarding, toast, dialog, sheet, menu or command palette; a chat thread, composer, split view or document view; when choosing tokens, colours, type, spacing, radii, density, icons, motion, easing curves, cubic-bezier, durations or springs; when preventing layout shift or designing skeleton, loading, empty, error and unknown states; for status colours, thresholds, charts, KPI cards and live data; for mobile gestures, swipe actions, haptics and bottom sheets; or when a UI feels cluttered, verbose, jumpy, inconsistent or generic. Ships a starter kit (tokens for every platform, React components, a check script and a proof spec). Marketing, landing and narrative sites use the Struq skill (`struq`) instead.
---

# struq-ui

The canon for every app screen, distilled from five production apps (a CRM, a business app, an operations dashboard, a desktop utility and a voice app): where they agreed it is law, and where they disagreed `DECISIONS.md` holds the ruling. Do not improvise a value this skill defines.

**Register.** App UI: calm, dense where it must be, fast, precise. Motion is 80 to 440ms and serves orientation. Marketing and narrative pages belong to the Struq skill (`struq`); never mix the two registers on one surface.

## Precedence and gaps

1. **Kit code wins**, then `kit/tokens.json`, then the references. The references explain rules and point to kit components; when a snippet and the kit disagree, use the kit.
2. **A missing value** is never invented silently: use the nearest token, add `// canon-gap: <what is missing>` and list it in the pull request. Rulings on gaps go through `DECISIONS.md` in the source repo, which is where the canon is edited.

## What the kit covers per platform

| Part | Web (React) | Tauri, Electron | React Native, Expo | SwiftUI | Compose |
|---|---|---|---|---|---|
| Tokens (colour, type, space, motion, springs, haptics) | `generated/tokens.css` | `tokens.css` | `generated/tokens.ts` | `StruqTokens.swift` | `StruqTokens.kt` |
| Components | `kit/components` | Same | `kit/native/react-native`: starter set (typechecked) | `kit/native/swiftui`: starter set (not yet compiled) | `kit/native/compose`: starter set (not yet compiled) |
| Meanings, format, motion presets | `meanings.ts`, `format.ts`, `motion.ts` | Same | The kit's own `meanings.ts`, `motion.ts` (Reanimated) and `curve.ts` | `StruqMeanings.swift`, springs in the theme | `StruqMeanings.kt`, springs in the theme |
| Icons | `@struq/icons` through `kit/components/glyphs.tsx` | Same | `glyphs.tsx` with react-native-svg | Asset catalog from `kit/scripts/native-icons.mjs` | VectorDrawables from `kit/scripts/native-icons.mjs` |
| Gates | `canon-check`, proof spec | Same | `canon-check` and `tsc` | `canon-check` on dashes, then Xcode | `canon-check` on dashes, then Gradle |

## The culture: four pillars, each with a test

1. **Glance.** A screen's status reads in five seconds from shape, number and position, never from a sentence. Healthy is quiet: colour only ever means "look here". *Test:* five seconds on screen; the viewer names what needs attention and where.
2. **Intuitive.** No control needs a helper paragraph. If a screen needs a tour, the screen is the bug. *Test:* a person does the main task cold; every hesitation is a defect.
3. **Recognition.** One meaning has one glyph, one colour, one shape, one word and one position, everywhere. Screens never choose these; they read them from the meaning registry. *Test:* cover the words; the meaning survives.
4. **Disclosure.** Three depths: glance, inspect, record. Esc goes up one. Detail is closed by default. A fold names what is behind it and how many ("Nog 12 klussen"), never "meer". *Test:* the first screen answers the question; every deeper answer is one press away and one Esc back.

Scripted versions of every test: `culture.md`.

## Non-negotiables

1. **One canvas; a box is earned.** The body is one bright canvas. Text sections and KPI rows sit on it unboxed (`Panel frame="section"`); only an object with its own bounds (a chart, a list, a table, a card that opens something, a message, the composer) gets a module. Space separates: sections 48 apart, blocks 24, a heading 8 above its content. Never a box in a box. One screen answers one question.
2. **One panel anatomy with hard limits.** At glance depth: header, key row (max 4 figures; a figures page's tile band holds up to 8, D-262), tabs (max 4), body, action bar (max 2; header max 3). `Panel` throws in development past the limits.
3. **Surfaces by role, depth by a step.** Canvas `.s-0`; sidebar, rail and side panes `.s-1` with a hairline only where a pane meets the canvas; modules `.s-1` without a hairline, bands inside them `.s-2` and `.s-3`; dialog, sheet, menu, popover, toast and palette `.s-float`. Warm cream light, neutral grey dark, never pure white or black. No shadow on in-flow surfaces, no glass, glow, gradient, blur or side stripe; `--shadow-float` only on floating surfaces.
4. **The accent means "needs you".** A needs-you count, the item awaiting a decision, a streamed live state; its one echo is the icon accent on hover and current. The primary button is ink, one per view, at the far right. Focus, status, selection and chart series never use the accent.
5. **Status is a glyph in a solid tone, plus a word when there is room.** No tints, washes, pills or dots; never colour alone. Healthy shows nothing visible. Unknown is a broken ring or hatching plus "Geen meting", never zero.
6. **Opaque interaction grounds.** Hover, press, selected, focus and menu highlight mix from their host surface, so they show everywhere. Hover never lifts. Selected adds ink text and the live icon accent. Disabled is disabled ink with a reason, never opacity.
7. **Focus is visible and never the accent.** Keyboard focus is the focus ground plus a 2px line in the cool focus colour, inset and flush (in the on-fill colour on filled controls), at 0ms.
8. **One house curve.** `cubic-bezier(0.65, 0, 0.35, 1)` for every enter, exit and move at 80, 120, 200, 240 or 440ms; `ease-heavy` for long travel, `ease-icon` for icon micro-motion, linear only for a hold fill. Things leaving the screen exit at 0.7x; two-state moves take the same time both ways. Press and focus are instant. Springs only for gesture release, critically damped and clamped. Only transform and opacity animate. The first frame is still.
9. **Zero layout shift.** The shell never scrolls. Every async thing has a reserved box: skeleton twins, figure widths, status slots, row actions, pending buttons. Theme and density are decided before first paint (`kit/theme-boot.js`).
10. **One icon family.** `@struq/icons`, imported only through `kit/components/glyphs.tsx`: one tone at rest, the accent live only on the control being acted on or current. Hover motion only on standalone icon buttons. Icon-only controls have a name and a tooltip.
11. **Little text, one face.** One type family (Onest by default), sentence case, nothing under 12px. Labels two words, titles eight; Dutch buttons are object plus infinitive ("Project toevoegen"). Empty states are one line plus one action. Sentences live in tooltips. No dashes, exclamation marks or "Oops".
12. **Every state built together.** Loaded, loading, empty, unreachable, unauthorised, rejected and unknown, plus stale, rendered from named fixtures; empty never looks like failure.
13. **One confirm ladder.** Reversible: run now with undo. Medium: hold 600ms on an inline hold button. Heavy (irreversible, outward or many items): a full-screen confirm takeover with a 1000ms hold (`ConfirmTakeover`, D-267). Outward (leaves the building): asks twice. A toast appears only for undo, an out-of-view result or a failure.
14. **Gestures always have a visible alternative,** haptics never fire on ordinary taps, and reduced motion keeps every state visible while removing travel.
15. **The way in is part of the product.** Auth screens (`references/auth.md`) use one of two layouts, a stage that is the product itself (never a photo, gradient or glass), errors under their field, and after sign-in the stage becomes the dashboard in one reveal (D-271 to D-277).

## Your app's registry, first

Before the first screen:

1. **Meanings.** Fill an app registry with `createRegistry` (`kit/meanings.ts`): every status, entity, place and action, each with one glyph, tone, word (nl and en) and slot. Wrap the app in `RegistryProvider` so every kit component reads it.
2. **Glyphs.** All 235 glyphs of `@struq/icons` are registered. List them with `node src/kit/scripts/glyphs.mjs`; after an upgrade, `--check` and `--write` regenerate both kit files. No other file imports `@struq/icons`. A glyph the set lacks is drawn in the icon factory behind `@struq/icons`, never borrowed.
3. **Nav registry.** One list of places feeds the sidebar, the mobile tab bar and the command palette.
4. **Thresholds.** Each metric declares its direction, critical line and `warnAt` before fixtures are written.
5. **Reserved words.** "Meldingen" are in-app toasts, "Pushberichten" are OS notifications, "Geen meting" is an unknown metric, "Onbekend" an unknown attribute or time, "Geen verbinding" the unreachable face, "Nog {n} {meervoud}" a hidden count.

## Starting a new app

**Every new app starts the same way, in this order.** Do not assemble an app by hand from the numbered steps below; they are
what the scaffold already did, for adopting the kit in an existing app.

1. **Run `create.mjs`.** `node <skill>/scaffold/create.mjs <target-dir> --name "<App name>"`, then `npm install` and `npm run dev`.
   It copies the kit to `src/kit` and gives a working desktop app (two lists with an inspector, right-click menus, keys, bulk bar,
   palette, undo, compact density, four screens, every fixture) that builds with no edits.
2. **Read `scaffold/SCAFFOLD.md`.** It lists every file a domain swap touches, in order (about 30, not a rename) and the few that stay,
   then the recipes you will need: fitting list columns at 1280 with the inspector open and at 360, a main filter for a domain with
   many statuses, the overview grid (one span class per panel), a second list screen, sizing an overview list, and the files a
   generated download uses. Two rules from the cold builds live elsewhere: a state most rows are in stays quiet (`culture.md` section
   2.4) and a brief's bare "Annuleren" becomes "Bestelling annuleren", with counts written through the plural helper (`copy.md` sections 3 and 8).
3. **Walk it in a browser** before and after every change ("See it in a browser" below, through `/frames.html`): each screen, both themes,
   every fixture, a jump between lists, a record page and its pager, and Overzicht at 1280 x 800 and 1920 x 1080 (it may scroll in its
   canvas, the shell never does). Green gates are not enough.

**Adopting the kit in an existing app**

1. Copy `kit/` into the project. Set the accent in `tokens.json` (`color.inputs.accent`) and run `node kit/build-tokens.mjs`; it writes the four token files and fails on any contrast miss.
2. Fonts: run `node src/kit/scripts/font-fallbacks.mjs` once from the app root (`kit/scripts/font-fallbacks.mjs`). It copies the two latin variable font files to `public/fonts` and writes `src/fonts.css` with metric-matched fallbacks (`kit/README.md` step 3).
3. Inline `kit/theme-boot.js` in the document head; import, in this order, `generated/tokens.css`, the icon package's `icons.css` and `states.css`, `kit/icons.css`, `kit/components/kit.css`, then `./fonts.css`.
4. Do "Your app's registry, first" above.
5. Build screens from `kit/components` (see `kit/README.md` for the list and props) and render each screen from the fixtures that apply to it.
6. Add `canon-check` to the check script and adapt `canon-proof.spec.ts` (`enforcement.md`).

## Leverage order

Fix in this order; a perfect easing curve on the wrong screen is still the wrong screen.

1. **The question and the hierarchy** (`data-display.md`, `culture.md`).
2. **Recognition**: registry, icons, one word per state (`culture.md`, `icons.md`).
3. **Layout and stability** (`shell-and-layout.md`, `layout-stability.md`).
4. **States and controls** (`states-and-components.md`).
5. **Tokens** (`tokens.md`).
6. **Motion** (`motion.md`).
7. **Interactions** (`interactions.md`).
8. **Copy** (`copy.md`).

## Reference map

| File | Open when |
|---|---|
| [culture.md](references/culture.md) | The four pillars and their scripted tests, the meaning registry, panel limits, fixtures |
| [tokens.md](references/tokens.md) | Colour roles, surfaces and grounds, contrast floors, type roles, spacing, radii, density, z-scale |
| [motion.md](references/motion.md) | Curves, durations, presets, choreography, springs, number changes, reduced motion |
| [layout-stability.md](references/layout-stability.md) | Anything async: loading, skeletons, refetch, scroll, theme flash, truncation |
| [shell-and-layout.md](references/shell-and-layout.md) | App shell, the canvas and its rhythm, sections and modules, split view with a side pane, object header, breakpoints, windows, mobile tab bar; the working surface (list with an inspector), header centre slot, an overview that scrolls, settings with a section list |
| [icons.md](references/icons.md) | Picking, sizing, colouring and animating icons; status glyphs; native icon export |
| [states-and-components.md](references/states-and-components.md) | Hover, press, focus, selected, disabled, empty, failure, unknown; buttons, fields, switches, segmented controls, settings rows, menus, tooltips, dialogs, palette, filters, tables, keyboard; conversation threads, composer, artifact cards, chips; ListView, ListInspector, ContextMenu, BulkBar, ListContext, NextList, FilterMenu, RecordPage, SettingsLayout with its row controls, ConfirmTakeover |
| [copy.md](references/copy.md) | Any visible word: budgets, verbs, errors, empty states, reserved words, number, date and currency formats, Dutch; the dismiss twin ("Terug", D-261) |
| [data-display.md](references/data-display.md) | Dashboards: audience, KPI band, chart choice, capacity bars, thresholds, freshness, filters, review; figure tiles (4 x 2 on a figures page), RankList, target step lines and result captions |
| [data-display-examples.md](references/data-display-examples.md) | Starting a dashboard: two fully specified screens to adapt |
| [auth.md](references/auth.md) | Sign in, sign up, forgotten password, "Check je mail", the one-time code, success; the split and full layouts, the stage (product, showcase, field), failures and autocomplete, the sign-in reveal into the dashboard, a Clerk adapter |
| [patterns.md](references/patterns.md) | Back office patterns from a production CRM: the three-pane reader, entity cards, the week agenda, and the work queue composition |
| [interactions.md](references/interactions.md) | Toasts, sheets, swipe, haptics, pull to refresh, long press, reorder, confirm ladder and the full-screen confirm takeover, decision queues, wizards, first-run building, undo, autosave; the desktop keyboard layer, right-click menu groups, bulk bar, record page and pager |
| [platforms.md](references/platforms.md) | Tailwind and Motion, Tauri and Electron, React Native, SwiftUI, Compose: setup and the platform component table |
| [enforcement.md](references/enforcement.md) | Adopting the kit, `canon-check`, the proof spec, ratcheting an existing app |
| [anti-patterns.md](references/anti-patterns.md) | The banned list with the reason for each, for reviews |

## See it in a browser

Every agent that builds or reviews a screen looks at it rendered before saying it is done. Green gates do not prove a screen looks right: three cold builds passed typecheck, build and `canon-check` while showing a serif fallback, a page margin and empty loading boxes.

- **Tools.** Claude in Chrome first (`mcp__claude-in-chrome__*`; load them with one ToolSearch call). If the extension is not connected, the built-in browser (`mcp__Claude_Browser__*`). Playwright only runs the scripted proof spec, or as the last fallback.
- **Serve.** `npm run build`, then `npx vite preview --port <free port>`. Parallel agents each take their own port and their own new tab, and close the tab when done.
- **Widths without resizing the window.** Never resize the person's Chrome window. A created app ships `public/frames.html`: open `/frames.html?path=/overzicht` in your own tab and it shows that route in same-origin iframes at 360 x 740, 768 x 1024, 1280 x 800 and 1920 x 1080, scaled to fit, with a theme switch. Add `&size=1280` for one size at the largest scale that fits, `&state=stress` for a fixture, `&theme=dark` for a theme. A frame is a real viewport, so container queries and scroll behave as at that width, and you can click and type in it. Measure through it too: `iframe.contentDocument` is reachable, for example the list's `scrollWidth` against `clientWidth`. Outside a scaffold app, put the page in iframes of those widths on the app's own origin, or use the built-in browser's viewport emulation, which touches only its own pane.
- **What to walk.** Both themes (`struq-theme` in localStorage), every fixture (`?state=`), the main controls, keyboard focus, a right-click and the palette. Look for fallback fonts, page scroll, empty or clipped boxes, uneven gaps and anything that moves.
- **Hand back screenshots** of the states that matter, saved to disk, with the findings.

## Review workflow

1. Name the screen's question and audience. If you cannot, that is finding one.
2. Run the 5-second test. What is read first, and is it the most decision-critical thing?
3. Check recognition: every status, entity, place and action on screen comes from the registry and matches the rest of the app.
4. Check disclosure: panel limits, closed-by-default detail, counted folds, Esc path.
5. Check stability: load, refetch, hover, select, pending, error. Anything that moves layout is a defect.
6. Check every state, including stale, unknown and the three failures.
7. Check tokens and motion: no raw colour, duration, curve, radius or z-index.
8. Check copy budgets, reserved words and formats.
9. Report in leverage order, each finding with the rule it breaks and the fix.

## Pre-ship checklist

- [ ] The screen answers one named question; panel limits hold.
- [ ] Only objects with bounds are boxed; text sections and KPI rows sit on the canvas; spacing, not lines, separates them.
- [ ] Every meaning comes from the app registry; cover-the-words test passes.
- [ ] One ink primary; the accent only marks what needs the user; healthy rows are quiet.
- [ ] Every applicable fixture renders: normal, stress, empty, loading, stale, unreachable, unauthorised, rejected, no-reading.
- [ ] Zero layout shift on load, refetch, hover and pending (proof spec green).
- [ ] Both themes and follow-the-OS, the app's density (touch on coarse pointers), reduced motion, keyboard-only and forced colours pass.
- [ ] Seen in a browser at 360, 768, 1280 and 1920, both themes, every fixture (Claude in Chrome or the built-in browser, above).
- [ ] `canon-check` green; every `canon-allow` and `canon-gap` listed in the pull request.

## Related skills

- The Struq skill (`struq`): marketing and narrative sites (the other register).
- The icon factory behind `@struq/icons`: drawing a missing glyph.
- `psychology-of-design`: the evidence behind the pillars, and dark-pattern checks.
- `impeccable`: broad UI critique; this skill wins where they disagree on app UI, including its ease-out curves and accent focus rings.
- A marketing slop audit: its bans on semantic status colour and status icons do not apply to app UI; status here is a glyph plus a solid tone plus a word.
