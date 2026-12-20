# Shell and layout

The shell is the part of the app that never moves: window frame, navigation, header, tab bar, layers. Screens are what changes inside it. Dimensions come from the kit tokens (`--shell-*`, `--gap-*`, `--control-h`, `--row-h`, `--inset`, `--inset-canvas`); never type a number a token carries. The shell itself is `AppShell` in `kit/components/AppShell.tsx` (React DOM: web, Tauri, Electron; D-209); this file is the anatomy and the rules. Stability mechanics (reserved slots, skeleton twins, scroll regions) are in `layout-stability.md`.

## 1. Shell anatomy and dimensions (D-100, D-101)

```
desktop title bar (44, Electron or Tauri only)
+---------+-----------+---------------------------------------+
| sidebar | side pane | header (56): toggle, tabs, status,    |
| 240 or  | (optional)|   actions; over the canvas only       |
| rail 56 | 22rem     +---------------------------------------+
|  .s-1   |  .s-1     | canvas (.s-0): named scroll region,   |
|         | own scroll| sections 48 (32) apart, no boxed text |
|         | composer  |                                       |
|         | pinned    |                                       |
+---------+-----------+---------------------------------------+
                tab bar (56 + safe area, coarse pointer below md)
```

The side pane exists only on a split view (section 11). Without one, the canvas takes the whole width beside the sidebar or rail. The pane runs the full window height beside the rail or sidebar; the header sits over the canvas only.

| Part | Value | Rule |
|---|---|---|
| Sidebar open | `--shell-sidebar` 240 | Default from lg up (D-100) |
| Sidebar rail | `--shell-rail` 56 | Default below lg; the user can open it (D-100) |
| Drawer | overlay on `--z-drawer` | Below md on a fine pointer (D-100, D-104) |
| Header | `--shell-header` 56 | Fixed slots; the same control sits at the same x on every screen (D-101) |
| Title bar | `--shell-titlebar` 44 | Desktop windows only (D-101, D-105) |
| Tab bar | `--shell-tabbar` 56 plus safe area | Coarse pointer below md, at most 4 places plus "Meer" (D-104) |
| Reading column | `--shell-column` 44rem | A column width, not a measure; prose caps at `--shell-measure-prose` 68ch (D-055, D-225) |
| Side pane | `--shell-pane` 22rem | Split view only; a drawer below lg (D-233). On the end edge it is the inspector, resizable from `--shell-pane-min` 18rem to `--shell-pane-max` 40rem (section 12) |
| Page inset | `--inset` | Where text starts in every container; one value per density (D-062) |
| Canvas inset | `--inset-canvas` | `clamp(var(--inset), 5cqi, 64px)`: wide windows breathe, narrow ones keep the density inset (D-230). In compact, the desktop default, `clamp(24px, 2.5cqi, 32px)`: side margins of 24 to 32 (D-253) |

`AppShell` props: `places`, `path`, `onNavigate`, `hrefFor`, `brand`, `title`, `global`, `routeKey`, `children`, `onMode`. It renders sidebar, rail, drawer, tab bar and header from the one registry, decides `data-nav` before paint, plays the body rise on `routeKey`, and reports the mode (`useNavMode`) so the app can lift the `Toaster` above the tab bar. `HeaderSlot` (`slot` `status`, `tabs` or `actions`) and `HeaderAction` put a screen's header content into the fixed slots.

- **Width is never capped.** A dashboard or app canvas fills the width the shell gives it, with the `--inset` gutter. Only reading columns (prose, a settings form, a wizard step) take the measure, aligned to the start edge. Never a centred max-width page: centred islands were ruled "very bad and inconsistent" (D-102, D-225).
- Decide `data-nav` before first paint from the saved choice and the breakpoint, so the sidebar never snaps after load (D-094, D-100); `AppShell` does.
- Surfaces by role (D-228): the body region is the canvas, `.s-0`, the brightest surface. The sidebar, the rail and a side pane sit one step down on `.s-1`, with a hairline only where a pane meets the canvas. `.s-floor` is left for the window background behind the shell. A module on the canvas is `.s-1` too (section 3). Dialogs, sheets, menus, popovers, toasts and the palette stay `.s-float` (D-202). Depth is a surface step, never a shadow (D-040).
- Native: iOS and Android keep their own bars (section 6); the sidebar is a `NavigationSplitView` or `NavigationRail` on tablets and desktop-class windows.

