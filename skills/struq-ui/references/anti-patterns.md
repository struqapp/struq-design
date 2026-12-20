# Anti-patterns: the banned list

Use this file in reviews. Each row is a pattern the canon bans, why, what to do instead, and the decision that bans it. A review finding quotes the row and the ID. Where a pattern appears in one of the source apps it is marked "(seen in X)"; the rule is the canon's, not the app's. Exceptions are named in the row. A row is gated only where `enforcement.md` says so; every other row is caught in review.

## Surface and elevation

| Banned | Why | Instead | ID |
|---|---|---|---|
| Shadow on an in-flow surface (cards, panels, rows, dialogs, sheets) | Depth is order, not light; shadows blur the step ladder | A surface step. A module on the canvas has no hairline either. Dialogs, sheets and the palette sit on `.s-float` with a `--line-strong` edge over the scrim | D-040, D-041, D-202, D-229 |
| Shadow anywhere but menu, popover, select, combobox, toast | One float depth only, on `--surface-float` | `shadow-float` on exactly those five | D-041 |
| Glass, backdrop blur | Unreadable over content, breaks contrast checks | An opaque surface. System chrome on iOS keeps its own material | D-040, D-106 |
| Glow, coloured shadow, drop-shadow filter (seen in a voice app) | Decoration that carries no meaning | Nothing; use the focus line for focus | D-040 |
| Gradients, shimmer sweeps, gradient text | Marketing language; fails the flat canon | Flat fills. The one exception is the series wash inside a plot | D-040, D-032 |
| Coloured stripe or edge on the side of anything (seen in an operations dashboard, a desktop utility) | Banned twice by ruling; reads as a template | The selected ground plus label ink and icon accent, or a check glyph | D-034, D-122 |
| Translucent fills, tints, washes (seen in late rows of the reference CRM) | Contrast depends on what is behind; status goes muddy | Solid tone triads. Translucency only for scrim, `shadow-float`, series wash and hover dim | D-029, D-032 |
| Pure white or pure black surfaces | Harsh; breaks the surface ladder | Warm cream light, neutral grey dark from the tokens | D-021 |
| Card inside a card | Nested frames flatten hierarchy | One box per object with bounds; spacing inside it, a hairline only between list or table rows | D-102, D-229 |
| A box around a text section or a KPI row | A box with no bounds of its own is decoration; when everything is boxed, boxing stops meaning anything | Space separates (`--gap-canvas` between sections, `--gap-section` between cells); `Panel frame="section"`; a box only for a chart, list, table, card that opens something, a message the user wrote, or the composer | D-229, D-231 |
| A border (hairline) or shadow on a module | A second signal on top of the surface step | A module is `.s-1`, radius 12, padding `--inset`, nothing else | D-229, D-040 |
| Mosaic grids, centred islands, mismatched card widths, 12-column card spans | Ruled "not symmetrical" (2026-12-09) | Sections stack full width on one canvas; equal columns only when equal in kind and weight | D-102, D-150 |
| Radii off the scale, pill on a rectangle | Inconsistent shape language | 4, 8, 12, 16; nested radius is outer minus padding; pill only when round by nature | D-061 |

## Colour and status

