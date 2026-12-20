# Culture: pillars, meaning registry, panel limits, disclosure, tests

Open this file when you build or review any screen. The four pillars are the product's behaviour; the rest of the canon is how to get there. Precedence: kit code, then `kit/tokens.json`, then this file (D-208). A value that none of them gives is never invented: use the nearest token, add `// canon-gap: <what>` and list it in the pull request. Evidence grades come from a UX psychology review with the Opus corrections (STRONG, MODERATE, WEAK, FOLKLORE); a grade says how far the effect supports a rule, not how much the rule matters. Rule IDs are in parentheses. Checks are tagged `[proof]` when `canon-proof.spec.ts` runs them, `[check]` when `canon-check` does, and `[manual]` when no gate does (the full list is in `enforcement.md`).

## 1. The four pillars

### 1.1 Glance

A screen's status reads in five seconds from shape, number and position, never from a sentence. (D-010)

- Do give each screen one hero: the number or item that needs the eye. Mark it `data-hero`.
- Do let colour mean "look here" only: a healthy row carries no mark. (D-014)
- Do cap the key row and the KPI band at 4 figures; a figures page's tile band holds up to 8 (D-262). (D-011, D-151)
- Do state status as glyph plus word in a solid tone, so it survives greyscale. (D-029)
- Do mark a change once, where it changed. (D-078, D-180)
- Do keep red budgeted: a normal day shows none. (D-154, D-220)
- Never use a sentence where a glyph, number or position already says it. (D-140)
- Never spend the accent twice in a view or fill two controls with it. (D-012, D-025)
- Never show unknown as zero, a dash or "n/a". (D-015)
- Never flash or tick on every poll; refetch keeps old data on screen. (D-095, D-153)

Checks, run on the `normal` fixture at 1280x800 and 390x844:

- At most 4 figures per key row. `[proof]` (panel limits test)
- At most 4 panels in the first viewport. `[manual]`
- Zero `[data-tone="danger"]` elements on `normal` (D-154). `[manual]`
- At most one element with an accent background; resolve `--accent-fill` through a probe element and compare computed colours (D-025). `[manual]`
- No sentences in chrome: a visible text node outside content, tooltips and `sr-only` with more than 8 words, or ending in a full stop (D-140). `[manual]`
- Squint check: blur the screenshot by 8px; the highest-contrast region must overlap `[data-hero]` or the needs-you mark. `[manual]`
- Human check: show the screen for 5 seconds, then ask "what needs you, and is all well?" Two right answers pass. A wrong answer is a finding against the hero, the hierarchy or a status, never against the viewer.

### 1.2 Intuitive

No control needs a helper paragraph to be usable. If a screen needs a tour, the screen is the bug. (D-010)

- Do give every icon-only control an `aria-label` and a tooltip with name and shortcut (`IconButton` requires `label`). (D-114)
- Do pair a text button's label with one icon: object plus infinitive in Dutch, verb plus object in English (`copy.md`). (D-114, D-140, D-219)
- Do show state by which move is enabled; a stage is a position, never a paragraph. (D-140)
- Do run reversible actions at once with undo; confirm only what is heavy or outward (the ladder is in `interactions.md`). (D-126, D-217)
- Do give every gesture a visible alternative with the same words. (D-163, D-165)
- Do say why a control is disabled: a tooltip on a fine pointer, the reserved message line on touch (D-124, D-216).
- Never ship `title=` tooltips, "Submit", "OK" or "Learn more". (D-127, D-141)
- Never let a placeholder stand in for a label. (D-010)
- Never make a tour, coach mark or hint line stand in for a clearer screen. (D-010)

Checks: no `title=` `[check]` (`title-attr`); a label distinct from its placeholder, button labels of 1 to 3 words, a non-empty reason on every `aria-disabled` control, Tab reaches every action `[manual]` (the proof spec counts button words through `data-budget` `[proof]`); every swipe action also exists in the row menu `[manual]`. Human check: a cold task with no instructions; every pause over 2 seconds and every wrong click is a defect.

### 1.3 Recognition

One meaning has one glyph, one tone, one shape, one word and one position, everywhere. Screens read meanings from the registry (section 2) and never choose any of the five. (D-013)