### 1.1 Header and its fold order (D-101)

The header is a row of fixed slots, left to right:

| Slot | Content | Rule |
|---|---|---|
| leading | the pane toggle in a split view; the menu button in drawer mode (then the pane toggle follows it); back where a screen has one; empty otherwise | Icon-only; same x on every screen (D-101, D-240). The sidebar's own toggle is not here: it lives in the sidebar foot |
| title | the screen name, once | Never moves; the screen name lives only here (D-101). Empty on an object view (section 1.2) |
| tabs | up to 4 (D-011) | Follow the title; inline at fold 0 and 1, second row at fold 2 |
| centre | a screen's sub-views as one centred `Segmented`; a `RecordPage`'s sub-views | D-260 item 2; the primary stays at the right |
| status | the freshness control | Not an action, so it does not count toward the 3; its width is reserved even when empty (D-092, D-179) |
| global | palette trigger, account | Fixed positions, not per screen |
| actions | up to 3 (D-011) | Labelled at fold 0; the primary is ink-filled and rightmost (D-012) |

When space runs out the header folds in this order, and the title never moves (D-101):

1. **Fold 0:** labelled actions (icon plus word).
2. **Fold 1:** the same actions as icon-only buttons with tooltips (D-114).
3. **Fold 2:** the tabs drop to a second row under the title.

A `FilterSelect` in the header folds with the actions: from fold 1 it shows its choice ("24 uur") and drops its axis and its filter glyph, so two folded filters never look alike. A count still shows when the filter is set (D-250).

`AppShell` measures the fold (`data-fold` on the header, written and read in a layout effect, so the answer is exact and never waits for React) and CSS does the folding. `HeaderAction` reads the fold through `useFold` (`kit/components/fold.ts`). The fold depends on container width only, never on late data: counts sit in `Figure` boxes with reserved width. The one place the header height changes is fold 2, and only on a user resize. On a coarse pointer the header has at most two rows and the title is never cut (`canon-touch.spec.ts`).

### 1.2 Object view header (D-234)

On an object view (a document, a record, a draft) the header carries no title: the title slot stays empty, because the object's own title leads the content in the display role, under at most 3 meta chips (`ObjectHead`, `states-and-components.md` section 16). Repeating the title in the header is a defect.

- The header's right side is one `ActionCluster`: a quiet frame holding up to 3 related icon actions and the `ObjectSwitcher` (name, a middle dot, the version, a chevron; it opens versions and siblings; only the current version in the list carries a glyph, the check, D-250). Close follows the cluster, then the global slot.
- The cluster replaces the actions slot on this view; the 3-action limit of the table above still holds. Its actions are icon-only, faint ink at rest, accent on hover and focus (`icons.md` section 7.1, D-237).
- The leading slot holds the pane toggle in a split view, or the menu button in drawer mode (section 1.3, section 11).

### 1.3 Toggles (D-240)

Two look-alike toggles never sit side by side, and neither carries a visible word.

- **Sidebar toggle.** Lives in the sidebar foot, centred on the rail, so it keeps one x on every screen. Its tooltip and accessible name are "Zijbalk inklappen" and "Zijbalk uitklappen".
- **Pane toggle.** The header's leading control in a split view, at the pane's edge. Its glyph and place carry it; the name ("Chat verbergen", "Chat tonen") is the tooltip and the accessible name only (`copy.md`).
- **Drawer mode** (below md on a fine pointer): the sidebar is gone, so the menu button leads the header and the pane toggle follows it.
- **End-edge pane (the inspector).** Its toggle sits at the pane's edge beside the global controls, which stay pinned to the far right. Its glyph is `rail` (closed) and `rail-close` (open), the drawn mirror of `sidebar`, never a flipped start glyph (D-240).
- Both are `IconButton`s at the header's 20 size (`icons.md` section 3). A visible text label on either is a defect (`anti-patterns.md`).

