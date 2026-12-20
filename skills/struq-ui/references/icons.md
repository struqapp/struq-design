# Icons

One family: `@struq/icons` (D-110). Recognition is the point: one meaning has one glyph, one tone, one word and one position everywhere (D-013). Screens never choose an icon and never import one: they pass a glyph name, or ask the meaning registry (`culture.md` section 2, `kit/meanings.ts`). Only `kit/components/glyphs.tsx` imports `@struq/icons` (D-211, D-227). Icon motion is off in chrome (D-112) and the accent shows only on the control being acted on (D-111). The kit is React DOM; native gets sizes, tones and the export in section 11 (D-209).

## 1. The family, install, import (D-110)

`@struq/icons` v1.3.0: 235 icons on a 24 grid, stroke 2, round caps and joins, drawn at Lucide's weight so it drops in where Lucide was. Peer deps: `react` 18 or newer (19 passes `ref` to the `<svg>`); `motion` only for the draw-in entry, which the canon does not use (section 5).

```sh
npm install @struq/icons
```

```tsx
// once, in the app root, in this order
import "@struq/icons/icons.css";    // base rules and motion (motion only plays when an icon asks for it)
import "@struq/icons/states.css";   // one tone at rest, accent live on the control being acted on
import "./kit/icons.css";           // the canon mapping (section 2)
// NEVER: "@struq/icons/tokens.css" or "@struq/icons/tokens-neutral.css"
```

- **Never** import a drawing from `@struq/icons` in a screen or component outside `kit/components/glyphs.tsx` (`canon-check` `direct-icons` `[check]`). The package barrel is named PascalCase and tree-shakeable; `glyphs.tsx` imports by name from it.
- **Never** import `@struq/icons/tokens.css`: its accent is Struq flame, not the app accent (D-110).
- **Never** import `@struq/icons/tokens-neutral.css` either: it sets `--icon-accent-live` to `currentColor` and would flatten the canon accent echo (D-111, D-203). This file is exported by the package but absent from the export list the brief carried.
- Other forms: `./catalog.json` and `ICON_CATALOG` for pickers and search tags (Dutch and English), `./sprite.svg` and `./svg/*` for non-React, `./iconify.json` (prefix `struq`) for Vue, Svelte, Astro and Tailwind plugins, `./lucide` for a one-line migration from `lucide-react`.

Package props (there is no `tone` prop; tone comes from CSS). The kit `Icon` exposes only `glyph`, `size` and `motion`, so the banned ones cannot be passed:

| Package prop | Canon use |
|---|---|
| `size` | A canon size token through `Icon size` (section 3) |
| `animate` | `"none"` everywhere in chrome (the package default is hover, so only `Icon` renders icons). `"hover"` only on a standalone icon button (D-112). `"draw"` not used. A `loader` keeps its loop |
| `label` | Never in app screens: it renders an SVG `<title>`, a native tooltip, which D-127 and D-203 ban. Use `aria-label` plus the kit tooltip, or an `sr-only` word |
| `color`, `accentColor` | Never: they colour a whole icon and beat `states.css` (D-111) |
| `strokeWidth`, `absoluteStrokeWidth` | Never (D-113) |

Kit wrapper: `Icon` in `kit/components/Icon.tsx`.

```tsx
import { Icon } from "./kit/components";
<Icon glyph="search" size="md" />          // glyph: a GlyphName from kit/meanings.ts; size: xs, sm, md, lg, xl or 2xl; motion: opt-in
```

A glyph name is one of `PACKAGE_GLYPHS` (drawn by the package) or `SHAPE_GLYPHS` (drawn inline, section 9). An unknown name is a type error.

Counts differ between the package's own docs. The catalog (`catalog.json`) holds 158 icon, 62 glyph and 15 status icons (235). The tiers picture in the package README still shows the 1.0 counts (118, 50 and 14). Trust the catalog.

## 2. Mapping the package to canon tokens (D-110)

The package paints from `--icon-base`, `--icon-accent` and `--icon-accent-live`, each with a `currentColor` fallback. `kit/icons.css` maps them (copy it with the kit; it never imports the package token file). It: sets `--icon-base` to `currentColor`; sets `--icon-accent` to the base at rest; keeps the accent as the on-fill colour inside `[data-fill]`; lights the accent on the control being acted on (hover on fine pointers only, `:focus-visible`, `[data-highlighted]`, and the state attributes below); sets the loader to `--dur-loop` (the package default is 1s); forces `animate="none"` inside menus, lists and nav; and under `[data-motion="reduced"]` removes icon transitions and turns the loader into an opacity breathe (D-173, D-203).