- Do render every status, entity, place and action through `Mark` (section 2).
- Do keep a fact in one function so a number reads the same on every surface. (D-016)
- Do group by proximity first, a hairline second, one container last, and box only what has bounds: a chart, a list, a table, a card that opens something, a message the user wrote, the composer. A text section or a KPI row is never boxed; space separates. (D-102, D-229)
- Do keep identity colours (people, companies, file kinds) as their own class. (D-031)
- Never give one meaning two glyphs, or one glyph two meanings.
- Never use colour alone to carry a meaning. (D-029)
- Never add a colour for a new state; alias existing tokens.

Checks: `registry.validate()` returns no problems (a unit test: no word maps to two meanings per locale, every glyph and tone pair is unique unless `aliasOf`) `[manual]`, because no gate calls it; no `@struq/icons` import outside `glyphs.tsx` `[check]` (`direct-icons`); each `[data-meaning]` renders one glyph, tone and word app-wide, and every header `[data-slot]` sits at the same x on every route `[manual]`; cover-the-words (section 5.3) `[manual]`.

### 1.4 Disclosure

Three depths: glance, inspect, record. Esc goes up one. Detail is closed by default. (D-010)

- Do answer the screen's question at glance depth; every deeper answer is one press away and one Esc back.
- Do label a fold with what is behind it and how many: "Oudere klussen (12)". (D-018)
- Do keep a surface the user opened open. (D-018)
- Never regress: what a row shows, its record shows too. (D-018)
- Never truncate silently; when data is longer than what renders, show the hidden count "Nog {n} {meervoud}" (D-097, D-212).
- Never use "meer" or "more" as a fold label. The tab bar's "Meer" is a place, not a fold (D-104).

Checks: panel limits at 1024x640, 1280x720, 1440x900 and 1920x1080 `[manual]` (the proof spec runs its own four widths); on first load no `[data-disclosure][open]` unless it holds the current scope; when data is longer than the rendered rows a `[data-more]` element carries the hidden count (`FitList` emits it); from depth 3 at most 3 Esc presses return focus to the trigger `[manual]`.

### 1.5 Cross-cutting checks

- The sum of `layout-shift` entries, including those with `hadRecentInput`, is 0 across load, tab switch, hover, loading to loaded and refetch. `[proof]` Toast and theme switch `[manual]`. (D-099)
- Tabular figures: "1111" and "8888" render at equal width. `[manual]` (D-054)
- Reduced motion: no transition or animation over 120ms outside loaders (`.sqi`). `[proof]` (D-081, D-173)

## 2. The meaning registry

`kit/meanings.ts` maps every status, entity, place and action to one meaning. Wire it once (`RegistryProvider`, `createRegistry`; the steps are in `SKILL.md` and `kit/README.md`), and render through `Mark` from `kit/components`.

A `Meaning` has: `kind` (status, entity, place, action; D-170), `glyph` (exactly one `GlyphName`), `tone` (`neutral`, `ok`, `warn`, `danger`, `info`, `accent`, `muted`), `word` and `sr` (each `{ nl, en }`), `slot` (`lead`, `trail`, `header`, `corner`, `nav`), and optionally `quiet`, `aliasOf` and `identity` (`person`, `company`, `file`). `kitMeanings` already holds the meanings the kit components need: needs-you, waiting, working, paused, live, done, healthy, stale, polled, late, failed, info, unknown, empty, the three failure faces, and the actions hold, delete, retry, undo and close. An app spreads it and adds its own.

```tsx
<Mark meaning="needs-you" />                 {/* glyph and word when there is room */}
<Mark meaning="late" showWord={false} />     {/* glyph, tooltip and sr-only word */}
<Mark meaning="healthy" />                   {/* quiet: only an sr-only word (D-014) */}
```

`Mark` props: `meaning`, `showWord`, `size`, and `registry` (an override, normally omitted). It emits `data-meaning`, `data-tone` and `data-slot`, and the slot is reserved so nothing shifts (D-092). `StatusGlyph` draws a bare glyph in a slot; screens use `Mark`.

### 2.1 Rules