## 2. The canvas: space separates, a box is earned (D-102, D-228 to D-230)

The body is one bright canvas, not a stack of boxed panels. Sections stack full width in a single column; one screen answers one question (D-012) and each section has one job.

| Distance | Value | Token |
|---|---|---|
| between sections | 48 (32 in compact) | `--gap-canvas` (D-253) |
| between blocks inside a section | 24 | `--gap-section` |
| section heading above its content | 8 | `--space-2` (heading role) |
| between prose paragraphs | 12 | `--space-3` |
| canvas inset | fluid, at least `--inset`, at most 64 (compact: 24 to 32) | `--inset-canvas` |

- **Box only what has bounds** (D-229). A container is earned by an object with its own edges: a chart, a list, a table, a card that opens something, a message the user wrote, the composer. A text section, a heading with prose and a KPI row are never boxed. A module is `.s-1`, card radius 12, padding `--inset`, no hairline and no shadow (section 3).
- Never a box inside a box. Inside a module, groups are separated by `--gap-*`; a hairline divides list and table rows only, never sections of the canvas (D-102, D-230).
- Put two or three modules in a row only when they are equal in kind and weight, in equal columns (`repeat(n, minmax(0, 1fr))`). Mismatched cards in a mosaic are the layout that was rejected (D-102).
- Container queries decide a section's inner layout, not the viewport, so the same section works in a column, a row, a dialog and a drawer (D-102). `kit.css` defines `.page` (the stacked column, `container: page`) and `.panel` (`container: panel`); equal columns step up at 56rem and 72rem of the page container. Its padding and gaps are the canvas tokens above (`--inset-canvas` and `--gap-canvas`).
- The page region is the named scroll region (`data-scroll="body"`); sections never scroll the page individually. A module body scrolls only if it is a primary list in its own named region (D-090), and it fades its last `--size-fade-edge` where more is waiting (`layout-stability.md` section 2.1).
- Depth is a surface step (section 1), never a shadow. `sm` (40rem) and `xl` (80rem) carry no shell change; inside a section, container queries decide (D-193).

## 3. Panel anatomy and limits (D-011, D-229)

Order, top to bottom: header, key row, tabs, body, action bar. At glance depth the limits are hard and throw in development. They cap the key row and header, not tables or charts at inspect depth.

| Part | Limit | Notes |
|---|---|---|
| Header | title (max 8 words), count in meta ink, up to 3 actions | Min height `--row-h` (D-140, D-011) |
| Key row | up to 4 figures | Frameless: cells `--gap-section` apart, no dividers (D-151, D-231) |
| Tabs | up to 4, most needed first | Labels max 2 words (D-140) |
| Body | one job | Skeleton twin or result face when not ready |
| Action bar | up to 2 actions | The ink primary is rightmost |

This is the **owner** of the limits table; other files point here. Use `Panel` from `kit/components` (`Panel.tsx`):

```tsx
import { Panel, PanelAction, PANEL_LIMITS, Tabs, FitList, ResultFace } from "./kit/components";
```

Props: `id`, `title`, `glyph` (the section's registry glyph, shown bare before the title in the title's ink; every panel title has one, D-259), `count`, `meta` (one quiet phrase beside the title that every figure in the panel shares, such as the comparison basis "vs vorige maand"; said once here, not per cell), `status`, `actions` (max 3), `figures` (max 4, each the `Figure` props), `keyRow`, `tabs` (max 4, each `{ id, label }`), `tab`, `onTab`, `bar` (max 2), `state` (`ready`, `loading`, `empty`, `unreachable`, `unauthorised`, `rejected`), `skeleton`, `result`, `frame`, `children`, `className`, `style`. A `PanelAction` is `{ id, label, glyph, run, kind, disabledReason, pending, keys }` with `kind` `primary`, `secondary`, `quiet` or `danger`. `PANEL_LIMITS` carries the numbers (read from the shell tokens).

