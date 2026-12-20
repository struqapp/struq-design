# States and components

Every control has six states (hover, press, focus, selected, disabled, pending) and every screen has seven (loaded, loading, empty, unreachable, unauthorised, rejected, unknown) plus stale. They are designed together, from the same tokens, so a new component inherits all of them. Tokens: `--ground-*` (opaque mixes of the host surface, set by `.s-floor`, `.s-0` to `.s-3` and `.s-float`), `--ink*`, `--line*`, `--focus`, `--primary*`, status triads, `--dur-*`, `--exit-*`, `--ease`. Never a raw colour, duration or curve. The shared CSS is `kit/components/kit.css`; each component in this file names its kit file and props, and the file is the source (D-208).

## 1. The state model (D-120 to D-124)

| State | Rule | Timing |
|---|---|---|
| Hover | One opaque ground, `--ground-hover`. Never a lift, shadow, scale or brightness filter (D-120). Fine pointer only | 80ms both ways (`--dur-hover`) |
| Press | `--ground-press` plus `scale(--scale-press)` 0.97, dense rows 0.985 (D-074) | Applies at 0ms on pointerdown; releases over `--dur-micro` (D-073) |
| Focus | Keyboard only (`:focus-visible`): the focus ground plus a 2px line in `--focus`, per the table below (D-121). A text field is quieter: its edge turns `--focus` with a 3px halo and its ground stays (D-241) | 0ms, never animates (D-073) |
| Selected | `--ground-selected` plus a cue of 3:1: label to `--ink` at weight 500 (width reserved) plus the live icon accent, or a check glyph where there is no icon. Never a side stripe (D-122, D-034). A filled control means primary only | Same as hover |
| Disabled | `--ink-disabled` text, a `--line` hairline, no ground change, never opacity; `aria-disabled` so the tooltip can say why (D-124); on touch the reason shows in the reserved message line (D-216) | None |
| Pending | The icon slot holds a loader; label and width hold; the control ignores input and keeps `aria-busy` (D-092) | Loader loops on `--dur-loop` |