- Why `currentColor`: an icon takes the ink of its control (`--ink-muted` at rest, `--ink` when selected or hovered, `--ink-disabled` when disabled), so contrast, theme and forced colours follow the text with no per-icon colour.
- `states.css` then sets the accent part to the base at rest, and to `--icon-accent-live` on hover, `:focus-visible`, `[data-highlighted]`, `aria-current`, `aria-selected="true"`, `aria-pressed="true"`, `aria-checked="true"`, `aria-expanded="true"`, `data-state="active|on|checked"` and `data-active`. Components must set these attributes (`states-and-components.md`), or the accent never lights.
- `--icon-accent-live` is the accent mark at 3:1 on every surface (D-026). It is the one sanctioned echo of the accent besides the needs-you mark (D-025).
- The canon loop is `--dur-loop` (1400ms); loaders are the only loop (D-071, D-077).

## 3. Tiers and sizes (D-064, D-110)

| Tier | What | Tone | Motion |
|---|---|---|---|
| `icon` | two-tone: a base plus one accent part (15 to 40% of the ink) | base follows ink; accent at rest equals base | package hover motion, off in chrome |
| `status` | one tone, set by the host's `color` | the meaning's tone (section 4) | none (except `loader`) |
| `glyph` | one tone, small controls (chevrons, close, more, grip, sort) | ink of the control | none |

Sizes are the six tokens `--icon-xs` 12, `--icon-sm` 14, `--icon-md` 16, `--icon-lg` 18, `--icon-xl` 20, `--icon-2xl` 24 (D-064). The kit defaults below are not decisions; change them only in `tokens.json`.

| Where | Size | Tier |
|---|---|---|
| Inside tags, counts, keycaps | 12 | glyph, status |
| Beside meta text | 14 | status, glyph |
| Button label, row lead, menu item, field | 16 | icon, status |
| Sidebar nav, icon-only button | 18 | icon |
| Header leading slot, header action cluster, palette result | 20 | icon |
| Meta-line action under a turn (copy, edit, retry, more) | 16 | icon |
| Tab bar, empty state, result face | 24 | icon, status |

- **Do** keep the icon slot a fixed box (`inline-size` and `block-size` equal to the size) so late swaps never shift (`layout-stability.md` 4.1, 4.5). `.sqi` already sets `flex-shrink: 0`.
- **Do** align an icon to the first text line with a slot `block-size: 1lh`; gap to the label is `--gap-control` (8).
- The package says its grid reads sharpest at 16, 20, 24, 32, 48. 12, 14 and 18 are canon sizes for dense rows (D-064) and are fine for glyph and status tiers; check an icon-tier icon at 12 against its recognisability before using it there.
- **Never** a fixed `width` in CSS on an icon; the `size` prop is the one source.

## 4. Colour at rest and when live (D-111)

- **At rest** an icon is one tone. A screen of icons stays calm; colour only ever means "look here" (D-014).
- **Live** means the accent part takes `--icon-accent-live` on hover, keyboard focus, a highlighted menu item, and the control that is current, selected, pressed, checked or expanded. Nothing else.
- **Never** colour a whole icon with a token (`color="var(--accent)"`). Never the accent as a status tone (D-025).
- **Status tier icons** take the tone of their meaning through `color` on the host; the glyph is always from the status tier in its solid tone (D-029):

```css
[data-tone="ok"] { color: var(--ok); }        [data-tone="warn"] { color: var(--warn); }
[data-tone="danger"] { color: var(--danger); } [data-tone="info"] { color: var(--info); }
[data-tone="muted"] { color: var(--ink-muted); } [data-tone="accent"] { color: var(--accent); }   /* needs-you only (D-025) */
```

- **Do** pair the glyph with its word when there is room; otherwise the word goes in the tooltip plus an `sr-only` span (D-029). Healthy shows nothing but an `sr-only` word (D-014).
- **Do** use `--ink-disabled` for a disabled control's icon; `states.css` already stops the live accent on disabled hosts.

## 5. Hover motion: off by default (D-112)

