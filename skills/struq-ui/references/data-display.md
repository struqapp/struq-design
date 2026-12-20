# Data display

How to decide what goes on a data screen and how it behaves: audience, hierarchy, KPI band, charts, tables, thresholds, freshness, filters, mobile reflow and review. Chrome (tokens, shell, motion presets) lives in the other references; this file decides WHAT is shown and WHY. Every rule carries its decision ID. Rules ported from the retired `dashboard-design-patterns` skill carry D-150.

The kit components named here (`Panel`, `KpiBand`, `Figure`, `Line`, `Bars`, `Ring`, `Heatmap`, `Meter`, `CapacityBar`, `FitList`, `FilterSelect`, `FreshnessControl`, `ResultFace`, `EmptyState`) are in `kit/components`; this file names their props and does not repeat their code (D-208). Colour is always a token (`--ink`, `--chart-1`, `--ok`), never a literal.

Evidence grades: STRONG (replicated), MODERATE (real but small or thinly replicated), WEAK (contested), craft (no study behind it, kept because the source apps agree).

## 1. The one principle and the decision test (D-150)

A screen exists to change a decision, not to display data. Every figure, chart and panel must trace to a question someone asks and a decision the answer drives.

**The test for any element:** "What would the viewer do differently if this changed?" No answer means no element. "It is motivating" is not an answer.

| Tell of a vanity figure | Fix |
|---|---|
| It can only go up (total signups ever, cumulative views) | Replace with a rate for the current period (D-150) |
| It has no target, no basis, no owner | Give it a limit or a comparison, or remove it (D-150) |
| Nobody changes behaviour when it moves | Remove it (D-150) |

Structure follows three depths (D-010): **glance** (the screen answers its question), **inspect** (a panel opened, a filter applied, a hover), **record** (one row or entity with every dimension). Esc goes up one depth. A screen that tries to be all three at once fails at all three.

Quality bar: the 5-second test (D-010). A viewer who knows the domain names what needs attention, and where, within five seconds, from shape, number and position, never from a sentence.

## 2. The audience fork: decide this first (D-150)

Every later choice (density, refresh, chart types, how many marks) hangs off which of three screens you are building. Name it out loud. Most bad dashboards are two types averaged together. One audience per screen; if two audiences need the data, build two views.

| Type | Viewer and cadence | Optimise for | App default density (D-224) | Refresh (D-153) |
|---|---|---|---|---|
| **Operational** (monitoring, queues, support) | Practitioner, glanced at all day, sometimes wall mounted | Anomaly detection: current state against limits, time to notice | compact | Stream, or poll 10 to 30 s (D-150, D-062) |
| **Analytical** (product, marketing, BI) | Analyst or PM, sessions of minutes, exploring | Comparison and cause hunting: filters, segments, previous period everywhere | compact on desktop (D-253) | On load plus a refresh button (D-150, D-062) |
| **Strategic** (leadership, board, weekly review) | Executive, weekly or monthly, often on a phone | Trend and narrative: few numbers, clear targets, direction | touch on a phone, compact on desktop (D-253) | Daily batch; show the batch date (D-150, D-062) |

Rules:
- Mixing registers is the classic failure: a leadership view with second-by-second refresh, or an operations view with quarterly ring charts (D-150).
- The theme follows the OS (D-022). Operational walls are not forced dark; the viewer or OS decides.
- Density is app-wide (D-224): every app starts compact on a fine pointer whatever its audience (D-253), a screen never switches density, and a coarse pointer forces touch (D-062, D-214). The audience decides how much each screen shows, not how tight the controls are.
- The canon replaces the old widget budget (5 to 9 per view) with structural limits: key row max 4, tabs max 4, header max 3 actions, bar max 2 (D-011), plus one question per screen (D-012). Add a craft trade rule: a new panel names the panel it replaces, or justifies growing the screen.

## 3. The screen question and the hierarchy

One screen answers one question (D-012). Write it in the screen header comment and in the fixtures. If you cannot, that is review finding one.

Top to bottom on the canvas, each full width and one job (D-102, D-228). The band is a frameless section; the evidence, breakdowns and records are modules, because each is an object with bounds (D-229):

| Order | Panel job | Answers | Depth |
|---|---|---|---|
| 1 | KPI band | "Are we okay?" | glance (D-151) |
| 2 | Primary evidence (one trend, directly under the figure it explains) | "Why, since when?" | glance (D-152) |
| 3 | Breakdowns | "Where exactly?" | glance, inspect on open (D-010) |
| 4 | Records (table or list) | "Which ones?" | inspect, then record (D-010, D-097) |

Rules:
- **Position is hierarchy.** Whatever sits first is what you declared most important. The most decision-critical figure is first in the band (D-151).
- **The evidence panel explains the band.** Its chart is the trend of the first figure, not a new topic. Proximity reads as relatedness (Gestalt grouping, STRONG). (D-102)
- **Detail never leapfrogs summary.** If the table is the product (a support queue), it is not a dashboard; do not add a KPI band on top for show. (D-150)
- **Panels stack full width.** Two or three share a row only when equal in kind and weight, in equal columns. No card inside a card. Container queries, not the viewport, decide a panel's inner layout (D-102).
- **One hero.** Exactly one element carries the strongest salience (the first figure, or the needs-you mark). A second hero cancels the first (Von Restorff and pop-out, STRONG for memory, MODERATE as a layout rule). (D-012)
- **Rates over totals.** "0,42% fouten, limiet 1%" is a decision; "12.431 fouten" is not. Keep a raw count only when the count is the decision input (queue depth, open incidents) (D-150).
- **Leading beside lagging.** Operational and analytical screens lean on leading indicators (pipeline, error budget burn); a leadership screen may lead with a lagging figure (revenue, churn) but puts its driver beside it (D-150).
- **Title states the question or finding, at most 8 words** (D-140): "Waar komen aanmeldingen vandaan?" (Where do signups come from?). Labels are 2 words max.
- **Every chart states its window and unit** in its meta line: "Laatste 7 dagen, per dag" (D-142, D-140).
- **Grouping.** Proximity first, a hairline second, a container last (Gestalt, STRONG). Box only what has bounds: a chart, a list, a table. A KPI row or a text section is never boxed, and never a box inside a box (D-102, D-229).
- **A fact is stated once** (D-016). A figure that appears twice uses one function and one formatter (section 8).

Retired from the old skill (D-150), with the canon replacement:

| Old rule | Canon replacement |
|---|---|
| 3 to 5 KPI strip | KPI band, max 4 cells (D-151) |
| 5 to 9 widgets per view | One question per screen, panel limits (D-011, D-012) |
| 12-column grid, card spans 2 to 8 | Full-width stacked sections on one canvas, equal columns only when equal, a box only for an object with bounds (D-102, D-229) |
| Filter chips and a chip row | One `FilterSelect` per axis (D-129) |
| Round status dots, green or amber dots | Status glyph in a solid tone (D-029) |
| Pulsing "Live" dot | A glyph state, and only when streaming (D-153) |
| "Every aggregate is a door" | A door only where evidence exists (D-151) |

## 4. The KPI band (D-151, D-231)

A plain row on the canvas, max 4 cells: no frame and no dividers, the cells `--gap-section` apart. More than 4 numbers means a second panel with its own question, not a fifth cell. Working memory holds about four chunks (STRONG that it is small, MODERATE on the number), and figures in a band get compared, so 4 is a defensible heuristic, not a measured cap.