| Banned | Why | Instead | ID |
|---|---|---|---|
| Status dots (status, unread, saved, live) | Colour alone, tiny, no shape | A glyph from the registry in its solid tone, plus the word when there is room | D-029, D-153 |
| Tinted status chips and washes | Fails contrast on grounds | Solid tone triad; a fill only backs its on-text | D-029 |
| Pills for badges and tags (seen in an operations dashboard) | Reads as a button or chat bubble | Rectangular tag, radius 4, height 20 | D-061, D-064 |
| Status by colour alone | Fails colour-vision and greyscale | Glyph plus word, tone is reinforcement | D-029 |
| Meters, bars or glyphs drawn in a `-fill` token | The fill only reaches contrast with its on-text | Use the text tone for marks | D-029 |
| Muted tag with no edge | Disappears on surface-3 | `--line-strong` edge on muted tags | D-029 |
| Accent as primary fill, focus, status, selection or chart series | The accent means "needs you" only | Ink primary; focus colour; status tones; neutral and chart tokens | D-025, D-027 |
| More than one accent-filled control per view | A second hero cancels the first | One ink primary; accent only on what needs the user | D-012, D-025 |
| Red on a normal day | Spends the signal; trains alarm fatigue | Red is budgeted; healthy is quiet | D-154, D-014 |
| A mark on every healthy row | Colour stops meaning "look here" | Show nothing; keep the `sr-only` state word | D-014 |
| Unknown as zero, dash or "n/a" (seen in an operations dashboard) | A zero is a claim | Broken ring or hatching plus "Geen meting" for a metric, "Onbekend" for an attribute or a time; never tweened | D-015, D-219 |
| A new colour for a new state | Breaks recognition | Alias existing tokens, or draw a new glyph in an existing tone | D-013, D-115 |
| One meaning with two glyphs, or one glyph for two meanings (seen in the reference CRM) | The registry exists to prevent this | Read from `meanings.ts` only | D-013 |
| Identity colour used as status or accent | Colour collision | Identity is its own hash class: round people, rounded-square companies | D-031 |
| Faint ink for text, placeholders, units or hints | Below 4.5:1 | `--ink-muted` for all text; faint for non-text marks only | D-024 |
| Raw colour, hex, rgb or hsl in a component | Drift and contrast loss | Token names only | D-020 |
| Focus colour reused as info | Focus must never be mistaken for anything | Info is slate blue, focus is the cool focus note | D-028, D-030 |

## Interaction states

| Banned | Why | Instead | ID |
|---|---|---|---|
| Opacity for disabled | Fails contrast, hides reasons | `--ink-disabled` on a quiet ground, `aria-disabled`, tooltip reason | D-124 |
| Native `disabled` on a control that needs a tooltip | Cannot take focus or hover | `aria-disabled` | D-124 |
| Disabled with no reason | The user cannot fix it | Tooltip naming the missing step | D-124, D-010 |
| Hover lift, shadow or brightness filter (seen in the reference CRM) | Moves or recolours unpredictably | One opaque ground at 80ms both ways | D-120 |
| Focus as ground only, or as a box-shadow ring | Fails 3:1; vanishes in forced colours | Focus ground plus 2px `outline` line in `--focus`, at 0ms | D-121, D-028 |
| Focus ring in the accent | Blurs the accent's one meaning | The cool focus colour | D-028, D-025 |
| A text field that takes the focus ground or an inset line on focus, or a box inside the composer card | Loud while typing; two boxes for one field | The field keeps its ground, its edge turns `--focus` and a 3px halo (the focus colour mixed 24% into the host) sits outside; the composer shows it on the whole card | D-241 |
| Animated focus line | Late and distracting | Appears at 0ms, never animates | D-073, D-121 |
| Selected shown by ground alone | 1.19:1, below 3:1 | Selected ground plus ink label at weight 500 plus live icon accent or check glyph | D-122 |
| Filled control used for selection | Fill means primary only | The selected ground | D-122 |
| Separate highlight for pointer and keyboard in a menu | Two cursors | One shared menu highlight | D-123 |
| `title=` tooltips (seen in an operations dashboard, 87 uses) | Slow, untouchable, not accessible | Radix tooltip, 400ms, name plus shortcut | D-127 |
| Essential meaning only in a tooltip | Touch has no tooltips | Visible glyph plus word, or `sr-only` | D-127, D-029 |
| Icon-only control with no label or tooltip | Guessed at | `aria-label` plus tooltip with name and shortcut | D-114 |

## Type and copy