- **Do** read grounds from the host: inside any `.s-*` surface the five grounds are already computed against it (D-023), so a component never mixes its own. A control on `.s-3` and the same control on `.s-0` both show their hover.
- **Order when states overlap:** press over focus over selected over hover. A selected row that is hovered shows nothing extra.
- **Never** `transition: all`. Name the properties: `background-color`, `color`, `transform`, `opacity`. The colour properties are the sanctioned paint-only exception at hover duration (D-077, D-171).
- **Never** two coloured states at once on the same element, and never a coloured outline for state: state is ground, ink weight, glyph, plus the focus line (a field's focus edge, section 1.1, is the focus and not a state colour).
- **Changed.** A row or value that changed on screen is marked once: the selected ground fades in at `--dur-micro`, holds 1000ms, fades out at `--dur-travel`. A refresh with no change marks nothing. Under reduced motion it holds and cuts (D-180, D-081).

```css
.ctl { position: relative; border-radius: var(--radius-sm); color: var(--ink-muted);
  transition: background-color var(--dur-hover) var(--ease), color var(--dur-hover) var(--ease), transform var(--dur-micro) var(--ease); }
@media (hover: hover) {
  .ctl:hover:not(:is([aria-disabled="true"], [aria-selected="true"], [aria-current], [aria-pressed="true"], [data-active], [data-fill])) { background-color: var(--ground-hover); color: var(--ink); }
}
.ctl:is([aria-selected="true"], [aria-current], [aria-pressed="true"], [data-state="on"], [data-active]) { background-color: var(--ground-selected); color: var(--ink); font-weight: 500; }
.ctl:focus-visible:not([data-fill]) { background-color: var(--ground-focus); transition: none; }
.ctl:active:not([aria-disabled="true"]) { background-color: var(--ground-press); transform: scale(var(--scale-press)); transition-duration: 0ms; }
.ctl[aria-disabled="true"] { color: var(--ink-disabled); box-shadow: none; cursor: not-allowed; }
.ctl[data-dense]:active { transform: scale(var(--scale-press-dense)); }
```

### 1.1 Focus, per control type (D-121)

Focus is keyboard only, except on a text field. Every focusable control gets the focus line drawn with `outline`, so it survives forced colours, appearing at 0ms. Line contrast is at least 3:1 against the ground and the surface (WCAG 1.4.11, 2.4.7). A text field is quiet (D-241): it keeps its ground, its own edge turns the focus colour and a soft halo sits just outside. Only a control without an edge of its own gets the focus ground plus the inset line.

| Control | Ground | 2px line | Placement |
|---|---|---|---|
| Ghost or icon button, nav item, tab, row, card link | `--ground-focus` | `--focus` | inset, flush with the edge |
| Secondary or outlined button | `--ground-focus` | `--focus`, replaces the border | inset, flush |
| Filled button (primary, accent, danger, ok) | none; the fill stays | the on-fill colour (`--primary-on`, `--accent-on`, `--danger-on`, `--ok-on`) | inset 3px from the edge |
| Text field, textarea | unchanged: the field keeps its ground | the 1px edge turns `--focus` (same width), plus a 3px halo of `--focus` mixed 24% into the host, also on mouse focus | halo outside, offset 0; no inset line, no ground change (D-241) |
| Composite field (the composer) | unchanged | the whole card's edge turns `--focus` with the same 3px halo; the inner input shows nothing | on the card, never a box inside it (D-241) |
| Select trigger (`FilterSelect`) | `--ground-focus` | `--focus` | inset, flush: it is a bordered button and follows the secondary button row |
| Checkbox, radio, switch (in a row) | `--ground-focus` on the whole row | `--focus` | row, inset, flush |
| Checkbox, radio, switch (standalone) | none | `--focus` | outside, 2px offset |
| Menu item, option, palette result | `--ground-menu` (the one highlight) | `--focus`, only when keyboard-driven | inset, flush |
| Grid cell, roving item | `--ground-focus` | `--focus` | inset, flush |

```css
:root { --fw: var(--focus-width); }
:focus-visible { outline: var(--fw) solid var(--focus); outline-offset: calc(-1 * var(--fw)); }         /* inset, flush */
[data-fill]:focus-visible { outline-color: var(--focus-on); outline-offset: calc(-1 * (var(--fw) + 3px)); }  /* on-fill, inset 3px */
[data-fill="primary"] { --focus-on: var(--primary-on); }   [data-fill="danger"] { --focus-on: var(--danger-on); }
[data-fill="accent"] { --focus-on: var(--accent-on); }     [data-fill="ok"] { --focus-on: var(--ok-on); }
.field:focus { background: transparent; border-color: var(--focus);                                       /* mouse focus too (D-241) */
  outline: calc(var(--fw) * 1.5) solid color-mix(in oklab, var(--focus) 24%, var(--host)); outline-offset: 0; }   /* 3px halo, outside */
.composer:has(.composer-input:focus-visible) { border-color: var(--focus); outline: calc(var(--fw) * 1.5) solid color-mix(in oklab, var(--focus) 24%, var(--host)); }
.choice:has(:focus-visible) { background-color: var(--ground-focus); }                                   /* whole row */
.check-standalone:focus-visible { outline-offset: 2px; }
[data-highlighted] { background-color: var(--ground-menu); }
[data-highlighted]:not(:focus-visible) { outline: none; }                                               /* pointer-driven: ground only */
@media (forced-colors: active) { :focus-visible { outline: 2px solid Highlight; } }
```

- **Never** the accent, red or info for focus; it is the cool focus colour (D-028). **Never** `outline: none` without a replacement (the composer's inner input drops its outline because the card carries the focus).
- **Do** keep a sticky bar, tab bar or toast from covering the focused control: scroll regions set `scroll-padding` (`layout-stability.md` 2; WCAG 2.4.11).
- **Do** let a click leave no mark on buttons and rows; only text fields show their focus on mouse focus (the edge and halo of D-241).
- Native: iOS and iPadOS keep the system focus effect (`.focusable()` for custom controls); Android custom components draw the canon focus (ground plus a 2dp line) through focus state, and system components keep their own (D-188); React Native `focusable` plus a visible `onFocus` style. The canon ground-plus-line applies on web and desktop.

## 2. One highlight in lists (D-123)

A menu, palette or listbox shows exactly one highlighted row. Pointer and keyboard share it: moving the mouse moves the highlight, arrows move it, and rows have no `:hover` background of their own.

- **Do** build on Radix menus and listboxes or `cmdk`; they already keep one `data-highlighted` or `data-selected`. Style only that attribute with `--ground-menu`.
- **Never** add `:hover` backgrounds to their items, and never show a hovered row and a selected row at once in a menu.
- **Do** keep the highlight idle (none) until the pointer moves or a key is pressed; do not jump to row 0 on open (as in a desktop utility: `idle: "none"`).
- **Do** run the keyboard path: Arrow keys move, Home and End jump, Enter activates, typeahead matches, Esc closes one layer and returns focus to the trigger.
- A plain list or table (not a menu) may show hover and selected at once; they are different grounds.

## 3. Screen states (D-015, D-125, D-153, D-223)

Build all of them in the first pass. The seven screen states are loaded, loading, empty, unreachable, unauthorised, rejected and unknown; stale modifies loaded (D-223). Render each screen from the nine named fixtures (`culture.md` section 6 owns the ids, the `?state=` parameter and the not-applicable rule); the proof spec runs on them.

| State | Face | Rule |
|---|---|---|
| Loaded | the content | Healthy rows show no mark and carry an `sr-only` word (D-014) |
| Loading | skeleton twin | Hidden 200ms, shown at least 300ms, crossfaded in place at control duration (`layout-stability.md` 3, D-226) |
| Empty | icon, one line, at most one action | Never looks like a failure (D-125) |
| Unreachable | `offline` glyph, titled "Geen verbinding", cause and fix, a Retry action | `role="alert"`; keeps the last data if any (D-153, D-219). When the whole screen is unreachable this is one `Banner` over the canvas top margin and the panels keep their last data; the face is for a panel with nothing to show (D-251) |
| Unauthorised | `lock` glyph, "Geen toegang", one line, a request-access action | `role="alert"` |
| Rejected | `blocked` glyph, "Geweigerd", cause and fix in one visible sentence | `role="alert"`; names what to change (D-141) |
| Unknown | broken-ring glyph or hatching plus "Geen meting" for a metric, "Onbekend" for an attribute or a time | Never zero, never tweened (D-015, D-219) |
| Stale | last-known-good data, the `history` glyph in muted ink and "Verouderd" in the freshness control (the clock is for fresh polled data, D-250) | Stale when the age passes twice the refresh interval (`staleAfter`, D-196, D-213); the 24h and 72h age tones apply to items waiting on the user, not to freshness (D-154, D-220) |

Kit: `Banner` (`kit/components/Banner.tsx`; props in section 13) says it once for the whole screen. Mount it on every screen that can be unreachable or stale; the slot is always there and sits in the canvas top margin, so a banner that appears moves nothing (D-092, D-248). One line, leading with what matters ("Gegevens van 14:05, geen verbinding"), the meaning's glyph before it, the full text in its tooltip. A failure that affects the whole screen uses one `Banner` and the panels keep their last data; a `ResultFace` per panel repeats the same news in every section (D-251).

Loading and threshold pieces the kit ships, so no screen hand-rolls them:

| Piece | Rule |
|---|---|
| `KpiBand` `pending`, `KpiTwin` | While the first load runs every cell shows its twin (label bar, figure bar, delta bar) in its own box, hidden 200 ms and shown at least 300 ms, crossfaded in place; the cells stay mounted underneath with `value: null`, and a doorway cell does not open while pending (D-091). `KpiTwin` is the same twin for a place where the band is not mounted yet |
| `Line` `pending`, `ChartTwin` | The plot as one bar and two end labels as two short ones, at the chart's own height (D-091, D-099) |
| `lineOf(role)` | The height of one text line from the tokens, for the `block` of a twin bar (`layout-stability.md` section 3) |
| `FreshnessControl` `pending` | While the first load runs it shows the loader and "Laden" (the `loading` meaning), never "Geen meting"; a failed first load is `at: null` without `pending` (D-213) |
| `KpiBand` cell `status` | `warn` shows the `over-warn` meaning ("Boven grens") and `danger` the `over-limit` meaning ("Boven limiet"): words about a number, never the timing words "Te laat" and "Mislukt". They need an app registry built from `kitMeanings` (D-178) |

`data-display.md` sections 4, 5 and 7 own the metric rules; `layout-stability.md` section 3 owns the twins.

Kit: `ResultFace` (`kit/components/ResultFace.tsx`) and `EmptyState`. `ResultFace` props: `kind` (`empty`, `unreachable`, `unauthorised`, `rejected`), `title` (default: the registry word, one or two words), `detail` (visible only for `rejected`, sr-only elsewhere), `action` (`{ label, glyph, run }`, at most one). `EmptyState` props: `title`, `action`. The face reads its glyph, tone and word from the registry (`useMeaning(kind)`; unreachable and unauthorised are `warn`, rejected is `danger`, empty is `muted`), is `role="alert"` for the three failures and `role="status"` for empty, and keeps the panel's own box. `Panel` takes the same faces through `state` and `result`.

- Keep the face inside the panel's box (`layout-stability.md` 8); a failing panel never collapses.
- A screen that is empty for one reason shows one screen-level `EmptyState` (icon, one line, one action), not a copy in every section, and no tabs, exports or freshness lines around nothing (D-251).
- The three failures have distinct glyphs so a user tells "no connection" from "not allowed" from "refused" without reading (D-197; `icons.md` section 9).
- Never show empty copy for a failure, or a failure for an empty result: in the first case the user hunts for data that exists, in the second they trust an empty answer that is wrong.
- **Unknown is never zero.** A figure with no reading shows the broken ring plus "Geen meting" in `--ink-muted`, in the figure's reserved width (`Figure value={null}` does this). A bar with no reading draws the hatch (`--hatch-*` tokens, the `Meter` and `Bars` marks), never an empty track.
- Announce a state change through the existing live region (section 14), never by moving focus.
- Freshness and pause are one control in the header's status slot on every auto-refreshing view (WCAG 2.2.2, D-153, D-179): `FreshnessControl` from `kit/components`, owned by `data-display.md` section 7. It does not count as a header action.

## 4. Buttons (D-012, D-027)

| Variant | Fill | Use |
|---|---|---|
| Primary | `--primary` (ink), hover `--primary-hover`, press `--primary-press`, text `--primary-on` | The one action of the view or surface. One per view, at the far right of its header or action bar (D-012) |
| Secondary | host surface, 1px `--line-control` border, `--ink` text | Every other action |
| Quiet | no border, hover ground only | Tertiary, toolbars, "Annuleren" |
| Danger | `--danger-fill`, hover `--danger-fill-hover`, text `--danger-on` | An irreversible action, inside a confirm. Never the first thing a user sees. A destructive control that starts a hold rests as a secondary with danger ink (`HoldButton`, D-217) |

Kit: `Button` (`kit/components/Button.tsx`), `IconButton` (`IconButton.tsx`). `Button` props: `variant` (`primary`, `secondary`, `quiet`, `danger`), `glyph` (optional: the icon slot always exists, empty without a glyph, so pending never shifts and labels align; D-250), `pending`, `disabledReason`, `keys`, plus the button attributes except `disabled`. `IconButton` props: `glyph`, `label` (required, the accessible name and tooltip), `keys`, `size`, `motion`, `pressed`, `fill` (`primary` or `danger`), `disabledReason`.

- A glyph is for meaning the label lacks. Where it adds nothing, leave it out and keep the empty slot (D-114, D-250).
- Label: 1 to 3 words, object plus infinitive in Dutch ("Antwoord versturen"), verb first in English ("Send reply") (D-174, D-219; `copy.md` section 3).
- Size `--control-h` (`--control-h-sm` in dense toolbars), `--radius-sm`, `white-space: nowrap`, padding `--space-4`, gap to the icon `--gap-control`.
- A `Kbd` chip appears on hover or focus where a shortcut exists (`keys`, D-128).
- One ink primary per surface: a dialog gets its own primary and the view behind it is inert. A screen with two ink primaries is a defect (D-012; the proof spec counts them `[proof]`).
- Never "Submit", "OK", "Learn more" (D-141). Never the accent as a fill: the accent means "needs you" (D-025).
- A button that needs a reason uses `disabledReason`, which sets `aria-disabled` (never the native `disabled`, D-124) and shows the reason in a tooltip. On touch there is no tooltip: the reason shows in the reserved message line of the surface it sits in (a `Field` has one; a form footer reserves one), and a control the user can never use is removed, not disabled (D-216).

## 5. Fields (D-033, D-055, D-168)

Kit: `Field` (section 15 has its props).

- The boundary is `--line-control` (3:1 on every surface), 1px, `--radius-sm`, height `--control-h`. `--line` and `--line-strong` are decorative and never draw a control (D-033). On focus the edge turns `--focus` at the same width and a 3px halo sits outside; the ground never changes (D-241, section 1.1).
- A visible label above the field, always. A placeholder describes the format, is `--ink-muted`, and never repeats the label (D-024, D-141).
- 16px text under a coarse pointer so iOS never zooms on focus (D-055).
- Validate on blur, and on Next in a wizard; never on every keystroke, and never before the user has left the field (D-168). Reward early, punish late (D-250): leaving a filled field validates it and shows its error; leaving an empty one shows nothing, and Next flags every empty required field. Re-validate live once a field has shown an error, so it clears the moment it is fixed.
- An error is a glyph plus a short cause-and-fix line in `--danger` in the field's reserved message line (`role="alert"`), `aria-invalid="true"` and `aria-describedby`. The border keeps its colour and width (D-029, D-141).
- A field that is off with a reason is `readOnly` plus `aria-disabled`; a native `disabled` input cannot take a tooltip. On touch the reason fills the message line (D-216).
- Autosave silently: saving shows nothing unless it fails (D-144; `interactions.md` section 12).
- **More than a line of text is `TextArea`** (section 15): it takes the label, hint, error line and states of `Field`, so a compose box is built from the kit like every other input.
- Selects: Radix Select on a fine pointer; on a coarse pointer below md the same options open in a sheet, never both mounted (D-104, D-225). Selects and filters get a search field from 12 options (D-201).
- Native: the platform text field with the canon colours; iOS and Android never zoom, so 16px applies to web only.

## 6. Tags and counts (D-029, D-064)

- A tag is a solid fill backing its on-text: `--ok-fill` with `--ok-on` (and warn, danger, info), height `--size-tag-h` 20, `--radius-xs`, label role 12/16 at weight 500, padding `--space-2`. A fill only backs its on-text; meters, bars and glyphs use the text tone (D-029).
- The muted tag is `--muted-fill` with `--muted-on` and a 1px `--line-strong` edge, so it never vanishes on a `.s-3` band.
- The accent fill (`--accent-fill`, `--accent-on`) is reserved for the needs-you count (D-025).
- A count is a tag of the same height with a tabular figure in a `Figure` box.
- Never a pill (except where round by nature, D-061), a tint or wash, a dot, or colour alone. A status tag carries its glyph in the on-colour and its word, from the registry (`Mark`, D-013).
- Never a tag for healthy: a healthy row shows no mark, only `sr-only` text (D-014).
- `Kbd` (`kit/components/Kbd.tsx`) is height 20, `--radius-xs`, the mono face (the only mono in the UI besides code and ids, D-050).

## 7. Menus, popovers and selects (D-041, D-104, D-123)

Kit: `Menu` (`kit/components/Menu.tsx`), `Popup` (`Popup.tsx`), `FilterSelect` (`FilterSelect.tsx`). `Menu` props: `trigger`, `items` (a list, or a function built when the menu opens; each `{ id, label, glyph?, run, danger, disabledReason, keys, group }`, where `keys` is a combo from the key table drawn as keycaps and a hairline sits where `group` changes), `title` (the sheet title on touch and the menu's accessible name). The items are plain data, so the same list feeds a `SwipeRow`'s overflow and the right-click `ContextMenu` (section 13). `Popup` props: `open`, `onOpenChange`, `trigger`, `title`, `children`, `footer`, `tooltip`, `align`, `className`.

- Surface `.s-float` with `--shadow-float` and a 1px `--line-strong` edge. This is the only shadow in the system, for menu, popover, select, combobox and toast (D-041, D-210).
- `--radius-lg` (16) for the container and `--radius-sm` (8) for items, with `--space-2` padding, so the nested radius is outer minus padding (D-061). Width `--size-menu-min` 12rem to `--size-menu-max` 20rem, capped by `100vw - 32px`. Item height `--control-h-sm`, `--row-h` on a coarse pointer.
- One highlight (section 2). Item hints (keys) in `--ink-muted` (D-024).
- `glyph` is optional on a row: give one only where it carries what the label lacks (a check on the current choice, a trash can on delete). A row without one keeps an empty `.glyph-slot`, so every label starts on the same line (D-114, D-250).
- Opens with opacity, a 4px rise and `scale(--scale-menu)` over `--dur-micro`; closes at `--exit-micro`; a chosen item closes the menu at 0ms (D-071, D-072, D-074).
- Sheets replace menus and popovers on a coarse pointer below md (`useSheetMode`), on the popover layer (`--z-sheet-menu`) so a sheet stays above a dialog; a narrow desktop window keeps its popover (D-104, D-066, D-225).
- Every subject (person, item, record) has the same context menu (D-013): right-click, the menu key or Shift+F10, long press on touch (D-164), and a visible "more" button, all from one action list (`interactions.md` section 18). Every action in a hover or swipe affordance lives here too. A disabled item says why (`disabledReason`, D-216). A destructive item sits last in danger ink and applies the ladder (`interactions.md` section 9).
- Native: SwiftUI `.contextMenu` and `Menu`, Compose `DropdownMenu`, React Native a native menu (zeego). The platform animates them.

## 8. Dialogs (D-041, D-098)

Kit: `Dialog` (`kit/components/Dialog.tsx`). Props: `open`, `onOpenChange`, `title`, `description`, `size` (`sm`, `md`, `lg`: 28, 34, 48rem), `fixedHeight`, `footer`, `children`. A dialog is for a decision the user must make; a sheet is for a task.

- Built on Radix Dialog: focus trap, inert background, Esc closes one layer, focus returns to the trigger. Surface `.s-float`, 1px `--line-strong` edge over the scrim, `--radius-lg`, **no shadow** (D-041, D-202, D-210).
- The size class is fixed at open (`layout-stability.md` 10). Header: title (max 8 words) and a close icon button. Body: a named scroll region. Footer: at most 2 actions, the ink primary rightmost, Cancel to its left as a quiet button (D-011). A tabbed or stepped dialog sets `fixedHeight` (D-192).
- Enters over `--dur-surface` with opacity, an 8px rise and `scale(--scale-surface)`; leaves at `--exit-surface`; the scrim fades on the same timing (D-071, D-072).
- **First focus** is the first field of the body, or the primary action in the footer when there is no field, never the close button (which would also pop its tooltip on open). `Dialog` and `Sheet` do this themselves through `focusFirstIn`; the command palette focuses its input. A confirmation focuses its least destructive control (below).
- Ask before discarding input: Esc, scrim tap and the close button share one close path that checks dirty state (D-162).
- A confirmation is `role="alertdialog"` with the least destructive control focused first and a verb button naming the action ("3 bestanden verwijderen" / "Delete 3 files"), never "OK" (D-174). Which actions get a dialog, a hold or an undo is the ladder in `interactions.md` section 9.
- Never nest a dialog in a dialog; one layer at a time (HIG). A select or menu opened inside is fine (it sits above, D-066).
- Native: iOS `.sheet`, `.alert`, `.confirmationDialog`; Android M3 `AlertDialog`; React Native `Modal`. Sheet gestures are in `interactions.md` section 3.

## 9. Tooltips (D-127)

Kit: `Tooltip` and `TooltipProvider` (`kit/components/Tooltip.tsx`). `Tooltip` props: `content`, `keys`, `forceOpen`, `side`, `children`. Mount `TooltipProvider` once at the app root; it carries the 400ms delay and the 300ms skip window.

- Radix Tooltip on web only: `--tooltip-delay` 400, `--tooltip-skip` 300, max width `--size-tooltip-max` (18rem). Content is the name plus the shortcut as a `Kbd`; a disabled control's tooltip says why.
- Opens inside the skip window at 0ms and otherwise animates opacity over `--dur-micro` (D-073). Hoverable, dismissible with Esc, persistent while hovered or focused (WCAG 1.4.13).
- Never `title=` (D-127; `canon-check` `title-attr`). Never a tooltip as the only home of essential meaning: it repeats what the label or `aria-label` says, plus the key.
- Touch has no tooltips: the long press shows the label, and a disabled reason shows in the message line (D-127, D-216).
- Surface: an inverted ink fill (`--ink` background, `--ink-inverse` text), no shadow, `--radius-sm` (D-198). D-041 gives the shadow only to menus, popovers, selects, comboboxes and toasts.

## 10. Toasts (D-144, D-161)

Owned by `interactions.md` section 2: the three reasons, the values, `Toaster` and the three `notify` doors. This file adds only the surface: `.s-float` with `--shadow-float` (D-041, D-210), `--z-toast`, and error toasts that block the user belong inline instead (`ResultFace`, the field message). Success the user watched, saving and navigation never toast. The words are in `copy.md` section 6.

## 11. The confirm ladder and hold to confirm (D-126, D-217)

Owned by `interactions.md` section 9: the one ladder table, `HoldButton` and its values, and the verb confirm. `HoldButton` props: `children` (verb plus object), `onConfirm`, `level` (`medium` 600ms or `heavy` 1000ms), `variant`, and `onFallback` (optional). `onFallback` is for assistive tech, which clicks without holding (WCAG 2.5.1). Leave it out and the button asks twice by itself, like an `AskTwiceButton` (D-218): the first such click arms it for 3 seconds with the label "Bevestigen" and the danger ink, the second runs `onConfirm`, a blur disarms it. Pass `onFallback` only to open your own verb confirm dialog instead. The dialog that confirms an outward or fallback action is the section 8 alertdialog. Hold lives only on a labelled hold button; a long press on a row opens the context menu (D-164). `size` is `md` or `lg` (the takeover's, taller and wider).

**Heavy decisions: `ConfirmTakeover` and `confirmHeavy` (D-267, D-275).** A heavy action (irreversible, outward or many items) opens a full screen instead of an inline hold. Ask with `await confirmHeavy({ title, consequence, items?, total?, confirmLabel, glyph? })`, which resolves `true` only when the 1000 ms hold completed; mount one `ConfirmHeavyHost` beside the `Toaster`. `ConfirmTakeover` itself takes the same options plus `open`, `onOpenChange` and `onConfirm`, for a screen that renders it declaratively. An `Action` marks itself heavy with `heavy(targets)`, which returns those options or `null`; `runAction` then asks before `run` and every surface (key, menus, bulk bar, palette) follows. A danger action is safe by default: it declares `heavy`, `safe: "undo"` (`run` returns an undo) or `safe: "hold"` (a medium `HoldButton` guards it); with none of them `runAction` opens the takeover with `defaultHeavy` (label as title, the count as the line) and warns once in development. The one routing rule (D-275): a danger action on more than one target opens the takeover whatever `safe` says; on one target `safe: "undo"` runs at once, and `safe: "hold"` opens the takeover with the medium 600 ms hold (`hold: "medium"`), because keys, menus, the palette and the bulk bar have no hold. Only a `HoldButton`'s own `onConfirm` runs a `safe: "hold"` action (`runHeld`). See `interactions.md` section 9.1. The anatomy, keyboard, touch and haptic behaviour are in `interactions.md` section 9.1. Never use it for a reversible action, never stack an undo toast on it, and never nest it in a dialog.

## 12. Command palette and the key table (D-128)

Kit: `CommandPalette` (`kit/components/CommandPalette.tsx`) with `PaletteItem` and `placeItem`, and the key table in `keys.tsx` (`canonKeys`, `keyOf`, `useKeys`, `HelpSheet`, `KeyCaps`) with the screen action registry beside it (`Action`, `useActions`, `useActiveActions`, `runAction`, `reportAction`, `appliesTo`, `actionReason`; `interactions.md` section 18.1). `CommandPalette` props: `open`, `onOpenChange`, `items` (each `{ id, label, icon, group, keywords, hint, keys, run }`); `placeItem(place, group, go)` turns a nav place into a palette item, so the palette is fed by the nav registry (D-103) plus the actions and subjects of the current screen.

- Opens on Cmd/Ctrl+K; width `--shell-palette-width` (40rem capped), the scrim, `.s-float` with a `--line-strong` edge, no shadow, `--z-palette` (D-202).
- One highlight (section 2). Each result is an icon plus a name, the key as a `Kbd` on the right, and nothing else. The palette searches intent as well as labels (`keywords`, `hint`), but `hint` is searchable only and never shown (D-250).
- Esc peels one layer: the palette closes first, then whatever is under it.
- One table drives the key listener, the help sheet and the hints; a key bound twice is a defect. The canon keys in `canonKeys`:

| id | combo | label (nl) | works in a field |
|---|---|---|---|
| `palette` | Mod+K | Opdrachten openen | yes |
| `help` | ? | Sneltoetsen tonen | no |
| `search` | / | Zoeken | no |
| `undo` | Mod+Z | Ongedaan maken | no |
| `toasts` | Alt+T | Meldingen openen | yes (display only: Sonner owns it) |
| `escape` | Escape | Een laag terug | yes (display only: each layer handles its own) |
| `arrows` | Arrow Up, Arrow Down, Enter | Door lijsten bladeren | yes (display only) |
| `listMove` | J, K (also Home, End, Page Up, Page Down) | Volgende of vorige rij | no (display only: `ListView` handles it) |
| `listOpen` | Enter | Rij openen | no (display only) |
| `listSelect` | Space | Rij selecteren | no (display only) |
| `listExtend` | Shift+Arrow Up, Shift+Arrow Down | Selectie uitbreiden | no (display only) |
| `listAll` | Mod+A | Alles selecteren | no (display only) |
| `listSort` | Mod+Shift+S | Sortering wisselen | no (display only) |
| `listClear` | Escape | Selectie wissen | no (display only) |

The `arrows` row and the `list*` rows form the "Lijsten" group of the "?" sheet; the canon keys above them are "Algemeen". A screen's own actions follow under their `group` (default "Dit scherm"), generated from the registry, so the sheet lists a key only while the screen that owns it is present.

**Screen action keys.** An `Action` with `keys` joins the table for as long as its screen is present: Mod and Alt chords work everywhere, a bare key ("e", "delete") works only when no text field has focus and no dialog, sheet or menu is on top (D-200). A key the canon or the list already owns, or one bound twice, throws in development; the list keys above are reserved (`j`, `k`, Home, End, Page Up, Page Down, Enter, Space, Shift with the arrows, Mod+A, Mod+Shift+S). The palette lists the actions that apply to the current selection, with their keys; an action that needs a selection and has none is left out, and the menus and the bulk bar show it disabled with the reason (D-216).

- A list moves with the arrows and J and K, Enter opens and Space selects (D-255); no bare-letter shortcut fires while a text field has focus, so typing never triggers an action (the reference CRM, D-200). A read-only list with no inspector may preview a row with Space (D-258, `ListView space="preview"`), also after a 600ms rest (`--preview-rest`, D-018; `interactions.md` section 10). App-specific keys (Mod+Enter sends in a dialog) are added through `useActions` with the same shape, never to a second table.
- Native: iPad and desktop apps register the same table as menu commands and `keyboardShortcut`; phones have no key table.

## 13. Filters and tables (D-129, D-097)

### Filters

Kit: `FilterSelect` (`kit/components/FilterSelect.tsx`). Props: `axis` (one or two words: "Periode"), `options` (`{ id, label, count? }`), `value`, `onChange`, `multiple`, `defaultValue` (what "not filtered" means), `resultCount` (announced through a polite status region), `icon`, `id`. Search appears from 12 options (D-201).

- One collapsed control per axis: the trigger names the axis, the choice and the count in one line (`Periode: Vandaag +1`), at `--control-h`, 44 on a coarse pointer. Never a row of chips, never two shapes for one decision (D-129). Folded into the header it shows its choice ("24 uur"), never its axis or a filter glyph that every filter shares, so two folded filters never look alike (D-101, D-250).
- An active choice shows the selected ground and weight 500, not a coloured edge or a fill: filled means primary (D-122).
- The reset shows only when `value` differs from `defaultValue`, and the footer exists only when there is something to reset (D-244). With nothing to reset a popover has no footer at all.
- **"Alle" is a real row** in a multi-select, above the options and hidden while searching, so the unfiltered state shows its check like any other choice (D-244). Choosing it clears the selection.
- **No "Klaar" in a popover.** A popover closes on Esc or a click outside, so a done button adds nothing. A sheet keeps "Klaar" as a secondary button, because the one ink primary belongs to the screen (D-012, D-244).
- **Options use body weight**, never strong; the check and the selected ground say which is chosen (D-244, D-122).
- It opens as a popover on a fine pointer and a sheet on a coarse pointer below md, never both mounted (D-104, D-225).
- Never a strip that is silent about what falls outside it: a clipped set always shows its hidden count, "Nog {n} {meervoud}" (D-097, D-212).

### Lists with an inspector (D-254, D-255)

The working surface of an app (`shell-and-layout.md` section 12) is built from the pieces below, all in `kit/components/desktop/` and exported from `kit/components`. Importing any of them brings `desktop.css`. The words they print ("Acties", "Meer acties", "Selectie wissen", "Hier staat nog niets", "Kies een item om de details te zien", "3 geselecteerd") come from `desktopCopy` in `desktop/copy.ts`, nl and en, in the same shape as `copy.ts` (`copy.md` owns the rules).

#### ListView

Kit: `ListView` (`desktop/ListView.tsx`), a keyboard-first, multiselectable `role="grid"` with roving focus on the rows. The rows are one fixed `--row-h`; the check slot, the status slot and the row menu button slot are reserved, and the menu button shows by `visibility`, never `display` (D-092, `layout-stability.md` section 4.2). Selected is the selected ground, the primary cell at weight 500 with its width reserved and a check in accent, never a side stripe (D-122). Hover and selected may show together in a plain list (section 2). Focus is the focus ground and an inset 2px line (D-121). Above 200 rows only the visible ones render (`VIRTUALISE_ABOVE`, D-191). The list scrolls inside its box with the edge fade and no track (D-236); the header row sits above the scroller and never moves (D-090).

| Prop | Type | Meaning |
|---|---|---|
| `rows`, `getId` | `readonly T[]`, `(row) => string` | The rows and a stable id per row |
| `columns` | `ListColumn<T>[]` | See below |
| `status` | `ListStatusColumn<T>` | An optional leading status column: `header`, `meaning(row)` (a registry id, D-013), `showWord` (default true; without it the word moves to a tooltip), `meanings?` (the ids whose words size the column; default every status meaning of the registry), `width` (almost never needed), `sortValue` |
| `selection` | `ListSelection` | From `useListSelection(order)` (below) |
| `label` | `string` | The list's accessible name, "Bestellingen" |
| `menuItems` | `(targets) => MenuItems` | Actions for a set of rows, built when a menu opens. Without it the list has no row menu and no right-click menu |
| `onOpen`, `onPick`, `onUp` | callbacks | Enter or a double click; a plain click (a narrow screen opens its sheet here); Esc with nothing left to clear |
| `sort`, `onSort` | `ListSort`, `(next) => void` | The sort in force and what a header click or Mod+Shift+S asks for. The caller sorts the rows (`sortRows`) |
| `state` | `ready`, `loading`, `empty`, `unreachable`, `unauthorised`, `rejected` | Non-ready states render in the list's own box: the row twin when loading, `ResultFace` for a failure (D-091, D-125) |
| `empty`, `result` | `{ title, action? }`, `ResultFace` props | The empty face (one line, at most one action) and the failure face |
| `skeletonRows`, `reserveBulk` | number (14), boolean (true) | Twin row count; keep a strip under the last row so the bulk bar never covers a row |

`ListColumn<T>`: `id`, `header` (one or two words, D-140), `width` (a number is `fr` units, a string is any track), `numeric` (right-aligned tabular figures, its header aligned the same way, D-054), `primary` (the name cell), `priority` (1 always; 2 and 3 are dropped by the list's own measured width, 3 first; a column with no priority counts as 1), `cell(row)`, `sortValue(row)` (makes the column sortable), `text(row)` (the cell's plain text: it reserves the selected weight and names the row for assistive tech).

**Narrow lists** (D-254). The name never collapses: a column that takes free space (`fr`, or no width) keeps a minimum from tokens, `--lv-primary-min` (128px) for the primary column and `--lv-fr-min` (80px) for any other. Priority 1 columns are never dropped, so a list that must work at 360px keeps the name, the status and at most one figure at priority 1, and gives the rest 2 or 3 (a phone has no room for five).

**The width budget is measured, never a breakpoint (round 3).** `ListView` measures its own box, not the window, so the inspector narrowing the list at 1280 is handled the same as a phone. It tries four levels in order and keeps the first that fits: everything (priority 3, the status word, the quick slot); without priority 3; without priority 2; then the status glyph alone and no quick slot. The hover quick buttons and the row menu button are drawn inside the row's width at every level (the quick slot is dropped before the menu button, never allowed to push the row past its box). The primary column keeps `--lv-primary-min` (192px, a title you can read) before any other column is given room, and the others `--lv-fr-min` (80px). If even priority 1 cannot fit, the list shows what it can and a development build warns once on the console naming the need and the room: give such a column priority 2 or narrow its `width`.

**The status column sizes itself.** Its width is the widest registered word in the current locale ("Te verzenden", "Geannuleerd") plus the glyph slot, measured from the registry and the font, so no word is clipped and an app never sets `width` for it. Pass `meanings` only to shrink the set to the ids this list can show. Where the list is too narrow for the word, the glyph shows alone and the word moves to the tooltip and the accessible name, automatically (`showWord: false` is for a list that wants the glyph at every width), so an app needs no narrow variant of its status column.

**A title with a meta word beside it** (a project, a customer) uses the kit classes `.lv-title`, `.lv-title-text` and `.lv-title-meta`: the meta gives way before the title does and ends in an ellipsis at 7rem, the title keeps its room. Writing the same two spans with `flex: none` on the meta is the bug that squeezed a title to 80px: the app must not set a width on the meta. A right-aligned figure carries end padding, so "€ 58,00" and the text column after it never touch. At 360px the `ListInspector` toolbar is two short rows: the actions on the first, the filters on one second row that scrolls sideways (no track, the edge fades), never a tower of wrapped controls. While the first load runs the toolbar's tally ("73 bestellingen") is a bar of its own width, never a count.

#### useListSelection and sorting

`useListSelection(order)` returns `ListSelection`: `ids` (in list order), `count`, `has`, `focusId`, `anchorId`, `primaryId` (the one id when exactly one row is selected), and `select`, `toggle`, `range`, `move(delta, mode)`, `moveTo(index, mode)`, `selectAll`, `clear`, `setFocus`. `mode` is `follow` (select that row alone), `focus` (move only) or `extend` (grow the range). It keeps ids, so rows that leave the list leave the selection and nothing else. `clickSort`, `cycleSort` and `sortRows` implement the three header states (ascending, descending, source order) with the unknown values last (D-015) and a numeric, locale-aware compare ("Taak 2" before "Taak 10"). The keys are in `interactions.md` section 18.2.

#### ListInspector

Kit: `ListInspector` (`desktop/ListInspector.tsx`) is the whole working surface: toolbar, `ListView`, `BulkBar`, the inspector pane and the action registration, with sorting and selection state inside. It fills the canvas (`shell-and-layout.md` section 12).

| Prop | Type | Meaning |
|---|---|---|
| `rows`, `getId`, `columns`, `status`, `state`, `empty`, `result`, `skeletonRows` | as `ListView` | Passed through |
| `title` | `string` | The list's noun as a heading and its accessible name |
| `noun` | `string` | What a row is called in the plural, for the tally and the selection count ("39 taken", "4 taken geselecteerd"); default "items" |
| `count`, `heading` | number, boolean | The count beside the title (default the row count; pass the filtered total when rows are paged); `heading={false}` keeps the title for assistive tech when the header already says it |
| `filters` | `ReactNode` | `FilterSelect` and a search field, left of the actions. A `Segmented` in here folds by itself: it shows every segment while they fit and becomes one menu button naming the current choice only when they truly do not, decided from the measured toolbar width before paint (never by breakpoint). The search field gives way first, to its minimum width, before the segments fold. `fold={false}` keeps the bar whole (and scrolling) at any width; `FoldsInToolbar` wraps any other toolbar |
| `actions` | `Action<T>[]` | The screen's one action list (`interactions.md` section 18.1). `applies: "none"` ones are toolbar buttons (at most 3, the primary last, the rest in "Meer acties"); the others reach the menus, the bulk bar, the palette and the keys. An "Openen" action (Enter) is added for you |
| `actionGroup` | `string` | The palette and help heading, default "Dit scherm" |
| `inspector` | `(row) => ReactNode` | The detail of the one selected row. It owns no scroll: the pane scrolls it |
| `summary`, `inspectorTitle` | `(rows) => ReactNode`, `(row) => string` | The detail for several selected rows (default: the count and the names); the pane heading (default the primary column's text) |
| `defaultSort`, `onSortChange` | `ListSort`, callback | The starting sort |
| `initialSelection`, `select` | `"first"` or an id, `{ id, n }` | Select a row once rows arrive so the inspector opens filled; select and scroll to a row that was just added (`n` lets the same id count twice) |
| `banner` | `{ meaning?, text }` or null | A whole-screen line between the toolbar and the list (section 3) |
| `context` | `ReactNode` | Above the toolbar (D-260): a `ListContext` holding the band and "Wat nu". It shows by measured room, never by breakpoint, and always leaves at least `LIST_MIN_ROWS` (8) rows. The room is the body's height, read in the first commit, and a later change is applied before paint (`flushSync`), so the decision never flips after the first frame |
| `focusInitial` | `boolean` | Default true: the list takes keyboard focus on every arrival, on the selected row or else the first, unless a field, dialog or menu already has focus (`interactions.md` section 18.2). `false` keeps the page's own initial focus (a screen that opens on a search field) |
| `menuTitle` | `(row) => string` | The one quiet heading line of the row menu, the right-click menu and the inspector menu; default the primary column's text. Set it when the first column is not the object's name (an order list whose first column is the customer: `(o) => o.number`) |
| `onOpen` | `(row, rows) => void` | Enter or a double click; replaces the default (open the inspector and focus its title). It receives the rows as the list shows them (sorted and filtered), so a record page can page through exactly those |
| `storageKey` | `string` | Where the open state and the pane width persist |
| `onSelectionChange`, `className` | callbacks | `onSelectionChange` reports the ids for a route or a count |

The toolbar starts with a select-all box (checked, mixed or empty), then `filters`, then the count and the actions. Actions with `quick: true` (at most two) draw as icon buttons at each row's end on hover and apply to that one row (`interactions.md` section 18.1); the bulk bar takes the first two "some" actions unless `bulk` chooses (section 18.4).

Below lg the inspector is a `Sheet` over the list opened by a plain click or Enter; there is no drawer. `SplitView` takes `side` (`start` or `end`, the inspector), `resizable` (drag handle with the arrow keys, Home and End, between `--pane-min` and `--pane-max`; width under `${storageKey}:w`; double click resets; the handle is a focusable separator and shows the focus ground plus the flush 2px line on keyboard focus, like any control without an edge of its own, row 1.1) and `narrow` (`drawer` by default, `none` registers no drawer) for any other split that needs them (`shell-and-layout.md` section 11).

#### ContextMenu

Kit: `ContextMenu` (`desktop/ContextMenu.tsx`) gives one element a right-click menu on a fine pointer and a long press that opens a `Sheet` on a coarse pointer below md (`interactions.md` section 18.3). It renders the kit `Menu`'s own rows, so the surface, glyph slot, keycaps, danger ink and disabled reasons match the menu button.

| Prop | Type | Meaning |
|---|---|---|
| `items` | `MenuItems` | The actions, or a function that builds them when the menu opens |
| `title` | `string` | The sheet title on touch and the menu's accessible name |
| `onOpenAt` | `() => void` | Runs just before the menu opens: select the row the pointer is on |
| `disabled` | `boolean` | Render the child alone |
| `children` | one element | The target. It keeps its own props and handlers |

`actionMenuItems(actions, targets, { locale, include })` turns registered actions into the `MenuItem`s that the row menu button, this menu, the bulk bar overflow and a sheet all render, with the key and the disabled reason from the action. The `Menu` item type gained `group` (a hairline sits where it changes) and `keys` as a combo drawn as keycaps; `Menu`'s `items` may be a function, built when the menu opens.

#### Context and record pieces (D-260)

All in `kit/components/desktop/`: `ListContext` (the band and the next list, measured), `NextList` and `NextRow` ("Wat nu": a FitList of at most five rows, name in strong, one meta fact, a due state at the end), `FilterMenu` (a "Filters" popup that folds the secondary filters, each group labelled, with "Filters wissen"), and `RecordPage` (header, facts strip, pager and the j, k and Esc keys; `interactions.md` section 18.5). The band itself is `KpiBand layout="tiles"` (`data-display.md`).

**An object's activity** is `ActivityList` (`kit/components/ActivityList.tsx`), not a hand-made list: `events` (`{ id, name, keyOf?, lead?, text, at }`: who, what they did, when), `limit` (only the latest few; the full history is its own tab, so say "Alles tonen" beside it rather than hiding the rest, D-097), `time` and `label`. Each row is an avatar (the actor's identity colour), the sentence and the relative time at the end. The sentence may wrap to two lines (a longer one ends in an ellipsis; keep the sentence short and put the detail in the record), and the time keeps its own column, so "Sanne zette de status op Bezig, was Te doen" is not cut to "Sanne zette de status op ...". Rows are `min-height`, not `height`, so a wrapped line pushes only its own row (D-062).

#### BulkBar

Kit: `BulkBar` (`desktop/BulkBar.tsx`) floats over the list's bottom edge from 2 selected rows (`BULK_FROM`) and never pushes it (`layout-stability.md` section 8). Place it in the list's positioned wrapper (`ListInspector` does).

| Prop | Type | Meaning |
|---|---|---|
| `targets` | `readonly T[]` | The selected rows |
| `actions` | `Action<T>[]` | The screen's actions; those with `applies: "some"` that suit the count show here |
| `onClear` | `() => void` | The close button (it shows Esc) |

At most 3 actions show as buttons (`BULK_VISIBLE`), the rest sit in "Meer acties"; a danger action keeps its danger ink; there is no ink primary (D-012). It says the count in strong text ("3 geselecteerd") and as a polite status.

#### Banner

Kit: `Banner` (`kit/components/Banner.tsx`), section 3 above.

| Prop | Type | Meaning |
|---|---|---|
| `meaning` | `unreachable` (default), `stale`, `unauthorised`, `rejected` | The glyph and the tone, from the registry |
| `children` | `string`, node or `null` | The one line; `null` while all is well, so the slot stays mounted and empty |

It is `role="status"`, no tab stop; the full text is in its tooltip and accessible name. On a canvas it overlays the top margin (`layout-stability.md` section 8).

### Tables

For a list people work through, use `ListView` above. A plain read-only table (a report, a comparison) has no kit component: build it to these rules.

- A real `<table>` with `th scope`, `aria-sort` and a caption. A header row sticks in its region (`position: sticky; top: 0`) with a `--line` bottom border (no shadow) and publishes its height to `--scroll-pad-top` (a `canon-gap`: the kit has no top consumer yet, `layout-stability.md` 2).
- Numbers right-aligned in tabular figures, their column header aligned the same way (D-054). Text columns left-align and truncate with the descender contract (`layout-stability.md` 10).
- `min-height: var(--row-h)` per row and hairlines between rows; no zebra. Sort arrows reserve a 12px slot in the header cell (`layout-stability.md` 4.3).
- Sideways scroll stays inside `data-scroll-x`, with the first column sticky if the table is wider than the region (D-090, D-201). Below md prefer a list of two-line rows (`--row-2line-h`) over a sideways table.
- A long primary list virtualises (`layout-stability.md` 9) with fixed row height, `aria-rowcount` and `aria-rowindex`; `scroll-padding-top` equals the sticky header.
- Hidden counts and the result count go in the panel header meta. Loading is the row twin repeated at the visible capacity (`SkeletonRows`).
- A row is a doorway: Enter opens the record, Space previews it (D-018); actions reveal in the trail slot (`layout-stability.md` 4.2). Tables are not capped by the panel limits (D-011), but a column that matters only at record depth belongs in the record (D-018).
- Never `.slice(0, n)` without the count of what is hidden (D-097).

```css
.table { inline-size: 100%; border-collapse: separate; border-spacing: 0; }
.table th { position: sticky; inset-block-start: 0; z-index: var(--z-sticky); background: var(--host); border-block-end: 1px solid var(--line); text-align: start; color: var(--ink-muted); font-weight: 500; }
.table td, .table th { min-block-size: var(--row-h); padding-inline: var(--space-3); border-block-end: 1px solid var(--line); }
.table :is(td, th)[data-num] { text-align: end; font-variant-numeric: tabular-nums; }
.table tr:is([aria-selected="true"]) { background-color: var(--ground-selected); }
```

## 14. Screen reader semantics (D-014, D-124, D-129, D-153)

- **Healthy is quiet, not silent.** A healthy row shows no mark and carries an `sr-only` state word, so assistive tech can tell healthy from not loaded (D-014).
- **Disabled with a reason:** `aria-disabled="true"`, the click handled and ignored, and the reason through the tooltip and `aria-describedby`. A native `disabled` control cannot take focus or a tooltip (D-124).
- **Live regions are mounted empty and filled later.** A filter result count, a refresh result and a save outcome go in `role="status"` (polite). A failure goes in `role="alert"` (D-129, WCAG 4.1.3). One alert per view; never a toast as the only announcement.
- **State attributes drive the visuals.** `aria-current`, `aria-selected`, `aria-pressed`, `aria-checked`, `aria-expanded` and `aria-sort` are set by every component, because `kit.css` lights the icon accent from exactly these (`icons.md` section 4).
- **Loading:** `aria-busy="true"` on the region (`ReadState` does it), the skeleton `aria-hidden`, a single `sr-only` "Laden" in the region's status. Icons are `aria-hidden`; the control or an `sr-only` word names them. Never an SVG `<title>` (a native tooltip).
- **Focus management:** dialogs trap and restore; toasts never take focus; a removed row moves focus to the next row; an opened record puts focus on its title.
- **Targets:** at least 24px (web, fine), 44px (web, coarse), 44pt (iOS), 48dp (Android) (D-063).
- **Motion:** reduced motion removes travel, scale, moving loops and rolls but keeps opacity crossfades at 120ms, the linear hold fill and opacity-breathing loaders; no state is ever hidden by it (D-081, D-173).
- Native: SwiftUI `.accessibilityLabel`, `.accessibilityValue` and `AccessibilityNotification`; Compose `semantics { stateDescription }` and `LiveRegionMode`; React Native `accessibilityState`, `accessibilityLiveRegion` and the `AccessibilityInfo` announce.

- **A list is a grid.** `ListView` is `role="grid"` with `aria-multiselectable`, `aria-rowcount` and `aria-rowindex` (header row 1), one tab stop that moves with focus, `aria-selected` on rows and `aria-sort` on sortable headers; the selection count is announced through a polite status mounted empty.

The `.sr-only` class is defined in `kit.css`.

## 15. Settings and form controls (D-214, D-215, D-216, D-239)

Settings follow the standard of a desktop utility (D-239). A settings screen is a reading column (`--shell-column`, the measure and not a capped canvas, D-225) of `SettingsSection` blocks on the canvas (`.s-0`, D-228). A settings page with a section list uses `SettingsLayout` with `SettingsSection card` (a card per group, D-260 item 5, D-262); a short sheet or single-section screen keeps unboxed sections (D-239). The controls are `kit/components/Controls.tsx` and the row variants are `kit/components/SettingsLayout.tsx`; the CSS is in `kit.css`. Never rebuild these from raw elements. A row carries its own control, as the reference CRM's settings do (D-268): label and one muted line on the left, and on the right either a control (field, select, switch, segmented) or an action cluster (a field with Opslaan, Vervangen, Test verbinding, a danger-ink Verwijderen).

```
 Weergave                                   <- heading role, 8 above the rows
 Thema                                      [ theme-auto | theme-light | theme-dark ]   <- icon-only
 -------------------------------------------------------------------   <- hairline between rows only
 Dichtheid                                  [ density-compact | density-comfortable ]  <- icon-only
 Hoe dicht de lijsten staan
                                            <- 48 to the next section
 Meldingen
 Meldingen open houden                                          [switch]
 Blijven staan tot je ze sluit
```

| Component | Props | Spec |
|---|---|---|
| `SettingsSection` | `label`, `glyph?`, `card?`, `danger?`, `children` | The heading (heading role, `--ink`) sits 8 (`--space-2`) above its rows; the next section follows 48 later (`--gap-canvas`). The rows share one list with no frame. With `card` (D-260 item 5, D-262) the group is an `.s-1` card: its `glyph` (D-259) and title, a hairline, then the rows. Used inside `SettingsLayout`, where the section list beside the cards names the area; a card without a `glyph` keeps the empty slot. `danger` marks the danger group (D-268): its title and glyph read in danger ink, and it sits last in its section |
| `SettingsLayout` | `label`, `sections` (`{ id, label, glyph }`), `value`, `onChange`, `children` | A vertical tablist of sections (arrows, Home and End move; one section shows at a time) beside the active section's `SettingsSection card`s. Below 40rem it becomes one scrolling strip above the cards (`shell-and-layout.md` section 13) |
| `SettingsRow` | `label`, `description?`, `icon?`, `value?`, `onOpen?`, `control?`, `notice?`, `wide?` | A strong label, then at most one muted description line (meta ink). The control or value sits at the far end; every row ends on the same edge. Min-height `--row-h`. With `onOpen` the row is a button with a value and a chevron (it takes the hover ground); `control` (a `Switch`, `Segmented`, `Select` or a cluster) and `onOpen` are mutually exclusive. `notice` (`{ tone: "error" | "ok", text }`) takes the description's line, so no row grows: an error in danger ink with the error glyph (announced as an alert), an ok in ok ink (announced politely). `wide` marks a row whose control is a cluster: on a narrow card the text takes its own line and the cluster sits under it |
| `Switch` | `checked`, `onCheckedChange`, `label`, `disabledReason`, `id` | On: a `--primary` track with a `--primary-on` thumb. Off: a `--line-control` border on the panel surface. A tap tweens at the control duration on the house curve; a drag release settles on the snap spring (`motion.md` section 9); reduced motion jumps. `label` is the accessible name. Haptic `toggle` (D-167) |
| `TextArea` | `label`, `value`, `onChange`, `onBlur`, `name`, `rows` (4), `placeholder`, `error`, `hint`, `optional`, `disabledReason`, `className`, `inputRef` | Field's twin for more than a line (a message to a customer, a note, a description): the same label above with "Optioneel", the same 1px `--line-control` edge and `--focus` ring, the same reserved message line for `error`, the disabled reason or `hint`, `aria-invalid` and `aria-describedby`. It has a fixed `rows` height and resizes only vertically, so a growing text never moves the form (D-092). A multi-line input is never a bare `<textarea>` with a `canon-gap` note |
| `Segmented` | `options` (`{ id, label, glyph? }`), `value`, `onChange`, `label`, `fold?` | Track on `.s-2`; the selected segment shows the selected ground (`--ground-selected`) with ink at weight 500, radius sm inside the radius md track; the others are muted. `role="radiogroup"` with arrow-key movement; the bold width is reserved so selecting never moves a neighbour (`layout-stability.md` 4.3). With a `glyph` on every option the control is icon-only: the glyph shows, and the label is the tooltip and the accessible name (D-249). The selected icon-only segment shows its glyph in the accent, since the word that carries weight 500 is gone (D-122, D-250). A mix of glyph and plain options draws words |
| `Field` | `label`, `value`, `onChange`, `onBlur`, `name`, `type`, `placeholder`, `error`, `hint`, `optional`, `hideLabel`, `invalid`, `disabledReason`, `inputMode`, `autoComplete`, `className`, `inputRef` | The label above (with "Optioneel" when `optional`), the 1px `--line-control` input, a reserved message line under it that carries `error` (`role="alert"`, with the error glyph), else the disabled reason on touch, else `hint`. In a settings row the message line is hidden until there is an error. `hideLabel` keeps the label for assistive tech only (a settings row already names the field); `invalid` marks the field (red edge, `aria-invalid`) when the message is told elsewhere, as a row tells it in its description line |
| `Select` | `options` (`{ id, label }`), `value`, `onChange`, `label`, `disabledReason?` | One choice from a few, as a row's control: the current word and a chevron, opening the kit `Menu` (a popover on a fine pointer, a sheet on a phone) with a check on the current choice. It reserves the width of its widest choice, so choosing moves nothing (D-092). A filter is `FilterSelect`; this is for a setting that saves at once |
| `SettingsFieldRow` | `label`, `description?`, `value`, `onSave`, `validate?`, `fieldLabel?`, `type?`, `placeholder?`, `inputMode?`, `actions?`, `notice?` | A text setting: the field with **Opslaan** beside it. It commits with Opslaan or Enter, never on blur. Opslaan stays disabled, with "Nog niets gewijzigd" in its tooltip, until the draft differs from `value`; Esc puts the saved value back; while it saves the button shows its pending state at the same width. `onSave` resolves when saved and throws an `Error` whose message says why it was not; that, or a `validate` reason, takes the row's description line in danger ink and turns the field's edge red. `actions` adds buttons after Opslaan. Wide: the row stacks on a narrow card |
| `SettingsActions` | `children` | The action cluster on a row's end edge: buttons in a wrapping flex row. Use it for Vervangen, Test verbinding and a danger Verwijderen |
| `SettingsDangerButton` | `ButtonProps` | A secondary button with danger ink (D-217: the same rest as a hold button). It never deletes by itself: it opens `confirmHeavy` (D-267), so it carries no fill |
| `useSettingsTest` | `run(): Promise<{ ok, text }>` | The state of a test action: `pending` for the button, `notice` for the row once there is a result (an ok result clears after 8 seconds, a failure stays until the next run) |
| `ChoiceGroup` | `label`, `options` (`{ id, label, glyph, hint }`), `value`, `onChange`, `onBlur` | A few large options, one chosen: wizard questions, not settings rows. The cards stop at the reading column (`--shell-column`), never the full canvas (D-250) |

Rules.
- **Row anatomy (D-239).** Label in the strong role, description in meta ink, both on the start edge; control or value on the end edge. Hairlines (`--line`) run between rows, never above the first or below the last, and never between sections: space does that. A row has no decorative icon. `icon` stays for a glyph that carries a registry meaning (a status or an entity); a settings row that merely illustrates its label gets none.
- **A save failure takes the description line.** The failure text replaces the row's description in `--danger` with the error glyph, so no row grows or moves (D-092). The failure is not a toast (D-144). `// canon-gap: save failure on a row that has no description`: D-239 rules the description line only. Give a row that can fail a description, so the line exists, until `DECISIONS.md` rules on it.
- **Placement.** A setting that changes at once (`Switch`, `Segmented`, `Select`) has no Save button and no toast; it applies, and a failure shows on the row (`notice`). A setting that needs typing commits with **Opslaan** or Enter (`SettingsFieldRow`, D-268): a settings row's field never saves on blur, because a half-typed address is not a decision. Inline text that is edited in place (a name in the inspector) still saves through `InlineEdit` and `useAutosave` (`interactions.md` section 12).
- **The danger group.** A `SettingsSection card danger` sits last in its section, named for what it is ("Onomkeerbaar"), and holds the heavy actions as `SettingsDangerButton` rows ("Alle taken wissen", "Wissen"). Each opens the confirm takeover (D-267, section 11); it is never a bare danger button that deletes, and never a dialog on top of the page.
- **Disabled reasons (D-216).** On a fine pointer a disabled control's reason is a tooltip. On touch there is no tooltip, so the reason takes the row's description line (`Field` does this itself in its message line). A control the user can never use (a plan feature on a plan that cannot have it) is removed, not disabled, with the explanation in the section's copy if one is needed.
- **Density (D-214, D-224).** Density is one app-wide setting, a `Segmented` ("Compact", "Ruim") in the settings screen, and it is not shown on a coarse pointer, where touch density is forced. It is icon-only, `density-compact` and `density-comfortable`, with "Compact" and "Ruim" as tooltip and accessible name (D-249). A screen never switches density by itself. The mechanism is `tokens.md` section 9 (`struq-density`).
- **Theme (D-249).** An icon-only `Segmented`: one glyph per option (`theme-auto`, `theme-light`, `theme-dark`), no visible words. "Systeem", "Licht" and "Donker" are the tooltips and the accessible names. It writes `struq-theme`; "Systeem" removes the key so the OS decides (`kit/theme-boot.js`).
- **Notifications.** In-app toasts are "Meldingen" (the "Meldingen open houden" switch); OS push is "Pushberichten" (D-219).
- **Menu and dialog.** An overflow action on a row is a `Menu` (section 7); a settings change that needs a decision (a plan change, a revoke) is a `Dialog` (section 8) with the ladder of `interactions.md` section 9. A destructive action at the bottom of a settings screen is the danger group above (a heavy one opens the takeover), never a bare danger button that deletes.
- **Native.** SwiftUI `Form` with `Toggle`, `Picker(.segmented)` and `LabeledContent`; Compose list items with `Switch` and `SingleChoiceSegmentedButtonRow`; React Native a `Switch` styled with the canon colours. The platform control keeps its own motion (D-106, D-209).

## 16. Conversation and object views (D-234, D-235)

A conversation beside an object: a thread in the side pane, the object on the canvas (`shell-and-layout.md` section 11). The primitives are in `kit/components`; each file names its props and is the source (D-208). Nothing here adds a colour, a type value or a motion.

```
 pane (.s-1)                     canvas (.s-0)                          header: [pane icon] ............... [ actions . Concept . V2 v ] x
 +-----------------------+       [chip] [chip]
 | your turn (card)      |       Q2 2026, Exact Online            <- title, display role, no repeat in the header
 | 14:13  [ ] [ ] [ ]    |       lede: one or two lines, meta ink
 | agent turn: plain text|       ... sections 48 apart, a module only for a chart, list or table
 | 14:00  [ ] [ ] [ ] [ ]|
 | [artifact card]       |
 | [ composer card ]     |
 +-----------------------+
```

| Component | Props | Notes |
|---|---|---|
| `Thread` | `children` | The pane's turns in one named scroll region with the scroll edge fade (`layout-stability.md` section 2.1). The composer is outside it, pinned |
| `Turn` | `from` (`"you"` or `"agent"`), `time` (a `Date`), `actions` (max 4, each `{ id, glyph, label, run }`), `working?` (a string), `children` | One turn and its meta line. There is no separate meta component: `Turn` draws the time and the actions itself |
| `ArtifactCard` | `glyph`, `kind`, `title`, `onOpen` | A produced object, shown in the thread |
| `Composer` | `placeholder`, `value`, `onChange`, `onSend`, `tools`, `select`, `voice`, `note` | Pinned to the pane bottom |
| `ObjectHead` | `chips` (max 3), `title`, `lede` | Leads the canvas on an object view |
| `ObjectSwitcher` | `name`, `version` ("V4": a V and a number), `items` (`{ id, name, version }`), `onSelect` | Names the object and opens its versions and siblings. In the list only the current version carries a glyph, the check; older versions have none, because the names already say the rest (D-114, D-250). Exported from `ActionCluster.tsx` |
| `ActionCluster` | `children` | The header's right side on an object view |
| `Chip` | `glyph`, `children` | A small meta value, optionally with a glyph |

**Turns (D-235).**
- The user's turn is a card: `.s-0`, a hairline, radius 16 (`--radius-lg`). It is a message the user wrote, so it earns its box (D-229).
- The agent's turn is plain text on the pane: no bubble and no avatar. Who spoke is clear from the card against no card; an avatar on every turn is noise.
- Under each turn sits one meta line: the time in meta ink, then up to 4 icon actions (copy, edit, retry, more). They are `IconButton`s at icon size 16, visible at rest in faint ink, accent on hover and focus (`icons.md` section 7.1). They stay visible on touch (D-092), and each has a `label` for its tooltip and accessible name.
- Never a hover-only action row: a row that appears on hover shifts or flickers and is invisible on touch.

**Artifact card (D-235).** A produced object (a draft, a briefing, a report) appears in the thread as an `ArtifactCard`: its glyph, a kind line in meta ink ("Concept"), its title, and "Openen" (`copy.md`). `onOpen` opens the object on the canvas. The glyph is the object kind's entity glyph from the registry (D-013), never an avatar.

**Composer (D-235).** A card pinned to the pane bottom, `.s-0` with a hairline, like the user's turn.
- The `placeholder` is an open question ("Wat heb je nodig?"), not an instruction and not a brand line (`copy.md`).
- `tools`: a row of icon buttons (attach, settings). `select`: at most one quiet select in that row (for example the project). `voice` and `onSend`: send or voice sits at the far end. `note`: an optional meta line under the card.
- The card keeps its place at the bottom of the pane and the send control keeps its width while pending (section 4), so the thread above never jumps (`layout-stability.md` section 4).

**Object view (D-234).** The object's title leads the canvas content in the display role, under at most 3 `Chip`s (a version, a score, a count) and above an optional `lede` of one or two lines in meta ink. The header's title slot stays empty (`shell-and-layout.md` section 1.2), so the title is stated once (D-016). The header's right side is one `ActionCluster` holding up to 3 related icon actions and the `ObjectSwitcher`. The switcher reads "{name} · {version}" ("Concept · V4") with a chevron and opens the versions and siblings of the object; `onSelect` receives the chosen item.

- A `Chip` carries meta. A status stays a `Mark` or a tag with its glyph and word (section 6), never a chip standing in for one.
- **A working agent (D-238).** While the agent works, its turn shows one line through `Turn working="Gegevens ophalen"`: the live glyph in the accent (a streamed live state, so the accent is right here) and what it is doing in meta ink. Streamed text appends in place and never moves earlier turns; the thread stays pinned to the bottom unless the user scrolled up. No typing dots and no spinner over text.
- Loading and empty follow section 3: a skeleton twin of the turns and the composer, one line plus at most one action for an empty thread.
- Native: a `List` plus a pinned input bar (SwiftUI), a `LazyColumn` with a bottom bar (Compose), a `FlatList` with a pinned footer (React Native); the same turn and card rules. Specs only (D-209).

## 17. Review checklist

- [ ] Every control shows hover, press, focus, selected, disabled and pending from the shared CSS, with no `transition: all` and no opacity-disabled. `[check]`
- [ ] Keyboard focus is visible on every control, inset and flush (on-fill inset 3px on filled controls), and never the accent. A text field keeps its ground, its edge turns the focus colour and a 3px halo sits outside; the composer shows it on the whole card. `[proof]` for the 2px outline, the placement and the field edge `[manual]`
- [ ] Menus, palettes and listboxes show one highlight and no hover background on items. `[manual]`
- [ ] A working list is a `ListView` (or `ListInspector`): one fixed row height, reserved check, status and menu slots, a right-click menu equal to the row menu, a bulk bar from 2 rows that floats, an inspector that opens filled; every shown key works. `[manual]`
- [ ] All seven screen states plus stale exist; empty never looks like a failure; unknown is never zero. `[manual]`; the fixtures run in the proof spec `[proof]`
- [ ] One ink primary per surface; no accent fills; no "Submit" or "OK". `[proof]` for the primary count, the rest `[manual]`
- [ ] Tooltips are the kit `Tooltip`, no `title=`; icon-only controls use `IconButton` with a `label`. `[check]` for `title-attr`, `[manual]` for the label
- [ ] Toasts only for undo, an out-of-view result or a failure (`interactions.md` section 2). `[manual]`
- [ ] Confirms follow the ladder (`interactions.md` section 9). `[manual]`
- [ ] Settings use `SettingsSection`, `SettingsRow`, `Switch`, `Segmented`, `Select`, `Field` and the row variants (`SettingsFieldRow`, `SettingsActions`, `SettingsDangerButton`): each row carries its own control (D-268), a field commits with Opslaan or Enter, a choice saves at once and shows nothing unless it fails, the danger group is last and opens the takeover. Layout: no box (except the cards of a section-list settings page, D-262), 48 between sections, a strong label with one muted description, controls on one end edge, hairlines between rows only, no decorative row icons, the theme row icon-only, a save failure in the description line; disabled reasons show on touch; density is hidden on a coarse pointer. `[manual]`; the missing density control on touch `[proof]`
- [ ] Conversation: the user's turn is a card, the agent's is plain text with no bubble or avatar, at most 4 meta actions visible at rest, an artifact opens on the canvas, the composer placeholder is an open question, and an object view's title is not repeated in the header. `[manual]`
- [ ] Filters are one collapsed control with a counted result, "Alle" a real row in a multi-select, no "Klaar" in a popover, a footer only when there is something to reset; folded into the header each shows its choice; tables show hidden counts. `[manual]`
- [ ] A glyph is left out where it adds nothing (menu row, button, older version) and the slot stays; an icon-only selected segment is accent; choice cards stop at `--shell-column`; a palette row shows the name and its key only. `[manual]`
- [ ] A filled field validates on blur and an empty one does not; Next flags empty required fields; a screen empty for one reason shows one empty state. `[manual]`