```
 Gezondheid                                                                  vs vorig uur         Panel title, the shared basis once in `meta`
 Foutpercentage            P95-latentie             Verzoeken/s            Waarschuwingen       label, meta ink, max 2 words, entity glyph first (D-259)
 0,42%                     [!] 287 ms               1.240                  1 waarschuwing       figure 24/32, tabular
 ^ 0,11 pp                 ^ 34 ms                  v 3%                   sinds 09:12          caption: arrow plus the change only
 ^ v are arrow glyphs, [!] is the warn StatusGlyph. Cells sit on the canvas, no box, no rules between them. Wireframe only.
```

| Part | Rule |
|---|---|
| Label | Meta ink, max 2 words (D-140). Same name everywhere the metric appears (D-016). Every label carries its glyph (D-259): `KpiCell.icon` is the metric's entity glyph from the registry, the same one the nav and the palette use (D-221), bare before the words in the label's ink at `sm` (the label is meta text), never on a tile (D-243). A cell without one keeps the empty slot and warns in development. |
| Figure | `figure` role: 24/32, weight 500, tabular (D-051, D-054, D-247). The biggest thing in the cell. Reserve its final width so a roll or refresh never shifts the row (D-092). |
| Unit | In muted ink, next to the figure, never in faint ink (D-024). |
| Delta | The cell's one line under the figure, in meta ink (D-231): an arrow glyph plus the change ("+3,0%", "+34 ms"). Never a delta without a basis, on the band or on the cell. Sign and arrow carry direction, so it survives greyscale (D-029). |
| Basis | The comparison the deltas share ("vs vorig uur") is said once, beside the section title: `Panel` `meta` shows it, `KpiBand` `basis` gives it to every cell, so a screen reader still hears it per cell. A band whose deltas compare against different things keeps a per-cell `delta.basis` and names no shared one. Never the same basis printed in every cell. (D-151, D-248) |
| Delta tone | Muted ink. Good or bad is expressed only by the status glyph beside the label when the figure crosses its limit (`status` `warn` or `danger`; D-014, D-029). Up is not good: churn and latency go up badly, so each metric declares a direction (ceiling or floor) and the cell carries `delta.good`, never inferred from the sign of the change (D-178, D-220). |
| Meter or spark | Only in a figure tile (`layout="tiles"`, below, D-260). A plain key row has no room for a third line. A spark is context only: no axes, no labels, a monotone curve (D-266), the wash and an end dot, in a fixed-height box (`Spark`); a point shows only at the end of a spark, and on a line only on the hovered or focused point. A meter is a single value against a limit ("27 van 30") or a split in shares with each count above its start ("4 \| 1", `SplitMeter`). One visual per tile. |
| Caption | Used only when the cell has no delta: a limit, window or as-of time takes the one line under the figure. A cell shows the delta or the caption, never both, and never a third line (D-231). `KpiBand` enforces it: with a `delta` the `caption` is not drawn. Min line box 1.3 (D-098). A figure tile (section 4.1) is the exception: its caption is its own line under the visual and sits with the delta. |
| Doorway | A cell opens its record only where evidence exists; then it shows the chevron and a focus line (D-151, D-121). A frameless cell gains its hover ground only when it is a doorway. A doorway lands on the record with the active filters riding along, and the way back keeps them (D-018). No evidence, no chevron, no hover ground. |
| Unknown | "Geen meting" in muted ink with the broken-ring glyph, never `0` and never a tween (D-015). |
| Loading | A skeleton twin sharing the loaded cells and gaps, hidden 200 ms then shown at least 300 ms, crossfaded in place (D-091). `KpiBand` does it itself when given `pending` (each cell keeps its box and swaps content for its twin); `KpiTwin` is the same twin for a place where the band is not mounted yet. |

### 4.1 Figure tiles: a band of 4 or 4 x 2 (D-260, D-262)

The reference CRM is the bar for a worked figures page, so an overview or a list screen may carry its figures as tiles: `<KpiBand layout="tiles" cells={...} basis="..." />`, 4 wide, or 4 x 2 (up to 8) only on a figures page; the band above a list stays at 4 (D-262), and a plain key row stays at 4 (D-011). The tiles share one `.s-1` surface with hairlines between them (a tile is a cell, never a box in the box); the proof spec counts a tile band as `data-key-tiles`, not as a key row.

Every tile has the same four rows, so a tile without a visual or a caption keeps its place and the band never reads ragged: the label with its glyph (D-259) and a chevron when it is a doorway, the figure with its delta on the end edge (basis said once, D-248), one visual slot (`meter`: `{ value, limit }` or `{ split: [...] }`; or `spark`: the recent values) and one caption line (`caption`) that says what the visual measures ("27 van 30 deze maand", "Bezig, gepauzeerd, klaar"). A tile with a meter past its warn line also sets `status`. The tiles always fill the row: a band of 3 figures is three equal columns and a band of 2 is two (never 3 tiles and an empty fourth cell, D-262); at 5 to 8 it is 4 wide. At rest nothing else is written (D-248). Below 40rem the band goes 2 by 2. While `pending` each tile shows its four-row twin.

Rounding follows the decision, not the database (D-150): "€ 482.000", not "€ 481.733,12". The exact value lives in the tooltip and the record (D-127, D-142). Percent has one decimal at most (`fmt.pct` prints one); a limit that demands a second decimal ("99,95%" for a 99,9% target) needs `// canon-gap: pct with two decimals` until `format.ts` has it.

Delta wording (nl-NL default, D-142, D-143). The change sits in each cell; the basis is said once (D-248):

| Situation | Dutch | English |
|---|---|---|
| Percent change | `+3,0%` | `+3.0%` (D-151, D-142) |
| Percentage points | `+0,6 pp` | `+0.6 pp` (D-151, D-142) |
| Absolute | `+34 ms` | `+34 ms` (D-151, D-142) |
| Flat | `gelijk` | `flat` (D-151, D-142) |
| Shared basis, in the panel meta | `vs vorige maand` | `vs last month` (D-248) |
| Mixed basis, per cell | `+34 ms vs vorig uur` | `+34 ms vs last hour` (D-248) |
| No basis yet | `nog geen vergelijking` | `no comparison yet` (D-151, D-142) |

Reflow: 4 cells in a row, 2 by 2 in a narrow container, one column only below that, with `--gap-section` between cells in both directions. A container query decides, not the viewport (D-102). On a phone the band stays the first panel and the first screen is the band plus the first evidence chart.

Number changes (D-078): a figure never animates on first paint or first visit. It rolls only when its value changes on screen, from the previous value, over the travel duration (440 ms), with its final width reserved. Updates arriving mid-roll coalesce. Reduced motion removes the roll (D-081).