| Banned | Why | Instead | ID |
|---|---|---|---|
| Uppercase or tracked-caps labels and eyebrows (seen in a desktop utility, Struq) | The newest ruling; an AI tell | Sentence case label role | D-053 |
| A second typeface (a title face beside the UI face; one was tried and rejected), or mono for UI text | One family says everything; a second face adds noise in a dense app | One UI face, Onest, with hierarchy from size, weight and ink tier; mono only for code, ids, keycaps | D-050, D-246 |
| Text under 12px, chart ticks included | Unreadable | The label role is the floor | D-052 |
| Weight 600 or more, figures included; titles above 400 | Ruled "too thick" twice, with figures set at 500 (2026-12-20) | 400 and 500 only; a figure is 500 | D-052, D-247 |
| Proportional numerals in figures, times, counts | Numbers jitter | Tabular numerals | D-054 |
| Display text that truncates | Cuts meaning | Shorten the copy; keep a line box of at least 1.3 elsewhere | D-055, D-098 |
| Fields under 16px on a coarse pointer | iOS zooms the page | 16px field text | D-055 |
| Helper paragraphs and sentences in chrome | The screen is the bug | Glyph, number, position; sentences in tooltips | D-140, D-010 |
| Labels over 2 words, titles over 8, buttons with no verb | Slow to scan | The budgets; Dutch object plus infinitive, English verb plus object | D-140, D-219 |
| Dutch buttons in the imperative ("Bewaar", "Verwijder", "Probeer opnieuw") | Ruling: buttons name the action, not an order | Object first, infinitive last: "Project toevoegen", "Opnieuw proberen". Hints and tooltips stay je-form ("Houd ingedrukt") | D-174, D-219 |
| "Oops", exclamation marks, "Submit", "OK", "Learn more", "n/a" | Generic and unhelpful | Cause plus fix, a verb button | D-141 |
| Internal component, field or tool names in UI | Users do not know them | The user's own nouns | D-141 |
| Dashes in any text | House rule | Colons, commas, full stops | D-141 |
| Dutch "u" and "uw" | House rule | je, jij | D-143 |
| Title Case or ALL CAPS in any language | Shouting | Sentence case | D-053 |
| Number hand-formatted with `toFixed` or `toLocaleString` | Two formats for one number | The one format module, nl-NL or en-GB | D-142, D-016 |
| Same fact on two surfaces with two formats or two wordings | Erodes trust | One function per concept | D-016 |
| Three words for "unknown" (seen in an operations dashboard) | Recognition breaks | Two reserved words: "Geen meting" (a metric) and "Onbekend" (an attribute or time) | D-015, D-219 |
| "Meldingen" for OS push settings, or "Notificaties" for toasts | One word, two things | "Meldingen" is the in-app toasts, "Pushberichten" the OS notifications | D-219 |
| A hidden count that is a bare number or "meer" | Says nothing about what is hidden | "Nog {n} {meervoud}", for example "Nog 12 klussen"; the noun is required | D-212 |

## Motion