- **Off by default.** Every canon `Icon` passes `animate="none"` (section 1). Nav, tabs, menus, the palette, rows and toolbars never animate icons.
- **On only** for a standalone icon button under a fine pointer, opt-in with `motion` on `IconButton` (section 7). The package also plays its motion on `:focus-visible` and `[data-highlighted]`, which is why menus and lists must stay at `"none"`: moving through a menu with the arrow keys must not animate every row.
- **Limits when on** (the package validator holds its own icons to them): 200ms on `ease-icon` (`--dur-icon`, `--ease-icon`), at most 2px of travel, at most 30 degrees of rotation, scale 0.8 to 1.2, keyframes at most 400ms, played once, never on load, on a timer or in a loop.
- **Reduced motion** (D-081): `icons.css` wraps every rule in `prefers-reduced-motion: no-preference`. It does not read the app's `data-motion="reduced"`, so `kit/icons.css` adds the rule in section 2.
- **Draw-in** (`StruqIconDraw` from `@struq/icons/draw`, client component, needs `motion`): not used by the canon. D-075 keeps the first frame still, and empty states never draw in (D-205).
- **Chevron state change.** The package SPEC says a source never rotates at runtime (one source per direction), but a disclosure chevron may rotate 90 degrees with a `transform` over `--dur-control` on `--ease`. It is the one runtime rotation allowed (D-205, D-071, D-077).

## 6. Bans (D-113)

- **Never** override stroke width: no `strokeWidth` prop, no CSS `stroke-width` on `.sqi`. Struq once shipped 2.2 and 1.75 on active and inactive; it reads as drift.
- **Never** an icon on a filled box, tile, square or tinted circle (D-113, D-243; the ruling is "never do that"). An empty-state icon is bare, 24, `--ink-muted`, and a glyph sits on the surface it belongs to. `canon-check` `icon-tile` fails a class list that pairs a glyph or icon wrapper with a surface class (`s-0` to `s-3`, `s-float`) `[check]`; a tile built from other CSS is `[manual]`.
- **Never** a decorative icon where the words already say it (a heading, a list row, a card title). Icons appear at four places only: nav destinations, entity kinds, status, and actions (a button carries an icon plus its one-line label, D-114). A `Menu` row or `Button` `glyph` is optional for this reason: leave it out where it adds nothing and keep the empty slot so labels align. In the object switcher only the current version carries a glyph (the check); older versions have none (D-250). A panel title and a KPI label carry their entity glyph (D-259, section 8).
- **Never** AI tells: `Sparkles`, `Zap`, `Wand`, `Bot`, `Robot`, emoji. `sparkles` and `zap` exist in the package and are banned in app UI: `canon-check` `banned-glyph` fails the names and `banned-icons` fails other icon libraries and the package token files (D-203, D-227) `[check]`. Emoji as an icon is `[manual]`.
- **Never** `data-icons="live"` (accent always on) or `data-icon-hover="force"` outside the proof spec `[manual]`.
- **Never** a second icon library. A glyph the set lacks is drawn in the icon factory behind `@struq/icons`, never borrowed (D-115).
- **Never** a native `title=` for an icon's name (D-127).

## 7. Icon-only controls (D-114)

An icon-only control carries an accessible name and a tooltip with the name and its shortcut. A text button carries an icon plus a one-line label. The sizes and hit area follow the density (D-062, D-063).

Kit: `IconButton` (`kit/components/IconButton.tsx`). Props: `glyph`, `label` (required: it is the accessible name and the tooltip), `keys`, `size` (default `lg`), `motion` (opt-in hover motion, fine pointer only), `pressed`, `fill` (`primary` or `danger`), `disabledReason`, plus the button attributes. `Button` (`Button.tsx`) takes an optional `glyph`: without one it keeps an empty `.glyph-slot`, so a text button always has its icon slot and pending never shifts it.

- `label` is required in the type, so a missing one is a compile error. A `<button>` whose only child is a bare icon is not caught by `canon-check` (`[manual]`): use `IconButton`.
- Tooltips are Radix-only on web (D-127); touch shows the label on long press.
- Top-bar places and window actions use icon plus word, because an icon alone was guessed at (an operations dashboard). Below the fold width the word drops and the tooltip takes over (`shell-and-layout.md` section 1.1).

### 7.1 Quiet chrome (D-237, D-111)

