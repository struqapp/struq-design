# Copy: budgets, verbs, reserved words, errors, states, formats, Dutch

Open this file before writing any visible word. The source apps are Dutch first, so every example is nl with an en twin. Budgets are measured by the proof spec (`data-budget`) and the dash rule by `canon-check`; a word that breaks them is a defect, not a style note. The words the kit components print themselves live in `kit/components/copy.ts`; use them, do not retype them. Rule IDs are in parentheses.

## 1. Budgets (D-140)

| Element | Budget | Notes |
|---|---|---|
| Label (column, field, tab, meta) | max 2 words | "Open klussen" / "Open jobs" |
| Title (page, panel, dialog) | max 8 words | The screen name appears once, in its header |
| Button | 1 to 3 words | Dutch: object plus infinitive. English: verb plus object (section 3) |
| Empty state | one line plus at most one action | One sentence, no paragraph |
| Onboarding card | title max 5 words, body max 18 | "Eerste klant toevoegen" |
| Tooltip | one sentence plus the shortcut | Sentences live here and in `sr-only` |
| Toast | one line plus at most one action | Section 6 |
| Status word | 1 or 2 words | The explanation goes in the tooltip, never the tag |

Counting rules (the proof spec uses the same count; `Panel`, `KpiBand` and `Button` carry `data-budget`):

- A word is a run of characters between spaces. A Dutch compound or a hyphenated word is one word ("btw-nummer"). Numbers count: "Nog 3 dagen" is 3 words, fine as a meta line, not as a title.
- Count the language on screen. Dutch overflows first, so write nl and check nl. Both locales must pass.
- Not counted: icons, keycaps, a count badge, a unit attached to a figure.
- Check rendered text, not source strings, so interpolated names count.
- Meta lines are facts, not prose, joined by commas: "12 klussen, 3 te laat", "2,4 MB, gisteren".

## 2. Voice and style

- Dutch uses je and jij, never u or uw. The English twin is plain "you". (D-143)
- Sentence case everywhere: never uppercase labels, tracked caps or Title Case. "Nieuwe klus", not "Nieuwe Klus". (D-053)
- No em dash, en dash or horizontal bar, and no spaced hyphen standing in for one: restructure with a colon, comma or full stop. A hyphen inside a word ("btw-nummer") is fine. Ranges say "tot" or "to": "9 tot 17 uur". (D-141)
- No exclamation marks, in any state. Banned words: "Oops", "Oeps", "Whoops", "Submit", "OK", "Learn more", "Meer informatie", "n/a". (D-141)
- Never print our own component, field, schema or tool names. Say what the user sees: "btw-nummer", not `vatNumber`.
- Write the user's nouns ("klus", "klant", "factuur"). One word per thing across the app. (D-013, D-016)

## 3. Buttons, verbs and reserved words

Dutch buttons put the object first and the infinitive last ("Project toevoegen", "Klus verwijderen"); a single-word verb stands alone ("Opslaan", "Goedkeuren", "Opnieuw proberen"). English buttons put the verb first ("Add project"). Hints and tooltips are the exception: they use the je-form imperative ("Houd ingedrukt", "Kies eerst een klant"). (D-174, D-219)

| Action | nl | en | Notes |
|---|---|---|---|
| Add | Klus toevoegen | Add job | |
| Save (explicit forms only) | Klus opslaan | Save job | Autosaved fields have no save button (D-144) |
| Approve | Goedkeuren | Approve | Decision queue: exits right (D-080) |
| Send back | Terugsturen | Send back | Exits left |
| Later | Later | Later | Exits up |
| Delete | Klus verwijderen | Delete job | With a trash: runs at once with undo. Without: a hold button (the ladder is in `interactions.md`) |
| Cancel (dismiss) | Annuleren | Cancel | Dismisses a dialog or leaves a form unchanged. Reserved: it never names a domain action (below) |
| Close | Sluiten | Close | A view with nothing to cancel |
| Retry | Opnieuw proberen | Try again | The fix on an unreachable face; glyph `retry`. Trying again after a failure, never a reload of data that worked (D-263) |
| Refresh | Vernieuwen | Refresh | Reloading data that loaded fine; glyph `refresh`. Not "Opnieuw proberen" (D-263) |
| Undo | Ongedaan maken | Undo | Also on Cmd/Ctrl+Z |
| Send | Mail versturen | Send email | Outward: asks twice (`interactions.md`) |
| Pause updates | Updates pauzeren | Pause updates | The freshness control's own label (`copy.pauseLive`) |

