# Layout stability

The target is zero layout shift (D-099). Every async thing owns its box before it arrives, so there is nothing to jump. This file is the mechanism: measure it, reserve space for it, then hunt what is left. Motion that animates `transform` and `opacity` never shifts layout; late content, late fonts, late theme and late width are the problem. Precedence: kit code first (D-208). Tokens used below are in `tokens.md` and `motion.md`; never write a duration, curve or colour by hand.

## 1. The target and how it is measured (D-099)

- Count every `layout-shift` entry, including those with `hadRecentInput` true. The standard CLS metric hides shifts that follow input, which is exactly where hover, tab switch and toggles shift.
- The list of shifts must be empty across first load, tab switch, hover on rows and controls, loading to loaded, refetch, toast appear and leave, theme switch and density switch. Never accept "small" shifts: 0.001 is a defect, and the entry lists its source nodes.
- Gate: `canon-proof.spec.ts` sums every layout-shift entry (input-related ones included) for each route, fixture, width and theme, after a tab switch, a hover and an optional refetch, and expects 0 `[proof]`. Toast, theme switch and density switch are `[manual]`.
- For engines without the Layout Instability API (Firefox, WebKit), mark anchors with `data-anchor`, read `getBoundingClientRect()` before and after each transition and require equality within 0.5px `[manual]`. Run the tabular check once per face: "1111" and "8888" render at equal width (D-054) `[manual]`.
- Native has no API. Test by reserving: a fixed `minHeight` on every async view, `onLayout` assertions in the component test, and a screenshot diff of the loading and loaded states at the same size.

To find a culprit, log the entries: `new PerformanceObserver(...).observe({ type: "layout-shift", buffered: true })` and print each `value`, `hadRecentInput` and `sources[].node`. The proof spec's init script is a working copy.

## 2. The shell never scrolls; named regions do (D-090)

- Lock the shell: `html`, `body` and the root are `overflow: hidden` and fill the viewport. Only regions with `data-scroll="<name>"` scroll (body, nav list, dialog body, sheet body, table container). `AppShell` and `kit.css` already do this.
- Keep `scrollbar-gutter: stable` on every region so the track exists with and without overflow, and keep the first-row inset equal on both sides. The one exception is a box: the body of a non-section `Panel` hides its track and its gutter and relies on the edge fade (section 2.1, D-250).
- Never nest vertical scrollers. Never scroll sideways, except a table inside its own `data-scroll-x` container.
- Set `scroll-padding` so sticky bars and toasts never cover the focused element (WCAG 2.4.11). `kit.css` reads `--scroll-pad-bottom`, which `Toaster` publishes from its stack height. A sticky header or banner that needs the top edge publishes `--scroll-pad-top` the same way; the kit has no top consumer yet, so add `// canon-gap: scroll-pad-top` where you need it (D-208).
- Short viewports (D-067): below 480px of height only one bar sticks. The header stays and the tab bar hides (D-190).

```css
[data-scroll] {
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
  scroll-padding-block: var(--scroll-pad-top, 0px) var(--scroll-pad-bottom, 0px);
}
[data-scroll-x] { overflow-x: auto; overscroll-behavior-x: contain; }
```

- Native: the shell is the scene or root view and never scrolls; each list is the region. iOS `contentInsetAdjustmentBehavior` and safe-area insets play the role of `scroll-padding`; Android `WindowInsets` padding on `contentPadding`.

### 2.1 Scroll edge fade, a no-layout affordance (D-236)

A named region with more content past an edge fades its last `--size-fade-edge` (32) into its surface, so "there is more" shows without a counter or a visible scrollbar. It is a mask, never a box.

