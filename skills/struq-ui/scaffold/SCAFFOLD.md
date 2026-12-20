# The scaffold

A working desktop app on a sample domain: "Taken" (a team task tracker) and "Projecten" (the second list, with their tasks). It is
the system, already set: lists with an inspector, right-click menus, a keyboard layer, multi-select with a bulk bar, undo, a
command palette and a "?" sheet, in the compact density a desktop wants. You replace the domain and keep the shell.

Make a new app: `node <skill>/scaffold/create.mjs <target-dir> --name "<App name>"`, then `npm install` and `npm run dev`. The
kit is copied into `src/kit`; the app builds with no edits. Then read this page, then walk the app in a browser (see Checks).

## What is where

- `src/domain/`: the one folder that knows what the app is about, and the only place a domain word may appear outside the
  screens. Model, sample data and `dataset.ts` (which fixture shows which rows), one store per list (`store.ts`,
  `projectStore.ts`), the status meanings (`registry.ts`), the columns and actions of each list, `places.ts` (the nav),
  `palette.ts` (palette items of the domain), `links.ts` (jumps between lists), `ui.ts` (dialog state), `due.ts` (how a deadline
  reads), `exports.ts` (a generated file) and the overview figures (`stats.ts`). Marked "REPLACE WITH YOUR DOMAIN" at the top.
  "Swap the domain" below lists every file and what changes in it.
- `src/screens/`: one file per screen, listed in `index.tsx` (address, title, component, fixtures). Rename the words, keep the
  structure. `fields.tsx` holds the two pieces every inspector uses.
- `src/app/`: router, formatter, the plural helper (`counted`), small stores, the search field, the sync clock. No domain word. Keep.
- `src/App.tsx`: the shell, the palette and the keys. No domain word. Keep.
- `src/styles.css`: the app's own classes. No class carries a domain word: `cell-` (a row), `rec-` (inspector), `rp-` (the record page),
  `pick-`, `add-`, `ov-` (overview; a panel takes a span class, never its own name), `set-` (settings).
- `public/frames.html`: the frame page for "See it in a browser": the current route at 360, 768, 1280 and 1920 in iframes, scaled
  to fit, with a theme switch. Copied into every created app; delete it when the app ships.

- `src/screens/auth/AuthApp.tsx` and `src/domain/auth.ts`: the screens before the app (`/inloggen`, `/aanmelden`, `/wachtwoord`,
  `/controleer-mail`, `/code`) and the fake adapter they run on. See "Sign in and the reveal" below. Keep `AuthApp.tsx`; replace the adapter.

## Swap the domain: every file, in order

It is a rewrite of about 30 files, not a rename: three cold builds touched between 15 and 40. The structure of each file stays; its
words, its figures and its rules are yours. Work in this order, because each step imports the one before, and keep `npm run
typecheck` green after every step (the compiler lists what still names the old domain). When you are done, search the project for the
sample nouns ("taak", "taken", "project", "eigenaar", "deadline"): none may be left in a file you meant to keep.

1. **`domain/model.ts`: the entities.** Rename `Task` and `Project`, their status and priority ids, `PEOPLE`, `isOpen`, the key
   prefix ("PRJ-2") and `TASK_NOUN` (the singular and plural a count and `FitList` take). Money in whole cents, dates as ISO text.