- Buttons carry one icon and a one-line label; icon-only controls carry an `aria-label` and a tooltip with name and shortcut. (D-114)
- A confirm dialog's buttons are the verb and "Annuleren". Never "Ja" and "Nee", never "OK". (D-141)
- **"Annuleren" is only for dismissing a dialog.** An action that cancels a thing in the domain names the thing, object first and infinitive last: "Bestelling annuleren", "Afspraak annuleren", "Abonnement opzeggen". The status it leaves behind keeps the participle ("Geannuleerd", the registry word). When the confirm dialog's verb is itself "annuleren", the dismiss twin reads "Terug", so the two buttons never share a word that means opposite things ("Bestelling annuleren" and "Terug"). Ruled in D-261. Call `dismissLabel(confirmLabel)` from `kit/components` for the dismiss twin; `canon-check` rule `dismiss-twin` flags a JSX "Annuleren" in a file that also names a domain "... annuleren" action.
- **The canon's name wins over the brief's.** When a brief names an action with a bare reserved word ("Annuleren" for a button that cancels an order), the button is named for the thing: "Bestelling annuleren", with "Terug" as its dismiss twin. The same holds for every reserved word below: the brief supplies the noun, the canon supplies the verb form and the reserved word keeps its one meaning. Note the rename in the hand-back so the brief's author sees it.
- A hold button's label is the action itself ("Klus verwijderen") with the hold glyph in its icon slot; a plain click shows the tooltip "Houd ingedrukt" (en "Press and hold"). Never a helper line. (D-185)
- **The confirm takeover (D-267, `interactions.md` section 9.1).** The **title** is a question that names the consequence with its object or count, at most 8 words: "Project Website verwijderen?", "47 taken verwijderen?", never "Weet je het zeker?". The **consequence** is one line on what goes with it, in plain words and in the je-form where it addresses the person: "De 12 taken van het project gaan mee."; the kit adds "Dit kan niet ongedaan worden gemaakt." itself, so a line of yours never repeats it. The **affected list** shows the names of up to three items, then a counted "en 9 meer" (en "and 9 more"), never "en nog wat". The **hold button** repeats the verb with the object ("Project verwijderen", "47 taken verwijderen", at most 3 words), and the **dismiss twin** is "Annuleren", or "Terug" when that verb is itself annuleren (D-261). No helper line about holding: the fill and the "Houd ingedrukt" tooltip are the hint. A key or an outward action follows the same shape: "API-sleutel verwijderen?", "Abonnement opzeggen?".
- A pending button keeps its label and width. One ink primary per view, labelled with the view's main verb. Shortcut hints are keycaps beside the label, not part of it. (D-092, D-012, D-128)

### Reserved words (D-219)

Each word names one thing everywhere and is never reused for another.