- Call `useScrollFade(ref)` from `kit/components` on the region's ref. It sets `data-fade` on the region; `kit.css` reads that attribute and applies the mask. An edge already reached does not fade, so a region with no overflow shows no mask at all.
- The fade is paint only: a `mask-image` on the region. It adds no padding, no pseudo-element in flow and no sibling, so no row moves when it appears, disappears or follows the scroll position. The region keeps its `scrollbar-gutter: stable` (section 2), except a panel body inside a box, which shows no track at all (D-250).
- It needs no reserved slot: it takes no space (D-092).
- Use it on every primary scroll region: the canvas body, a side pane, a dialog or sheet body, a long list. Under reduced motion nothing changes, because nothing animates.
- The last row is fully readable at the end of the scroll: the fade releases when the region reaches that edge.
- Native: use the platform's own scroll edge effect and add no custom mask; spec only (D-209).

## 3. Skeleton twins (D-091)

A skeleton is a twin of the loaded view: the same component tree, the same dimensions, drawn as bars. It is hidden for 200ms (most loads never show it), then shown for at least 300ms (so it never flashes), then crossfaded to content in the same box at control duration (D-226).

Use `ReadState`, `Skeleton`, `SkeletonRows` and `useDelayedFlag` from `kit/components` (`Skeleton.tsx`):