| Banned | Why | Instead | ID |
|---|---|---|---|
| `transition-all`, or any transition on layout properties | Animates width, height, top, left, filter | Only transform and opacity, plus the one fold height channel. Two sanctioned exceptions: colour transitions of grounds, ink and lines at hover duration, and the sidebar track's grid column at travel on `--ease-heavy` with neighbours frozen | D-077, D-171 |
| Ease-out entrances, or any curve not from tokens | the Struq skill (`struq`) and impeccable prescribe asymmetric curves; app UI uses one | `cubic-bezier(0.65, 0, 0.35, 1)` for every enter, exit and move | D-070, D-004 |
| Raw durations or curves in a component | Drift | Duration and ease tokens: 80, 120, 200, 240, 440 | D-071, D-070 |
| Bounce, overshoot, springs for non-gesture motion | Playful, slow to settle | Springs only for gesture release, clamped at rest | D-076 |
| A spring that drops the finger's velocity | Feels dead at release | Physics spring carrying the gesture velocity | D-076 |
| Count-up on load or first visit (seen in a desktop utility, the reference CRM) | Template filler; delays the real answer | A number rolls only when its value changes on screen | D-078 |
| Entrance motion on the app's first frame | Hides state | First frame is still; first-visit stagger 25ms, cap 8 | D-075 |
| Moving shell or header on navigation | Disorients | Shell still; body rises 6px | D-079 |
| Sidebar or fold that closes at a different speed than it opens | Two-state moves feel uneven | Same duration both ways; 0.7x exits only for things leaving | D-072 |
| Delay on press or focus | Feels late | Press at 0ms, release at micro; focus line at 0ms | D-073 |
| Menu item that waits to close after choosing | Laggy | A chosen item closes its menu at 0ms | D-072 |
| Icon hover motion in nav, tabs, menus, palette, rows or toolbars (the icon set's default; an operations dashboard switched it off 39 times) | Moves a whole menu when arrowing | Off by default; standalone icon button on a fine pointer only | D-112 |
| Looping motion other than loaders | Draws the eye, wastes battery | Only loaders loop, 1400ms | D-077, D-071 |
| Motion that hides state under reduced motion | Excludes users | Remove travel, scale, moving loops, rolls; keep 120ms opacity fades, the continuous linear hold fill and opacity-breathing loaders | D-081, D-173 |
| Animation during a hidden tab or on an unknown value | Invisible or misleading | Never animate those | D-077, D-015 |

## Layout stability

| Banned | Why | Instead | ID |
|---|---|---|---|
| Layout shift of any kind, including after input | The top complaint across the source apps | Zero shift, counted with `hadRecentInput` | D-099 |
| Theme or density decided after mount (seen in an operations dashboard) | Flash and reflow | Decide before first paint; follow the OS until chosen | D-094, D-022 |
| Web font swap with different metrics | Text reflows | Self-hosted fonts with metric-matched fallbacks | D-094 |
| Spinner over content, or blanking on refetch | Loses place | Keep old data on screen | D-095 |
| Spinner where the length is known | Hides progress | Determinate progress with bytes and rate | D-095 |
| Skeleton that does not match the final box | Shifts on load | Skeleton twin of the exact box, 200ms delay, 300ms minimum | D-091 |
| Skeleton flashing for fast responses | Flicker | Hidden for 200ms, then at least 300ms | D-091 |
| Bold tab, figure or pending button that changes width | Neighbours move | Reserve width with `::after` copy, invisible copy, spinner in the icon slot | D-092 |
| Row actions shown with `display` | Reflows on hover | `visibility` in a reserved slot | D-092 |
| Banners, toasts or inline errors that push content | Jumps | Overlay or fill a reserved slot | D-096 |
| A reserved empty row above the content for a banner that is usually absent | Dead space on every screen for a rare event | The banner overlays the canvas top margin | D-248, D-092 |
| Animating width to grow a bar | Layout cost | `scaleX`; a chart keeps its size while a neighbour travels | D-093 |
| Rows with `height` instead of `min-height` | Breaks under text scaling | `min-height` | D-062 |
| `FitList` that assumes row heights or renders zero rows until measured | Wrong counts, flash | Measure with `ResizeObserver`; reserve the panel box | D-097 |
| Silent `.slice(n)` on a list (seen in Struq) | Hides data | A counted "N more" row | D-097 |
| Page or shell scroll, scroll in scroll, sideways scroll outside tables | Lost position | Shell never scrolls; named regions only; `scrollbar-gutter: stable` | D-090 |
| Fixed widths beyond the viewport | Breaks reflow at 320px | `min(Xrem, 100vw - 32px)` | D-067 |
| A dialog that resizes while open | Jump | Size class fixed at open | D-098 |
| Auto-refreshing view with no pause control | WCAG 2.2.2 | Freshness and pause as one control in the header status slot | D-153, D-179 |
| A freshness strip under the header, or freshness and pause as two controls | Pushes content and splits one idea | One control in the header status slot, width reserved | D-179 |
| Live updates that flash every poll | Change blindness | Freshness in relative time, debounced refresh | D-153, D-095 |
| A visible scroll track inside a box (a panel body with its own scrollbar and gutter) | A bar inside a bordered module reads as clutter and spends a gutter | Hide the track; the edge fade says there is more (`layout-stability.md` 2.1) | D-250, D-236 |

## Icons

| Banned | Why | Instead | ID |
|---|---|---|---|
| Text labels on the theme switch | Three words crowd a control that three glyphs say | An icon-only `Segmented` (`theme-auto`, `theme-light`, `theme-dark`); the words are the tooltip and accessible name | D-249 |
| A glyph borrowed from another family for density | A wrong meaning to fill a gap | Use `density-compact` and `density-comfortable` from `@struq/icons` 1.3.0 | D-249, D-115 |
| Two icon families (Iconify MDI beside `@struq/icons`), or an import of `@struq/icons` outside `glyphs.tsx` | Mixed stroke and grid; screens must not pick icons | `@struq/icons` only, through the registry. Gated: `banned-icons`, `direct-icons` | D-110, D-211, D-227 |
| Importing `@struq/icons/tokens.css` or `tokens-neutral.css` | Its accent is Struq flame; the neutral file flattens the live accent | Kit `icons.css` maps `icon-base` and `icon-accent`. Gated: `banned-icons` | D-110, D-203 |
| Decorative icons beside words that already say it | Noise | Icon only when it carries meaning the label cannot | D-113 |
| Sparkles, wands, magic, robots, zap, emoji | AI tell | A glyph from the registry. Gated: `banned-glyph` | D-113, D-227 |
| Icon on a filled box, tile or square background | Visual clutter; the ruling is "never do that" | A bare glyph in its slot. Gated: `icon-tile` fails a glyph or icon class beside a surface class | D-113, D-243 |
| Overriding stroke width, or colouring a whole icon | Breaks the family | One tone at rest; accent live on hover, focus, current | D-113, D-111 |
| A borrowed glyph for a missing meaning | One glyph, two meanings | Draw it in the icon factory | D-115 |
| One glyph for two meanings, told apart by tone alone (stale and polled both on the clock) | Tone alone fails greyscale and colour-vision: "Verouderd" reads as "Bijgewerkt" | One glyph per meaning: stale is `history`, polled is `clock` | D-250, D-013, D-029 |
| A glyph on a row where it adds nothing (every older version in the object switcher, a menu row that only repeats its label) | Decoration repeated per row | Leave `glyph` out and keep the empty `.glyph-slot` so labels align | D-250, D-113, D-114 |

## Components and flows

| Banned | Why | Instead | ID |
|---|---|---|---|
| A visible text label on a pane or sidebar toggle ("Chat verbergen" drawn beside the icon) | Bad UI: the glyph and its place carry it, and the label swaps width | An icon-only `IconButton`; the name is the tooltip and the accessible name. The sidebar's toggle sits in the sidebar foot, centred on the rail | D-240 |
| A boxed settings section (except the cards of a section-list settings page, D-262), a settings row with a decorative icon, or hairlines above, below or between sections | Noise around plain rows | Sections straight on the canvas in the reading column: heading, rows with a strong label and one muted description, control on the end edge, hairlines between rows only | D-239 |
| A "Klaar" button in a filter popover, or an "Alle" that is only a reset | A popover already closes on Esc or a click outside; the unfiltered state has no check | "Alle" a real row in a multi-select; "Klaar" only in a sheet, as a secondary button; the footer only when there is something to reset | D-244 |
| A bubble or an avatar on every agent turn | Decoration repeated on every turn; the card against plain text already says who spoke | The user's turn is a card; the agent's turn is plain text on the pane with its meta line | D-235 |
| A header title that repeats the object's title | The object's title already leads the canvas; two copies compete | On an object view leave the header title slot empty; `ObjectHead` states the title once | D-234, D-016 |
| Chips as filters | A row of chips is noise and shifts | One collapsed filter control: axis, choice, count | D-129, D-150 |
| Confirm dialog for a reversible action | Habituation | Run at once, toast with undo | D-126 |
| Heavy action with no friction | Costly mistake | The one ladder: medium holds 600ms on an inline hold button; heavy opens the confirm takeover with a 1000ms hold (`interactions.md` sections 9 and 9.1) | D-126, D-217, D-267 |
| A "Weet je het zeker?" dialog for a heavy delete, or a danger button that deletes on one click | Habituates, or one slip is permanent | The confirm takeover: a title that names the consequence, the affected items, a hold (`interactions.md` section 9.1) | D-267 |
| A confirm takeover for something reversible, or an undo toast on top of one | Spends the friction on nothing, and a confirm plus an undo is two answers to one question | Reversible runs now with undo; the takeover is for heavy only | D-217, D-267 |
| A settings field that saves on blur, or a settings row with its control somewhere else | A half-typed value is saved; the eye travels | A field commits with Opslaan or Enter, and each row carries its own control (`states-and-components.md` section 15) | D-268 |
| An outward action (send, publish, pay, invite) that fires on the first press | It cannot be called back | It asks twice: a verb confirm, or in a decision queue the inline second press | D-217, D-218 |
| A modal dialog for a decision queue's outward verb | Pulls the user out of the queue | The verb asks twice inline: the first press turns it into the outward label for 3 seconds | D-218 |
| Disabled reason only in a tooltip on touch | Touch has no tooltips | The reason fills the control's reserved message line; a control never usable is removed | D-216 |
| A density switch per screen, or a density control on a coarse pointer | Density is app-wide and forced to touch on touch | One app-wide setting, hidden on a coarse pointer | D-224, D-214 |
| A sheet chosen by width alone | A narrow desktop window is not touch | A sheet on a coarse pointer below md; a fine pointer keeps its popover | D-225 |
| A capped app canvas width | Leaves dead margins on wide screens | The canvas fills the viewport; only reading columns use the measure | D-225 |
| A wizard that pushes screens sideways, or has no Close | Back loses the way out | One screen; steps swap in place; Close leads on step 1 and stays reachable | D-222 |
| Hold button with no visible fill, or hold as the only path | Undiscoverable, inaccessible | Linear fill; hold glyph in the icon slot; keyboard holds; AT click opens a verb confirm; a plain click fills 20 percent and shows "Houd ingedrukt" | D-126, D-185 |
| Toast for what the user watched (saved, copied, changed) | Restates the obvious | Toast only for undo, an out-of-view result or a failure | D-144 |
| Toast with no close button, or one that covers the focused control | WCAG 2.2.1 and 2.4.11 | Close on action and error toasts; pause on hover and focus; scroll regions set `scroll-padding` for the stack | D-161, D-090 |
| Toast action that exists nowhere else | Gesture trap | Every toast action also exists in the UI | D-161 |
| Swipe or drag as the only way to do something | Fails 2.5.1 and 2.5.7 | A button with the same words | D-163, D-165 |
| Swipe row on desktop | Wrong input | Touch only; desktop gets hover actions and a menu | D-163 |
| Long press for anything but the context menu on touch | Platform convention | Long press opens the context menu | D-164 |
| Haptics on ordinary taps or navigation | Notification fatigue in the hand | One per action, throttled, paired with a visual, user toggle | D-167 |
| Pull to refresh on desktop or dashboards | Wrong idiom | Refresh button plus visible freshness | D-166 |
| Sheet that dismisses and loses unsaved input | Data loss | Tap outside dismisses only when clean | D-162 |
| `vaul` for the web sheet | Unmaintained, hard-coded constants | Radix Dialog plus motion drag | D-162 |
| Wizard that loses input going back, or fakes progress | Distrust | Back keeps input; endowed progress only for real work done | D-168 |
| Pre-filled demo as the first experience | The user did not make it | Guided first build that cannot fail | D-169 |
| Native tab bar re-drawn on iOS or Android | Fights the platform | `UITabBar`, Material `NavigationBar`; kit bar on web and RN | D-104, D-106 |
| Targets below the minimum | Mis-taps | 24px fine, 44px coarse web, 44pt iOS, 48dp Android | D-063 |
| Validating an untouched field on blur (an error on tabbing past an empty field) | Punishes the user before they typed | Reward early, punish late: a filled field validates on blur, an empty one shows nothing, and Next flags it | D-250, D-168 |
| The step count in words ("Stap 2 van 4") beside a numbered stepper | The same count said twice | The stepper is the visible count; the words are `sr-only` | D-250, D-168 |
| Two folded header filters that look identical (a shared filter glyph, the axis hidden) | The viewer cannot tell which is which | A folded filter shows its choice ("24 uur") | D-250, D-101 |
| A Tailwind utility name used as a kit class (`.ring` for the ring chart) | Tailwind generates styles for that name, so the component picks up rules it never asked for | Name kit classes away from utilities (`chart-ring`) | D-250 |
| A list action that exists in one surface but not the others (in the row menu but not the right-click menu, the bulk bar, the palette or the "?" sheet) | Users find it by accident and the keys disagree between surfaces | Register every action once as an `Action`; every surface reads that one list (`interactions.md` section 18.1) | D-255, D-013 |
| A right-click menu that differs from the row's menu button | Two lists drift apart and users stop trusting either | One list from `actionMenuItems`, rendered by the same rows in both, each with its key | D-255, D-013 |
| A shortcut shown that does not work (a key drawn in a menu, tooltip or palette that nothing handles, or one key bound twice) | A hint that lies is worse than none | Draw only keys the registry or the key table binds; a collision throws in development | D-128, D-200, D-255 |
| A bulk bar that pushes the list (in flow above or below it, or covering the last row) | Rows jump the moment a second row is selected | The kit `BulkBar`: an overlay at the list's bottom edge, with a strip kept under the last row | D-092, D-096, D-255 |
| A dashboard grid as the main working surface of an app whose job is working through items | Glanceable, but empty to work in: no list, no inspector, no keys, no bulk actions | A list with an inspector as home; the grid is a second screen ("Overzicht") | D-254 |
| An app with no keyboard path to its main actions | Desktop users reach for keys first; a mouse-only app feels like a web page | Every action has a key, Mod+K reaches it, "?" lists it, and a list moves with the arrows | D-255, D-128 |
| An always-on bar at the bottom of a desktop shell (a status bar) | Permanent chrome that repeats small text already shown elsewhere; the ruling: "the sticky bottom bar isn't that nice on desktop UI" | The sync state in the header's `FreshnessControl`, counts in the toolbar and the sidebar, the last action as the undo toast. Only the bulk bar floats at the bottom, and only while 2 or more rows are selected | D-257 |

## Data display

| Banned | Why | Instead | ID |
|---|---|---|---|
| The old 3 to 5 KPI strip and 5 to 9 widget budget | Retired by ruling | KPI band of max 4 frameless cells on the canvas (a figures page's tile band holds up to 8, D-262) | D-150, D-151, D-231, D-262 |
| KPI cell as a doorway with no evidence behind it | Dead end | A doorway only where evidence exists | D-151 |
| Gridlines, dual axes, bars for trends | Clutter and misreads | One baseline, two end dates, lines for trends | D-152 |
| A ring chart for more than 5 shares, or a trend of under 3 points | Unreadable | Bars for categories; show the number under 3 points | D-152 |
| Delta by colour alone | Fails colour-vision | Arrow glyph plus text, with the basis named once | D-151, D-029 |
| The same basis ("vs vorige maand") printed in every KPI cell | The same words read four times; the row turns to small print | Name it once in `Panel` `meta` and `KpiBand` `basis`; each cell shows arrow plus change. A mixed-basis band keeps per-cell bases | D-248, D-151 |
| A KPI label or panel title without its entity glyph, or a glyph borrowed or reused for a second meaning | The same thing looks different in the nav and on the canvas | Every KPI label and panel title carries its registry glyph bare before the words (`KpiCell.icon`, `Panel` `glyph`); register a missing one | D-259, D-221, D-243 |
| Text on a chart at rest: labelled threshold lines, start and end value labels, "(deels)", marker text, an always-visible readout row | Small text piles up and the chart reads as messy | Lines, series names and two end dates; a threshold line ends in its status icon; names and values show in the hover readout | D-248, D-152 |
| Live dot for freshness | Dots are banned | A glyph plus relative time | D-153 |
| Hatching for free capacity (seen in the reference screenshots) | Hatching means unknown (D-015); free space is a known value | A plain `.s-2` track; the remaining figure shows only when it warns (`CapacityBar`, D-252) | D-232, D-252, D-015 |
| A dot legend on a chart or bar | Dots are banned and carry colour alone | A legend row of 8px squares in segment order | D-232, D-029 |
| Text drawn inside a capacity segment | It truncates in narrow segments and the labels disagree with the legend | Segments carry no text: the legend names every segment with its figure; only the remainder shows a figure | D-242 |
| The same empty state in every section of a screen that is empty for one reason, or tabs, exports and freshness lines around nothing | One fact repeated per section, and chrome that promises content | One screen-level empty state: icon, one line, one action | D-251, D-125, D-248 |
| Wall or TV mode | Not in the canon yet | Build the normal screen at a larger density, add `// canon-gap: wall or TV mode` and list it in the pull request | D-181, D-208 |

## Note on marketing slop audits

A marketing slop audit bans status dots and discourages semantic status colour. Those two bans are for marketing pages and do not apply to app UI, where status is a glyph in a solid tone plus a word. The canon shares the dot ban, for its own reason: a dot is colour alone with no shape. Its other tells (gradient text, generic CTAs, hype copy, pill-everything) still hold in app UI and are already banned above. Marketing and narrative sites stay with the Struq skill (`struq`). (D-029, D-001)
