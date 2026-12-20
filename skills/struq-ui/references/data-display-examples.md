# Data display examples

Two screens rebuilt in the canon, one operational and one analytical. Adapt the figures, keep the structure. Each panel is annotated with **[Q]** the question it answers and the decision IDs that chose its form. Rules live in `data-display.md`; this file shows them assembled.

Wireframes are ASCII. A KPI band is drawn with no box: its cells are plain columns on the canvas, `--gap-section` apart (D-231). A `+---+` rule between sections stands for a 48 gap (`--gap-canvas`), not a line; boxes are drawn only around modules. `^` and `v` stand for arrow glyphs, `[!]` for the warn status glyph, `[x]` for danger, `[?]` for the broken ring (unknown), `~` for a spark, `:::` for hatching. Real screens use the kit components and tokens only (`Panel`, `KpiBand`, `FilterSelect`, `FreshnessControl`, `Line`, `Heatmap`, `Bars`, `FitList`, `ResultFace`; props in `data-display.md`). A part the kit does not have yet is marked `// canon-gap:` in code (D-208).

Common to both: the fixtures are the nine ids of D-223 (`culture.md` section 6) and each screen declares which apply; hidden counts read "Nog {n} {meervoud}" (D-212); "Meldingen" is reserved for in-app toasts, so alert lists are "Waarschuwingen" (D-219); full-width stacked sections on one canvas, a box only for an object with bounds (D-102, D-229), one ink primary at most and at the far right of the header (D-012), labels of 2 words and titles of 8 (D-140), nl-NL formats (D-142), je not u (D-143), the theme follows the OS (D-022), no dashes in copy.

---

## Screen A: Checkout-status (operational)

**Audience:** operational (D-150). On-call engineer, glanced at all day, sometimes on a wall screen.
**Question:** "Is checkout gezond, en zo niet, waar en sinds wanneer?" (Is checkout healthy, and if not, where and since when?)
**Choices:** compact density (D-062); poll every 30 s with pause on interaction (D-153); freshness plus pause as one `FreshnessControl` in the header status slot, which is not an action (D-179, WCAG 2.2.2); polled data, so the clock glyph and no live glyph (D-213, D-153); previous period dashed (D-152).

```
+--------------------------------------------------------------------------------+
| Checkout        [clock 14:05]  [Periode . Laatste 3 uur] [Omgeving . Productie] [refresh] |
+--------------------------------------------------------------------------------+
  SECTION 1  Gezondheid                         vs vorig uur  (no box, basis once)
  Foutpercentage         P95-latentie           Verzoeken/s            Waarschuwingen
  0,42%                  [!] 287 ms             1.240                  1 waarschuwing
  ^ 0,11 pp              ^ 34 ms                v 3%                   sinds 09:12
+--------------------------------------------------------------------------------+
| PANEL 2  Waarom is de latentie hoger?        [Latentie] [Fouten]               |
|  ------------------------------------------------------------------- [x]    |
|  - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - [!]    |
|  P99 --------------------------------------------------.                       |
|  P95 ------------------------------.______/^^^^^^^^^^^^                        |
|  P50 ______________________________________________________                    |
|  09:00                              | (marker, no text)          12:00        |
|  Hover or focus only: 09:40  P95 287 ms  deploy 09:10  Limiet 300 ms  (readout |
|  over the top margin; [x] ends the limit line, [!] the warn line)              |
+--------------------------------------------------------------------------------+
| PANEL 3  Waar zit het?                                                         |
|  Host      09:00 ...................................... 12:00   P95            |
|  eu-w-07   .  .  .  .  .  .  [!] [!] [!] [!] [!] [!]            341 ms         |
|  eu-w-03   .  .  .  .  .  .  .   .   [!] [!]  .   .             262 ms         |
|  eu-w-11   .  .  .  .  .  .  .   .   .   .   .   .              118 ms         |
|  ...                                                                           |
|  Nog 16 hosts                                                                  |
+--------------------------------------------------------------------------------+
| PANEL 4  Waarschuwingen                                                        |
|  [!] Waarschuwing  P95 verhoogd   eu-west  sinds 09:12 (53 min)   [Bevestigen] |
|  ok  Hersteld      5xx-piek       eu-west  14:57, door Mara                    |
|  Nog 14 waarschuwingen                                                         |
+--------------------------------------------------------------------------------+
| PANEL 5  > Recente deploys (6)                                   (closed)      |
+--------------------------------------------------------------------------------+
```