Chrome stays quiet so the content leads. Two places carry it: the header's action cluster (`ActionCluster`, `shell-and-layout.md` section 1.2) and the meta line under a conversation turn (the meta line `Turn` draws, `states-and-components.md` section 16).

| Part | Size | Rest ink | Hover and focus |
|---|---|---|---|
| Header cluster action | 20 (`--icon-xl`) | `--ink-faint` | the accent part goes live (`--icon-accent-live`, section 4) |
| Meta-line action | 16 (`--icon-md`) | `--ink-faint` | the same |

- These actions are icon-only, so each is an `IconButton` with a `label` and a tooltip (section 7). The hit area still follows the density (D-063); a 16 icon sits in a 24 hit area on a fine pointer and 44 on a coarse one.
- Faint at rest is the whole hierarchy: size and ink tier, no boxes, no hairlines around single actions. The cluster itself has one quiet frame, not one per action.
- A canvas uses weight 500 at most (D-053; figures are 500 too, D-247), so emphasis comes from size and ink tier rather than bold.
- Contrast: `--ink-faint` still meets 3:1 as a non-text control (WCAG 1.4.11); do not step down to `--ink-disabled` for anything that works.
- D-237 settles the split: the cluster and meta-line actions are icon-only, and a screen's own actions in the header actions slot keep their labels at fold 0 (D-101, D-114). The pane toggle and the sidebar toggle are icon-only too (D-240): the name lives in the tooltip and the accessible name, never as visible text.

### 7.2 Theme and density (D-249)

- The theme choice is icon-only: a `Segmented` with a glyph on every option, `theme-auto`, `theme-light`, `theme-dark`. "Systeem", "Licht" and "Donker" are the tooltip and the accessible name, never visible text.
- The density choice is icon-only the same way: `density-compact` (four tight rows) and `density-comfortable` (two airy rows), with "Compact" and "Ruim" as the tooltip and the accessible name.

## 8. Glyph names and the registry (D-013, D-115, D-211)

Screens import no icon, tone or word. They ask the registry. `culture.md` section 2 owns the registry (the Meaning fields, `createRegistry`, `kitMeanings`, the injectivity rules and how an app adds meanings); this section is the glyph side.

Kit: `Mark` renders a registry meaning (glyph, tone, word, slot); `StatusGlyph` renders one glyph in a reserved status slot; `useMeaning(id)` reads a meaning; `RegistryProvider` gives the app's registry to every component (`kit/components/StatusGlyph.tsx`, `RegistryProvider.tsx`). `Mark` props: `meaning` (a kebab-case id such as `needs-you`), `showWord`, `registry`, `size`. `StatusGlyph` props: `glyph`, `size`, `tone`. A Meaning's `glyph` is a `GlyphName`; its tone is `neutral`, `ok`, `warn`, `danger`, `info`, `accent` or `muted`.