| Word | nl | en | Means |
|---|---|---|---|
| In-app toasts | Meldingen | Notifications | The toast region and the setting "Meldingen open houden" (`copy.notifications`) |
| OS push | Pushberichten | Push notifications | The settings for notifications the operating system shows |
| E-mail notifications | E-mail | Email | The settings section for what the app mails the user. "Meldingen" is taken by in-app toasts, so the section is called "E-mail" and each row is named by what is mailed ("Nieuwe reactie", "Wekelijks overzicht"), never "E-mailmeldingen" or "Meldingen per e-mail" (D-219) |
| Unknown metric | Geen meting | No reading | A figure, bar or cell with no reading (D-015) |
| Unknown attribute or time | Onbekend | Unknown | A last-active time, an owner, a date that is not known |
| Unreachable face | Geen verbinding | Offline | The title of the unreachable result face (D-197). Said once: when the whole screen is unreachable the one `Banner` carries it and the panels keep their last data (D-251) |
| Hidden count | Nog {n} {meervoud} | {n} more {noun} | "Nog 12 klussen", "12 more tasks". The noun is required; never a bare count or "meer" (D-212) |
| Stale data | Verouderd | Stale | The freshness control past `staleAfter` (D-213) |
| Needs you | Aan jou | Yours | The accent status (D-025) |

### Panes, composer and objects (D-233 to D-235)

| Where | nl | en | Rule |
|---|---|---|---|
| Pane toggle, open | Chat verbergen | Hide chat | Tooltip and accessible name only, never visible text (D-240). `{noun} verbergen`: the noun first, the infinitive last. The noun names the content ("Chat", "Inbox"), never "paneel" or "zijbalk". English puts the verb first |
| Pane toggle, closed | Chat tonen | Show chat | Tooltip and accessible name only. `{noun} tonen`, the same noun |
| Sidebar toggle | Zijbalk inklappen, Zijbalk uitklappen | Collapse sidebar, Expand sidebar | Tooltip and accessible name only; the toggle sits in the sidebar foot. In drawer mode the menu button is named "Menu" |
| Composer placeholder | Wat heb je nodig? | What do you need? | An open question in je-form, not an instruction: never "Typ een bericht" or "Type a message" |
| Artifact card action | Openen | Open | One word (`copy.open`); the card's kind line says what it is ("Concept") |
| Object switcher | Rapport Q2 2026 · V2 | Report Q2 2026 · V2 | `{name} · {version}`, a middle dot with a space either side, never a dash. The version is "V" plus a number (D-238) |
| Turn meta | 14:13 | 14:13 | The time from `format.ts` in meta ink; the action labels are the verbs ("Kopiëren", "Bewerken", "Opnieuw proberen", "Meer") |

- The toggle's words are the same on every screen that has a pane; only the noun changes (D-016). They are tooltip text, never a visible label: a text label on a pane or sidebar toggle is a defect (D-240, `anti-patterns.md`). The toggle is an icon in a fixed box, so the two names never swap widths (`layout-stability.md` section 8.1).
- The object's title is the user's own text and is never rewritten; the header carries no title on an object view (D-234).

## 4. Error copy: cause plus fix

An error names what happened and what to do: the cause in one sentence, the fix as a verb button or one short clause. (D-141)

| Bad | Why | Good nl | Good en |
|---|---|---|---|
| Oeps! Er is iets misgegaan. | "Oops", exclamation, no cause or fix | Opslaan mislukt: geen verbinding. Opnieuw proberen. | Couldn't save: no connection. Try again. |
| Fout 422: customer_id invalid | Internal name, no fix | Kies eerst een klant. | Pick a customer first. |
| Ongeldige invoer | No cause, no fix | Vul een bedrag in, bijvoorbeeld 125,50. | Enter an amount, for example 125.50. |
| U heeft geen toegang. | Formal u | Je hebt hier geen toegang. Toegang aanvragen. | You don't have access here. Request access. |
| Het btw-nummer is ongeldig! | Blame and exclamation | Het btw-nummer klopt niet. Controleer de cijfers. | The VAT number doesn't match. Check the digits. |
| Je hebt een ongeldig bestand geüpload | Blames the user, no limit named | Dit bestand past niet: maximaal 10 MB. Kies een kleiner bestand. | This file is too big: 10 MB maximum. Pick a smaller file. |
| Er ging iets mis, probeer het later opnieuw | Vague, no cause | De server reageert niet. Opnieuw proberen. | The server isn't responding. Try again. |