- One meaning, one combination. A tuple of glyph, tone, word and slot belongs to exactly one meaning. A different word for the same meaning is a defect. (D-013)
- A new state is an alias (`aliasOf`, same look, new name) or a genuinely new meaning with an existing tone and a glyph from the set. A glyph the set lacks is drawn in the icon factory behind `@struq/icons`, never borrowed. (D-013, D-115)
- Healthy is quiet: a `quiet` meaning shows no glyph and no word, only its `sr-only` word. (D-014)
- Unknown is a meaning: broken ring, muted tone, "Geen meting" (`en` "No reading"). Never zero, never tweened; hatching is the same meaning on a bar or cell. (D-015)
- An unregistered id throws in development and renders `unknown` in production with a console report. (D-013)
- The accent is only for `needs-you` and `live`. No tints, washes or dots. (D-025, D-029)
- Identity colours are their own class: one per key from a hash (`identityColour` in `meanings.ts`), never a status, never the accent. Companies are rounded squares, people are round. (D-031, D-206)
- One subject menu: every person, item or record opens the same context menu (`Menu` with the same items in the same order); on touch a long press opens it. (D-013, D-164)
- Places come from the nav registry (`kit/components/nav.ts`), which feeds the sidebar, the tab bar and the palette. Each place is also a meaning of kind `place`. (D-103)
- Registry kinds are status, entity, place and action; one action has one glyph and one verb everywhere. Words are 1 or 2 words; the explanation is the `sr` text. (D-140, D-170)
- Reserved words (`copy.md` section 3) are never reused for another meaning. (D-219)

### 2.2 Example: a small app registry

```ts
import { createRegistry, kitMeanings } from "./kit/meanings";

export const appRegistry = createRegistry({
  ...kitMeanings,
  delivered: { aliasOf: "done", word: { nl: "Bezorgd", en: "Delivered" }, sr: { nl: "De bestelling is bezorgd", en: "The order was delivered" } },   // looks like `done`, its own word
  customer: { kind: "entity", glyph: "company", tone: "neutral", word: { nl: "Klant", en: "Customer" }, sr: { nl: "Klant", en: "Customer" }, slot: "lead", identity: "company" },
  today: { kind: "place", glyph: "inbox", tone: "neutral", word: { nl: "Vandaag", en: "Today" }, sr: { nl: "Naar vandaag", en: "Go to today" }, slot: "nav" },
});
// <RegistryProvider registry={appRegistry}> around the app; glyph names come from PACKAGE_GLYPHS
```

A glyph that is not in `PACKAGE_GLYPHS` is added in two places only: its name there and its import in `glyphs.tsx` (D-211).

### 2.3 Giving a kit status its own word

The kit says "Klaar", "Bezig", "Wacht", "Gepauzeerd". A shop says "Bezorgd" where the kit says "Klaar", and a clinic says "Opgenomen" where it says "Bezig". The app does not edit the kit and does not invent a new look: it declares an alias with `aliasOf`.

- **Usage.** `id: { aliasOf: "<kit or app id>", word: { nl, en }, sr: { nl, en } }`, nothing else. The kind, glyph, tone, slot and quiet flag come from the target, so the alias looks exactly like it and sorts with it. An alias of an alias works. Every screen then writes `<Mark meaning="delivered" />`; the kit's own panels keep saying "Klaar" where they speak for themselves.
- **What it costs.** The word and the screen-reader text are required, in both languages, and are unique like any other word (a word used twice is reported). A glyph or tone of its own is a different meaning, not an alias: declare it in full, with a glyph the set has, and `validateRegistry` stops reporting it as an alias.
- **When.** When the same state needs the app's own noun (a stage of an order, a step of a case). Never to rename a state for taste: one meaning has one word in the app, so decide it once. A state that is a different thing (a second kind of waiting) is a new meaning.
- **What shows.** The DOM carries `data-meaning="delivered"` and `data-alias="done"`, so a test or a style can find it; a filter, a column and a status chip all draw it through `Mark`. The scaffold's `registry.ts` does it for `section-open-tasks`, the task place under its own word.

### 2.4 A busy state is quiet

Accent means "look here", so a state's tone follows how many rows are in it, not how serious its word sounds. A shop where every order starts as "Nieuw", or a tracker where most tasks are "Te doen", must not alias that state to `needs-you`: forty accent glyphs in a list drown the five rows that really wait for this person, and the nav count and the list say different things. Healthy is quiet (D-014), and the common case is the healthy one.