`frame` is `"module"` (the default) or `"section"` (D-229):

| `frame` | Renders | Use for |
|---|---|---|
| `module` | `.s-1`, radius 12, padding `--inset`, no hairline, no shadow | A body that is an object with bounds: a chart, a list, a table, a form |
| `section` | no box: the heading role, title 8 above its content, straight on the canvas | Text, a key row, anything that is not an object |

A `section` panel without an explicit `skeleton` renders no generic skeleton twin: the default twin is a stack of row-height blocks that would not match the height of a text section, so a text section keeps its own height while it loads. Pass a `skeleton` that mirrors the section when it needs one (`layout-stability.md` section 3). A `module` panel keeps the default twin.

- **A panel that summarises another screen links to it (D-260).** `link={{ label: "Open Taken", run }}` puts a quiet "Open Taken" with a chevron at the far end of the header. It is navigation, not an action: it is not counted in the 3 header actions and it is not `data-action`. `summary` makes the panel a summary of that screen: a hairline under the header, then at most 3 figures (a `keyRow`, usually a `KpiBand` with captions) and no body, as the reference CRM's Verkoop, Werk and Geld blocks. A summary never repeats the figures of the band above it; it answers what is coming up in that screen.
- A `module` panel's body never shows a scroll track. It hides the track and the scrollbar gutter and fades at the edge instead (`layout-stability.md` section 2.1, D-236, D-250). A `section` panel has no scroll of its own; the canvas scrolls.
- A module never holds another module. A section holds blocks `--gap-section` apart; sections sit `--gap-canvas` apart (section 2).
- Panel emits `data-panel`, `data-key-row`, `data-figure`, `data-tab`, `data-action` and `data-budget` which the proof spec counts against the limits and the word budgets (title 8 words, tab label 2, button 3) `[proof]`. It throws in development; it never throws in production.
- Every non-ready state renders inside the panel body (skeleton twin through `ReadState`, `ResultFace`, `EmptyState`), keeping the panel's box or its place on the canvas. A failing panel never collapses (D-092, D-125). The states and faces are in `states-and-components.md` sections 2 and 3.
- One primary per view, not only per panel: `canon-proof.spec.ts` counts primaries on the screen (D-012).
- Name the depth: a record or inspector overlay declares `data-depth="inspect"` or `"record"`; nothing goes past 3 and Esc goes up one (D-010).
- Native: the same five parts as a `Section` (SwiftUI), a column without `Card` (Compose) or a `View` (React Native); the limits come from `tokens.ts` / `StruqTokens` (`shell.panelLimits` in `tokens.ts`, `StruqTokens.Shell.panelLimits*` in Swift) so they cannot drift.

## 4. The nav registry (D-103)

One list of places feeds the sidebar, the mobile tab bar and the command palette. A place is declared once, with its icon, its one-or-two-word label and its active-state rule. Use `Place`, `isActive`, `visiblePlaces`, `splitTabs` and `assertOneBadge` from `kit/components/nav.ts`; `AppShell` renders all three surfaces from the one list.

Place fields: `id` (stable kebab-case, also the analytics key), `to`, `label` (1 to 2 words, D-140), `icon` (a `GlyphName` resolved through the registry, never imported by screens), `group` (`main`, `tools` or `account`), `tab` (boolean; default: main places are eligible and the first four get a tab, the rest go under "Meer"), `keywords` (palette search only), `hint` (one line, palette and tooltip only), `needsYou` (a count; at most one place carries it), `match(path)` (default: equal to `to` or a prefix of it), `visible()`.