- `ReadState` props: `pending`, `skeleton`, `children`, `className`. Two layers share one grid cell, so the cell is as large as the larger layer; the content layer is `inert` while it is not visible, and `aria-busy` is set while pending.
- `Skeleton` props: `inline`, `block`, `radius`, `className`: one bar; give it the same size props as the element it stands for.
- `SkeletonRows` props: `count`, `row`: the row component repeated, so the twin is as tall as the loaded list (use the last known count, else the capacity the region fits).
- `useDelayedFlag(active, delay, minShow)` returns whether the skeleton layer is shown (defaults 200 and 300 from tokens).
- `Panel` already wraps its body in `ReadState` when `state="loading"` and takes a `skeleton` prop.
- `lineOf(role)` gives the height of one line of a type role (`block={lineOf("meta")}`), so a bar is as tall as the text it replaces. Never size a bar with `var(--text-meta-line)` itself: that is a unitless ratio, not a length, and the bar collapses to nothing (an empty box).
- The kit ships the two twins that every dashboard needs: `KpiTwin` (the band's cells and gaps; `KpiBand` shows it itself when given `pending`) and `ChartTwin` (a `Line` at its chart height; `Line` shows it itself when given `pending`). Nobody hand-rolls them.

- Build the twin in the same file as the view from the same size props. A twin that drifts is the commonest shift in practice.
- Never a spinner over a panel body, a centred "Laden" word, or a skeleton for known sub-200ms work.
- The fill is static `--skeleton`; a slow opacity breathe on `--dur-loop` is allowed and switches off under `data-motion="reduced"` (D-081, D-173). Loaders keep their opacity breathe.
- Native: SwiftUI `.redacted(reason: .placeholder)` on the real view is the twin by construction. Compose and React Native render the same layout with skeleton blocks; never swap a different layout.

## 4. Reserved slots (D-092)

Five slots cover almost every late arrival.

### 4.1 Status slot

A glyph or nothing, in a box that always exists. Healthy rows leave it empty and carry an `sr-only` word (D-014). `Mark` and `StatusGlyph` render the slot (`.status-slot`, sized from the icon token). The header status slot holds the freshness control at the same x on every screen, with its width reserved (D-101, D-179).

### 4.2 Row actions by `visibility`

Actions use `visibility`, never `display`, so a row never reflows on hover. Actions and the trailing meta (time, count) share one grid cell sized to the larger of the two; on a coarse pointer the actions are always visible and the meta hides.

```css
.row-trail { display: grid; justify-items: end; }
.row-trail > * { grid-area: 1 / 1; }
.row-trail .actions { visibility: hidden; opacity: 0; }
.row:is(:hover, :focus-within, [aria-selected="true"], [data-active]) .row-trail .actions { visibility: visible; opacity: 1; }
@media (pointer: coarse) { .row-trail .actions { visibility: visible; opacity: 1; } .row-trail .meta { display: none; } }
```

Hidden actions are not tabbable, so the row is the focus stop and its `:focus-within` reveals them. Every row action also lives in the subject menu (`Menu`), which is the assistive-tech path.

`ListView` (`states-and-components.md` section 13) follows this for its rows: the check slot, the status slot and the row menu button slot are always in the row's grid, so selecting or hovering a row moves nothing. The menu button shows by `visibility` on hover, focus-within, selected and an open menu, and always on touch (`hover: none`), where it also grows to the coarse target. The selected name takes weight 500 with its width reserved (4.3). A menu built when it opens (`Menu` `items` as a function) adds nothing to the row's size.

### 4.3 Bold tab width

The selected label is weight 500 (D-122). The unselected label reserves that width with a hidden `::after` copy of `data-label`, so selecting never moves a neighbour. `Tabs`, `Segmented` and the nav items in `kit.css` do this; copy the pattern (`.tab::after { content: attr(data-label); block-size: 0; overflow: hidden; visibility: hidden; font-weight: 500 }`) for any new control that gains weight when selected. Sort arrows reserve a 12px slot in the header cell the same way.

### 4.4 Figure width

A figure reserves the width of its widest state in the same grid cell, with an invisible copy. Use `Figure` from `kit/components` (props `value`, `format`, `reserve`, `label`, `round`, `className`, `hero`; see `motion.md` section 8): tabular numerals make equal digit counts equal width, and during a roll the copy holds the longer of the old and new value. "Geen meting" is also a figure state, and `Figure` includes it in the reservation. A `KpiBand` cell reserves its label, figure, delta and caption lines the same way (D-151).

### 4.5 Pending button

A button that can go pending always has an icon slot (D-114). `Button` from `kit/components` swaps the icon for the loader inside the slot while `pending` is set; the label and width never change, the button ignores input and keeps `aria-busy`. Never change the label to "Bezig..." or "Opslaan..." (two apps shipped that and both shifted).

## 5. Growth by `scaleX`, freeze during travel (D-093)

- Grow bars, meters, progress and share lines with `transform: scaleX(...)` from `transform-origin: left`; width never animates (`Meter` and `Bars` do this).
- A chart keeps its drawn size while a neighbour travels (sidebar, drawer, inspector), then measures once when the travel ends. Chart libraries redraw on every resize tick, which shows as jitter for 440ms.
- The kit does not freeze chart size yet: `AppShell` publishes no travel flag and the charts re-measure on every resize tick. Until it does, put `// canon-gap: freeze chart size during sidebar travel` beside any chart next to the sidebar and list it in the pull request (D-208). The pattern is: the shell marks the travel (for example `data-moving` on `<html>`), a `ResizeObserver` ignores ticks while it is set, and one `getBoundingClientRect()` measures at the end. The frame is `overflow: clip` and the plot inside keeps the frozen size, so travel reveals or clips it instead of redrawing it.
- The sidebar track is a sanctioned exception to transform and opacity only: it animates its grid column width at travel on `--ease-heavy` while its neighbours stay frozen. The other exception is colour transitions of grounds, ink and lines at hover duration (D-171, D-077).

## 6. Before first paint (D-094)

### 6.1 Theme, density, motion

`kit/theme-boot.js` is the one script, inlined synchronously in `<head>`: the saved pick wins, otherwise the OS decides (D-022); a coarse pointer forces touch density (D-062) and a fine pointer with nothing stored starts compact (D-253); `struq-motion` sets `data-motion`. Do not write a second copy; `platforms.md` section 2 has the per-platform wiring.

- A `useEffect` that sets the theme flashes the wrong one. With no pick saved, `tokens.css` follows `prefers-color-scheme` by itself, so OS changes need no listener.
- Put `suppressHydrationWarning` on `<html>` only (the script changes its attributes). Browser-dependent state elsewhere renders a stable placeholder first.
- Desktop windows: set the window background to the floor surface of the resolved theme before the window shows (`platforms.md` section 2). Native: read the system scheme in the first scene body; the launch screen uses the same floor colour.

### 6.2 Fonts

- Self-host the one UI face (D-050) and preload its variable file. No network font at runtime in a desktop app.
- Give the fallback the face's metrics so a late swap moves nothing: `size-adjust`, `ascent-override`, `descent-override`, `line-gap-override`. Generate the numbers (`kit/scripts/font-fallbacks.mjs`, which also writes the `@font-face` rules, `next/font/local` with `adjustFontFallback`, or `capsize`); never hand-tune them.
- `font-display: swap` only with a metric-matched fallback; otherwise `optional`.

### 6.3 Unselectable chrome

Chrome text is `user-select: none`; content opts in with `[data-content]`, inputs and `[contenteditable]` (D-094). A drag across a toolbar never highlights it. `kit.css` sets this.

## 7. Refetch keeps data; progress is determinate (D-095)

- Keep the old data on screen during a refetch. The only loading mark is the freshness control in the status slot. Never a spinner over content, never a blanked list.
- Distinguish first load (skeleton) from refetch (nothing visible but the status glyph): pending is only the very first load, for example `placeholderData: keepPreviousData` in TanStack Query, with `ReadState pending={q.isPending}`.
- Show determinate progress whenever the length is known: a `scaleX` bar (`Meter` or a `role="progressbar"`) plus bytes and rate in tabular figures from `fmt.bytes` and `fmt.rate`, updated at most 4 times a second, in a `Figure` that reserves the widest string. A spinner is for unknown length only.
- Live data follows D-153 and `data-display.md` section 7: relative time, last-known-good kept, refresh paused on interaction, one `FreshnessControl` in the header status slot. Data is stale past twice its refresh interval (D-196). A paused view stays still.

## 8. Overlays never push content (D-096)

Banners, toasts and inline errors either overlay or fill a slot that already exists.

- Toast: a fixed layer at `--z-toast`; the stack publishes its height to `--scroll-pad-bottom`. It never inserts into flow.
- Banner: the kit `Banner`, absolute over the canvas top margin (`z-index: var(--z-sticky)`), the D-092 overlay option, with a top scroll pad so anchors are not hidden. The slot is mounted on every screen that can need it and empty while all is well, so the page's top margin already has its height and the banner's appearing moves nothing. It never inserts above the body, and no empty row is reserved above the content for a banner that is usually absent (D-248).
- Chart readout: the `Line` readout is one line over the plot's top margin. At rest nothing sits above the plot, and showing the readout moves nothing, so the chart reserves no readout rows (D-248, D-099). The `Heatmap` keeps one strip of one line above its grid, invisible until a cell is hovered or focused. The number a `Line` falls back to under three points takes exactly the chart height, so the box holds when the data arrives.
- A folding `Segmented` in a toolbar decides from its measured width before paint (a layout effect and a ResizeObserver with `flushSync`), so the bar and the one-button fold are never seen swapping after the first frame, and the folded button keeps the bar's height (a `--space-1` margin) so folding moves nothing. The `ListView` width level (which columns, the status word, the quick slot) is read the same way: settled in the first commit, re-settled before paint on every resize (D-092, D-096).
- Bulk bar: the kit `BulkBar` is absolute over the bottom edge of the list's positioned wrapper (`--z-raised`, the `.s-float` edge and the one float shadow) and appears from 2 selected rows. The list always keeps a strip under its last row (`--lv-reserve`, a control height plus 8), whether the bar is there or not, so the bar never covers a row and its appearing or leaving moves nothing (D-092, D-096). It enters with opacity and 8px of rise and leaves at 0.7 times that. Never a bar that takes a row of the layout while rows are selected.
- Field message: every field that can fail reserves its message line (`Field` does: `.field-message` holds `1lh` empty), so an error fills it instead of pushing the next field.
- Never conditionally render a block between two stable blocks (a "last error" card, an action banner). It has a reserved slot or it overlays.
- Native: snackbars and toasts are overlays by construction; inline errors reserve a line (`minHeight`).

### 8.1 SplitView collapses with zero layout shift (D-233, D-092)

The pane toggle opens and closes the side pane (`shell-and-layout.md` section 11). The canvas may change width; nothing may jump.

- The toggle is icon-only (D-240): it is one fixed box, and only its glyph swaps, so its width never changes and the header never twitches (section 4.5). The open and closed names live in the tooltip.
- The pane keeps its inner width while its track moves: its content is clipped, never reflowed, then unmounted from layout only when the travel ends. Its text does not re-wrap on every frame.
- The canvas keeps its scroll position and its top edge. A chart on it follows section 5: it holds its drawn size during the travel and measures once at the end.
- The saved choice (`storageKey`) is applied before first paint, like `data-nav` (D-094), so a hidden pane never flashes open on load.
- Below lg the pane is an overlay drawer on `--z-drawer`: it never pushes the canvas, which is this section's rule for every overlay.
- Measure the header, the toggle and the canvas's top edge before and after a toggle and require equality within 0.5px `[manual]` (`enforcement.md` section 3, canvas checks).

## 9. FitList: rows measured, hidden count honest (D-097, D-212)

A glance panel shows what fits and ends in one counted row. A primary list scrolls in a named region or virtualises. Row counts come from measurement, never from a constant (rows grow under a larger font, D-055).

Use `FitList` from `kit/components` (`FitList.tsx`). Props: `items`, `row(item, index)`, `noun` (`{ one, other }`, required), `onOpen`, `className`.

- It fills the box its parent gives it and never changes it, so reserve the panel body first (the grid track gives it a height).
- It measures a hidden probe row and observes both the box and the probe, so a font-size change re-fits. The probe always exists, so the row height survives a shrink to zero. It commits the fit before paint, so there is no frame with zero rows.
- The counted row is a row: same height, same hit area, opens the full list, and reads "Nog {n} {meervoud}" ("Nog 12 klussen"; en "12 more tasks"). The noun is required; never "meer" or a bare count (D-212). Whenever the data is longer than what renders, `data-more` carries the hidden count.
- Rows are one uniform height; mixed heights use a scroll region. Never `.slice(0, n)` without the count.
- Primary lists virtualise above 200 rows (`@tanstack/react-virtual` on web with a fixed `estimateSize` and `aria-rowcount`, FlashList on React Native, `List` or `LazyColumn` natively) (D-191).
- Native: `onLayout` gives the box height and the first row's `onLayout` the row height; `LazyVStack`, `LazyColumn` and `FlatList` virtualise by default.

## 10. Dialog size classes and the descender contract (D-098)

- A dialog's size class is fixed at open: `Dialog` takes `size` `sm`, `md` or `lg` (28, 34 and 48rem, emitted as `--shell-dialog-width-sm|md|lg` and capped at `min(Xrem, 100vw - 32px)`, D-067). Content, a tab or a step never changes it.
- A dialog with tabs or steps sets `fixedHeight`: `min(40rem, 100dvh - 32px)` with the body region scrolling (D-192). A dialog without tabs sizes to its content once and then stays.
- Ids, paths and file names truncate in the middle and keep the extension (`fmt.middle`); labels truncate at the end (D-176).

Truncation keeps descenders and stays reachable:

```css
.truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; line-height: 1.4; padding-block: 0.06em; }   /* never below 1.3 */
```

- Keep the full text in the DOM (screen readers read it) and show it in a focus tooltip (D-127). Never `title=`. Never truncate display text (D-055); wrap it.
- Test: for every `.truncate`, `el.scrollHeight <= el.clientHeight` `[manual]`.

## 11. Text resize, spacing and reflow (D-055, D-067)

- Emit type in `rem`; line heights are unitless; rows, controls and tags use `min-height`, never `height` (D-062).
- Under a 200% root size nothing clips, overlaps or forces sideways scroll. Survive the WCAG 1.4.12 override: inject `* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }` and check for clipped text and overflow `[manual]`.
- Reflow at 320 CSS px with no two-dimensional scroll (1.4.10), except a table inside its `data-scroll-x`. This is why floating widths are `min(Xrem, 100vw - 32px)` and why only one bar sticks below 480px of height.
- Fields are 16px under a coarse pointer so iOS never zooms (D-055). Native: Dynamic Type (`relativeTo:`, `@ScaledMetric` for row heights), `sp` on Android, `allowFontScaling` on React Native (D-056).

## 12. Layout-shift hunting checklist

Start with the log from section 1: the `sources` field names the culprit. Then match the symptom.

| Symptom | Usual cause | Fix |
|---|---|---|
| Whole page jumps right or left | scrollbar appears | `scrollbar-gutter: stable` on the region (2) |
| Wrong theme for one frame | theme set in an effect | `theme-boot.js` inline (6.1) |
| Text re-wraps after load | font swap without metrics | metric-matched fallback (6.2) |
| Tab row twitches on select | bold label is wider | `::after` copy (4.3) |
| Number column widens | no reserved width, proportional digits | `Figure` with `reserve` (4.4) |
| Row jumps on hover | actions use `display` | `visibility` in one trail cell (4.2) |
| Button resizes on submit | label swapped or icon slot missing | `Button pending` (4.5) |
| Panel grows when data arrives | skeleton is not a twin | rebuild the twin from the same props (3) |
| Skeleton flashes | no delay, no hold | `useDelayedFlag` 200 and 300 (3) |
| Content below a list moves | list renders zero rows until measured | `FitList` (9) |
| Chart jitters beside a moving sidebar | redraw on every resize tick | freeze during travel (5) |
| Something appears above content | banner or error in flow | overlay or reserved slot (8) |
| Image or avatar pops in | no box | `aspect-ratio` or an explicit size on every image and avatar |
| Off-screen sections jump when scrolled to | `content-visibility: auto` with a wrong estimate | `contain-intrinsic-size: auto <measured>` |
| Header height changes | labelled actions arrive late or tabs fold | the fold depends only on container width (`shell-and-layout.md`) |
| Toast covers the focused field | no scroll padding | `--scroll-pad-bottom` (2) |
| Last row shifts when the fade appears | fade built as padding or a pseudo-element in flow | a `mask-image` only, via `useScrollFade` (2.1) |
| List rows move when one is selected or hovered | the check, status or menu slot is conditionally rendered, or uses `display` | reserved slots and `visibility` (4.2); the selected weight reserved (4.3) |
| The last row hides under the bulk bar | no strip kept under the list | the list always reserves `--lv-reserve` (8) |
| The list jumps when the bulk bar appears | the bar is in flow | an absolute overlay (8) |
| A twin does not match the loaded shape | hand-rolled bars | `KpiTwin`, `ChartTwin`, `lineOf` and the list's row twin (3) |
| Header twitches when the pane toggles | the toggle carries a visible text label whose width swaps | icon-only toggle in a fixed box, name in the tooltip (8.1, D-240) |
| Text on the canvas jumps when the pane closes | pane or canvas reflows during travel | clip the pane, measure the canvas once at the end (8.1, 5) |

Checklist before shipping a screen:

- [ ] The shift log is empty for load, tab switch, hover, loading to loaded, refetch, toast, theme switch.
- [ ] Every async region has a twin or a reserved slot, and the twin is built from the same props.
- [ ] No `display: none` toggles inside a row; no label swaps in a button.
- [ ] Every figure, status and trail has a reserved box; every image and avatar has a size or an aspect ratio.
- [ ] The 1.4.12 override and a 200% root size show no clipping; the layout holds at 320 by 256.