- **A state most rows are in takes a quiet glyph and a neutral or muted tone**, or `quiet: true` when it is the default and the column already says it. Give it its own word through `aliasOf` a calm kit status (section 2.3), never through `needs-you`.
- **`needs-you` is the subset awaiting this person** ("Aan jou"): assigned to them, past its limit, or blocked on their decision. It is counted once, on one nav place.
- **Test it on the stress fixture.** Scroll the list: when more than about one row in five carries the accent, the meaning is too broad. Narrow it, or demote the state most rows are in.

## 3. Panel anatomy and limits

Use `Panel` from `kit/components` (props and states: `shell-and-layout.md` section 3). It throws in development when a limit breaks. (D-011)

| Part | Limit | Note |
|---|---|---|
| Header | title max 8 words, max 3 actions | Count after the title in muted ink. The status slot (freshness and pause) is not an action. (D-011, D-140, D-179) |
| Key row | max 4 figures | Frameless: cells on the canvas, `--gap-section` apart, no frame and no dividers. (D-011, D-151, D-231) |
| Tabs | max 4, labels max 2 words | Most needed first. |
| Body | one job | Lists, charts, tables, forms. Not capped. |
| Action bar | max 2 actions | The one ink primary at the far right. (D-011, D-012) |

- The limits cap the header and key row at glance depth, not tables, charts or forms at inspect depth. A decision queue's current item carries its verbs inline outside these limits (D-218, `interactions.md`).
- One screen answers one question; one panel does one job. Write the question in the design notes, not on screen. (D-012, D-102)
- Panels stack full width. Two or three share a row only when equal in kind and weight, in equal columns. No card inside a card. A panel's inner layout answers to its own width through container queries. A panel whose body is text or a key row is a `frame="section"`, with no box. (D-102, D-229)
- One ink primary per view, at the far right of its header or bar. A second is a defect. (D-012)

## 4. Disclosure

| Depth | What it is | Example surface |
|---|---|---|
| 1 Glance | The screen's panels | Dashboard, list, inbox |
| 2 Inspect | The thing, in one fixed-size layer | The inspector pane |
| 3 Record | The evidence behind it | The record page with its pager ("3 van 47", D-260 item 4) |

- Esc goes up exactly one depth per press and returns focus to the control that opened it. (D-010, D-128)
- Detail is closed by default. A fold opens itself only when it holds the current scope.
- A number is a doorway only where evidence exists behind it; the chevron shows only then (D-151).
- A surface the user opened stays open across refetch, sort and a return visit in the same task. (D-018)
- Quick preview: Space, or a 600ms rest on a row, previews it without taking focus. (D-018) In a list with an inspector, Space toggles selection instead (D-258).
- A glance panel fits its rows and ends in a counted "Nog {n} {meervoud}" row (`FitList`, `layout-stability.md` section 9). Primary lists scroll in a named region or virtualise. A `.slice(0, 16)` with no count is a defect. (D-097, D-212)
- Row actions appear on hover or keyboard focus in a reserved slot; on touch they are always visible. (D-092)

## 5. Procedures

### 5.1 The 5-second test

1. Load `normal` (and `stress` as a second run) at 1280x800 and 390x844.
2. Write the screen's one question and audience before testing. If you cannot, that is finding one.
3. Show the screen for 5 seconds with no narration, then hide it.
4. Ask "what needs you, and is all well?" and record the answers verbatim. Pass when both are right.

### 5.2 The cold-task test

1. Write the main task as a goal, not steps: "Keur de oudste offerte goed".
2. Give it to someone who has not seen the screen, with no docs: a person, or a fresh agent that gets only the goal.
3. Log every pause over 2 seconds, every wrong click, every hover that waits for a tooltip and every backtrack. Each is a defect with the control and the cause (label, icon, position, missing state, hidden step).
4. Fix the screen, not the instructions, and rerun with a different person. Target: zero defects.

### 5.3 The cover-the-words test

1. Hide all text (a stylesheet that makes text transparent and hides `sr-only`).
2. List every glyph. Each must read as one meaning from shape, tone and position, and match the same meaning on every other screen.
3. Fail when two marks look alike, one meaning looks two ways, or a mark is unreadable without its word.
4. Repeat in greyscale and with a deuteranopia filter (`Emulation.setEmulatedVisionDeficiency`). Tone may not be the only difference. Any mark not in the registry is a finding.