### Panel annotations

| Panel | [Q] | Form and why | IDs |
|---|---|---|---|
| Header | "What am I looking at, and how fresh is it?" | Two `FilterSelect` triggers (axis, choice, count) plus an icon refresh button: 3 header actions, the maximum. Freshness and pause are one `FreshnessControl` in the header status slot, which is not an action: the data polls every 30 s, so it shows the clock glyph plus relative time, never the live glyph (`streaming` is false); `staleAfter` is 60 s; pressing it toggles pause (`aria-pressed`) and its width is reserved. No strip under the header. Folded into the header, each filter shows its choice only ("24 uur"), no axis and no filter glyph (D-250). | D-011, D-129, D-153, D-179, D-101, D-250 |
| 1 Gezondheid | "Are we okay?" | Band of 4, errors first (the on-call engineer's first question). Each cell: a label led by its entity glyph (D-259), a tabular figure and one line, the arrow plus the change. The basis "vs vorig uur" is said once, in the section's `Panel` `meta` and `KpiBand` `basis` (D-231, D-248). The band is a frameless section, not a boxed panel. P95 carries the warn glyph because it passed its `warnAt` (240 of a critical 300: the default 80 percent of the way from target to critical, D-178). The other three show no mark. A fifth figure (Apdex) was cut: it answers no separate decision. | D-151, D-154, D-014, D-012 |
| 2 Waarom | "Why is P95 high, since when, how bad?" | The trend sits directly under its figure. Tabs (max 4): Latentie and Fouten, so the error chart shares the panel instead of a second panel in a mismatched column. Three labelled lines: P50, P95, P99 (limit of 5 series). A solid danger reference line at 300 ms and a dashed warn line at 240 ms (`warnAt`), each ending in its status icon with no text on the line; a breach marker where P95 crossed and a deploy marker at 09:10 as the likely cause, also without text. Their names ("Limiet 300 ms", "deploy 09:10") show in the hover readout and in the chart's accessible name. No gridlines, one baseline, series names at the line ends, the two end dates, nothing more at rest. | D-152, D-154, D-011 |
| 3 Waar | "One host or everywhere?" | Heatmap, host by time, single hue on `--chart-ramp-1` to `--chart-ramp-5`; breach cells carry the warn glyph so it survives greyscale. Worst host first. The glance shows 8 rows (`FitList`) and a counted "Nog 16 hosts". (See `data-display.md` section 5.) | D-152, D-177, D-097, D-029 |
| 4 Waarschuwingen | "What is firing, is anyone on it?" | A table sorted by severity then recency: glyph plus word, what, where, since, one action. Acknowledged rows dim and name who. "Hersteld" shows the ok glyph for this view, then goes quiet. Primary list scrolls in a named region; the hidden count is shown. | D-154, D-097, D-029 |
| 5 Deploys | "What changed?" | Closed by default and named with its count: context, not status. Opens in place; Esc closes it. | D-010, D-018 |

**Left out on purpose:** CPU and memory per host (a capacity question, a different screen), revenue (another audience), cumulative request totals (a vanity figure), a world map (geography is not a checkout failure mode), a log tail (the record depth: it opens from a waarschuwing row).

### State fixtures (D-017, D-223)

Every figure needs a value in every applicable fixture, including `no-reading`. This screen applies all nine ids. The proof spec runs on them.

| Fixture | What the screen does |
|---|---|
| `normal` | One warn glyph (P95), zero danger elements, 0 or 1 unacknowledged alerts. This fixture is the red-budget test: if it shows red, the thresholds are wrong (D-154, D-220). |
| `stress` | Three danger rows. Band shows `[x]` glyphs and "3 kritiek"; the alerts table sorts them first; the host heatmap shows many breach cells, still 8 rows and a counted fold. The accent marks the needs-you count only (D-025). No blinking, one entrance mark when a new danger arrives (D-154). |
| `empty` | New service. One empty state for the whole screen: one line plus one action, "Nog geen verkeer. Verbind een bron." with `Bron verbinden` as the single ink primary. No tabs, export or freshness line around nothing, and no copy of it per section (D-125, D-169, D-174, D-251). |
| `normal`, zero-errors variant | The error tab draws its chart with a zero line and the figure `0%`. Never an empty-state graphic for good news. (D-125) |
| `loading` | Skeleton twins in every panel, hidden 200 ms then at least 300 ms, crossfaded in place (D-091). The shell, header and its status-slot control render at once. |
| `unreachable` | Banner overlaying the canvas top margin, titled "Geen verbinding": "Gegevens van 14:02". Last known good stays, `history` glyph and "Verouderd" per panel; polling retries by itself (D-153, D-096, D-219, D-250). |
| `unauthorised` | The affected panel shows its `ResultFace`: "Geen toegang tot deze omgeving", one action "Toegang aanvragen". Other panels keep working (D-125, D-174). |
| `rejected` | A panel's query is refused: `ResultFace` with cause and fix, "Query afgewezen, venster te groot. Kies minder uren.", and "Opnieuw proberen" (D-141, D-174). |
| `no-reading` | Pipeline gap from 12:40: the band shows `[?]` and "Geen meting", the chart hatches the gap and the line stops (never drawn to zero), the table row reads "Geen meting sinds 12:40" (D-015). |
| `stale` | Data older than 60 s (twice the 30 s refresh interval): the freshness control shows the `history` glyph in muted ink and "Verouderd" (the clock is for polled data that is fresh, D-250), the panels keep their data and carry the as-of time "14:02" in the meta line, muted, not danger (D-153, D-196, D-213). |

### Behaviour notes

- Hover on a chart, an open tooltip, selected rows or a scrolled list pauses refresh; a "3 nieuw" affordance appears on the waarschuwingen table and nothing moves under the pointer (D-153).
- Figures roll only when a value changes on screen; a poll returning the same numbers changes nothing (D-078).
- A cached repaint is still; the first visit may stagger 25 ms per panel, cap 8 (D-075).
- Reduced motion drops the roll and the stagger; every state stays visible (D-081).
- Phone: band 2 by 2 (below a 36rem panel, D-250), then panel 2 with ticks at the two ends, then panel 4 as row cards. Panel 3 folds under "Hosts (24)". Touch density (D-062), 44px targets (D-063).

---

## Screen B: Omzet (analytical, leaning strategic)

**Audience:** analytical with a leadership reader (D-150). Founder or revenue lead, a weekly ritual and board preparation, laptop or phone.
**Question:** "Groeit de omzet gezond, en wat trekt of remt?" (Is revenue growing healthily, and what drives or drags it?)
**Choices:** the app's density: compact on desktop, touch on a phone (D-224, D-253); daily batch, so no polling, **no live glyph and no pause control** because nothing refreshes (D-153); the comparison period on by default; the whole state in the URL (D-129).

```
+--------------------------------------------------------------------------------+
| Omzet                      [Periode . Laatste 12 maanden, vs vorig jaar] [Plan . Alle (3)] [export] |
| Gegevens t/m za 5 jul (dagelijks)                                              |
+--------------------------------------------------------------------------------+
  SECTION 1  Groei                              vs vorige maand  (no box, basis once)
  MRR                    Netto nieuw            Verloop                ARPU
  € 482.000              + € 14.200             [!] 2,4%               € 186
  ^ 3,0%                 v 18%                  ^ 0,6 pp               ^ 1,1%
+--------------------------------------------------------------------------------+
| PANEL 2  Hoe loopt de MRR?                       [Verloop] [Beweging]          |
|                                      __----:::  (current month hatched)         |
|                     _____------------                                          |
|   - - - - - - - - - - - - - - - -  (vorig jaar, dashed)                        |
|   jul 2025              | (marker, no text)                     jun 2026       |
|   Hover or focus only: apr 2026  € 410.000  vorig jaar € 352.000  apr: nieuwe prijzen |
+--------------------------------------------------------------------------------+
| PANEL 3  Welk kanaal levert het meeste?                                        |
|  Organisch   ================================  € 6.100                       |
|  Outbound    =======================           € 4.300                       |
|  Partner     ===========                       € 2.200                       |
|  ... 6 rows                                                                    |
|  Nog 4 kanalen                                                                 |
+--------------------------------------------------------------------------------+
| PANEL 4  Verloop per cohort            Vast: alle cohorten                     |
|  Cohort    m0   m1   m2   m3 ...  m11     (heatmap, single hue)               |
+--------------------------------------------------------------------------------+
| PANEL 5  Welke accounts bewogen het meest?                                     |
|  Account        Plan   MRR-verschil          Status            CSM             |
|  Bakkerij Noord Pro    + € 1.900  ======    ok (quiet)       Sanne           |
|  Kantoorhuis    Team   - € 2.400  ======    [!] Risico       Joost           |
|  Nog 8 accounts                                                Alle accounts > |
+--------------------------------------------------------------------------------+
```

### Panel annotations

| Panel | [Q] | Form and why | IDs |
|---|---|---|---|
| Header | "What window, against what?" | The `FilterSelect` for Periode includes the comparison ("vs vorig jaar"), as the date control owns its basis. Plan is a second axis, Export the third and last header action. The batch date replaces any freshness claim. | D-129, D-011, D-153 |
| 1 Groei | "Groeit het? Efficient? Lekt het?" | Band of 4, not 8. MRR first, net new MRR beside it as its leading decomposition. Verloop is the only warn: 2,4% against a 2% limit, shown with the warn glyph and "+0,6 pp", the basis "vs vorige maand" said once in the section meta. Healthy cells carry no mark. Up is bad for churn, so each metric declares its direction (ceiling or floor), not inferred (D-178). Figures round to the decision: "€ 482.000", never cents. | D-151, D-154, D-014, D-150 |
| 2 Hoe loopt | "Momentum and seasonality?" | Line with the fading wash; the previous year is a dashed `--chart-previous` line; the current month is hatched, and the hatch alone says it is partial (no "(deels)" text), so half a month is not a collapse. A text-free marker sits at April; "apr: nieuwe prijzen" shows in the hover readout and in the chart's accessible name. The second tab, Beweging, shows the signed build-up as horizontal bars from one baseline (nieuw, uitbreiding, krimp, verloop, netto), because a ring cannot show negatives. | D-152, D-015, D-011 |
| 3 Kanalen | "Welk kanaal verdient budget?" | Horizontal bars sorted by value, values labelled at the bar ends, no legend. Top 6, then a counted "Nog 4 kanalen". No ring: 10 channels exceeds 5. | D-152, D-097 |
| 4 Cohort | "Is verloop een cohort- of een tijdsprobleem?" | Heatmap, single hue. It ignores the date window by nature, so its meta line says "Vast: alle cohorten" instead of silently disobeying the filter. (`--chart-ramp-1` to `--chart-ramp-5`.) | D-152, D-177, D-016 |
| 5 Accounts | "Welke accounts bewogen?" | A table for lookup and many attributes: numbers right-aligned tabular, an inline meter for the MRR change, status glyph plus word only for the not-healthy row, 10 rows then a counted fold. Each row is a doorway to its record with the active filters riding along. | D-150, D-151, D-097, D-018 |

**Left out on purpose:** total registered users and cumulative revenue (vanity: they only go up and drive nothing), web traffic (a different funnel stage), a real-time revenue ticker (a monthly decision polled per second is refresh theatre), NPS (a quarterly cadence on a weekly screen), and a requested 14th figure (the trade rule: name what it replaces).

### State fixtures (D-017, D-223)

This screen applies all nine ids; the two variants are shown as extra rows.

| Fixture | What the screen does |
|---|---|
| `normal` | One warn glyph (Verloop), no danger element. (D-154) |
| `stress` | MRR falls: the band's first cell shows `[x]` against its target and the line chart's last segment drops below the dashed previous year. This is the first red the screen has shown. Panel 5 sorts risky accounts first. (D-154, D-029) |
| `empty` | New account, no billing source. One empty state for the screen: one line plus one action ("Betaalbron verbinden", D-174), with no tabs, export or freshness line and nothing else rendered below it (D-251). The first-run building flow starts here (`interactions.md` section 14, D-169). |
| `empty`, filtered variant | Plan = Enterprise has no accounts: the screen says so once, echoing the filter: "Geen accounts voor Enterprise" plus `Filters wissen`, not one copy per panel (D-129, D-174, D-251). |
| `loading` | Skeleton twins; the band skeleton shares the loaded cells and gaps (D-091). |
| `unreachable` | Banner titled "Geen verbinding": "Betaalbron niet bereikbaar, gegevens van vrijdag". The data stays, labelled as of the last good batch (D-153, D-219). |
| `unauthorised` | Panels 1 to 3 render; panel 5 shows `ResultFace` "Geen toegang tot accounts" with "Toegang aanvragen" (D-125, D-174). |
| `rejected` | The warehouse refuses a long window: the panel names the cause and the fix, "Bereik te groot. Kies 12 maanden of minder." (D-141). |
| `no-reading` | The last 3 days of billing are missing: the band cells show `[?]` "Geen meting" for the current month's delta only, the line stops and hatches the last 3 days, previous values stay visible. Never `0`, never a tween (D-015). |
| `normal`, partial-month variant | The current month is hatched, with no text; a delta against a full previous month keeps its own basis, "deels vs vorige maand" (D-015, D-248). |
| `stale` | The nightly batch did not run for 2 days (`staleAfter` is 48 h): the header shows the `history` glyph and "Verouderd" in muted ink and the data stays, labelled with its date (D-196, D-213). |

### Behaviour notes

- No auto-refresh: the freshness label states the batch date and cadence once, in its tooltip: "Dagelijks bijgewerkt om 06:00" (D-153). A manual refresh is not offered because nothing changes between batches.
- Clicking the "Organisch" bar cross-filters the screen: the Kanaal axis count rises in its `FilterSelect` and "Filters wissen" appears (D-129, D-174). The URL changes.
- A band cell opens its record only where evidence exists: MRR and Verloop have a record; ARPU has none and shows no chevron (D-151).
- Phone: Periode and Plan stay in the header as icon triggers that open sheets; band 2 by 2, then the line chart with its two end ticks; panels 3 to 5 fold under counted labels ("Kanalen (10)", "Cohorten", "Accounts (18)"); panel 5 becomes row cards (D-104, D-097).
- Print and board export reuse the same fixtures: the "as of" date and the filter in force print with every figure (D-016).

---

## Fixtures as code (D-017, D-223)

`kit/fixtures.ts` owns the nine ids (`FIXTURE_IDS`, `FixtureId`), the switcher (`FixtureSwitcher`), the `?state=` deep link, the frozen clock (`FIXTURE_NOW`) and `useScreenFixture(applies)`, which a screen calls with its applicable ids. The app owns the data per id. A new figure is not done until it has a value in every applicable fixture, including `no-reading`.

```ts
import { type FixtureId, useScreenFixture } from "./kit/fixtures";

const APPLIES = ["normal", "stress", "empty", "loading", "stale", "unreachable", "unauthorised", "rejected", "no-reading"] as const;
export const checkoutFixtures: Partial<Record<FixtureId, CheckoutScreen>> = {
  normal: {
    asOf: "2026-12-19T14:05:00+01:00",
    band: {
      basis: "vorig uur",   // said once; the cells carry only the change (D-248)
      errorRate: { value: 0.0042, delta: { value: 0.0011, unit: "pp" } },
      p95:       { value: 287,    delta: { value: 34, unit: "ms" } },
      rps:       { value: 1240,   delta: { value: -0.03, unit: "pct" } },
      alerts:    { warn: 1, danger: 0 },
    },
  },
  "no-reading": {
    asOf: "2026-12-19T14:05:00+01:00",
    band: { errorRate: null, p95: null, rps: null, alerts: null },  // null is "Geen meting", never 0 (D-015)
    gap: { from: "2026-12-19T12:40:00+01:00" },
  },
  // stress, empty, stale and the failures follow the same shape; loading and the failures are network behaviour
};
// in the screen: const fixture = useScreenFixture(APPLIES);
```

The switcher flips the active fixture without a reload; the URL carries `?state=stress` so a screenshot is reproducible (D-017).

## State matrix: what each panel does (Screen A)

| Panel | `normal` | `stress` | `loading` | `unreachable` | `no-reading` |
|---|---|---|---|---|---|
| Band | 1 warn glyph | `[x]` glyphs, "3 kritiek" | Skeleton twin, same cells and gaps | Last known good, `history` glyph, "Verouderd", titled "Geen verbinding" | `[?]` "Geen meting" per cell (D-153, D-015) |
| Trend | Lines, limit lines, deploy marker | Lines above the limit, breach markers | Chart-shaped skeleton in the same box | Frozen at last good, muted, labelled | Gap hatched, line stops (D-152, D-153) |
| Heatmap | 8 rows, 1 breach cell | 8 worst rows, many breach cells, "Nog 16 hosts" | Skeleton grid | Muted, labelled | Hatched columns (D-097, D-015) |
| Waarschuwingen | 1 row, "Nog 14 waarschuwingen" | 3 danger rows first | Row skeletons | Banner over the top margin, list kept | "Geen meting sinds 12:40" row (D-154, D-153) |
| Deploys | Closed, "(6)" | Closed, "(6)" | Closed | Closed | Closed (D-010) |

Every cell above keeps its box. A state change never moves a panel edge (D-099).

## Phone wireframes

**Screen A at 390 wide** (touch density, bottom tab bar of 4 plus "Meer", D-104):

```
+----------------------------------+
| Checkout   [clock 14:05] [refresh] |
| [Periode . 3 uur] [Omgeving]     |
+----------------------------------+
| Gezondheid                       |
|  Fouten         P95              |
|  0,42%          [!] 287 ms       |
|  ^ 0,11 pp      ^ 34 ms          |
|                                  |
|  Verzoeken/s    Waarschuwingen   |
|  1.240          1 waarschuwing   |
+----------------------------------+
| Waarom is de latentie hoger?     |
| (P95 line, ticks 09:00 and 12:00)|
+----------------------------------+
| Waarschuwingen   Nog 14          |
| [!] P95 verhoogd eu-west 53 min  |
+----------------------------------+
| > Hosts (24)   > Deploys (6)     |
+----------------------------------+
| Home  Checkout  Waarschuwingen  Meer |
+----------------------------------+
```

**Screen B at 390 wide**:

```
+----------------------------------+
| Omzet                   [export] |
| [Periode] [Plan]                 |
| Gegevens t/m za 5 jul (dagelijks)|
+----------------------------------+
| Groei                            |
|  MRR            Netto nieuw      |
|  € 482.000      + € 14.200       |
|                                  |
|  Verloop        ARPU             |
|  [!] 2,4%       € 186            |
+----------------------------------+
| Hoe loopt de MRR?                |
| (line, previous year dashed)     |
+----------------------------------+
| > Kanalen (10)   > Cohorten      |
| > Accounts (18)                  |
+----------------------------------+
```

The folds name what is behind them and how many (D-010). Nothing is deleted on a phone, only folded; a fold the viewer opened stays open (D-018).

## Anatomy checks you can run on either screen

| Check | Pass condition | ID |
|---|---|---|
| Cover the words | Each status glyph and nav icon is distinguishable without its label | D-010, D-013 |
| Squint | Blur the screenshot: the first figure or the needs-you mark is the highest contrast region | D-010 |
| Red budget | The `normal` fixture has zero danger-toned elements | D-154 |
| Accent budget | At most one accent-filled mark, and only for something that needs the viewer | D-025 |
| Sentence budget | No visible sentence in chrome; tooltips and `sr-only` carry the long text | D-140 |
| Count honesty | Every fold and "Nog {n} {meervoud}" shows the true hidden count | D-097, D-212 |
| Shift | Layout shift sums to 0 across load, hover, tab switch, refetch and theme switch | D-099 |
| Unknown | Setting any figure to null renders "Geen meting", never `0` | D-015 |

Freshness and pause sit together in the header's status slot, which does not count as an action, so the header keeps its 3 actions (D-179, D-011, D-101).

---

## Using these as templates

1. Pick the register that matches your audience. Never average the two. (D-150)
2. Keep the order: band of at most 4, one trend directly under its first figure, one or two "where exactly" panels, one table with a counted fold. (D-151, D-152)
3. Write the question above each panel. If a panel has none, remove it. (D-012)
4. Build all fixtures first, then the loaded state. The proof spec runs on them (D-017).
5. Before shipping, run the review workflow in `data-display.md` section 12 and confirm the `normal` fixture shows no danger element. (D-017)