- **Every glyph of the package is registered** (235, `PACKAGE_GLYPHS` in `kit/meanings.ts`, drawn by `kit/components/glyphs.tsx`), so an app never edits the kit to use `package`, `mail`, `credit-card`, `download`, `receipt`, `file-pdf`, `cart`, `customer` or the rest. Registering a glyph only makes it available: the registry rules are unchanged, one meaning has one glyph and a glyph and tone pair belongs to one meaning. List the names from the app root with `node src/kit/scripts/glyphs.mjs` (grouped; add a word to filter: `glyphs.mjs betaling`); after upgrading `@struq/icons`, `glyphs.mjs --check` says what drifted and `--write` regenerates the two kit files. Nothing else imports `@struq/icons` (`direct-icons`, `[check]`).
- **A glyph the package lacks is drawn in the icon factory behind `@struq/icons` and ported, never borrowed** from another family or approximated with a near one (D-115). Mark the spot `// canon-gap: <what>` until the factory has it. Pick by meaning, not by look: `refresh` reloads data, `retry` answers a failure ("Opnieuw proberen"), `restore` brings back what was archived, and `refund` is money going back to a customer. A pane on the end edge toggles with `rail` and `rail-close`, the drawn mirror of `sidebar` and `sidebar-close`, never a flipped start glyph (D-240).
- **A heading that names a status uses the status's own word.** A section called "Te verzenden" over the orders in that status reads the word from the registry, never a second string: `wordOf("to-ship")` (or `useWord("to-ship")` in a component; both are exported from `kit/components`) gives the word in the current locale, and `glyphOf("to-ship")` (`useGlyph`) its glyph, for a `Panel` `glyph` and `title`. An alias needs its own word (the registry is injective), so `wordOf` follows the alias to the app's word, not the kit target's. Never retype the word, and never `Mark` for a heading (a `Mark` is the status of a row, not the name of a section).
- **An app's own word for a kit status is an alias** (`aliasOf`), not a copy. A shop calls `done` "Bezorgd": `delivered: { aliasOf: "done", word: { nl: "Bezorgd", en: "Delivered" }, sr: { nl: "De bestelling is bezorgd", en: "The order was delivered" } }` inside `defineMeanings`. Only `word` and `sr` are required; the kind, glyph, tone, slot and quiet flag come from the target (an app meaning, a kit meaning, or an alias of one). `Mark` renders it with the target's glyph and tone and its own word, under `data-meaning="delivered"` and `data-alias="done"`. Because it has its own word and its target's look, it is exempt from the glyph and tone pair check but not from the word check: two words never collide (`validateRegistry`). Giving an alias a different glyph or tone is a new meaning, and `validateRegistry` says so.
- The registry is injective: no glyph and tone pair, no word and no id maps to two meanings. `registry.validate()` returns the problems; a unit test must assert it is empty `[manual]` (no gate calls it). The proof spec crawls `[data-meaning]` on every fixture route and requires one (glyph, tone, word) per meaning app-wide `[manual]` until a proof test is added.
- Two meanings differ by glyph, never by tone alone: stale is `history` and polled is `clock`, so "Verouderd" and "Bijgewerkt" read apart in greyscale (D-250). `validateRegistry` checks the glyph and tone pair only, so a glyph shared across two tones is caught by eye `[manual]`.
- Use the same word everywhere: the reference CRM had one glyph for three meanings and an operations dashboard had three words for "unknown". Both are recognition failures.
- The three failures use `offline` (unreachable, tone `warn`), `lock` (unauthorised, `warn`) and `blocked` (rejected, `danger`) from the registry (D-197); empty uses `inbox` in `muted`. Registry kinds are status, entity, place and action (D-170).
- **Every KPI label and every panel title carries a glyph** (D-259): the metric's or section's entity glyph from the registry (D-221), the same one the nav and the palette use for that thing. It sits bare before the words, in the label's own ink, at the size of the text it leads (`sm` for a KPI label, which is meta text; `md` for a panel title, which is heading text), never on a tile (D-243). `KpiCell.icon` and `Panel` `glyph` (and `KeyFigure.icon`) carry it; the slot stays when it is empty so the text does not move, and a missing one warns in development. A label with no registered glyph gets one registered, never borrowed and never repeated for a second meaning.
- A threshold line on a chart ends in a status glyph (`warning` for warn, `error` for danger), so the line never rests on colour alone (D-248).
- The word column is Dutch-first (D-143, D-140: one or two words); an English build swaps the words, never the glyphs.

### 8.1 The glyphs the package has (235)

Run `node src/kit/scripts/glyphs.mjs` for this list with an optional filter. The kit also draws six status shapes itself (section 9). Names are kebab-case; the pictogram of each is in the package catalogue.