## 6. State fixtures

Every screen renders from named fixtures and never from live data alone (D-017, D-223). `kit/fixtures.ts` owns the ids, the `?state=<id>` deep link (kept in `sessionStorage`), a frozen clock (`FIXTURE_NOW`, pass it to `makeFormat({ now })`), a dev-only `FixtureSwitcher`, and `useScreenFixture(applies)`.

| Fixture id | Shows | Must be true |
|---|---|---|
| `normal` | Typical data, one thing needing the user | No danger tone; one hero |
| `stress` | Everything long, late, many | Truncation counts appear; limits hold |
| `empty` | First use or nothing to do | Icon, one line, at most one action (D-125) |
| `loading` | Request never resolves | Skeleton twin fills the final box (D-091) |
| `stale` | Data with an old reading time | `history` glyph, muted, "Verouderd"; the data stays (D-196, D-250). Fresh polled data keeps the clock |
| `unreachable` | Network failure | Own glyph and copy; never looks empty |
| `unauthorised` | 401 or 403 | Own glyph and copy |
| `rejected` | 4xx with a reason | Own glyph; names cause and fix (D-141) |
| `no-reading` | Values unknown | Every figure shows "Geen meting", not zero (D-015) |

- The seven screen states are loaded, loading, empty, unreachable, unauthorised, rejected and unknown; stale modifies loaded (D-223). `normal` and `stress` are loaded, `no-reading` is unknown.
- A screen declares which ids apply (`useScreenFixture(["normal", "stress", ...])`); the others show "Niet van toepassing" in the switcher and the proof spec skips them. A settings screen has no `stale` or `no-reading`.
- A fixture is typed data plus network behaviour (`ok`, `never`, `offline`, `401`, `403`, `422`); the data per id belongs to the app. A new figure needs a value in every fixture, `no-reading` included.
- Switching fixtures must not shift layout beyond the loading to loaded transition. (D-099)

## 7. Evidence

| Pillar | Effect | Grade | What it supports |
|---|---|---|---|
| Glance | Pre-attentive pop-out, limits of colour | STRONG | One accent per view; status is shape plus colour plus word |
| Glance | Von Restorff isolation | STRONG (memory), MODERATE (as a hero rule) | One hero per screen |
| Glance | Working memory about 4 chunks | STRONG (a small limit), MODERATE (the number 4) | A key row of 4 is a heuristic, not a measured cap |
| Glance | Change blindness | STRONG | Signal a change once, where it changed |
| Glance | Response tiers 0.1 s, 1 s, 10 s | MODERATE | Acknowledge at once, busy cue past 1 s, determinate progress past 10 s |
| Glance | Peak-end | MODERATE (corrected) | Fix the worst moment and the ending |
| Intuitive | Recognition over recall | STRONG | Show options and labelled icons, not typed commands |
| Intuitive | Fitts's law, WCAG 2.5.8 | STRONG | Hit areas 24, 44, 44pt, 48dp |
| Intuitive | Jakob's law | MODERATE | Follow platform idioms; spend novelty on the core idea |
| Intuitive | Undo beats confirm | MODERATE | No head-to-head trial; the argument is design plus habituation |
| Recognition | Gestalt proximity, similarity, common region | STRONG | Space groups; a box only for an object with bounds, never a box in a box |
| Recognition | Colour-vision deficiency, WCAG 1.4.1 | STRONG | Glyph plus word, tested in greyscale |
| Recognition | Consistent figures build trust | WEAK (direct), MODERATE (mechanism) | One definition, one formatter, an "as of" time |
| Disclosure | Progressive disclosure | MODERATE (corrected) | Primary path visible, one labelled step to the rest |
| Disclosure | Generation and IKEA effects | STRONG (memory), MODERATE | The user builds their first item in a guided flow |
| Disclosure | Ovsiankina resumption | MODERATE | Design one-tap resume, not memory |

Do not cite: Miller's "7 plus or minus 2" for visible UI (FOLKLORE; it limits held chunks), the Doherty 400 ms threshold (WEAK), the Zeigarnik memory effect (WEAK), "skeletons always beat spinners" (WEAK to MODERATE), "fewer choices always convert", "users never read confirmations" and the 3-click rule. Cite the effect and its grade, never the folklore. (D-160)