- Keep icon, label and `to` identical on all three surfaces. A place named "Naar de app" in one and "Naar je account" in another is the drift the registry removes.
- Share `isActive`. The active place sets `aria-current="page"`, which also lights the icon accent (`icons.md`).
- The tab bar holds at most `shell.tabbarPlaces` (4) plus "Meer".
- The nav carries at most one count: the `needsYou` badge in the accent, on the place that holds the queue (D-195). `assertOneBadge` throws in development on a second. Where the count sits (D-265): in an open sidebar, the drawer and the Meer sheet it is at the end of its row, after the label; on the rail (a column as wide as the icon) and on the tab bar it sits on the icon's corner, because there is no row end to put it at.
- The palette takes the places plus actions in one key table (D-128; `states-and-components.md` section 12 owns the key table).

## 5. Breakpoints (D-065, D-225)

`sm` 40rem, `md` 48rem, `lg` 64rem, `xl` 80rem. Media queries use rem, so they follow the browser's text size. Container queries handle everything inside a panel.

| Width | Navigation | Menus and popovers | Header |
|---|---|---|---|
| below md, coarse pointer | tab bar (section 6) | sheets (D-104, D-225) | folds early; title never moves |
| below md, fine pointer | drawer (D-100) | popovers stay | same fold order |
| md up to below lg | rail 56, can be opened (D-100) | popovers | same fold order |
| lg and up | sidebar 240, can collapse to the rail | popovers | labelled actions |
| sm, xl | no shell change (D-193) | | |

- Sheets replace popovers and menus on a coarse pointer below md, never on width alone. A narrow desktop window keeps its popovers and gets the drawer, so it keeps its pointer idioms (D-104, D-193, D-225).
- `useSheetMode()` from `kit/components/util.ts` is the one test (coarse pointer and `max-width: 47.999rem`). `Menu`, `Popup` and `FilterSelect` use it; never write the query in a screen.

## 6. Mobile tab bar and platform bars (D-104)

- A bottom tab bar of at most 4 places plus "Meer", 56 tall plus the safe-area inset. Each place is an icon (24) over a one-or-two-word label (D-114); the label is always visible. `canon-touch.spec.ts` checks the count and that every tab is at least 44 `[proof]`.
- Each tab is at least 44 wide and the full bar height (D-063). The active tab follows D-122: ink label at weight 500 (width reserved, `layout-stability.md` 4.3) and the live icon accent.
- "Meer" opens a sheet listing the remaining places from the registry, in registry order.
- Never the same component as the sidebar: rail and tab bar are different shapes for different postures (D-104).
- Below 480px of height only one bar sticks: the header stays and the tab bar hides (D-067, D-190).
- **Native defers to the platform bar** (D-104, D-106): iOS `TabView` (UITabBar, 49pt, system material under iOS 26), Android Material `NavigationBar` (80dp). Do not re-skin them to 56. The canon supplies the places, labels, icons and the "Meer" content; the platform supplies height, indicator and motion. React Native uses React Navigation bottom tabs styled only through colour tokens. Predictive back, push and present transitions stay system-timed (D-106).

## 7. Desktop windows (D-105)

`platforms.md` section 6 owns the window rules: minimum bounds (390 by 480, D-194) and restored bounds validated against the attached displays, tray apps hide on close, overlay windows never take focus, real caption buttons so Windows 11 snap layouts work, a 44 title bar with drag regions whose interactive children opt out, and the window background set from `tokens.ts` before the window shows (D-094). The main process reads colours from the generated `tokens.ts`; it never types one.

## 8. The z-scale and layering (D-066)

Every layer is a named token. A raw `z-index` is a `canon-check` failure (`raw-z`).