- **Actions** (31): `bookmark`, `check`, `close`, `copy`, `delete`, `disconnect`, `edit`, `heart`, `hide`, `link`, `minus`, `paste`, `pin`, `plus`, `printer`, `redo`, `refresh`, `replace`, `retry`, `save`, `search`, `selection`, `share`, `show`, `skip`, `star`, `swap`, `undo`, `unpin`, `zoom-in`, `zoom-out`
- **Navigation** (26): `adjust`, `arrow-down`, `arrow-left`, `arrow-right`, `arrow-to-end`, `arrow-up`, `chevron-down`, `chevron-left`, `chevron-right`, `chevron-up`, `chevrons-left`, `chevrons-right`, `chevrons-up-down`, `collapse`, `enter`, `expand`, `external`, `home`, `log-in`, `map-pin`, `menu`, `more`, `more-vertical`, `settings`, `shortcuts`, `sign-out`
- **Layout and views** (22): `columns`, `dashboard`, `density-comfortable`, `density-compact`, `filter`, `grip`, `move-vertical`, `panel-top`, `rail`, `rail-close`, `sidebar`, `sidebar-close`, `sort`, `sort-az`, `sort-size-down`, `sort-size-up`, `sort-za`, `view-details`, `view-grid`, `view-list`, `view-small`, `window`
- **Media** (8): `camera`, `image`, `image-add`, `mic`, `pause`, `play`, `sound`, `video`
- **Conversation** (20): `ask`, `bell`, `bell-off`, `campaign`, `chat`, `feedback`, `follow-up`, `inbox`, `mail`, `new-chat`, `polish`, `send`, `send-later`, `simplify`, `snippets`, `stop`, `template`, `thumbs-down`, `thumbs-up`, `translate`
- **People** (6): `agents`, `audience`, `company`, `customer`, `user`, `user-add`
- **Knowledge** (13): `article`, `checks`, `compass`, `gauge`, `goal`, `hint`, `learn`, `pie-chart`, `practice`, `report`, `trend`, `trend-down`, `verified`
- **Files and folders** (28): `archive`, `attach`, `documents`, `download`, `file`, `file-archive`, `file-audio`, `file-code`, `file-image`, `file-mail`, `file-new`, `file-pdf`, `file-program`, `file-search`, `file-sheet`, `file-slides`, `file-text`, `file-video`, `file-word`, `folder`, `folder-export`, `folder-find`, `folder-move`, `folder-new`, `folder-open`, `restore`, `upload`, `upload-tray`
- **Editor** (20): `branch`, `brush`, `case`, `clear-style`, `code`, `field`, `hash`, `heading`, `layers`, `list`, `list-ordered`, `palette`, `quote`, `receipt`, `slash`, `table`, `tag`, `text`, `toggle`, `type`
- **Work and calls** (25): `assign`, `calculator`, `calendar`, `call`, `cart`, `clipboard`, `clock`, `credit-card`, `delivery`, `dollar`, `euro`, `headset`, `history`, `mute`, `notes`, `package`, `percent`, `refund`, `remind`, `scan`, `screen-share`, `store`, `support`, `timer`, `transcript`
- **Platform** (21): `activity`, `analytics`, `api`, `bug`, `cloud`, `database`, `device`, `globe`, `integration`, `key`, `lock`, `mobile`, `server`, `shield`, `sparkles`, `terminal`, `theme-auto`, `theme-dark`, `theme-light`, `unlock`, `zap`
- **Status** (15): `blocked`, `done`, `error`, `file-warning`, `help`, `info`, `loader`, `offline`, `search-empty`, `shield-alert`, `shield-off`, `step-current`, `step-partial`, `step-todo`, `warning`

## 9. Status glyphs: the kit set (D-115, D-204)

`@struq/icons` has a 15-icon status tier (`blocked`, `done`, `error`, `file-warning`, `help`, `info`, `loader`, `offline`, `search-empty`, `shield-alert`, `shield-off`, `step-current`, `step-partial`, `step-todo`, `warning`). The kit set splits in two (D-204):

- From the package: done, warning, error, info, blocked, offline, loader, help and search-empty, mapped in `glyphs.tsx`.
- Drawn inline in the kit until the icon factory adds them: `needs-you`, `waiting`, `working`, `paused`, `live` and `unknown` (the broken ring). `SHAPE_GLYPHS` in `meanings.ts` lists them; `kit/components/StatusShape.tsx` draws them on a 16 grid and `kit.css` paints them (`data-g` ring, broken, fill, line, on). Colour comes only from the tone through `--glyph-ink`; the knock-out of a solid part uses the host surface. `Icon` renders them, so a screen never calls `StatusShape`.

| Source state (an operations dashboard) | Kit glyph | Silhouette | Note |
|---|---|---|---|
| `needs_you` | `needs-you` | diamond with an exclamation | the accent tone |
| `waiting` | `waiting` | ring with a half fill | |
| `working` | `working` | ring with a core | does not breathe: only loaders loop (D-077) |
| `no_signal` | `unknown` | broken ring with a cross | "Geen meting" (D-015) |
| none | `paused`, `live` | ring with two bars; a dot with signal arcs | new drawings: the source has neither |
| `done`, `failed`, `stuck` | `done`, `warning`, `error` | package drawings | `stuck` aliases `failed` |
| `meeting`, `queued`, `idle`, `away`, `no_seat` | not in the kit | | add them in the factory when an app needs them |

