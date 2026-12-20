# Enforcement

A canon that is only written down drifts; every one of the source apps proved it. Gates hold this one: the token build, the static check and two proof specs. A human review covers what no gate can see. This file says what each gate checks, how to adopt them in a new app, how to ratchet an existing app toward zero, and (section 7) which checks in the references no gate runs. Precedence is kit code, then `tokens.json`, then the references (D-208).

## 1. The gates

| Gate | Command | Catches | Runs |
|---|---|---|---|
| Token build | `node kit/build-tokens.mjs` | Text, control, focus and status contrast; ground distinctness; accent closeness to danger and focus; spring damping ratios; units on every gesture value; dashes in generated files | On every token change |
| Static check | `node kit/canon-check.mjs src` | Raw values, banned patterns, banned glyphs and banned imports in source (section 2) | In the project's `check` script and the pre-push hook |
| Proof spec | `npx playwright test canon-proof` | Layout shift, page scroll, header fit, panel limits, text budgets, focus outline, colour contrast, console errors, reduced motion, at four widths and both themes (section 3) | Before a release and after any shell or component change |
| Touch spec | `npx playwright test canon-touch` | What only exists on a coarse pointer: tab bar, swipe, sheets, hold button, density control, toast position (section 3) | Same as the proof spec |

A failing gate is fixed, never silenced. The only escape hatch is the allow comment (section 4). **The gates are not enough for a screen.** Three cold builds passed typecheck, build and `canon-check` while showing a serif fallback, a page margin and empty loading boxes, so the browser walk in `SKILL.md` "See it in a browser" is required before any UI work is reported done, and it is the only check on the desktop layer (section 7). Anything a reference asks for that none of these four runs is tagged `[manual]` there and listed in section 7. Tags used across the references: `[check]` is run by `canon-check`, `[proof]` by one of the specs, `[manual]` by a person.

## 2. canon-check rules

| Rule id | Fails on | Decision |
|---|---|---|
| `no-dashes` | U+2014, U+2013 or U+2015 in any text file, including `.md` and `.json` | House rule, D-141 |
| `raw-colour` | Hex, `rgb()`, `hsl()` or `oklch()` literals outside `generated/` and `tokens.json` | D-020 |
| `raw-motion` | `cubic-bezier()`, millisecond or second durations in CSS transitions and animations, duration or ease literals in motion props, outside `kit/motion.ts` and `generated/` | D-070, D-071 |
| `tw-arbitrary` | Tailwind arbitrary values for colour, size, duration, ease, z-index, radius or text size | D-020, D-060 |
| `transition-all` | `transition: all` or the `transition-all` class | D-077 |
| `shadow` | Any `box-shadow`, `drop-shadow` or `text-shadow` other than `var(--shadow-float)` or `none` | D-040, D-041 |
| `blur-glass` | `backdrop-filter` or a `blur()` filter | D-040 |
| `gradient` | `linear-gradient` or `radial-gradient` outside a file marked as a plot | D-032 |
| `title-attr` | A `title=` attribute on a lowercase JSX or HTML element (a component prop named `title` is fine) | D-127 |
| `opacity-disabled` | Opacity used for a disabled state | D-124 |
| `heavy-weight` | Font weight 700 and up | D-052 |
| `uppercase` | `text-transform: uppercase` or the `uppercase` class | D-053 |
| `raw-z` | A numeric z-index or `z-[n]` | D-066 |
| `small-text` | A font size under 12px | D-052 |
| `side-stripe` | A coloured left or right border wider than 1px | D-034 |
| `banned-icons` | Imports from lucide-react, Heroicons, react-icons or Iconify; imports of `@struq/icons/tokens.css` or `tokens-neutral.css` | D-110, D-203 |
| `banned-glyph` | Glyph names or components such as `Sparkles`, `Wand`, `Magic`, `Robot`, `Bot`, `Zap` (as identifiers or as quoted names) | D-227, D-203 |
| `icon-tile` | A class list that pairs a glyph or icon wrapper (a class containing `glyph` or `icon`) with a surface class (`s-0` to `s-3`, `s-float`): an icon on a filled tile or square background | D-243, D-113 |
| `direct-icons` | An import of `@struq/icons` (other than its CSS) in any file except the kit's `components/glyphs.tsx` | D-211, D-227 |
| `dismiss-twin` | A JSX "Annuleren" in a file that also names a domain "... annuleren" action | D-261 |
| `unsafe-danger` | In a file that names `Action`, `ActionResult` or `useActions`, an object literal with `danger: true` and its own `run` that declares neither `heavy` nor `safe` (`"undo"` or `"hold"`). Without either the registry opens the confirm takeover with a default text, so the author is asked to say which. Proved by `node kit/canon-check.selftest.mjs` (two failing and seven clean samples: a bare action, and one whose only `safe:` sits in a nested object; clean are the three safe forms, the kit's type line, a toast's own action button, a menu item in a file with no `Action`, and a hand-written item whose `run` delegates to `runAction`). Only the literal's own top-level keys count, and a `run` that calls `runAction(...)` is exempt because `runAction` routes a danger action through the takeover itself (D-275). The counts in the selftest's message come from its sample names, so they cannot drift | D-217, D-267, D-275 |
| `allow-reason` | A `canon-allow` comment without a reason | section 4 |