| Layer | Token | Notes |
|---|---|---|
| content | `--z-base`, `--z-raised` | |
| sticky bars in a region | `--z-sticky` | table headers, overlay banners |
| header, sidebar | `--z-header`, `--z-sidebar` | |
| drawer | `--z-drawer-scrim`, `--z-drawer` | scrim is one below its panel |
| sheet | `--z-sheet-scrim`, `--z-sheet` | |
| dialog | `--z-dialog-scrim`, `--z-dialog` | |
| palette | `--z-palette-scrim`, `--z-palette` | |
| confirm takeover | `--z-takeover-scrim`, `--z-takeover` | the full-screen heavy confirm (D-267); above dialog and palette, below the toast so a result still shows |
| toast | `--z-toast` | above dialogs, the palette and the takeover |
| popover, menu | `--z-popover`, `--z-menu` | above dialogs, so a select inside a dialog opens on top |
| sheet standing in for a menu | `--z-sheet-menu-scrim`, `--z-sheet-menu` | takes the popover layer (D-066) |
| tooltip | `--z-tooltip` | always on top |

- Each scrim is exactly one below its panel, so a panel's own children never sit under its scrim.
- Overlays portal to one root at the end of `<body>`; the shell is `isolation: isolate` so its internal `z-index` values never interleave with overlays. The kit's overlays do this.
- Never invent a layer by adding 1 to a token in a component; add a token to `tokens.json`.
- A select, menu or popover opened inside a dialog uses `--z-popover`; on a coarse pointer below md it becomes a sheet on `--z-sheet-menu`, still above the dialog.

## 9. Still chrome on navigation (D-079, D-226)

Navigation moves nothing but the body. The shell, sidebar and header stay put; the incoming body enters at the surface duration (240) with the page-body preset (6px rise and fade, `variants.pageBody` in `motion.ts`); the outgoing body leaves with opacity only in the micro exit (80ms), in the same box (D-172). `AppShell` does this from `routeKey`; the first frame is still (`initial={false}`, D-075). The numbers and curve names are in `motion.md`; never write a duration or curve in a component.

- The body region is `position: relative` so the leaving body can be held in place.
- Never animate the header title or the sidebar on a route change. Under reduced motion only the opacity crossfade remains, at 120ms (D-081).

## 10. Density modes and hit areas (D-062, D-063, D-224)

The values and the density attribute are owned by `tokens.md` section 9; the choice is app-wide (one setting for the whole app, never per screen, D-224), set before first paint by `kit/theme-boot.js`, and a coarse pointer forces touch (the density control is hidden there, D-214).

- Rows and controls use `min-height`, never `height`, so larger text grows them (D-062, D-055).
- Hit areas are at least 24px (web, fine pointer), 44px (web, coarse), 44pt (iOS), 48dp (Android). A control may look smaller than its hit area; space adjacent targets so hit areas do not overlap (D-063). `platforms.md` section 3 has the per-platform technique; on web a transparent `::before` with `inset: -Npx` or padding does it, and `--target-coarse-min` is the coarse floor.
- Row actions stay visible on touch (D-092).

## 11. Split view with a side pane (D-233)

A screen with a working list or conversation beside an object puts the list in a side pane and the object on the canvas: a thread beside a document, an inbox beside a message, a queue beside a record. Use `SplitView` from `kit/components`.

Props: `pane` (the pane's content), `paneNoun` (the word the toggle's tooltip uses: "Chat", "Inbox"), `open` and `onOpenChange` (controlled), `defaultOpen` (uncontrolled), `storageKey` (where the choice persists), `children` (the canvas).

- **Placement.** The pane is `--shell-pane` (22rem) wide, `.s-1`, full window height beside the rail or sidebar, with a hairline only on its canvas edge. The header sits over the canvas only (section 1).
- **Toggle.** The header's leading control, icon-only (D-240): the glyph and its place at the pane's edge carry it. Its name is the tooltip and the accessible name, "Chat verbergen" when open and "Chat tonen" when closed, built from `paneNoun` (`copy.md`); it is never visible text. The choice persists under `storageKey`; a user who hid the pane finds it hidden on the next visit. The sidebar's own toggle sits in the sidebar foot, not beside it (section 1.3).
- **Below lg** the pane is a drawer over the canvas on `--z-drawer`, opened by the same toggle (in drawer mode the menu button comes first); the canvas never reflows to make room (D-100, D-233).
- **Inside the pane** its own named scroll region holds the content, with the scroll edge fade (`layout-stability.md` section 2.1); its composer or footer is pinned below the region. The pane never scrolls the canvas and the canvas never scrolls the pane (D-090).
- **Collapsing shifts nothing on the canvas** beyond its own width change: see `layout-stability.md` section 8.1.
- One pane per screen. A second pane, or a pane inside a dialog or sheet, is a different screen.
- `side="end"`, `resizable` and `narrow="none"` turn the pane into the inspector of a working surface: section 12.
- Native: a `NavigationSplitView` (SwiftUI) or a list-detail pane (Compose and React Native, tablets and desktop-class windows); the pane is a push or a sheet on a phone. Specs only (D-209).

