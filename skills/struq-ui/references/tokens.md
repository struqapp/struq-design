# Tokens

Every value in struq-ui lives in `kit/tokens.json` and reaches a platform only through `kit/build-tokens.mjs`. This file explains what each token means and when to use it. The values themselves are in `tokens.json` and the generated files; never copy a hex or a number from here into code.

## 1. How tokens flow

1. `kit/tokens.json` is the single source. Keys starting with `$` are notes.
2. `node kit/build-tokens.mjs` resolves every ramp to hex, runs the contrast and distinctness gate, and writes four files to `kit/generated/`:
   - `tokens.css`: CSS custom properties, theme, density and motion attributes, surface classes, and a Tailwind v4 `@theme inline` block.
   - `tokens.ts`: a typed `as const` object for React Native, Expo and any JS.
   - `StruqTokens.swift`: SwiftUI colours, sizes, animations and springs.
   - `StruqTokens.kt`: Compose colours, Dp values, easings and spring specs.
3. The build exits 1 if any hard check fails. `--report` prints every check and writes nothing. Running it twice gives identical files.

Never hand-edit a generated file. Never write a raw colour, size, duration, curve, radius or z-index in a component: `canon-check` fails it (`raw-colour`, `raw-motion`, `raw-z`, `tw-arbitrary`; D-002, D-020). Where a needed value is in neither `tokens.json` nor `DECISIONS.md`, use the nearest token, add a `// canon-gap: <what is missing>` comment and list it in the pull request (D-208). Precedence: kit code, then `tokens.json`, then these references.

## 2. Theme, density and motion switches

| Attribute | Values | Default | Rule |
|---|---|---|---|
| `data-theme` on `<html>` | `light`, `dark`, absent | absent: follow the OS | The user's pick is saved and wins; set it before first paint (D-022, D-094) |
| `data-density` on `<html>` | `compact`, `comfortable`, `touch` | `compact` on a fine pointer (a mouse), `touch` on coarse pointers | App-wide: one density for the whole app, never switched per screen (D-224). A fine pointer starts compact until the user picks another density, and a stored choice always wins (D-253). A coarse pointer forces touch values whatever is saved, and the density setting is not shown there (D-062, D-214) |
| `data-motion` on `<html>` | `reduced`, absent | absent: follow the OS | Reduced removes travel, scale, moving loops and rolls; the hold fill stays continuous and linear and loaders breathe in opacity at the loop duration, so `--dur-loop` is never zeroed (D-081, D-173) |

The before-first-paint script is `kit/theme-boot.js`, the only copy; inline it in `<head>` (wiring per platform in `platforms.md` section 2). It reads these `localStorage` keys: `struq-theme` (`light` or `dark`; absent follows the OS), `struq-density` (`compact`, `comfortable` or `touch`; with nothing stored a fine pointer starts compact, D-253, and a coarse pointer forces touch) and `struq-motion` (`reduced`). Other kit keys: `struq-nav`, `struq-fixture`, `struq-toasts-keep`, `struq-haptics`.

## 3. Surfaces and the host

| Token | Means | Use |
|---|---|---|
| `--surface-floor` | Behind everything | The window background behind the shell (`.s-floor`) |
| `--surface-0` | The canvas | The body region, the brightest surface (`.s-0`); also a message the user wrote and the composer (D-228, D-235) |
| `--surface-1` to `--surface-3` | One, two, three steps from the canvas | `.s-1`: sidebar, rail, side pane and a module (D-229). `.s-2` and `.s-3`: bands inside them, table header, wells, segmented tracks, the capacity track. In light each step is deeper; in dark each step is lighter. Either way it reads as "a distinct band" (D-021, D-040) |
| `--surface-float` | Floating layers | Dialog, sheet, menu, popover, select, combobox, toast and palette (`.s-float`). Only the menu, popover, select, combobox and toast also take `--shadow-float`; a dialog, sheet and palette take a `--line-strong` edge and no shadow (D-041, D-202) |

Surfaces are assigned by role (D-228): the body region is the canvas `.s-0`; sidebar, rail, side panes and modules sit one step down on `.s-1`, with a hairline only where a pane meets the canvas; bands inside those use `.s-2` and `.s-3`; the window background behind the shell is `.s-floor`; every floating layer is `.s-float`. A module has no hairline and no shadow (D-229). Light is warm cream; dark is neutral grey, never black (D-021).