- Field errors sit beside the field in danger text with a glyph, in the field's reserved message line (`Field`'s `error` prop; `states-and-components.md` section 14). In wizards validate on blur and on next, never per keystroke; a blur on an empty field shows no error, Next flags it. (D-029, D-096, D-168, D-250)
- Say what the user can do, not what the system failed at. Never show a status code in the main line.
- A failure never reads like an empty state, and an empty state never reads like a failure. (D-125)

## 5. Empty, failure and unknown copy

Empty is an icon, one line, at most one action. Failure has three faces, each with its own registry glyph, one cause line and one fix (`ResultFace`, `EmptyState`). (D-125, D-140)

| Face | nl line | nl action | en line | en action |
|---|---|---|---|---|
| Empty, first use | Nog geen klussen | Klus toevoegen | No jobs yet | Add job |
| Empty, filtered | Geen klussen voor dit filter | Filter wissen | No jobs for this filter | Clear filter |
| Empty, done | Alles verwerkt | none | All caught up | none |
| Unreachable | Geen verbinding | Opnieuw proberen | Offline | Try again |
| Unauthorised | Geen toegang | Toegang aanvragen | No access | Request access |
| Rejected | Niet bewaard: het bedrag ontbreekt | Naar bedrag gaan | Not saved: the amount is missing | Go to amount |

- The unreachable and unauthorised titles are the registry words (reserved above); their one-sentence cause ("De server is niet bereikbaar") is the `sr-only` detail. Only the rejected face shows its detail sentence. (D-197)
- First-use empty states offer the guided first build as the one action, never a pre-filled demo. (D-169)
- Unknown has two wordings: "Geen meting" for a metric, "Onbekend" for an attribute or a time (reserved above). Never "n/a", "-" or "0". Muted ink with the broken ring or hatching; what would produce a reading goes in the tooltip. (D-015, D-219)
- Known-length work shows determinate progress with bytes and rate, never a spinner: "12,4 MB van 80 MB, 3,1 MB/s". Unknown-length loading is a skeleton twin and no words. (D-095, D-091)
- A refetch keeps old data and says nothing; staleness is the relative time on the freshness control. (D-095, D-153)
- The wizard's visible count is the numbered stepper. "Stap 2 van 4" and "Laatste stap" are read to screen readers only (`sr-only`), so the count is said once; optional steps are marked "Optioneel" (`copy.stepOf`, `copy.optional`). (D-168, D-250)

## 6. Toast copy

A toast shows for three reasons only; saving shows nothing unless it fails (D-144). Behaviour, timings and doors (`notify.undo`, `notify.result`, `notify.failure`) are in `interactions.md` section 2. The words:

| Reason | nl | en | Action |
|---|---|---|---|
| Undo for an action that just ran | Klus verwijderd | Job deleted | Ongedaan maken |
| A result that happened out of view | Export klaar: klanten.csv | Export ready: klanten.csv | Openen |
| A failure | Opslaan mislukt: geen verbinding | Couldn't save: no connection | Opnieuw proberen |

- Write what happened, past tense, as a short phrase within the title budget. One action at most.
- Never restate what the user just watched: no "Opgeslagen", "Gelukt", "Klus gewijzigd".
- **How an action reports.** An action returns `{ message, undo }` and the message is the toast line above ("Klus verwijderd"): past tense, the object, one phrase. An edit the user just made on screen (a field in the inspector, an inline rename, a menu pick in the detail pane) returns `toast: false` with its `undo`: the change is visible, nothing is said, and Ctrl+Z still undoes it. An action whose result is not visible (a bulk change in rows that scroll, a delete) keeps the toast. The rule and the options are in `interactions.md` section 18.1.

## 7. Tooltip copy