## 12. The working surface: a list with an inspector (D-254, D-253)

An app whose job is working through items (orders, tickets, files, tasks, people) opens on a list with an inspector, like Linear, Mail or Finder: a toolbar on top, a full-height list on the left, the selected item's detail in a pane on the right. A new app's home screen is this pattern; a dashboard grid is a second screen, not the default. The empty, airy first build is what this prevents: the fullness comes from the working surface, not from padding (D-253).

```
+---------+------------------------------------+---------------+
| sidebar | header: title, freshness, global   | pane toggle   |
|  .s-1   +------------------------------------+ inspector     |
|         | toolbar: title, count, filters,    | .s-1, hairline|
|         |   actions (primary last)           | title, menu   |
|         +------------------------------------+ detail scrolls|
|         | list header (sort) / rows (36)     | in its own    |
|         | scrolls inside its box             | region        |
|         |        [ bulk bar floats here ]    |               |
+---------+------------------------------------+---------------+
```

Use `ListInspector` from `kit/components` (`states-and-components.md` section 13 has its props). It composes `SplitView` (`side="end"`, `resizable`), `ListView`, `BulkBar` and the one action registry (`interactions.md` section 18).

| Part | Rule |
|---|---|
| Toolbar | Title in the heading role (at most 8 words), the count in meta ink, the filters (`FilterSelect`, a search field), then the screen's own actions: at most 3 (`PANEL_LIMITS.headerActions`), the one ink primary last at the far right, the rest in a "Meer acties" menu (D-011, D-012). A hairline below. Nothing in it changes size when the selection does. A `Segmented` among the filters shows every segment while they fit, and becomes one menu button naming the current choice only when they truly do not; the search field shrinks to its minimum first, and the toolbar's height is the same either way |
| List | Fills the height under the toolbar and scrolls inside its box; the column header stays put above the scroller; rows are one fixed `--row-h` high (36 in compact); the check slot, the status slot and the row menu button slot are reserved. Columns carry a priority: the list measures its own width and drops priority 3, then 2, then the quick slot and the status word, in that order, until the rest fits (`states-and-components.md` section 13, "Narrow lists"), so opening the inspector narrows the columns, not the page (D-102); the title column always keeps its readable minimum |
| Inspector | On the canvas's end edge: `--shell-pane` (22rem) wide by default, `.s-1`, full window height, a hairline on its canvas edge. The user drags its inner edge, or uses the arrow keys, Home and End on the handle, between `--shell-pane-min` and `--shell-pane-max`; the width is remembered under `${storageKey}:w` and a double click resets it. It scrolls in its own region and never scrolls the canvas (D-090) |
| Inspector content | One row selected: its detail under the row's name, with the row's actions in a menu button. Nothing selected: one empty line, "Kies een item om de details te zien". Several selected: the count and the names, then "Nog n items" (never a silent slice, D-097), or the caller's own summary |
| Toggle | Icon-only, at the pane's edge beside the global controls (section 1.3). The open choice persists under `storageKey`; Enter on a row reopens a hidden pane and puts focus on its title |
| Narrow (below lg) | No drawer. A click on a row opens the same detail in a `Sheet` (D-104, D-162); the list keeps the full width |
| Banner | One line for a whole-screen failure sits between the toolbar and the list while the rows keep their last data (D-251). `// canon-gap: this strip adds its own row when the banner appears, so it can move the list; the canvas banner of section 2 overlays instead` |