**The host model.** Interaction grounds are opaque mixes of the surface they sit on, so a hover is visible on every surface (D-023). A surface class sets both the background and `--host`:

```html
<section class="s-0"> <!-- background: var(--surface-0); --host: var(--surface-0) -->
  <div class="s-2">   <!-- grounds inside this band mix from surface-2 -->
```

Classes: `.s-floor`, `.s-0`, `.s-1`, `.s-2`, `.s-3`, `.s-float`. Without one, `--host` is `--surface-0`. Native outputs carry the grounds resolved per surface: `grounds[theme][surface][ground]`.

## 4. Interaction grounds

| Token | Used for | Notes |
|---|---|---|
| `--ground-hover` | Pointer hover on rows, ghost buttons, nav items | 80ms both ways, never a lift (D-120) |
| `--ground-press` | Momentary press | Excluded from text contrast checks (rev 1.1) |
| `--ground-selected` | The chosen row, tab or nav place | Plus ink text at weight 500 and the live icon accent (D-122) |
| `--ground-focus` | Keyboard focus | Always with the 2px `--focus` line (D-121) |
| `--ground-menu` | The one highlight in menus, palettes, listboxes | Computed on `--surface-float` (D-123) |
| `--skeleton` | Skeleton twin fill | Static; a slow breathe is allowed (D-091) |

Grounds mix in OKLab, not OKLCH: Chrome treats a low-chroma hue as powerless in OKLCH and turns cream mixes pink. The mix percentages live in `tokens.json` per theme.

## 5. Ink and lines

| Token | Means | Floor |
|---|---|---|
| `--ink` | Primary text and figures | 4.5:1 on every surface and every non-press ground |
| `--ink-muted` | Secondary text, meta, placeholders, units, hints, "Geen meting" | 4.5:1 on every surface and every non-press ground (D-024) |
| `--ink-faint` | Non-text marks only: hatching, previous-period lines, decorative glyphs | 3:1 on surfaces. Never text (D-024) |
| `--ink-disabled` | Disabled labels | Paired with `aria-disabled` and a reason (D-124) |
| `--ink-inverse` | Text on an inverse fill | |
| `--line` | Decorative hairline between regions | 1px (D-033) |
| `--line-strong` | Panel edges, float edges, muted tag edge | 1px |
| `--line-control` | Field, checkbox, radio and switch-off borders | 3:1 on every surface (D-033) |

## 6. Primary, accent and focus

| Token | Means | Rule |
|---|---|---|
| `--primary`, `--primary-hover`, `--primary-press`, `--primary-on` | The one primary button per view: ink filled | (D-012, D-027) |
| `--accent` | A non-text mark of "needs you" | 3:1 on surfaces. Never a primary fill, focus, status, selection or series (D-025) |
| `--accent-fill`, `--accent-on` | The needs-you count badge | The build picks the first ramp step whose better on-colour reaches 4.5:1 (D-026) |
| `--accent-strong` | Accent as text on a surface | 4.5:1 |
| `--icon-accent-live` | The icon accent on hover, focus, current, expanded, pressed | (D-111) |
| `--focus` | The 2px focus line | Cool teal, 3:1 against every surface and every focus ground (D-028, D-121) |

**Setting an app's accent.** Change `color.inputs.accent` in `tokens.json` and rebuild; the build re-picks `accent-fill`, re-checks contrast, and warns when the accent sits close to danger or focus (fails below 0.05 OKLab). A runtime `--app-accent` override re-derives the ramp in browsers with `color-mix`, but only the build checks contrast, so ship the build.

## 7. Status, identity and charts

**Status triads** (D-029, D-030): `--ok`, `--warn`, `--danger`, `--info` are text tones; they also colour status glyphs, meters, bars and chart marks. `--*-fill` exists only to back its `--*-on` text (a solid tag). `--danger-fill-hover` is the danger button's hover. `--muted-fill` and `--muted-on` make the neutral tag, which also takes a `--line-strong` edge. Never tint, wash or fade a status colour; never show a status by colour alone.

| Check the build enforces | Floor |
|---|---|
| Status text on every surface | 4.5:1 |
| Status text on hover and selected grounds of surface-0, 1, 2 | 4.5:1 |
| Status tone on any other ground (glyph use) | 3:1 |
| Each on-colour on its fill | 4.5:1 |

**Identity colours** (D-031, D-265): people, companies and file kinds get one colour per key: `oklch(var(--identity-l) var(--identity-c) <hue from a hash of the key>)`. Chroma is 0.05 in both themes (lightness 0.52 in light, 0.74 in dark), so nine avatars in a list read as one quiet family beside the status colours; the initials are at body weight (400). Never a status, never the accent. People are round, companies are rounded squares.