Usage: `node kit/canon-check.mjs <dirs or files...> [--baseline canon-baseline.json] [--update-baseline] [--json]`. It skips `node_modules`, `dist`, `build`, `generated` and `.git`, prints every finding as `file:line rule`, and exits 1 on any failure. `no-dashes` reads every text file; the code rules read `ts`, `tsx`, `js`, `jsx`, `css`, `scss` and `html`; scripts, `.json` and `.md` are checked for dashes only. Comments are blanked before the code rules run, so a `// canon-gap:` comment never trips one. Run it on `skill/` and `gallery/` after any token or reference change (`tokens.md` section 13); `skill/` must report zero findings.

## 3. The proof specs

`kit/canon-proof.spec.ts` is a Playwright template (needs `@playwright/test` and `@axe-core/playwright`). Copy it into the app's `e2e/` folder (not `src/`), serve the build with `vite preview` (the default `CANON_BASE_URL` is `http://localhost:4173`) and replace the one example in its `ROUTES`. Each route declares the fixtures it renders (`applies`, D-223); the others are skipped. For every route, every applicable fixture (`?state=<id>`, `culture.md` section 6), widths 360, 768, 1280 and 1920, and both themes, it runs:

1. **Console, layout shift and scroll, one test.** The console stays clean; the sum of every `layout-shift` entry, including entries flagged `hadRecentInput`, is 0 across load, a tab switch, a hover and an optional refetch (D-099); a failure names what moved (the element's tag and classes, and its previous and current box), so it points at the cause; the document never scrolls after those interactions (D-090, unless the route sets `pageScroll`).
2. **The header fits.** Nothing is cut off and the title is whole (D-101).
3. **Panel limits and word budgets.** Counted through `data-panel`, `data-figure`, `data-tab`, `data-action`, `data-actions` and `data-budget`: figures 4, tabs 4, header actions 3, bar actions 2, one primary (D-011, D-012), and word budgets title 8, label 2, button 3 (D-140).
4. **Focus.** Tabbing (up to 60 stops), every focused element shows an outline of at least 2px (D-121; a text field's halo is 3px, D-241). The composer's input draws no outline because its card carries the focus, so the spec reads it as a miss until the spec learns the card case.
5. **Colour contrast.** axe `color-contrast` passes (D-024, D-029).
6. **Reduced motion** (once per route, `reducedMotion: "reduce"`): no transition or animation longer than 120ms remains, apart from the `.sqi` icon loop (D-081, D-173).

`kit/canon-touch.spec.ts` runs a 390 by 844 viewport with touch events and `(pointer: coarse)`, against the `normal` fixture, and asserts: the tab bar has at most four places plus "Meer", each at least 44px (D-104, D-193); the header needs at most two rows and never cuts its title; there is no density control (D-214); a swipe left reveals the row actions and a tap on one runs it with an undo (D-163); a full swipe right commits the one safe action; a vertical drag scrolls and does not swipe; the row overflow menu is a sheet (D-225); no visible control runs past the screen or past the visible edge of a clipping or scrolling ancestor (a row that is meant to scroll sideways says so and is exempt); the heavy confirm takeover, opened from the row's danger button, deletes nothing on open, nothing on a short press (the fill drains back to rest, read from the `.hold-fill` scale, not a sleep), and confirms only when the finger stays down for the hold (the fill grows, the screen is still open part way, then it closes by itself after about a second); the only timed waits are the press and the hold themselves, every other step waits on a condition (D-217, D-267); the toast sits above the tab bar (D-161). It is app-neutral too: the app's own paths and words (the settings tab, the row toasts, the hold button's name) go in its `TOUCH` object, and a test whose part of the app does not exist yet skips itself with the reason.

**Canvas checks (D-229, D-233, D-236).** What the canvas rules add to the proof spec, per route. The tag in each row says where the check stands today; a `[manual]` row is also in the section 7 table.

| Check | Pass condition | Tag |
|---|---|---|
| Sections unboxed | A `Panel frame="section"` and a `KpiBand` have no background, no border and no shadow of their own, and sit on the canvas surface (D-229, D-231) | `[manual]` |
| Modules borderless | A `Panel frame="module"` has the `.s-1` ground, radius 12, no border and no shadow (D-229) | `[manual]` |
| Scroll fade present | A named scroll region with more content past an edge carries `data-fade` and a mask; a region with none carries neither (D-236) | `[manual]` |
| Confirm takeover passes the gates | A route that opens the takeover from a fixture state in its address (the scaffold's "/instellingen?bevestig=taken", marked `"modal": true` in `proof.routes.json`) passes contrast, focus, word budgets (title 8, button 3) and layout shift like any route; the exercise step then works inside the `alertdialog`, since the screen behind it takes no clicks (D-267) | `[proof]` |
| Pane toggle, no layout shift, icon only | Toggling the side pane leaves the header height and the toggle's own box unchanged and the layout shift sum at 0; the toggle shows no visible text (D-233, D-240, `layout-stability.md` section 8.1) | `[manual]` |

The kit components already emit the data attributes the specs read, and the touch spec uses the kit's own class names. An app's own components add the data attributes the same way. Gallery routes and labels at the top of each spec are the gallery's; replace them with the app's.

## 4. Allow comments

A rule may be waived for one line with a comment on that line or the line before:

```tsx
// canon-allow: gradient plot wash for the revenue trend (D-152)
```

The reason is mandatory, and `allow-reason` fails an allow comment without one. Every allow comment is a review item: list them in the pull request. A plot file that needs its wash marks itself once at the top with `canon-allow: plot <reason>`. A value that is in neither `tokens.json` nor `DECISIONS.md` is not an allow comment but a `// canon-gap: <what is missing>` beside the nearest token; list every canon-gap in the pull request too (D-208).

## 5. Adopting the kit in a new app

Follow `kit/README.md` ("First hour in a new app") and `SKILL.md`. In outline:

1. Copy `kit/` into the repo (for example `src/kit/`) and set the accent in `tokens.json`.
2. Run the token build and commit the generated files.
3. Inline `kit/theme-boot.js` in `<head>` and wrap the app in `RegistryProvider`, `TooltipProvider`, `Toaster` and `AppShell` (`platforms.md` section 2, `culture.md` section 2).
4. Add scripts:
   ```json
   {
     "scripts": {
       "tokens": "node src/kit/build-tokens.mjs",
       "canon": "node src/kit/canon-check.mjs src",
       "check": "tsc --noEmit && npm run canon && npm test"
     }
   }
   ```
5. Run `npm run check` in the pre-push hook. Keep the Playwright specs out of the hook (they are slower) and run them before releases.
6. Render every screen from the state fixtures from day one, so the specs have something to test.

## 6. Ratcheting an existing app

An app with drift cannot go to zero in one change. The baseline ratchet (from the reference CRM's cohesion baseline) makes progress one-way:

1. Run `node canon-check.mjs src --update-baseline` once. It writes `canon-baseline.json` with today's count per rule per file.
2. From then on, `node canon-check.mjs src --baseline canon-baseline.json` fails only when a count rises.
3. Whoever fixes a file lowers its counts with `--update-baseline` in the same change, never higher.
4. When a rule's total reaches zero, remove it from the baseline so it becomes absolute.

Migrate in leverage order (SKILL.md): recognition and the meaning registry first, then stability, then tokens, then motion.

## 7. What no gate runs: the manual checks

Every `[manual]` tag in the references points here. A person runs these, every time, in Chrome at 360, 768, 1280 and 1920 in both themes. The type system and the dev-only throws in the kit cover some of it; the table says which.

| Check | Owner | Why no gate sees it |
|---|---|---|
| The meaning registry validates empty (`registry.validate()`), and one (glyph, tone, word) per meaning holds app-wide | `culture.md` 2, `icons.md` 8 | Written as a unit test the app adds; no gate calls it, and the proof spec does not crawl `[data-meaning]` yet |
| Cover-the-words, squint, 5-second and cold-task tests | `culture.md` 1 | Need a person (D-010, D-013) |
| One screen answers one question; panels stack full width; no card in a card; a fact is stated once | `culture.md`, `shell-and-layout.md` 2, `data-display.md` 3 | Judgement (D-012, D-102, D-016) |
| Healthy is quiet; the accent marks only what needs the user; the `normal` fixture shows no danger element | `data-display.md` 6 | No gate counts tones on a fixture (D-014, D-025, D-154) |
| Copy: verbs, no internal names, errors name a fix, je not u, Dutch object plus infinitive, reserved words, "Nog {n} {meervoud}", formats | `copy.md` | `no-dashes` is the only automated copy rule; the word budgets cover length only (D-141, D-143, D-219) |
| Thresholds (direction, critical, warnAt) set per metric before fixtures; age tones only on items waiting on the user | `data-display.md` 6 | Domain choice (D-220) |
| Chart rules: no gridlines, one baseline, previous period dashed, text alternative, direct labels | `data-display.md` 5 | The kit charts follow them; an app's own chart does not get checked |
| Quiet at rest: the basis said once (`Panel` `meta` plus `KpiBand` `basis`), a registry glyph before every KPI label and panel title (D-259), no text on a chart at rest (no value labels, no "(deels)", no text on threshold lines or markers), no reserved empty row for a banner, an icon-only theme switch | `data-display.md` 4, 5.1; `layout-stability.md` 8; `states-and-components.md` 15 | `canon-check` and the proof spec read none of it; the kit follows it, an app's own screen does not get checked (D-248, D-249) |
| Unknown is never zero and never tweened | `data-display.md` 8 | `Figure` handles `null`; the `no-reading` fixture shows it, but no gate reads it (D-015) |
| Every screen declares its applicable fixtures and each renders | `culture.md` 6 | The proof spec only runs the ids a route declares (D-223) |
| Layout shift on toast, theme switch and density switch; Firefox and WebKit box check; tabular check per face | `layout-stability.md` 1 | The spec covers load, tab switch, hover and refetch in Chromium only |
| Descender clipping on `.truncate`, the WCAG 1.4.12 text-spacing override, 200% root size, 320 by 256 reflow, forced colours | `layout-stability.md` 10, 11 | Not in the spec |
| Fonts: self-hosted, metric-matched fallback, no flash of the wrong theme | `layout-stability.md` 6 | Not in the spec |
| Gesture alternatives (swipe, drag, long press, hold, sheet), long press 500ms, reorder, pull to refresh only on native, haptic rules | `interactions.md` 0, 4 to 8 | Only the swipe, hold and sheet cases are in the touch spec |
| The confirm ladder, outward verb asks twice, no confirm plus undo together | `interactions.md` 9, 16 | Judgement per action (D-217, D-218) |
| Decision queue verbs inline and always visible, direction, 800ms quiet keys | `interactions.md` 16 | No kit queue component to test |
| Wizard is one screen with Close then Back, resumes, no fake progress; the numbered stepper is the only visible count; a blur validates a filled field and never an empty one, Next flags it | `interactions.md` 13; `states-and-components.md` 5 | Judgement (D-168, D-222, D-250) |
| Settings: no box, 48 between sections, strong label plus one muted description, control on the end edge, hairlines between rows only, no decorative row icons, a save failure in the description line; disabled reasons on touch, controls the user can never use removed, density hidden on touch | `states-and-components.md` 15 | Only the missing density control is in the touch spec (D-214, D-216, D-239) |
| Icons: icon-only controls use `IconButton` with a label; no icon on a tile built from CSS the `icon-tile` rule cannot see; no emoji; stroke width untouched | `icons.md` 6, 7 | `IconButton` requires `label` in its type; `icon-tile` catches the class-list case only; the rest is by eye (D-113, D-114, D-243) |
| One glyph per meaning (stale `history`, polled `clock`); a glyph left out where it adds nothing with the slot kept; folded header filters show their choice; no scroll track inside a box; a kit class never named like a Tailwind utility (`chart-ring`, not `.ring`); a screen empty for one reason shows one empty state with no tabs, exports or freshness lines around nothing | `icons.md` 6, 8; `states-and-components.md` 2, 7, 13; `shell-and-layout.md` 1.1, 3; `layout-stability.md` 2; `tokens.md` 12; `data-display.md` 7.5 | `validateRegistry` checks the glyph and tone pair only, and no gate reads classes, scroll tracks or empty screens (D-250, D-251; `canon-gap`: a `canon-check` rule for utility-named kit classes) |
| Desktop working surface: the home is a list with an inspector that opens filled, not a dashboard grid; compact density on a fine pointer; the inspector resizes, collapses from an icon-only toggle and is a sheet below lg; no always-on bar at the bottom of the shell | `shell-and-layout.md` 12; `anti-patterns.md` | No gate renders a list or the shell's pane; the proof spec routes are the app's own and none is a working surface yet (D-253, D-254, D-257) |
| Desktop quality of life: every action registered once and present in the row menu, the right-click menu, the bulk bar, the palette and the "?" sheet; a shown key works; a disabled action says why; the list keys (arrows and J and K, Space, Shift and Mod ranges, Mod+A, Enter, Esc order); right-click on a row inside and outside the selection; long press opens a sheet on touch; the bulk bar floats over the list's edge from 2 rows and moves nothing; a returned `{ message, undo }` shows the undo toast and Ctrl+Z undoes it once | `interactions.md` 18; `states-and-components.md` 12, 13 | Only the keys table is checked in development (a duplicate id or key throws); no spec drives a list, a menu or the keyboard, and the touch spec has no long-press case (D-255) |
| Panel limits in dev | `shell-and-layout.md` 3 | `Panel` throws in development; the proof spec re-counts in the browser |
| Sections unboxed, modules borderless, scroll fade present, pane toggle with no layout shift | `shell-and-layout.md` 2, 3, 11; `layout-stability.md` 2.1, 8.1 | The canvas checks of section 3; each row there is tagged `[proof]` once the proof spec holds it (D-229, D-233, D-236) |
| Native: Dynamic Type, `sp`, hit areas, platform bars, haptics, theme before first frame | `platforms.md` | No native gate exists; the kit ships no native component code (D-209) |
| Motion: durations and curves from tokens; springs carry velocity and clamp; no draw-in on first paint | `motion.md` | `raw-motion` catches literals; behaviour is by eye (D-070, D-076) |

Type-level checks the kit gives for free (an app that bypasses the kit loses them): `FitList` requires `noun`; `FreshnessControl` requires `staleAfter`; a `KpiBand` delta without a basis on the cell or the band throws in development; `IconButton` requires `label`; `Button` takes an optional `glyph` and always keeps its icon slot; `Panel` and `KpiBand` throw in development past their limits; an unregistered meaning id throws in development.

## 8. Checklist before merging UI

- [ ] Token build green, generated files committed.
- [ ] `canon-check` green; every allow comment has a reason and is listed in the pull request, and so is every `canon-gap`.
- [ ] Proof spec and touch spec green for every touched route and applicable fixture. A heavy action opens the confirm takeover (D-267); its route state is in `proof.routes.json` with `"modal": true`.
- [ ] The section 7 checks done by eye in Chrome at 360, 768, 1280 and 1920, in both themes.
- [ ] The browser walk of `SKILL.md` "See it in a browser" done for every screen touched: both themes, every fixture, the keyboard path, a right-click and the palette, with screenshots handed back.