- **Open filled.** Start with a row selected (`initialSelection="first"`, or the id a link asked for) so the first frame shows a working surface, not an empty pane. A user's own choice always wins.
- **The body does not scroll.** The surface asks the shell to fill (`data-fill` on the body: no padding, no body scroll), and the list and the inspector scroll in their own named regions with the edge fade (`layout-stability.md` section 2.1). The canvas rhythm of section 2 (sections 32 apart, side margins 24 to 32 in compact) applies to the screens that are not a working surface.
- **When a dashboard grid is right instead.** When the question is "is everything fine, and how is it trending" (glance depth: a few figures and charts) the screen is a dashboard and follows the canvas rules of section 2. When the question is "what must I do with these items" the screen is a list with an inspector. An app can have both: the list is home and the dashboard is "Overzicht". A dashboard grid as the home of an app that is mostly about working through items is the empty first build that was rejected (`anti-patterns.md`).
- **No always-on bar at the bottom of the shell (D-257).** What such a bar would carry lives where it already belongs: the sync state is the header's `FreshnessControl` (`data-display.md` section 7), counts sit in the toolbar and the sidebar, and the last action and its undo are the undo toast (`interactions.md` section 18). Only the bulk bar floats at the bottom, and only while two or more rows are selected.

### 12.1 Compact on desktop (D-253)

A fine pointer starts in compact density: controls 32, small controls 28, rows 36, sections on the canvas 32 apart, canvas side margins `clamp(24px, 2.5cqi, 32px)`. Touch and phones keep their larger targets (controls 44, rows 48) and a coarse pointer forces them. A stored density choice always wins, and comfortable is a setting, never the starting point. The values are in `tokens.md` section 9; `kit/theme-boot.js` decides before first paint, and `useAppearance()` from `kit/components/appearance.ts` is the one place a settings screen reads and writes theme, density and motion (it does nothing for density on a coarse pointer).

## 13. An overview that scrolls, and settings with a section list (D-260)

**An overview may scroll inside its canvas (D-260, 8).** The shell never scrolls; the canvas is the one scroll region (D-090). A figures page is allowed to be longer than the window when every block earns its place, as the reference CRM's is: the order is the question, then the evidence. Eight figure tiles in 4 x 2 (`data-display.md` section 4.1), the main chart with its target and its result caption, a ranked list beside it, the breakdowns, the summary panels that open other screens (section 3), then the feed. The grid is 12 columns in three tiers by the canvas width (a container query on the canvas, never the viewport): one column, then pairs from 48rem, then the wide arrangement from 60rem. A `FitList` needs a box with a height of its own, and a page that scrolls has no row to stretch it into: give it a height counted in rows, or, beside taller panels, size containment (`contain: size`) so the row's height comes from the others (`scaffold/SCAFFOLD.md`, "Size an overview list"). A working-surface screen (section 12) is the opposite case and still never scrolls its body.

**Settings have a section list beside grouped cards (D-260, 5).** `SettingsLayout` (`kit/components/SettingsLayout.tsx`) is a list of sections on the left, each with its registry glyph (D-259), and the active section's cards on the right; on a page narrower than 40rem the list is one scrolling strip above the cards. It is a vertical tablist: one section shows at a time, arrows move, Home and End jump. A card is `SettingsSection card glyph label`: its glyph and title, a hairline, then rows. A row is `SettingsRow`: a strong label with one muted line under it on the left, the control on the end edge (a Switch, a Segmented, a field with its button, a danger-ink Verwijderen). Group by what a person would look for: Algemeen, Weergave, Meldingen, Gegevens, Sneltoetsen. The pair stops at 72rem so a label and its control never sit a screen apart. Without `card` a section still sits straight on the canvas (D-239) for a single-column settings page.