**Charts** (D-152, D-177): `--chart-1` is ink and always means "now"; `--chart-2` to `--chart-5` follow for further series; `--chart-previous` draws the dashed previous period; `--chart-baseline` is the one baseline (no gridlines); `--chart-wash-alpha` sets the line wash. Heatmaps use `--chart-ramp-1` to `--chart-ramp-5`: opaque mixes of `chart-1` into `surface-0` at 12, 30, 50, 70 and 90 percent, computed by the build, never at runtime (D-177). The accent is never a series.

**Translucency** exists only in `--scrim`, `--shadow-float`, and inside a plot (wash, hover dim) (D-032). `--selection-bg` and `--selection-ink` style text selection, opaque.

## 8. Type

One family (`--font-ui`, Onest, self-hosted with a metric-matched fallback; D-246) and `--font-mono` (JetBrains Mono) for code, ids and keycaps only (D-050). The faces are the `font` block of `tokens.json`: `ui` and `mono` are CSS stacks for the web (the webfont, its metric-matched "Fallback" face, the plain family, then the system stack; `kit/scripts/font-fallbacks.mjs` writes the two faces an app's `fonts.css` needs, so the app declares no font variable of its own), and `uiNative` (`Onest`) and `monoNative` (`JetBrainsMono`) are the family names for React Native, SwiftUI (`StruqTokens.Fonts`) and Compose, because a CSS stack is not a valid native family name. Bundle the font files and use the native name.

| Role | Use | Notes |
|---|---|---|
| `display` | One per screen at most, empty-state hero | Never truncates (D-055) |
| `title` | Screen and dialog titles | Weight 400 |
| `heading` | Panel titles | 500 in light, 460 in dark (D-265) |
| `figure` | KPI figures | 24/32, tabular: 500 in light and 460 in dark, firmer than the 400 titles (D-247, D-052, D-265) |
| `body` | Default text | Compact density uses the smaller size |
| `strong` | The primary cell of a row, emphasis in body, the selected label | 500 in light, 460 in dark (D-265) |
| `meta` | Secondary lines, timestamps, counts | Usually `--ink-muted` |
| `label` | Field labels, tags, column headers, the count badge | 12px at 465 in light and 425 in dark; sentence case, never uppercase (D-053, D-265) |

**Weights are per theme (D-265).** Light text on a dark ground reads about one weight heavier (irradiation), so the dark theme drops every weight above 400 by about 40: strong, heading and figure are 500 in light and 460 in dark, and the label is 465 and 425. Body, meta, title and display stay 400 in both. Onest is a variable font (the `@font-face` declares `font-weight: 100 900`), so these in-between values render as written. `type.<role>.weight` in `tokens.json` is `{ "light": n, "dark": n }`, and `--text-<role>-weight` is set inside each theme block, so it follows the theme (including the OS preference) with no extra class; `tokens.ts` exports `type.<role>.weight.light` and `.dark`, SwiftUI `weightLight`, `weightDark` (the nearest `Font.Weight`) and `axisLight`, `axisDark` (the exact value), and Compose `weightLight` and `weightDark`. The label is 465 and not 500 because 12px text at 500 thickens next to 15px body text; 450 lost the step to the 13px meta, 480 drifted back to 500 (picked by side by side screenshots of the list). **One emphasis per row (D-265):** only the primary cell is strong; a status or priority word inside a list row is the meta role at 400 in its tone (the glyph carries the meaning), the deadline and the owner read at body weight, and an activity line is one run at body weight with the actor in ink and the rest in muted ink.

Each role exposes `--text-<role>-size`, `-line`, `-weight` and `-tracking`, and Tailwind gets a `text-<role>` utility that sets all four. Sizes are rem, line heights unitless (D-051). Nothing renders under `--text-min-size` (12px) (D-052). Fields use `--text-field-coarse-size` (16px) under a coarse pointer (D-055). Every figure, time and count gets `font-variant-numeric: tabular-nums` (D-054).

## 9. Space, radius, density and sizes

| Group | Tokens | Rule |
|---|---|---|
| Space | `--space-1` to `--space-16` (4 to 64 on a 4px grid); Tailwind `--spacing: 4px` | Off-grid values are mistakes (D-060) |
| Gaps | `--gap-tight` 4, `--gap-control` 8, `--gap-row` 12, `--gap-panel` 16, `--gap-section` 24, `--gap-region` 32, `--gap-canvas` 48 (32 in compact) | Name the gap by its job. On the canvas: sections `--gap-canvas` apart, blocks inside a section `--gap-section` (D-230). `--gap-canvas` follows the density: 48 comfortable and touch, 32 compact (D-253) |
| Radius | `--radius-xs` 4 (badge, kbd, count), `-sm` 8 (control, row, chip), `-md` 12 (card, panel), `-lg` 16 (dialog, sheet, popover), `-pill` (round by nature only) | Nested radius = outer minus padding (D-061) |
| Lines | `--hairline` 1px, `--focus-width` 2px | |
| Density | `--control-h`, `--control-h-sm`, `--row-h`, `--row-2line-h`, `--inset` | Switched by `data-density`, app-wide (D-224); rows use `min-height` (D-062) |
| Canvas inset | `--inset-canvas` = `clamp(var(--inset), 5cqi, 64px)`; in compact `clamp(24px, 2.5cqi, 32px)` (the `canvas-compact` block of `tokens.json`: `gap` 32 and `inset` min 24, cqi 2.5, max 32) | Fluid: wide windows breathe, narrow ones keep the density inset (D-230). Compact keeps the side margins between 24 and 32 (D-253). A container query unit, so it needs a container ancestor |
| Icons | `--icon-xs` 12 to `--icon-2xl` 24 | (D-064) |
| Small parts | `--size-tag-h`, `--size-count-h`, `--size-kbd-h` (20), `--size-chip-h` (24), `--size-avatar-xs` to `-lg` (20 to 40) | (D-064) |
| Canvas parts | `--size-fade-edge` 32 (the scroll edge fade, `layout-stability.md` 2.1), `--size-capacity-bar` 40 (the `CapacityBar` height, `data-display.md` 5.3) | (D-236, D-232) |
| Overlays | `--size-tooltip-max`, `--size-menu-min`, `--size-menu-max`, `--shell-popover-max`, `--shell-dialog-width-sm/md/lg`, `--shell-sheet-max-width`, `--shell-palette-width`, `--toast-width` | Emitted as `min(value, 100vw - 32px)` (D-067) |
| Scrollbar | `--size-scrollbar-track`, `-thumb`, `-thumb-hover`, `--scrollbar-thumb`, `--scrollbar-thumb-hover` | |
| Targets | `--target-coarse-min` (44) | Web fine pointer at least 24 (D-063) |

Density values (D-062; this is the one table, other files point here):

| Density | Control | Small control | Row | Two-line row | Inset | Sections apart | Canvas side margin | Default for |
|---|---|---|---|---|---|---|---|---|
| compact | 32 | 28 | 36 | 52 | 16 | 32 | 24 to 32 | A fine pointer (D-253) |
| comfortable | 40 | 32 | 44 | 60 | 24 | 48 | `clamp(24, 5cqi, 64)` | A choice in settings |
| touch | 44 | 36 | 48 | 64 | 16 | 48 | `clamp(16, 5cqi, 64)` | Phones and every coarse pointer (forced) |

Body and strong text drop to 14/20 in compact (`--text-body-size`). Airy stays the feel in compact: the fullness comes from the working surface (a list with an inspector, `shell-and-layout.md` section 12), not from padding (D-253, D-254).

Compact canvas rhythm (D-253): sections 32 apart (`--gap-canvas`), blocks inside a section 24 (`--gap-section`), canvas side margins 24 to 32, section heading 8 above its content; a working surface fills the canvas with no padding of its own. Touch ignores the `canvas-compact` block. `kit/components/appearance.ts` (`useAppearance`, `setTheme`, `setDensity`, `setReducedMotion`, `defaultDensity`) is the one place an app writes theme, density and motion: it sets the same `data-*` attributes and storage keys as `theme-boot.js`, so a settings screen needs no storage code, and `setDensity` does nothing on a coarse pointer (D-214).

## 10. Shell, breakpoints and layers

- Shell: `--shell-sidebar` 240, `--shell-rail` 56, `--shell-pane` 22rem (the split view side pane, D-233) with `--shell-pane-min` 18rem and `--shell-pane-max` 40rem (the least and greatest width of a resizable inspector, D-254), `--shell-header` 56, `--shell-titlebar` 44, `--shell-tabbar` 56, `--shell-column` 44rem, `--shell-measure-prose` 68ch, gutters 16 or 24, panel limits as unitless counts (D-100 to D-104, D-011). Layout rules are in `shell-and-layout.md`. `--scroll-pad-bottom` (and `--scroll-pad-top`) are runtime variables the `Toaster` and sticky bars set, not tokens, and are absent from `tokens.css`.
- Breakpoints: `--bp-sm` 40rem, `--bp-md` 48rem, `--bp-lg` 64rem, `--bp-xl` 80rem; Tailwind receives them as `--breakpoint-*` (D-065). The rail shows below lg, the drawer below md (D-100).
- Layers (`--z-*`): base, raised, sticky, header, sidebar, then each scrim one below its panel (drawer, sheet, dialog, palette, the confirm takeover), toast, popover and menu (above dialogs), a sheet standing in for a menu at the popover layer, tooltip on top (D-066). Never a raw z-index.

## 11. Motion tokens

Curves (`--ease`, `--ease-heavy`, `--ease-icon`), durations (`--dur-*`), exits (`--exit-*`), distances (`--move-*`), scales (`--scale-*`), stagger, skeleton, tooltip, hold, keys-quiet, ask-twice and preview timings are all tokens. `--ask-twice-arm` (3000ms) is how long the first press of an `AskTwiceButton` stays armed (D-218); the button reads it through the generated tokens (`ARM_MS`), so the time is never typed in a component. Transitions touch transform and opacity only, with the two D-171 exceptions (ground, ink and line colour at hover duration, and the sidebar track grid column at travel on `--ease-heavy`). Springs, gesture thresholds, toast lifetimes and the haptics map live in `tokens.ts`, `StruqTokens.swift` and `StruqTokens.kt`. How to use them: `motion.md` and `interactions.md`.

## 12. Tailwind v4

```css
@import "tailwindcss";
@import "../kit/generated/tokens.css";
```

The `@theme inline` block maps colours (`bg-surface-1`, `text-ink-muted`, `border-line-control`, `bg-primary`, `text-ok`), radii (`rounded-md`), type roles (`text-body`, `text-figure`), fonts (`font-ui`, `font-mono`), easings (`ease-standard`, `ease-heavy`), breakpoints and the 4px spacing scale. Arbitrary values (`bg-[#...]`, `p-[13px]`, `duration-[250ms]`) fail `canon-check`. A project without Tailwind deletes the `@theme inline` block and uses the variables directly. The surface classes `.s-floor`, `.s-0` to `.s-3` and `.s-float` are plain CSS in `tokens.css`, not Tailwind utilities. A kit class never reuses a Tailwind utility name: Tailwind owns `.ring`, `.container`, `.shadow`, `.blur` and the like, so the ring chart's root class is `chart-ring` (D-250).

## 13. Changing a token

1. Record the change and its reason in `DECISIONS.md`.
2. Edit `tokens.json`; never a generated file.
3. Rebuild and read the gate output, including warnings. A failing check writes nothing: the build prints which pair failed and which way to move the accent, and `generated/` stays the last good build.
4. Update any reference that names the value, then run `canon-check` on `skill/` and `gallery/`.

## 14. Choosing an accent

The accent is the one per-app colour (`color.inputs.accent`, D-020). It is used as text and marks in the light theme (`accent` is the 600 step, `accent-strong` the 700 step) and in the dark theme (400 and 300 steps), and `accent-fill` takes whichever step first reaches 4.5:1 with a better on-colour. So what the build checks is a pair of contrasts, and the same accent has to pass both themes.

- Pick a colour of middle chroma and a lightness near 0.5 to 0.6 (OKLCH): deep enough that the 600 step reads on the cream surfaces (3:1 for marks, 4.5:1 for accent text), light enough that the 400 step reads on the dark ones. A very light or very saturated yellow fails the light theme at once; a near-black blue fails the dark theme.
- When the build fails on a light pair (accent or accent-strong on a surface), make the accent darker. When it fails on a dark pair, make it lighter. If it fails in both themes, the colour sits too close to mid lightness for its chroma: lower the chroma, or pick a deeper or a lighter hue. The failure output names the pair and the direction.
- `accent-distance` keeps the accent apart from the danger fill and the focus colour: a red-orange accent that nears the danger red fails there. Move the accent's hue away from the status colour; the status colours do not move.
- Run `node build-tokens.mjs --report` to see every check while you tune; set `--app-accent` at runtime only to preview, the contrast is verified for `tokens.json` alone.