- Icon-only controls: the name, then the shortcut as keycaps. Never a sentence.
- Status words and tags: the tooltip carries the explanation ("Te laat" shows "Later dan afgesproken"); that is the registry `sr` text.
- Disabled controls: the reason, as the fix ("Kies eerst een klant"). On touch there are no tooltips: the reason fills the control's reserved message line, and a control the user can never use is removed (D-216).
- Truncated text: the tooltip shows the full text. Maximum width 18rem. Never the only home of essential meaning. (D-098, D-127)

## 8. Formats: one module, nl-NL and en-GB (D-142, D-175)

`kit/format.ts` is the module: `const fmt = makeFormat("nl-NL", { timeZone, now })`. Call sites never use `toFixed`, `toLocaleString` or hand-built strings. Pass the locale explicitly (default nl-NL); the time zone is the user's, default `Europe/Amsterdam`; pass `now` from the fixture clock in tests. `node kit/format.selftest.mjs` checks it.

| Method | Gives (nl-NL) | Gives (en-GB) | Rule |
|---|---|---|---|
| `int(n)` | 1.017 | 1,017 | |
| `decimal(n)` | 0,42 | 0.42 | at most 2 decimals |
| `big(n)` | 1,2 mln; below a million the full number | 1.2M | never compact notation, which prints "12,4K" in nl |
| `money(euros)` | € 122.500 | €122,500 | whole euros for figures and totals. Takes euros (12.5 is twelve euros fifty) |
| `money2(euros)` | € 1.234,50 | €1,234.50 | cents for line items and invoices. Takes euros |
| `moneyCents(cents)`, `money2Cents(cents)` | € 122.500, € 1.234,50 | €122,500, €1,234.50 | the same two for a model that stores whole cents: `money2Cents(123450)`. Never `money(cents / 100)` at a call site |
| `parseAmount(text)` | "€ 1.234,56" gives 123456 | "€1,234.56" gives 123456 | what a user typed, as whole cents, or `null` when it is not an amount ("12,505", "abc"). Reads "12,50", "12.5", "1.234" (nl: a thousand), "-3,5". Never `parseFloat` |
| `pct(0.998)` | 99,8% | 99.8% | no space before the sign in either locale |
| `delta(n)` | +3,2 | +3.2 | no sign on zero |
| `deltaPct(fraction)` | +26,6% | +26.6% | a signed percent for a change: `deltaPct(0.266)`. No sign on zero, no space before the sign |
| `date(d)` | 5 dec | 5 Dec | the year only when it is not the current one: "5 dec 2025" |
| `when(d)` | za 5 dec, 14:05 | Sat 5 Dec, 14:05 | |
| `time(d)` | 14:05 | 14:05 | 24-hour |
| `rowTime(d)` | 12:52, gisteren 12:52, ma 12:52, 5 dec | 12:52, yesterday 12:52, Mon 12:52, 5 Dec | the timestamp of a row or a feed line: today the time, yesterday and the rest of the week with the time, then the date (the year when it is not the current one). Counts calendar days in the user's zone, so 00:10 reads "gisteren" for a row from 23:50 |
| `counted(n, noun)` | 1 stuk, 2 stuks, 1.250 stuks | 1 item, 2 items | every "N things" in the UI: the count as `int` writes it with its noun in the right number. A `Noun` is `{ one, other }` per locale. Never "1 stuks" or a hand-written plural |
| `amountInput(cents)` | 180,50 | 180.50 | an amount prefilled into a field, the reverse of `parseAmount`: no currency sign, always two decimals |
| `isToday`, `isYesterday`, `daysAgo`, `startOfDay`, `hourOfDay`, `minuteOfDay`, `dayKey` | | | local-day helpers: "today", "yesterday" and the hour of day in the user's zone, counted against the app clock (the fixture clock in development). Buckets for "today vs yesterday" figures and per-hour charts come from these, never from UTC dates |
| `since(d)` | 5 minuten geleden, gisteren | 5 minutes ago, yesterday | a sentence or the freshness line; under 7 days, then a date. Rounds down, like `age` |
| `age(d)` | 45 s, 5 min, 3 u, 2 d | 45 s, 5 min, 3 h, 2 d | an age cell (how long it has been waiting); never uppercase units. Same steps as `since`, so "5 min" in a cell is "5 minuten geleden" in a sentence |
| `duration(days)` | 2 dagen | 2 days | in sentences |
| `bytes(n)`, `rate(n)` | 5,4 GB, 3,1 MB/s | 5.4 GB, 3.1 MB/s | `rate` keeps the literal "MB/s" |
| `middle(s, max)` | the start, an ellipsis, the end and the extension | same | ids, paths, file names (D-176) |
| `unknown` | Geen meting | No reading | the metric wording; "Onbekend" is for an attribute or time (D-219) |