2. **`domain/registry.ts`: the meanings.** Declare each status of your entity once with a glyph, tone and the Dutch and English word
   (`validate()` throws in development on two statuses that look alike or a word used twice). Every status is then written with
   `Mark meaning="<id>"`, never with a colour of the screen's own. A status the kit already has under another word is an alias
   (`aliasOf`, `references/culture.md` section 2.3), and a state most rows are in stays quiet (`culture.md`, "A busy state is
   quiet"). Add the places (`place-*`), the inspector sections (`section-*`), the figures (`metric-*`) and the settings sections
   and cards (`settings-*`, `card-*`) the same way: every figure label and panel title on every screen reads its glyph and word
   from here with `glyphOf(id)` and `meanings[id].word.nl`, so a screen never writes a glyph name for a label or a title. A figure
   that is another view of an existing meaning is an alias of it (no glyph stands for two things).
3. **`domain/data.ts`, `store.ts`, `projectStore.ts`: the data.** `data.ts` is the sample set and the stress set (dates as offsets
   from the frozen fixture clock). A store keeps its rows in memory behind `useX()` and change functions that return their own undo;
   replace the bodies with calls to your source and keep the signatures, so no screen knows. A real app drops the fixture clock
   (`app/fmt.ts`, `app/sync.ts`, `domain/due.ts`). `domain/dataset.ts` and `domain/index.ts` stay.
4. **`domain/due.ts`: the key date.** How the deadline reads ("morgen", "2 dagen geleden"). Replace it with the date that matters in
   your domain (delivery, appointment, renewal), or delete it together with its users in `columns.tsx` and `stats.ts`.
5. **`domain/columns.tsx`, `projectColumns.tsx`: the rows.** `ListColumn` rows with a width, a priority and a `sortValue`, and the
   cells: `TitleCell`, the status as glyph and word, the next fact, the owner as an avatar. Fit them to 1280 and 360 ("Fit the
   columns", below).
6. **`domain/actions.ts`, `projectActions.ts`: the one action list per screen.** Each action has a label (a single verb alone, or
   object plus infinitive), a glyph, a key, optional `danger`, a menu `section`, and returns `{ message, undo }`. The row menu, the
   right-click menu, the bulk bar, the toolbar, the palette and the "?" sheet all read that list, so a key shown anywhere works. An
   action that needs a choice opens a dialog (`PickDialog`) and settles through `reportAction`. An action that cancels a thing is
   named for the thing ("Bestelling annuleren"), even when the brief says only "Annuleren"; that word only dismisses a dialog
   (`references/copy.md` section 3).
7. **`domain/links.ts`, `ui.ts`, `palette.ts`, `places.ts`, `takenView.ts`, `recordNav.ts`: the glue.** The jumps between lists and
   their addresses (`/taak`, `?project=`), the dialog state, the palette items of the domain, the nav (one `place-*` meaning each,
   the needs-you count on one place only), the list's remembered filter state and what the record page's pager remembers. The paths
   are domain words too: change them here, in `screens/index.tsx` and in `proof.routes.json` together.
8. **`domain/stats.ts`, `listFigures.ts`, `exports.ts`: the figures and the file.** `stats.ts` computes the eight tile figures, their
   sparks and meters, the series with its goal, the ranked movements, the people, the projects and the two summaries from the same
   rows the lists show; `listFigures.ts` the four figures above a list and its "Wat nu" rows; `exports.ts` the generated file.
   Screens format and lay out; they never count.
9. **The list screens and the record: `screens/Taken.tsx`, `Projecten.tsx`, `TaskInspector.tsx`, `ProjectInspector.tsx`,
   `useTaskUi.tsx`, `AddTaskDialog.tsx`, `TaskRecord.tsx`.** Rename the files with the words. The inspector keeps its anatomy: a
   title you edit in place, label and value rows whose value opens a menu, a description, activity; no forms. An edit the user just
   made reports with `toast: false` (it is on screen, and Ctrl+Z still undoes it). A noun is `noun="taken"` on `ListInspector` and
   a `{ one, other }` pair elsewhere; write a count with `counted(n, noun)` from `app/plural.ts`, never `${n} taken`. The main
   filter is a `Segmented` ("A main filter with many statuses", below). A dialog that focuses a field does it with a ref and an
   effect on `open` (`AddTaskDialog.tsx`); never a callback ref that calls `focus()`, which runs on every render and pulls the caret
   back while the user types.
10. **`screens/Overzicht.tsx`: the overview.** The same panels in your words, each with one span class ("Overview grid", below).
11. **`screens/Instellingen.tsx`: settings.** Rename the sections and cards; one card per group a person looks for, one control per
    row; the export uses `useDownload()` (`references/interactions.md` section 2).
12. **`screens/index.tsx` and `proof.routes.json`.** One entry per screen (address, title, component, fixtures) and one route per
    screen with the same `storageKey` as the screen. A route with a parameter carries it in its path (`/taak?open=t3` with the
    fixtures it renders). Keep the two in step.

`create.mjs` has already done the name: the page title, the package name and the default workspace name.

**What stays as it is.** `src/App.tsx`, `src/main.tsx`, `src/fonts.css`, `src/styles.css` (its classes carry no domain word; add
your own under a new heading, with a prefix that names a role such as `cell-`, never an entity), `src/app/*` (router, formatter,
plural, session, sync clock, search field), `screens/fields.tsx`, `screens/PickDialog.tsx`, `screens/lists.css`,
`screens/record.css`, `domain/index.ts`, `domain/dataset.ts`, `public/`, `index.html` and the Vite, TypeScript and Playwright config.
None carries a sample word: the router, the session store and `App.tsx` know only "open", the fixture and the three names
`domain/index.ts` exports.

## Fit the columns: 1280 with the inspector open, and 360

A list is never as wide as the window. At 1280 with the inspector open the list has about 720px (45rem) left after the sidebar and the
pane; at 360 it has the whole screen and no pane. The rule, which the list applies by the width it measures and not by a width you
set:

- **Columns drop by priority.** Priority 1 never drops. When the list is too narrow for what it holds, the highest priority number
  goes first (3 before 2), a column at a time, until the row fits. Give each column a priority by what the row can lose last: the
  title and the status are 1; the fact that most often decides ("Deadline", the total) is 2; extras (priority, created) are 3.
- **The primary column keeps its minimum.** The title is `primary` and the first to truncate (an ellipsis, never a wrap), but it
  never shrinks below its minimum width: a column that would push it under is dropped instead. Give the other columns their width
  in rem (a token's worth: `5rem` for a face, `11.5rem` for a date with its word), never in pixels and never as the title's
  neighbour in `fr`.
- **A dropped column is not lost.** Its value stays in the inspector and the record, so nothing is only in a column that can vanish.

How to check it, both widths, both fixtures `normal` and `stress`, in the frame page ("See it in a browser", `/frames.html`):

1. At 1280 x 800 with the inspector open (the default when a row is selected), and at 360 x 740, take
   `document.querySelector('[data-scroll="list"]')` of the list: `scrollWidth` must equal `clientWidth`. A difference is a sideways
   scroll, and a column (or its fixed slot) is too wide for the width that is left.
2. Read the header row: the columns that remain are the ones you ranked highest, and the title still shows more than its first word.
3. A new column that breaks either check gets a higher priority number, or a smaller width, never a `min-width` on the list.

## A main filter with many statuses

`Segmented` holds three or four segments at 1280 with the inspector open; the toolbar also has the Filters menu and the search. A
domain with more statuses than that (an order has new, paid, packed, shipped, delivered, returned, cancelled) does not squeeze them
in as segments:

- The segments are **"Alle" plus the three statuses that need action** (the ones a person opens the list to find: "Te betalen",
  "Te verzenden", "Retour").
- **Every other status goes in the Filters menu** as one group named "Status" (`multiple: true`), so it is still one click and the
  menu says how many are active. `Taken.tsx` does exactly this with the statuses the segments leave out (`REST`).
- **A segment and a menu status never narrow together.** Choosing one resets the other (`setTab` clears `rest`, `setRest` sets the
  tab to "Alle"), so the two controls cannot contradict each other and an empty list always says why. "Alle" means every status
  until a menu status narrows it.
- The segments are the quick path, not the only one: the same statuses are columns, group headers or the palette in the domain's own
  words, and the order of the segments is the order of urgency.

## Overview grid: one span class per panel

The overview is a 12-column grid. **Every panel takes one span class, and a class names a width, never a panel**, so a panel you add
is one class and no new rule in `styles.css`. Auto-placement fills each row left to right without reordering, so the rule is
arithmetic: at every tier the spans of a row add up to 12.

- `ov-full`: a whole row at every width (the figure band, the feed).
- `ov-wide`: a whole row up to 60rem, then 8 columns (the main chart).
- `ov-side`: a whole row under 48rem, 6 columns from 48rem, 4 from 60rem. A wide panel and a side panel make a row of 8 + 4; three
  side panels make 4 + 4 + 4.
- `ov-half`: a whole row under 48rem, then 6 columns (two summaries, side by side).
- `ov-tall`: from 60rem the panel spans two rows, for a side panel that is taller than the two panels stacked beside it. Put it in the
  DOM after the first of the two wide panels and before the second (`wide`, `side ov-tall`, `wide`): the first wide panel and the
  tall one share row one, the next wide panel drops into row two at columns 1 to 8. When the order cannot follow that, give the three
  explicit lines under `@container canvas (min-width: 60rem)`: `grid-column: 1 / span 8; grid-row: 2` on the wide ones and
  `grid-column: 9 / -1; grid-row: 2 / span 2` on the tall one.
- A FitList panel also takes `ov-list` (beside other panels) or `ov-feed` (alone in its row); see the next section.

**1280 and 1920.** The canvas is the page minus the sidebar: about 980px (61rem) at 1280 and 1600px at 1920. Both are above 60rem (1280 only just), so both
get the same arrangement, and the same rows: at 1920 the panels are wider, not more of them per row; at 768 the canvas is about 650px, the 48rem tier (pairs). The tiers follow the canvas
and not the window, so a window of 1100 with the nav open is the 48rem tier.

**A new panel.** Give it a span class. If the row it lands in no longer adds up (a fifth side panel leaves one panel with 8 empty
columns at 60rem, and the odd one out at 48rem), fix the row: make that panel `ov-wide`, `ov-half` or `ov-full`, or drop a panel
that does not answer the page's question. Never add a width to a panel name. Check both tiers: at 1280 and at 768 in the frame page
every row must end at the right edge of the grid (no empty gap in a row), and `documentElement.scrollWidth` equals `clientWidth`.

## A second list screen

`Projecten` is the recipe. Every further list (customers next to orders, products next to stock) is the same six steps, and each
step is one file you copy from the project files:

1. **Its own store.** Copy `projectStore.ts`: a module array, `useX()` through `useSyncExternalStore`, change functions that return
   their own undo, and one `onDataset(...)` call that fills it for the normal, stress and empty fixtures. A store never reads
   another store; two lists meet only through an id (a task's `project`) and a name lookup (`projectName`).
2. **Its columns and actions.** Copy `projectColumns.tsx` and `projectActions.ts`. Keys are per screen, so `p` on the project list
   may differ from a key on the task list; two actions on one screen may not share a key (development throws).
3. **Its screen.** Copy `Projecten.tsx`: `ListInspector` with its own `storageKey` (`app-inspector-projecten`, or the open state
   and pane width of two lists would share one setting), its own `actionGroup` and its own `noun`. Add the inspector
   (`ProjectInspector.tsx`) from the same anatomy.
4. **Its place and its entry.** One `place-*` meaning in `registry.ts` and one line in `places.ts`; one entry in `screens/index.tsx`;
   one route in `proof.routes.json` with the same `storageKey` as the screen.
5. **The jump to the other screen.** Name every jump once in `links.ts`: `showTask(id)` gives `/?open=<id>` (the list opens with that
   row selected), `showTasksOfProject(id)` gives `/?project=<id>` (the list opens filtered), `showProject(id)` goes back. The
   receiving screen reads the address once when it mounts: `openParam()` feeds `initialSelection`, `filterParam("project")` seeds a
   filter state, so the user can clear it like any filter. Moving between screens keeps only `?state=`, so a filter never leaks.
   A jump is a menu row ("Project tonen") or a button in the inspector ("Alle taken tonen"), both calling `go(links.x(id))`.
6. **Check both lists in the browser**, including a jump each way, the stress fixture and the empty one.

The toolbar holds two filters and the search at 1280 with the inspector open; a third filter clips the search. Replace a filter
(the owner is found by typing the name) rather than adding one.

## List context and the record page (D-260)

Both lists carry the same context and Taken has a page of its own for one task.

- **The band.** `domain/listFigures.ts` computes up to four figures for a list (`taskFigures`, `projectFigures`) as `KpiBand layout="tiles"`
  cells: a label of at most two words with its registry glyph, a meter, a split meter or a spark, and a one-line caption. The figures
  describe the whole list; a filter narrows the rows below, never the figures. Swap the metrics for your own; keep four.
- **Wat nu.** The same file returns the next actions (my open tasks by urgency, the live projects by end date). The screen passes
  them to `NextList`; a row is the name in strong, one meta fact and the due state at the end. Both parts sit in `ListContext`, which
  measures the canvas and shows the band, then the list, only while at least eight rows still fit (so 1280 by 800 keeps the band and
  at least 8 rows, 1920 by 1080 shows all of it). Do not hide them with a breakpoint of your own.
- **The toolbar.** The main filter is `Segmented` (Alle, Te doen, Bezig, Wacht; with more statuses than fit, the rest go in the Filters menu, "A main filter with many statuses") inside `filters`, then a `.ws-filters-end` wrapper with
  `FilterMenu` (Project and Eigenaar, a multiple choice each) and the search. The select-all box, the count and the one primary
  action come from `ListInspector`.
- **The row.** `columns.tsx`: `TitleCell` (title in strong, the project as one meta fact beside it), the status as glyph and word,
  `NextFact` (the due word with its date in meta), the owner as an avatar with the name in a tooltip. Actions marked `quick` show as
  icon buttons at the row end on hover, in a reserved slot (at most two). The Project column folded into the title; the cells'
  CSS is `screens/lists.css`.
- **Menu groups.** Each action in `actions.ts` and `projectActions.ts` names its menu group in `section`: `open`, `create`, `edit`,
  `move`, `send`, `copy`. The menus order them, label them and put the danger action last; the palette and the "?" sheet still read
  `group`. `useTaskUi` (`screens/useTaskUi.tsx`) owns the three small dialogs those actions open, for the list and the record alike.
- **The record page.** `/taak?open=<id>` (`screens/TaskRecord.tsx`, registered in `screens/index.tsx`, kept lit under Taken by the
  `match` on the place in `places.ts`). Enter or a double click on a Taken row opens it: Taken writes the list's ids and the name of
  the filter to `recordNav` (`domain/recordNav.ts`) and calls `go(showRecord(id))`; the pager steps through exactly those ids.
  Esc or the back arrow goes to `/?open=<id>`, and Taken, which keeps its filter and sort in `takenView.ts`, comes back with the
  row selected and focused. `TaskFields`, `TaskDescription` and `TaskActivity` (in `TaskInspector.tsx`) are shared by the inspector
  and the record, so both edit the same way. A fact is said once on the record: its strip (status, owner, deadline, project) passes
  `menu` to each `RecordFact`, the lists `useTaskMenus` builds for the inspector's rows, so the strip opens the very same menus;
  `TaskFields show={["priority"]}` then lists only what the strip lacks, with the created date and the key. "Meer in <project>" is a
  `FitList` of the project's other open tasks in a box sized by `--rows` (`record.css`, the same way as "Size an overview list"); a row
  opens that task on the same page (`pushRecordAddress`), and the pager says "3 van 47 in Taken" or the filter's name. To add a record page for a second list, copy `TaskRecord.tsx`, add a route to
  `screens/index.tsx`, and let that list's `onOpen` write `recordNav` and `go`.

## Size an overview list

Overzicht is a figures page that may scroll inside its canvas (D-260, 8); the shell never scrolls. Top to bottom: a band of eight figure tiles in 4 x 2 (a meter, a split or a spark each, one caption), the main chart with its goal as a step line and a caption that states the result, the movements ranked with thin meters, the people, the projects (each a doorway to its filtered tasks), the late tasks, two summaries that open Taken and Projecten, and the feed. The grid is 12 columns in three tiers by the canvas width: one column; pairs from 48rem; the wide arrangement from 60rem (chart 8 + movements 4, then 4 + 4 + 4, then 6 + 6, then the feed). Each panel takes a span class ("Overview grid", above).

A `FitList` fills its box (`block-size: 100%`), measures one row and shows the rows that fit plus a counted "Nog N {noun}" row. It needs a box with a height of its own: a box that grows with its content shows every row. Because the page scrolls, no grid row has a fixed height to stretch a list into, so, all in `styles.css` under "Overzicht":

- **Alone in a row** (`ov-feed`: the feed, and every FitList panel on a narrow canvas): give the panel a height counted in rows with tokens: `calc((var(--row-h) + var(--hairline)) * 6 + var(--inset) * 2 + var(--space-8))` is six rows (each carries its hairline), the panel's two insets and its header. Five rows and the counted row show.
- **Beside taller panels** (`ov-list`: the late list from 48rem): `contain: size` and `block-size: auto`. Size containment gives the panel no height of its own, so the row is as tall as its siblings and the grid stretches the list into it.
- **A list that never hides rows** (the ranked movements and projects): use `RankList` and let the panel grow; seed no more rows than the panel should show (the screen slices to six).

Seed enough rows (20 events here) that a tall window still ends in "Nog N", not in an empty strip. Verify any change in the browser with the frame page (`/frames.html?path=/overzicht`, 360 and 1920 x 1080), both themes, and check `documentElement.scrollWidth` equals `clientWidth` (no sideways scroll). The overview's canvas scrolls; `main.scrollHeight === main.clientHeight` still holds for the shell.

## Settings with a section list

`Instellingen` is `SettingsLayout`: Algemeen, Weergave, Meldingen, Gegevens, Sneltoetsen on the left, each with its registry glyph, and the active section's cards on the right (`SettingsSection card glyph label`, rows of `SettingsRow`: label and one muted line on the left, the control on the end edge). Rename the sections and cards for your domain; keep one card per group a person would look for and one control per row. The export lives in Gegevens and uses `useDownload()`. Every row type is there with real behaviour against `src/domain/settings.ts` (localStorage): a `Select`, a `Segmented` and `Switch` that save at once and say nothing unless they fail (the row's `notice` takes its description line), a `SettingsFieldRow` that commits with Opslaan or Enter, an API key row with Vervangen and a danger-ink Verwijderen, "Test verbinding" with a pending state and a result (`useSettingsTest`), and a last danger group ("Alle taken wissen") whose heavy actions open the confirm takeover through `confirmHeavy`. `?bevestig=taken` opens that takeover on load, which is the fixture state of the "Bevestigen" route in `proof.routes.json` (`"modal": true`).

Heavy deletes open the same takeover: `delete` in `src/domain/actions.ts` (several tasks) and in `projectActions.ts` (a project and its tasks) carry `heavy(targets)`, which the bulk bar, the row menu, the right-click menu and the Delete key all follow; `src/App.tsx` mounts one `ConfirmHeavyHost` beside the Toaster. A single task is still deleted at once with an undo toast.

## Files the app generates

An invoice PDF or a CSV export uses `src/kit/download.ts`. `Instellingen` shows it: `fileName({ kind, parts, date, ext })` names
the file (`taken-2026-12-19.csv`), `useDownload()` gives `pending` for the button (label and width stay) and a toast that names the
file only when the shell saves it where the user cannot see (a desktop shell); a browser shows its own download bubble and the
app says nothing. `references/interactions.md` section 2 has the rule.

## Sign in and the reveal (D-271 to D-277)

The app stays signed in by default (a demo session in `localStorage`, key `app-session`), so `/` and every other route open as always.
The auth routes are reachable at any time:

- `/inloggen` (split), `/inloggen?layout=full`, `/inloggen?stage=showcase` and `?stage=field` (the other stages), `/aanmelden`,
  `/wachtwoord`, `/controleer-mail`, `/code`. `?state=` accepts `normal`, `wrong`, `locked`, `offline` and `sending` (or the fixture ids: `rejected`,
  `unauthorised`, `unreachable`, `loading`). `layout` and `stage` survive the moves between auth screens.
- Demo sign-in: any address with the password `demo`, or the code `123456`. It plays the reveal into `/` once; a reload does not replay it.
- "Uitloggen" is in the palette and in the header (from 768 up). It clears the session and goes to `/inloggen`.
- To go live, implement `AuthAdapter` (`src/domain/auth.ts`) with your provider (a Clerk adapter is in `references/auth.md` section 7) and
  replace the session flag with the provider's session. `App.tsx` composes the session guard, the workspace, the auth overlay and `SignInReveal`.
- The stage tiles are the real figures of the Taken list (`taskFigures`), so they land in the real band. If you change the band's cells, the stage follows.
- The tiles are laid out at the width of the real band tile. The workspace mounts when the sign-in succeeds, so `AuthApp` reads the width of one `[data-key-tiles] [data-kpi]` cell then and passes it as `tileWidth`; if your shell changes the band (an inspector, another sidebar), nothing else is needed, the measurement follows. The success beat is 400ms (`SUCCESS_MS` in `App.tsx`).
- `node scripts/reveal-check.mjs <url> [light|dark]` signs in on a build you serve (`vite preview`) and fails when the stage tiles do not travel (a tile that has not moved 220ms in), when the real band is not visible at the end or when the reveal takes over 900ms. Run it after any change to the shell, the band or the stage.
- Every auth route is in `proof.routes.json` with `"bare": true` (no header to check).

## Keep the shell

Do not rebuild these per app: `AppShell` and the nav, `ListInspector` (it brings the keys, menus, bulk bar, sorting, the
inspector pane and its resize), the palette, `HelpSheet`, the undo toast and Ctrl+Z (one stack), the banner for an
unreachable or stale source, every fixture through `?state=`, the appearance settings through `useAppearance`, `src/App.tsx` and
`src/app/*`. They know no domain word: what is domain comes in through `src/domain/index.ts` (`usePlaces`, `domainPaletteItems`,
`useDataset`), `screens/index.tsx` and `links.ts`.

## Checks

`npm run typecheck`, `npm run check` (canon-check on `src`; it runs from the canon repo and from a created app, where the kit sits
in `src/kit`), `npm run build`, then look at it: build, `npx vite preview`, and walk Taken, Projecten, Overzicht and Instellingen in
both themes and every fixture through `/frames.html?path=/...` (the skill's "See it in a browser"). Check the list width at 1280
with the inspector open and at 360 ("Fit the columns").
`npm run proof` runs the Playwright matrix when memory allows.