- Port rule: the set's sources are stroke-only on a 24 grid at stroke 2. The diamond, disc and triangle are solid in the 16 grid, so porting to the package is a redraw in the factory, not a copy. The inline shapes are exempt from "never override stroke width" because they are not from the package; they retire when the factory ports them.

## 10. Identity marks and brand marks (D-031)

- **People are round, companies are rounded squares** (radius `--radius-sm`), at the avatar sizes 20, 24, 32, 40 (D-064). Both carry initials or a photo, never an icon on a box (D-113).
- **One colour per key**, derived from a hash of the key, in the identity class. Never a status tone, never the accent (D-031). File kinds get a glyph plus their own colour from the same class.

```ts
export const hue = (key: string) => { let h = 2166136261; for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) % 360; };
```

```css
.avatar { --hue: 0; background: oklch(var(--identity-l) var(--identity-c) var(--hue)); border-radius: var(--radius-pill); }
.avatar[data-kind="company"] { border-radius: var(--radius-sm); }
```

- `--identity-l` and `--identity-c` come from the build and differ per theme (D-031). An identity mark picks its initials ink (`--ink` or `--ink-inverse`) by contrast at runtime, at least 4.5:1 (D-206).
- **Brand marks** (a third party's logo): a single-path inline SVG (Simple Icons), never a CDN. Vendor colours stay in the asset (including black); dense rows use the mono form in `currentColor`; pickers use the colour form. An unknown brand gets a neutral glyph, never a question mark (Struq rule). Brand assets live under `brands/` and are exempt from the raw-colour check; nothing else is.

## 11. Native export (D-115)

`@struq/icons` is a React package. Native apps use the same drawings through exported vectors; they never use another icon set.

- **React Native / Expo:** `react-native-svg` with the neutral SVGs (`@struq/icons/svg/neutral/<name>.svg`, `currentColor` for every part), tinted by the control's ink. The CSS variables in `svg/<name>.svg` do not resolve on native.
- **Two tones on native (D-187):** each icon is one vector with two named path groups, base and accent. At rest draw both in the control's ink; when the control is current, selected, pressed or highlighted draw the accent group in `iconAccentLive`. Status and glyph tiers have one part.
- **SwiftUI:** two template layers (`renderingMode(.template)`, tinted with `foregroundStyle`), or a custom SF Symbol with hierarchical layers. **Compose:** one `ImageVector` with two tinted groups (D-187).
- The export script is `kit/scripts/native-icons.mjs` (D-270): it writes chosen glyphs as an Xcode asset catalog (SVG with preserved vector data) and as Android VectorDrawables, with `--split` giving the base and accent parts for the live accent. React Native uses `glyph-data.ts` in `kit/native/react-native`. The native kits draw icons only through their own glyph components (`platforms.md` section 11).
- Hover motion does not exist on touch and native; the live accent follows pressed and selected state. The inline status shapes (section 9) export the same way once ported.
- Sizes are the `iconSize` tokens in `tokens.ts`, `StruqTokens.swift` and `StruqTokens.kt`; tab bars keep the platform's icon size (D-104, D-106).

## 12. Review checklist

Tags: `[check]` is run by `canon-check`, `[proof]` by the proof specs, `[manual]` is a person (`enforcement.md` section 7).

- [ ] No import of `@struq/icons` outside `kit/components/glyphs.tsx` and `brands/`; no other icon library; no package token CSS. `[check]` (`direct-icons`, `banned-icons`; the `brands/` folder needs a waiver)
- [ ] Every icon renders through `Icon`, `IconButton`, `StatusGlyph` or `Mark`; `motion` only on an opted-in standalone `IconButton`. `[manual]`
- [ ] No `color`, `accentColor`, `strokeWidth`, `label` or `data-icons="live"` on any icon. `[manual]` (the kit components do not expose them)
- [ ] Every icon-only control is an `IconButton` with a `label`. `[manual]`
- [ ] No icon on a filled box or tile; no `Sparkles`, `Zap`, `Wand`, `Bot` or emoji. `[check]` for the names and for a glyph class beside a surface class (`icon-tile`), `[manual]` for any other tile and for emoji
- [ ] Unknown is the broken ring plus "Geen meting", never zero (D-015); healthy rows show no mark. `[manual]`
- [ ] The registry validates empty, and one (glyph, tone, word) per meaning holds app-wide. `[manual]`
- [ ] Cover the words: the meaning of every status glyph survives in greyscale. `[manual]`