- **A count takes its noun in the right number.** "1 stuk", "2 stuks", "1 taak", "3 taken", "0 stuks": the number goes through a plural helper (the scaffold's `counted(n, { one, other })` in `src/app/plural.ts`, which uses `Intl.PluralRules`), or a `noun` pair on `FitList`, `NextList` and `ListInspector`. Never a template such as `${n} stuks`, which writes "1 stuks". The count itself still comes from `fmt.int`.
- Tabular numerals on every figure, time and count; reserve the final width (`Figure`). (D-054, D-092)
- A row says when something happened with `rowTime` and how long it has been waiting with `age`; a sentence and the freshness control use `since`. A column never mixes the three. Age is compact in rows and tables and long relative in sentences. Never "2D" or "4 U". Day and month names follow the locale's case ("za 5 dec").
- Units sit after the number with one space (MB, GB, min); percent has no space.
- A zero is a value in primary ink. Unknown is a word, never 0. (D-015)
- A delta is an arrow glyph plus the change ("+3,2%"). Its basis is said once, in the section's meta ("vs vorige week" / "vs last week"), never repeated per cell. Only a band whose deltas compare against different things keeps the basis in each cell ("+34 ms vs vorig uur"). `KpiBand` needs a basis on the band or the cell. (D-151, D-248)
- A chart's text at rest is the series names and the two end dates. Threshold and marker names ("Limiet 300 ms", "deploy 09:10") show in the hover readout. (D-248)
- A value you do not own a formatter for belongs in `format.ts`, with a self-test; a `// canon-gap:` note until it does (D-208).

## 9. Truncation

The mechanics (CSS ellipsis, line box, the reachable full text, middle truncation) are in `layout-stability.md` section 10. The copy rules: display text never truncates, so shorten it; figures, times and status words never truncate; a list longer than its panel says so with the counted row "Nog 12 klussen" (D-097, D-212); row text is one line, with a second line only in a two-line row at its density height.

## 10. Quick review checklist

1. Every label 2 words or fewer, title 8 or fewer, button 1 to 3 words, Dutch object plus infinitive. (D-140, D-219)
2. No dashes, exclamation marks, "Oops", "OK", "Submit", "Learn more" or internal names. (D-141)
3. Every error names cause and fix. Empty is one line and one action; the three failures differ from empty and from each other. (D-125)
4. Reserved words used as defined: Meldingen, Pushberichten, E-mail, Geen meting, Onbekend, Geen verbinding, "Nog {n} {meervoud}", and "Annuleren" only on a dismiss (a domain cancel is "Bestelling annuleren"). (D-219)
5. A toast only for undo, an out-of-view result or a failure. (D-144) A brief's bare "Annuleren" is renamed to the thing. Counts go through the plural helper ("1 stuk", "2 stuks").
6. Numbers, dates and units come from `format.ts` in the right locale. Dutch says je, sentence case throughout. (D-142, D-143, D-053)
7. Pane toggle named `{noun} verbergen` and `{noun} tonen` in its tooltip only, composer placeholder an open question, "Openen" on an artifact card, `{name} · {version}` in the switcher. (D-233 to D-235)