Kit: `KpiBand` (`kit/components/KpiBand.tsx`), the `keyRow` of a `Panel` (a `frame="section"` panel, or none; `shell-and-layout.md` section 3). Frameless since D-231, with the same props: `cells` (at most 4; throws in development), `label` (the band's accessible name) and `basis` (the one comparison every delta shares; put the same phrase in the `Panel` `meta`, one quiet phrase beside the title; a delta with no basis on the cell or the band throws in development; D-248). Each cell: `id`, `label` (at most 2 words), `icon` (the metric's entity glyph from the registry; every cell carries one, D-259), `value` (`null` for no reading), `format`, `reserve`, `round`, `delta` (`{ text, direction, good, basis? }`; `basis` only for a mixed-basis band, otherwise the band names it once and the cell shows arrow plus change), `caption` (the one line when there is no delta), `status` (`warn` or `danger`: the metric is past its warn or critical line, and the cell shows the registry's threshold mark, `over-warn` "Boven grens" or `over-limit` "Boven limiet", beside the label; those words are about a number, never the timing words `late` "Te laat" or `failed` "Mislukt"; an app registry built from `kitMeanings` has them), `onOpen` (makes the cell a doorway with a chevron, only where evidence exists). It uses `Figure` for the figure, marks a changed value once, and emits `data-key-row`, `data-figure` and `data-kpi` for the proof spec. Define each metric once (section 8) and build the cells from it; compute `status` from the metric's thresholds (section 6). Below a 36rem panel width the cells go two by two, by a container query on the panel, so it follows the panel and not the viewport (D-250).

## 5. Chart selection and the chart rules (D-152)

Choose the chart by the question the viewer asks, never by what the library draws prettiest. The perceptual ranking behind it: position on a common scale, then length, then angle and slope, then area, then colour intensity (Cleveland and McGill's ranking, carried over from the old skill and not re-verified here; treat as craft).

| The viewer asks | Use | Why |
|---|---|---|
| How is X changing over time? | **Line** with a fading wash | Slope is the message (D-152) |
| How do discrete periods or categories compare? | **Bar**, vertical for periods, horizontal sorted by value for ranking | Length is the second best channel (D-152) |
| What is the value now, against a limit? | **Figure with meter or spark** (a KPI cell) | One number needs no axes (D-151) |
| What parts make up a whole, 5 or fewer? | **Ring** with the total in the middle and the rows beside it | Only when the whole is the point (D-152) |
| What parts make up a whole, more than 5? | **Sorted horizontal bars** | Angles are judged poorly (D-152) |
| How is a signed total built up? | **Horizontal bars from one baseline** (new, expansion, contraction, loss, net) | A ring cannot show negatives (D-152) |
| How is quantity lost between stages? | **Funnel**: one bar per stage with the pass-through share between stages | Only when flow is the question (D-150) |
| How are values distributed? | **Histogram** | Averages hide tails; ops decisions live in the tail (D-150) |
| Where is intensity across two dimensions? | **Heatmap**, single hue, `--chart-ramp-1` to `--chart-ramp-5` (see below) | Scales to thousands of cells; the pattern is the message (D-152, D-177) |
| Are X and Y related? | **Scatter** | Position twice (D-150) |
| What are the exact values, which items? | **Table** (section 5.4) | A table is a precision instrument (D-150) |
| How far along is a bounded process? | **Meter** | A radial gauge spends 4 times the space (D-150) |
| How much of a limit is used, and by what? | **CapacityBar** (section 5.3) | One row of parts against one limit, the remainder visible (D-232) |

Heatmaps use `--chart-ramp-1` to `--chart-ramp-5`: opaque mixes of `--chart-1` into `--surface-0` at 12, 30, 50, 70 and 90 percent, built at build time, so no translucency enters a mark (D-177, D-020, D-032). Breach cells carry the status glyph, so the pattern survives greyscale (D-029).

### 5.1 Rules for every chart (D-152)

| Rule | Detail |
|---|---|
| Trend is a line with a wash | Wash alpha 0.22 fading to 0 downward, inside the plot only (D-032). It is the one sanctioned gradient. |
| Previous period | A dashed line in `--chart-previous`, drawn behind the current line. Series 1 is always "now" (`--chart-1`). (D-152) |
| No gridlines | One baseline (`--chart-baseline`). No y-axis furniture; the exact value appears on hover. (D-152) |
| Quiet at rest | The lines, the series names at their ends and the first and last x tick (12px muted text, D-052). Nothing else: no readout row, no start or end value labels, no "(deels)" text (the hatch says it), no text on a reference line or a marker (D-248). |
| Exact value on hover or focus | One readout line over the top margin: the date, the values, the label of a marker near the point and the threshold names. It shows only while a point is hovered or focused, and the plot never moves. Hover dims the other series (D-032). Keyboard users get the same readout on focus, and the table fallback gives the same values. (D-152, D-248) |
| Threshold lines | A reference line ends in its status icon (the warning glyph for warn, the error glyph for danger), so it never rests on colour alone. Its name shows in the hover readout, and the chart's accessible name lists every reference and marker label. (D-029, D-248) |
| Axis range | The x range comes from every series, the previous period included, so a full previous period never runs outside the plot. A period in progress ("today so far", "this month so far") is `inProgress`, see the next block; `y: null` is for a real gap inside the data (a probe that was down), hatched between its neighbours, never for the unseen rest of the period. In development a non-finite `y` (NaN, Infinity) throws with the series id, because it would draw a silent broken path. |
| Period in progress | `inProgress={{ open, end?, bucket? }}`: the plot runs to the `end` of the period, the line stops at the last complete point, and only the bucket in progress (from `open`, one `bucket` wide) is hatched, with no label. The future after it is plain empty plot, never hatched. A `previous` series runs the full range, dashed. See "A period in progress" below. |
| Loading | `Line` takes `pending` and shows its `ChartTwin` (the plot as one bar, the two end ticks as two short ones) at the chart's own height; both are in `kit/components`. |
| Under 3 points | Draw the number, not a chart (D-152). |
| Ring | Only for 5 or fewer shares that sum to a whole; total in the middle (D-152). |
| No dual axes | Two unrelated scales manufacture correlation. Use two panels or index both to 100 (D-152). |
| Bars start at zero | Length encodes value; truncating lies. A line may zoom its y-range, and says so in the meta line (D-150). |
| Lines for continuous time only | Categories get bars. A line is a **monotone cubic curve** through its points (Fritsch and Carlson, as d3's `curveMonotoneX`, written in `kit/curve.ts`; D-266, which replaces the linear segments of D-150): smooth like the reference CRM, and it never overshoots a point, so a spike is still the data point and never a bulge the data does not have. The wash under the line follows the same curve. A target stays a step line (D-260). `curve.selftest.mjs` asserts that every control point of a segment stays inside that segment's y range. |
| Sort categories by value | Unless the axis has intrinsic order (age bands, funnel stages) (D-150). |
| Direct labels over legends | Up to 4 series label at the line end. More than 5 series means small multiples with a shared x-axis (D-150). |
| Series colour | `--chart-1` to `--chart-5` in order. The accent is never a series (D-025). Status tones are never series. Each series also differs by label, dash or marker, never hue alone (D-029, WCAG 1.4.1). |
| Marks | Lines, bars and glyphs use text tones (`--ok`, `--warn`), never the `*-fill` tones, which only back their on-text (D-029). |
| Motion | No draw-in on first paint. A new point appends in place; the chart keeps its drawn size while a neighbour travels, then measures once (D-077, D-093). |
| No 3D, no area for magnitude | Bubbles only for a third variable on a scatter (D-150). |
| Text alternative | A one-sentence takeaway as caption or description ("Fouten piekten op 2,1% om 14:30, nu dalend") and a table toggle (WCAG 1.1.1, D-150). |

Kit: `Line`, `Bars`, `Ring`, `Heatmap` and `Meter` in `kit/components/Charts.tsx`, and `CapacityBar` (section 5.3), implement these rules (tokens only, no gridlines, one baseline, quiet at rest with two end dates, previous period dashed, no draw-in). They fill the width of their container (`.chart`, `.bars` and `.chart-ring` stretch; D-250). The ring's root class is `chart-ring`, because Tailwind owns `.ring`. Their props:

| Component | Props |
|---|---|
| `Line` | `label`, `series` (`{ id, label, points: {x, y or null}[], tone 1 to 5, previous }`), `xLabel(x)`, `yFormat(y)`, `height`, `references` (`{ id, y, label, tone: danger or warn, dashed }`; the line ends in its status icon and the label shows in the readout), `markers` (`{ x, label }`, for example a deploy; no text on the chart), `target` (`{ id, label, points: {x, y}[], tone? }`, a goal drawn as a step line behind the series and named at its end, D-260), `caption` (one reserved line under the plot that states the result, "Doel 5 per dag. 8 van 14 dagen gehaald"; it keeps its line, so the chart never changes height), `inProgress` (`{ open, end?, bucket? }`, a period in progress: the line stops at the last complete point, the open bucket is hatched, the plot runs to `end`; `partialFrom` is the old form, deprecated), `className`, `pending` (shows the `ChartTwin` while the first load runs). The hover readout overlays the top margin and reserves no row |
| `Bars` | `items` (`{ id, label, value }`), `format`, `signed` (bars from one baseline), `tone`, `label` |
| `Ring` | `shares` (`{ id, label, value }`), `total`, `format`, `label`, `size` |
| `Heatmap` | `label`, `rows`, `cols`, `values` (a number, or null for the hatch), `format`, `breach` (cells past it carry the status glyph), `rowHeight`. Its readout is one strip of one line above the grid, invisible until a cell is hovered or focused (D-248) |
| `Meter` | `value`, `limit`, `warnAt` (default 80 percent of the limit), `pace` (the share of the limit expected by today, 0 to 1), `label` |
| `CapacityBar` | `title`, `showTitle` (default true; false inside a `Panel`), `caption`, `segments` (`{ id, label, value }`), `limit`, `format`, `remaining` (`(left) => string`), `warnAt` (default 0.8), `pace`, `className` |

**A period in progress** ("orders per hour today so far"). The wrong ways, all seen in builds: padding today with zeros for the hours to come (the line falls to 0 at the current hour), drawing the half-filled current bucket as a reading (the same fall), hatching every future hour (the plot is mostly hatch), and a NaN from an empty bucket (a silent broken path). The right way:

```tsx
const HOURS = Array.from({ length: 24 }, (_, h) => h);   // the whole period on the axis
const now = new Date().getHours();                        // 14 at 14:20; the bucket 14 is still filling
<Line
  label="Bestellingen per uur, vandaag tot nu"
  series={[
    { id: "yesterday", label: "Gisteren", previous: true, points: HOURS.map((h) => ({ x: h, y: yesterday[h] })) },   // the full period, dashed
    { id: "today", label: "Vandaag", tone: 1, points: HOURS.slice(0, now).map((h) => ({ x: h, y: today[h] })) },       // only the complete hours: 0 to 13
  ]}
  inProgress={{ open: now, end: 23 }}   // hatch hour 14 only; the plot runs on to 23:00
  xLabel={(h) => `${String(h).padStart(2, "0")}:00`}
  yFormat={fmt.int}
/>
```

- `open` is the x where the bucket in progress starts. A non-previous point at or after it is left out even if you pass it, so a half-filled bucket never draws. `end` is the right edge of the plot (the last hour, or the next midnight); leave it out to run to the largest x in the data or to the end of the open bucket. `bucket` is the width of one bucket in x and defaults to the smallest step between two x values.
- Pass the lead series only up to now: no zeros and no nulls for the future. When the period is closed (yesterday, last month) leave `inProgress` out and the whole line draws.
- The hover readout and the arrow keys walk the complete points only; the previous period still shows its value at the same x. The chart's gallery case is "Lijn, periode loopt" (`gallery/src/screens/Components.tsx`).

A text alternative for each chart (a one-sentence takeaway and a table toggle) is the app's job `[manual]`. If an app uses another chart library, it follows the same rules and its colours come from the same tokens.

### 5.2 Meters, share bars and sparks

- **Meter direction (`good`).** A meter says which way is good, as a metric's direction does (section 6): `good="down"` (the default, every meter before the option) is a ceiling, so it warns at `warnAt` (80% of the limit when unset) and is danger at the limit: usage, load, spend. `good="up"` is a goal: progress, a share reached, uptime. It is in plain ink while the value is above `warnAt` and warns when it is at or below it; with no `warnAt` it never warns, and the limit is the goal, so reaching it is not an alert. `good="none"` is a share or a mix with no good end: plain ink, no warn tick. The same prop is on `KpiBand`'s `meter` (`{ value, limit, warnAt?, good? }`) and on `CapacityBar`. A "92% done" meter must not draw the warn tick of a usage meter.
- **Meter:** a track 8px (12px when large) with a fill in a text tone and a warn tick at the metric's `warnAt` (D-154, D-178). A budget meter also shows a pace tick, the share expected by today, and warns when the value is ahead of pace and past `warnAt` (D-220). Pass `pace` (0 to 1) to the kit `Meter` and it draws the pace tick and warns only when the value is ahead of pace and past `warnAt`. A share past 100% draws a full track and the figure says the number. Growth uses `scaleX`, never width (D-093).
- **Source share bars:** a tabular share in a reserved 2.75rem right-aligned slot, plus a 2px bar growing by `scaleX`; counted shares sum to 100 and sort largest first. The card never changes size when its share arrives (D-092, D-093).
- **Evidence or confidence:** shape plus 3 segments plus a short word, never a percentage where the data is a grade (D-029).
- **Funnel and stacked bar:** a bar per stage with the pass-through share between stages. No legend; label the segments. (D-150, D-093)

- **A target is a step line (D-260).** `Line` takes `target={{ id, label, points }}`: each point holds its y from its x until the next point's x, the last to the end of the plot, so a goal that changed is a riser, not a slope. It is drawn behind the series in a series colour, named at its end ("Doel") so it never rests on colour alone, and the readout adds its value. A `caption` under the plot states the result in one line ("Doel 5 per dag. 8 van 14 dagen gehaald"); it takes one reserved line, so the chart never changes height.
- **A ranking with thin meters (D-260).** `RankList` (`kit/components/RankList.tsx`) is the reference CRM's "Grootste bewegingen": the largest first, each row a label with its glyph, the figure at the far end (an arrow before a change, toned by whether it is good) and one 4px meter under it whose fill is the row's share of the largest, in neutral ink in every row (a healthy page is quiet, D-014, D-154; danger as a fill belongs to a metric that crosses its threshold). Use `Bars` for a few values read from a zero baseline; use `RankList` for a ranking whose rows carry a glyph or are doorways (`onOpen`). `RankRow` is exported for a `FitList` that has to fit a box and end in a counted row.

### 5.3 Capacity bar (D-232)

How much of a limit is used, and by what: tokens in a window, storage by type, a budget by team. `CapacityBar` (`kit/components`) draws one row of segments against one limit. Props: `title`, `showTitle` (set `false` inside a `Panel`, whose header already carries the title; the bar keeps `title` as its accessible name), `caption` (the scope and period, in meta ink), `segments` (`{ id, label, value }`), `limit`, `format`, `remaining` (`(left) => string`, so the words stay the app's: "31.584 tokens over"), `warnAt` (default 0.8), `pace` (the share expected by today, 0 to 1).

```
 Gemiddeld tokengebruik                                                     150.000 limiet
 Belangrijkste gemeenten, Q4 2025                                         limit: plain meta text, no chip
 [] Chats 82.000   [] Concepten 24.000   [] Context 9.000   [] MCP 3.416    legend: every segment, with its figure
 [###########################] [#####] [##] [#] [ plain track ............ ]   segments carry no text; "31.584 over" shows only when it warns
```

- **Shape.** One row, 40 tall (`--size-capacity-bar`), radius 8, segments largest first and 4 apart. The segments step down the single-hue ramp from `--chart-ramp-5` (D-177). The unused remainder is the plain track (`.s-2`). The limit is plain meta text top right, or the panel's `meta` inside a Panel (D-252). The remaining figure shows only when it warns; at rest it keeps its place invisibly.
- **Never hatch free space.** Hatching means unknown (D-015, D-232). Free capacity is a plain track; a hatched free area reads as a missing reading.
- **Segments carry no text (D-242).** The legend row above the bar names every segment with its figure, in segment order, with 8px square swatches (squares, never round dots, D-029), so nothing ever truncates. Only the remainder can show a figure, and only when it warns (D-252): inside the plain track when it fits, else on a line under the bar. D-232's earlier rule that a wide segment labels itself is retired.
- **Warn.** Past `warnAt`, or ahead of `pace` (D-220), the remaining figure takes the warn tone and the warn glyph (`status` tier), never colour alone (D-029). The segments keep their ramp; only the remainder speaks.
- **Growth** uses `scaleX` and the freeze-on-travel rule (`layout-stability.md` section 5); width never animates (D-093). The bar's box is reserved, so a segment arriving moves nothing (D-092).
- **Segment count.** The ramp has five steps, so a bar has at most five segments: past that the smallest merge into a fifth, "Overig" (D-232). `CapacityBar` does the merge.
- Over the limit: a full row, no remainder track, and the figure says the number, as a `Meter` does (section 5.2).
- Where it sits: on the canvas under the figure it explains. One value against a limit stays a `Meter` in its KPI cell.

### 5.3.1 Generated documents (an invoice PDF or HTML, a printed report)

A document you generate is a page of its own, not a screen: it has no theme toggle, it is read on paper or in a viewer, and it leaves the app, so it never takes the app's dark ground. Its colours still do not come from nowhere, and a hex typed into the template trips `raw-colour`. There are three honest ways, in this order:

1. **Take the light tokens.** `import { colors } from "kit/generated/tokens"` and build the stylesheet string from `colors.light` ("ink", "ink-muted", "line", "surface-0", the one accent): `color: ${colors.light.ink}`. The generated token file is the source of the values, so nothing is typed by hand and a token change reaches the invoice. Always the light set, whatever theme the app is in: paper is light.
2. **System colours** where a viewer should decide: `CanvasText`, `Canvas`, `GrayText`, `LinkText`. They are keywords, not colours, and need no comment.
3. **A fixed brand colour the shop must print** (a logo's own red): one const block in one file, each line with `// canon-allow: raw-colour <reason>` ("the shop's printed brand colour, not an app colour"). The reason is mandatory (`enforcement.md` section 4) and the line is a review item.

A document uses the same type roles at print sizes, figures from `format.ts` (`fmt.money`, `fmt.date`) so the amounts and dates match the screen, tabular numerals for every amount column, and the same words from the registry. It does not need `@media (prefers-color-scheme)` and never an inline `style="color:#..."`. The file is made in `make()` and handed to `download()` (`interactions.md` section 2).

### 5.4 Tables are not a failure state

Use a table when the viewer needs exact values, many attributes per item, lookup of a known row, or row actions (D-150).

| Rule | Detail |
|---|---|
| Alignment | Numbers right-aligned in tabular numerals; text left-aligned (D-054). |
| Default sort | The column that matters, worst first on operational tables (severity, then age) (D-150). |
| Micro visuals | An inline meter for one magnitude column, a spark for a per-row trend, a status glyph plus word for state. Never a bare coloured mark (D-029). |
| Length | 10 to 20 visible rows, then a counted fold: "Nog 14 rijen" opens the record list (`FitList`, D-097, D-212). Primary lists scroll in a named region or virtualise; the hidden count is always shown. |
| Rows | `min-height` row of the density, never `height` (D-062). Row actions hold their space (D-092). |
| Healthy rows | No mark, only an `sr-only` state word (D-014). |
| Sideways scroll | Only a table inside its own scroll container (D-090). |

## 6. Thresholds and alert semantics (D-154)

Status is a language with a small vocabulary used with perfect consistency and spent sparingly. The governing effect is alert fatigue: signals that fire without needing action train viewers to ignore that class of signal (habituation, MODERATE).

| State | Means | Treatment (D-029) |
|---|---|---|
| Healthy | No action needed | **Nothing.** No mark, no green. An `sr-only` word (D-014). |
| Info | Aware, not act (a deploy, a change) | Info glyph, info tone, small. Never competes with a warning. (D-029) |
| Warn | Look soon, degrading, near a limit | Warn glyph in the warn tone, plus the short word when there is room (D-029, D-154) |
| Danger | Act now, limit breached | Danger glyph and tone, plus the word, plus position (sorted first) (D-029) |
| Unknown | Cannot tell (no reading, lost source) | Broken-ring glyph or hatching plus "Geen meting" (D-015). Not healthy, not danger. |
| Stale | Data is older than twice its refresh interval | The `history` glyph, muted tone, the as-of time (section 7). Not danger: a data problem is not a business problem. The clock belongs to polled data, so stale never differs from "Bijgewerkt" by tone alone. (D-153, D-196, D-250) |
| Acknowledged | Someone is on it | Row dims to muted ink and shows who and when; it does not vanish (D-154) |

Rules:
- **Healthy is quiet.** A dashboard of green has spent its signal budget announcing nothing. One warn glyph among unmarked rows pops out preattentively (pop-out, STRONG); a wall of colour has no singleton (D-014).
- **Never colour alone.** Every state is glyph plus tone, plus the word when there is room, otherwise tooltip and `sr-only` (D-029). About 8% of men have red-green deficiency; test every status view in greyscale.
- **Warn before the critical line.** Every metric declares a direction (ceiling or floor), a critical line and `warnAt`, and these thresholds are set per metric before the fixtures are written, so the fixtures show the real tones (D-220). The default `warnAt` is 80 percent of the way from target to critical (for a cap with a target of zero, 80% of the cap); a floor metric such as uptime 99,9% sets its own (D-154, D-178). Warn exists to protect danger. Binary healthy/danger systems turn into panic or silence.
- **Red is budgeted.** A normal day shows zero danger elements. If the `normal` fixture shows red, recalibrate the thresholds (D-154, D-220). Counting danger elements on the `normal` fixture is `[manual]`; no gate does it yet.
- **Age tones.** Warn at 24h, danger at 72h by default, configurable per list. They apply only to items waiting on the user (a decision, a reply, a review), not to items merely sitting in a system and not to freshness: data turns stale when its age passes twice its refresh interval (D-154, D-196, D-220).
- **Worst child wins.** A group tile shows its worst member's tone plus a count: "3 van 12 waarschuwing" (3 of 12 warning). Criticality does not average (D-154).
- **Counts over fields of marks.** "1 kritiek, 5 waarschuwing" beats forty dots; per-item marks belong to the record depth. (D-154)
- **Alert list.** A table sorted by severity, then recency, with columns: severity (glyph plus word), what, where, since (relative), and one action. Acknowledge changes state visibly (D-154, D-011 bar max 2).
- **Transitions are events.** A metric entering warn is marked once at the place it changed (section 7); one sitting in warn is steady. Re-marking a 3-hour-old warning on every refresh is the most fatiguing form of refresh theatre (change blindness and habituation, STRONG and MODERATE). (D-154)
- **No blinking, ever.** Escalate by position (top of the sorted list), count and size. One entrance mark when a danger arrives, then steady (D-077: only loaders loop).
- **Recovery is shown once.** A cleared danger shows the ok glyph and "Hersteld" for that view, then goes quiet, so the viewer knows it recovered and the data did not just go stale. (D-154)
- **Destructive controls rest quiet.** A delete affordance does not carry danger fill at rest: a `HoldButton` rests as a secondary with danger ink and its danger fill grows only while held, so a scan for "what is broken" does not snag on delete buttons (D-217, D-150; `interactions.md` section 9).
- **Where the limit lives.** Show the threshold as data: a reference line at the limit ("Limiet 300 ms" in the hover readout, no text on the line), warn dashed at `warnAt` and danger solid, each ending in its status icon, plus a breach marker where the series crossed. Reference lines, not shaded bands, because D-029 bans tints and D-032 allows translucency inside a plot only for the series wash and hover dim. Annotate causes (a deploy marker) on the timeline.

The kit has no threshold helper: write one function per concept in the app (D-016) and have the cells and the alert list both call it.

```ts
// thresholds.ts: app code, one function per concept (D-016, D-154, D-178, D-220).
export type Level = "ok" | "warn" | "danger";
export type Limit = { direction: "ceiling" | "floor"; target: number; critical: number; warnAt?: number };
export const warnAtFor = ({ target, critical, warnAt }: Limit) => warnAt ?? target + 0.8 * (critical - target);   // default: 80 percent of the way
export function levelFor(value: number, m: Limit): Level {
  const past = (line: number) => (m.direction === "ceiling" ? value >= line : value <= line);
  return past(m.critical) ? "danger" : past(warnAtFor(m)) ? "warn" : "ok";
}
export const ageTone = (hours: number, warn = 24, danger = 72): Level => (hours >= danger ? "danger" : hours >= warn ? "warn" : "ok");   // items waiting on the user only
```

## 7. Freshness and live data (D-153)

The implicit claim of a data screen is "this is the state of the world". The viewer must always be able to tell how current it is and must never be misled by silence.

### 7.1 Cadence follows the decision

Match refresh rate to decision rate, not to what the backend can do (D-153).

| Screen | Decision cadence | Refresh | Label |
|---|---|---|---|
| Operational | Minutes matter | Stream, or poll 10 to 30 s | "Ververst 14:05, elke 30 s" (D-153) |
| Queues, live ops | Within the hour | Poll 30 to 60 s | "Ververst 14:05" (D-153) |
| Analytical | Daily | On load plus a refresh button | "Gegevens t/m za 6 dec" (D-153) |
| Strategic | Weekly to monthly | Daily batch; no polling | "Gegevens t/m za 6 dec (dagelijks)" (D-153) |

A weekly decision metric updating every 5 seconds is refresh theatre: backend load, motion noise and implied volatility. Under-refreshing an ops board is an outage found by a customer. When unsure, refresh honestly and label honestly.

### 7.2 Showing freshness

- Every data screen shows when its data is from, in muted meta text. Relative under 7 days ("5 min", "3 u", "2 d"), then a date ("5 dec"), with the year only when it is not the current one (D-175, D-142). Relative stamps self-update; a frozen "2 min" that has sat for an hour is worse than an absolute time.
- **One control in the header status slot: `FreshnessControl`** (`kit/components/FreshnessControl.tsx`; D-179, D-213). Props: `at` (timestamp in ms, or `null` for unknown), `pending` (true while the first load runs: the loader and "Laden", never "Geen meting", because nothing has been tried yet; a failed first load is `at: null` without `pending`), `since` (the relative formatter, `fmt.since`), `now` (a clock, so a frozen fixture never goes stale by itself), `paused`, `onPausedChange`, `staleAfter` (required: twice the refresh interval, in ms), `streaming` (true only for streamed data), `tick` (re-render interval, default 30 s), `reserve` (the widest text the formatter prints; default "59 minuten geleden"). Pressing it toggles pause (`aria-pressed`). It is one button in the header status slot (`HeaderSlot slot="status"`), so it is not an action: the header keeps its 3 actions and nothing sits in a strip under the header (D-011, D-101).
- **Its states.** Polled and fresh: the clock glyph with the relative time. Streaming and fresh: the live glyph (accent) with the relative time. Stale (age past `staleAfter`): the `history` glyph in muted ink and "Verouderd" (D-250). Unknown (`at` is null): "Geen meting". Paused: the paused glyph and "Gepauzeerd"; nothing refreshes. Its width is reserved for the formatter's widest output, so the ticking time never moves a neighbour (D-213, D-092).
- **Per panel when sources differ.** If billing is daily and traffic is live, one page stamp lies about one of them. Each panel meta line carries its own window and recency. (D-153)
- **No live dot** (D-153). A "live" claim is the `live` glyph, shown only when data genuinely streams (`streaming`); a polled screen shows the clock with its relative time and states the cadence in the tooltip (D-213).
- State the cadence once, in the freshness tooltip: "Gesynchroniseerd per uur" (synced hourly). "Why does this not match the source?" is nearly always a cadence mismatch. (D-153)

### 7.3 Stale, last known good, disconnected

- Define an expected-freshness limit per source (`staleAfter`, twice its refresh interval, D-196). Beyond it, the affected panels show the `history` glyph in muted ink and "Verouderd" (the panel meta line may add the as-of time, "14:02"), and keep the last known good data, labelled as history, never as present (D-153, D-095, D-213).
- **Disconnected is not empty.** A lost stream shows one banner ("Verbinding weg, gegevens van 14:02") with automatic retry. Never blank the screen; never keep rendering as if connected. The panels keep their last known data on screen, so a failure that affects the whole screen is one `Banner`, never a `ResultFace` per panel and never "Geen verbinding" repeated in every section (say it once, D-251). A banner overlays the canvas top margin and never pushes content; no empty row is reserved above the content for it (D-096, D-092, D-248).
- Stale is muted and carries the `history` glyph, never danger-toned. (D-153, D-029, D-250)

### 7.4 Update behaviour

| Behaviour | Rule |
|---|---|
| Zero layout shift | Data updates in place; widths reserved; chart frames stable (D-092, D-099). |
| Refetch | Keeps the old data on screen; never a spinner over content (D-095). |
| Debounce | Refresh after writes settle (700 ms in the reference CRM), never on every event (D-153). |
| Pause on interaction | While a pointer hovers a chart, a tooltip is open, rows are selected or a feed is scrolled, updates buffer and resume on disengage with "3 nieuw" (D-153). |
| Streams of items | New items accumulate behind "12 nieuwe berichten" instead of pushing the viewport (D-153). "Meldingen" is reserved for in-app toasts (D-219). |
| Visible pause control | Every auto-refreshing view has a visible pause control (WCAG 2.2.2 A): the freshness read-out in the header status slot, which toggles pause on press (tooltip "Updates pauzeren"). Pausing on interaction is not that control (D-153, D-179). |
| Manual refresh | Always present on a refreshing view: the user's "I do not trust this" valve (D-153). |
| Mark change once | At the place it changed, then rest (see below). (D-078) |
| Time series | Extend, never redraw; a blank-and-repaint reads as broken (D-093). |
| Hidden tab | Polling and animation pause; resume with one refetch (D-077). |

**Mark a change once, at the place it changed** (change blindness, STRONG as a perceptual finding; the dashboard application is inference). Large changes without a local transient go unseen, while continuous ticking makes real changes invisible (habituation). A changed figure rolls once (D-078). A flipped status shows its new glyph with one surface-duration crossfade (D-071). Nothing flashes when a poll returns the same value. Reduced motion keeps the 120 ms crossfade and the new state (D-081).

A new or updated row or value carries the changed mark: the selected ground fades in at micro, holds 1000ms, fades out at travel. A refresh with no change marks nothing. Under reduced motion the mark holds and cuts (D-180). Kit: `useChangedMark`, `useChangedKeys` and `changedAttr` from `kit/components/changed.ts`; `KpiBand` already uses them.

### 7.5 Loading, empty, failure per panel

- **The shell renders at once; panels load independently.** One slow query never blanks the page. Skeleton twins fill the exact final box; no page-centre spinner (D-091, D-092).
- **Never let loading look like zero.** No empty axis frame before data. Skeleton until data (`ReadState`, `Panel state="loading"`), frame with data (D-015, D-095).
- **A screen empty for one reason says so once (D-251).** One screen-level empty state (icon, one line, one action), not a copy in every section, and no tabs, exports or freshness lines around nothing.
- **Partial failure is survivable.** A panel whose own data failed shows its own `ResultFace` in its box (unreachable, titled "Geen verbinding"; unauthorised; rejected) with a retry, while the others keep working. Whole-screen failure for one query is amputation (D-125). When the failure affects the whole screen (the server is unreachable, the data is a day old) it is said once with one `Banner` and the panels keep their last known data; a `ResultFace` in every section would say the same thing five times (D-251).
- **Three empties that look alike and mean opposite things (D-125):**

| Empty | Meaning | Show |
|---|---|---|
| No data yet | New account, nothing connected | One line plus one action: "Eerste bron verbinden" (first-run building, interactions.md, D-169, D-174) |
| Zero is the answer | "0 fouten in dit venster" | The chart with its zero line and the figure `0`; never an empty-state graphic for good news (D-125, D-015) |
| Filtered to nothing | Active filters match no rows | Echo the filters and offer "Filters wissen" (section 9) (D-129, D-125, D-174) |

- Known-length work (imports, exports) shows determinate progress with bytes and rate, never a spinner (D-095).

## 8. One function per concept; unknown is never zero

**One function per concept** (D-016). A number appearing on two surfaces has one definition, one formatter, one source and one time basis. Trust erodes faster from inconsistency than from error (WEAK as direct evidence, MODERATE as a mechanism). Define each metric once, with its entity glyph (D-221) and its thresholds (D-220), and read it everywhere (`fmt` is `makeFormat`, `copy.md` section 8):

```ts
// metrics.ts (every metric has its entity glyph, D-259; a band takes its shared basis from here when every cell agrees)
export const metrics = {
  errorRate: { id: "errorRate", label: "Foutpercentage", format: fmt.pct,
               direction: "ceiling", target: 0, critical: 0.01, basis: "vorig uur" },
  p95:       { id: "p95", label: "P95-latentie", format: (n: number) => `${fmt.int(n)} ms`,
               direction: "ceiling", target: 0, critical: 300, basis: "vorig uur" },
  uptime:    { id: "uptime", label: "Beschikbaarheid", format: fmt.pct,
               direction: "floor", target: 0.999, critical: 0.99, warnAt: 0.995, basis: "vorige maand" },   // floor metric: explicit warnAt (D-178)
} as const;
```

Show the as-of time and the filter in force next to every number that depends on them. Label the unit and period on every figure.

**Unknown is never zero and never tweened** (D-015). A missing reading is the broken-ring glyph or hatching plus "Geen meting" in muted ink (`Figure value={null}`, `Mark meaning="unknown"`). An unknown attribute or time is "Onbekend" (D-219). Hatching uses the `--hatch-*` tokens (4px gap, 45 degrees). A partial period (the month so far) is hatched and carries no "(deels)" text, because the hatch says it (section 5, D-248); that way a half month never reads as a collapse. The one place the word appears is a delta whose basis differs from the band's ("deels vs vorige maand") (D-015, D-152).

## 9. Filters and date ranges (D-129)

Filters are "zoom and filter": the way one screen serves many questions. Two failure classes: invisible state (the viewer misreads numbers) and a wall of controls.

**One collapsed control per axis, never a row of chips** (D-129). The trigger names the axis, the choice and the count, in one line of the control height:

```
Periode · Laatste 30 dagen            Omgeving · Productie           Plan · Alle (3)
```

| Rule | Detail |
|---|---|
| Control | `FilterSelect` (props in `states-and-components.md` section 13): a popover, and a sheet only on a coarse pointer below md, never both mounted (D-129, D-104, D-225). Search appears from 12 options (D-201). A reset exists only when there is something to reset ("Filters wissen"). |
| Placement | Global filters in the header actions or one bar under the title; max 3 header actions (D-011). Widget-local filters sit in that panel's header. Containment is the scope declaration. |
| Scope is data integrity | A filter that silently skips a panel makes that panel lie. An exempt panel carries "Vast: laatste 90 dagen" in its meta line (D-016). |
| Cross-filter | Clicking a chart segment registers in the same `FilterSelect` (its count rises) and a "Filters wissen" reset appears. An invisible click-filter is the top source of "the dashboard is broken". (D-129) |
| Result counts | Announced through `role="status"`: "24 van 1.017 resultaten" (D-129, WCAG 4.1.3). |
| Frequency order | Date range first, then 2 to 4 primary axes. Rarer axes live behind the control's search, not behind a second bar. (D-129) |
| URL state | The URL encodes date range, comparison and every filter, so a link reproduces the view. Back and forward become undo and redo. A shared link wins over the viewer's saved defaults. (D-129) |
| Saved views | When people re-apply the same bundle daily, offer a named view, not a fork of the screen. (D-129) |
| Apply | Instant for cheap queries; an explicit "2 filters toepassen" for expensive ones. Never mixed on one screen. (D-129) |
| During re-query | Keep the old data visible with an "Bijwerken" state; blank-to-skeleton is for first load only (D-095). |
| Debounce | Text and slider filters about 300 ms; selects fire at once (craft). (D-129) |

**The date control**:
- Presets first, calendar behind "Aangepast bereik". Presets: Vandaag, Gisteren, Laatste 7 dagen, Laatste 30 dagen, Maand tot nu, Kwartaal tot nu, Jaar tot nu (trim to the domain, max 8). (D-129, D-142)
- Always show the resolved absolute range beside the preset ("Laatste 7 dagen, 29 jun tot 5 jul"). Named windows are ambiguous (rolling? includes today?). (D-129)
- **Comparison belongs to the date control**: "vs vorige periode", "vs vorig jaar", "Geen". Deltas need a basis, named once (section 4), and week over week and year over year answer different questions. The previous period draws dashed in `--chart-previous` (D-152).
- Mark partial periods (section 8). State the timezone once in the footer: "Tijden in jouw tijdzone". (D-129, D-142)
- Default last 7 or 30 days. Never all time, never today only. (D-129)
- Recognition over recall (STRONG): a preset name is recognised faster than two dates are built. Do not cite Hick as the reason: as a slogan it is WEAK (choice overload averages near zero in meta-analysis). The reason is cost on every visit. (D-129)

## 10. Mobile reflow by priority

A screen does not shrink; it answers its question again with less room, in priority order (D-097, D-102).

| Width | Behaviour |
|---|---|
| Wide (xl, 80rem and up) | Never cap the canvas (D-225). Equal panels gain columns by container query; a lone trend keeps its width and gains ticks and resolution, with its height fixed (D-102, D-150). |
| lg (64rem) | The design target; band and first evidence panel above the fold, verified (D-065). |
| md and below (48rem) | Sidebar becomes a drawer or rail (D-100); panels stay full width. A coarse pointer gets the tab bar and sheets; a fine pointer keeps popovers (D-225). |
| Phone | Bottom tab bar of at most 4 places plus "Meer" (D-104). Touch density forced (D-062). |

Rules:
- The mobile first screen is the band plus the first evidence panel. Tertiary panels fold under a counted label ("Kanalen (6)") rather than vanish silently; hiding is disclosure, deleting is a different decision (D-018, D-097).
- The band goes 2 by 2, never five full-width rows that spend the first screen. `KpiBand` does it below a 36rem panel width (D-151, D-097, D-250).
- **Tables:** a lookup table scrolls sideways inside its container with the identity column pinned; a scan table collapses each row into a card (primary value big, attributes as label and value). Never a 9-column table scaled to fit (D-090).
- **Charts simplify:** fewer ticks (the two ends), tap for the tooltip, series capped at 3 with a toggle for the rest. Fonts stay at least 12px (D-052).
- **Targets:** 44px on a coarse pointer (D-063). Fields use 16px text (D-055).
- **Pull to refresh does not exist on dashboards:** a refresh button plus visible freshness (D-166, D-153).
- Wall and TV mode are not in the canon yet (D-181). If a screen needs one, use the nearest tokens (a larger type step, comfortable density), mark it `// canon-gap: wall or TV mode`, list it in the pull request, and keep alert state readable across the room by position and size, never by blinking (D-208, D-150).

## 11. Psychology behind this file

| Effect | Grade | Rule it supports |
|---|---|---|
| Pre-attentive pop-out, colour limits | STRONG | Healthy quiet, one hero, status never colour alone (sections 3, 6) (D-014, D-012, D-029) |
| Gestalt grouping | STRONG | Proximity, hairline, container; no card in a card (D-102) |
| Working memory about 4 chunks | STRONG as limit, MODERATE as the number | Key row max 4; a stated heuristic, not a measured cap (D-011) |
| Change and inattentional blindness | STRONG (dashboard application is inference) | Mark a change once, where it happened (section 7) (D-153, D-078) |
| Recognition over recall | STRONG | Presets, labelled icons, FilterSelect (section 9) (D-129) |
| Progressive disclosure | MODERATE | Three depths, folds that name their count (D-010) |
| Habituation and alert fatigue | MODERATE | Red budget, no blinking, no re-marking (section 6) (D-154) |
| Aesthetic-usability | MODERATE | Polish serves clarity; judge by behaviour, not by how it is liked (D-010) |
| Trust and consistency | WEAK direct, MODERATE mechanism | One function per concept, as-of time shown (section 8) (D-016) |
| Labor illusion | MODERATE | Narrate real work with real counts, never invented steps (D-160) |

Only the effects in this table are cited, each with its grade. Anything without a study behind it is labelled craft.

## 12. Dashboard review workflow

Run in leverage order. A perfect colour system on the wrong figures is still the wrong screen. Report each finding with the rule it breaks (decision ID) and the fix.

1. **Question and audience.** Name both. If you cannot, that is finding one (D-012, D-150).
2. **5-second test.** What is read first, and is it the most decision-critical thing? Does the viewer name what needs attention and where (D-010)?
3. **Interrogate every element.** The decision test (section 1). Mark vanity figures and figures without a basis or limit. (D-150)
4. **Band and panels.** Max 4 cells (a figures page's tile band holds up to 8, D-262), frameless, a glyph before every label and every panel title (D-259), delta with a basis named once, doorways only with evidence, panel limits hold, a box only for an object with bounds, no box in a box (D-151, D-231, D-011, D-229).
5. **Chart choice and rules.** Against the table in section 5 and the rules in 5.1: no gridlines, one baseline, quiet at rest with two end dates, hover readout, dashed previous, accent never a series, ring only at 5 or fewer, nothing under 3 points drawn as a chart (D-152).
6. **Status language.** Healthy quiet, glyph plus tone plus word, `warnAt` declared per metric, zero danger on the `normal` fixture, worst child wins, acknowledged dims (D-029, D-154).
7. **Freshness.** As-of visible in the header status slot, cadence matches the decision, stale state exists, last known good kept, pause control present, no live dot, change marked once (D-153, D-179, D-180).
8. **States.** Run every applicable fixture (`culture.md` section 6: `normal`, `stress`, `empty`, `loading`, `stale`, `unreachable`, `unauthorised`, `rejected`, `no-reading`). Unknown is never zero; empty never looks like failure (D-017, D-223, D-015, D-125).
9. **Filters.** One collapsed control per axis, scope explicit, URL state, comparison inside the date control, filtered-to-nothing state (D-129).
10. **Reflow.** 360, 768, 1280, 1920 in Chrome; band 2 by 2; tables per type (D-065).
11. **Stability.** Zero layout shift across load, refetch, hover, tab switch and theme switch, including shifts with recent input (D-099).
12. **Copy and format.** Labels 2 words, titles 8, nl-NL formats, je not u, no dashes (D-140, D-142, D-143).

Pre-ship checklist:
- [ ] One named question, one named audience. (D-012)
- [ ] Band max 4 (a figures page's tile band holds up to 8, D-262); every delta has a basis, said once when shared; every KPI label and panel title has its glyph (`KpiCell.icon`, `Panel` `glyph`); every figure from one function. (D-151, D-016, D-248, D-259)
- [ ] Charts follow D-152; quiet at rest, no text on lines or markers (D-248); accent unused in data marks.
- [ ] The `normal` fixture shows no danger element. (D-154)
- [ ] Freshness and pause are one control in the header status slot on every auto-refreshing view. (D-153, D-179)
- [ ] Every applicable fixture renders; no reading is "Geen meting", never `0`. (D-015, D-223)
- [ ] Filters collapsed, scoped, in the URL. (D-129)
- [ ] Phone first screen answers the question. (D-102, D-104)
