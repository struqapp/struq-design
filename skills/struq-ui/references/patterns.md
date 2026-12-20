# Reference CRM patterns: reader, entity cards, week agenda, work queue

Three more shapes of a working app, taken from a production CRM and drawn in the canon's tokens (D-269): a three-pane **reader** for anything that is read, **entity cards** for when there is no table to scan, and a **week agenda** for time. A fourth, the **work queue**, is a composition of parts the kit already has, so it has no component. All three components live in `kit/components/desktop/` and import from `kit/components`; importing the desktop layer brings their styles (one section at the end of `desktop/desktop.css`). The gallery shows them as Inbox, Klanten and Agenda (`gallery/src/screens/`).

What the three share, so none of them is a second way to do something the kit already does:

- **One selection model.** The reader and the cards use `useListSelection` (`desktop/useListSelection.ts`): `j` and `k` move, Shift and Ctrl extend and toggle, Space toggles, Mod+A selects all, Esc goes up one depth (D-128, D-255).
- **One action list.** `actions` is the screen's one `Action[]` (`interactions.md` section 18). It feeds the icon toolbar, the overflow menu, the right-click menu, the palette and the keys. An "Openen" action (Enter) is added for you, as `ListInspector` does; never declare it. A right-click menu is grouped by `section` (Openen, Maken, Bewerken, Verplaatsen, Versturen, Kopiëren, then the danger actions last, D-260), and on a touch screen a long press opens the same items in a sheet.
- **One state model.** `state` is `"ready"`, `"loading"` or a failure (`unreachable`, `unauthorised`, `rejected`). Loading draws a skeleton twin in the exact box of what it stands for (D-091, D-092). A failure and the empty state use `ResultFace` and `EmptyState`: one glyph, one line, at most one action (D-125). The gallery fixtures normal, stress, empty, loading, unreachable, unauthorised and rejected all run through the same props.
- **Measured, not breakpointed.** A layout decision reads the component's own width (a container query, or a measured box), never the viewport (D-264). The numbers are CSS variables on the component (`--rd-wide`, `--wa-day-view`) and container steps in `desktop.css`.
- **Words are Dutch with "je".** The patterns' own words live in `desktop/patternsCopy.ts` (nl and en), apart from the list layer's. The screen's words (the folder names, the actions, the empty lines) are the caller's, inside the budgets of `copy.md`: a label at most 2 words, a title at most 8, a button 1 to 3.

## 1. Reader (D-269)

For anything that is read: mail, messages, notes, a changelog. It is not a table: the rows are a way to find the next thing to read, and the reading pane is where the work happens.

```
+---------+------------------------+-------------------------------+
| sources | list head: search, n   | subject                       |
|  .s-1   | two-line rows          | [reply][fwd][arch][star][del] ...
| counts  |  sender        12:38   | sender, date                  |
|         |  subject preview       | the message, in a reading     |
|         |  (resize handle)       | measure; scrolls on its own   |
+---------+------------------------+-------------------------------+
```

| Part | Rule |
|---|---|
| Sources | A nav list on `.s-1`, `--rd-sources-w` (12rem) wide, one row per source: a glyph, a label of one or two words, a count in meta at the end. The current source is the selected ground, with its weight reserved by a hidden twin so choosing one moves nothing (D-122, D-092). The counts are the caller's: usually the unread of the inbox and the totals of the others. |
| List | Starts at `--shell-pane` (22rem), between `--shell-pane-min` and `--shell-pane-max`, and the clamp also keeps the sources and the reading pane's minimum (`--rd-read-min`, 20rem) alive on a narrow canvas. A search field and a count sit in the list's head. Rows are `--row-2line-h` high. |
| Row | The flag slot, then two lines. Line 1: the sender and the time at the end (`rowTime` of the format module). Line 2: the subject and the first words of the message, one run of meta text with one ellipsis at its end, and a paperclip at the end when there is an attachment. The flag slot is always reserved: an unread message shows the mail glyph there (never a dot, D-029) and says "Ongelezen" to a screen reader. |
| Weight | One emphasis per row (D-265). Only the sender is strong, and only while the message is unread; a read row has the sender at body weight in muted ink. Everything else is meta. |
| Reading pane | The head is two rows: the subject (heading role, one line, focusable so Enter can land there) and the icon toolbar. Under it the message scrolls in its own region (`data-scroll`, a reading measure of `--shell-measure-prose`). The caller renders the message (`message(row)`); the pane gives it the room and the scroll. The gallery draws it as a module on `.s-1` (no hairline): the identity mark, the sender in strong with the address in meta, "aan jou", the time at the end, the text, then "1 bijlage" over file cards on `.s-2` (glyph, name, kind and size in meta). A worked message beats a bare one: it is what makes the pane look like a place where mail is handled. |
| Toolbar | At most five icon buttons, named by `toolbar: ["reply", "forward", ...]`, which are ids from `actions`. Each is an `IconButton`: an `aria-label` and a tooltip with the name and its shortcut (D-114). The rest of the actions, and these, are in the overflow menu at the toolbar's end, headed by the subject. |
| Empty reading pane | One glyph, one title ("Kies een bericht") and one line that names the shortcut ("Druk op Enter om het geselecteerde bericht te lezen"). With several rows selected, the title is the count. |
| Resize | A separator on the list's end edge, drawn like the inspector's (a flush 2px line, a focus ground). Drag, or the arrow keys (steps of `--space-4`), Home and End between the limits; a double click or Enter resets. The width is remembered under `${storageKey}:w`. |

**Props** (`ReaderProps<T>`):

| Prop | Meaning |
|---|---|
| `label`, `storageKey` | The reader's name (also the word of the back button) and the key the list width is stored under. |
| `sources`, `source`, `onSource` | The source list (`id`, `label`, `glyph`, `count?`) and the controlled current source. |
| `rows`, `getId` | The rows of the current source, already filtered by `query`. The caller owns the data. |
| `sender`, `subject`, `preview?`, `at`, `unread?`, `attachment?` | What a row prints. `at` is a `Date`; the time is written through the format module. |
| `query`, `onQuery`, `noun?` | The search field's text, and what a row is called for the count ("bericht", "berichten"). |
| `actions`, `actionGroup?`, `toolbar` | The one action list, the palette heading, and which action ids are icon buttons. |
| `message`, `messageLoading?`, `onOpen?`, `openInitially?` | The open message, a flag that puts the body in its skeleton twin while the head (known from the row) stays, a callback when a message is shown (mark it read), and whether a wide canvas opens the first message on arrival. |
| `state`, `empty?`, `result?`, `skeletonRows?`, `format?`, `emptyGlyph?` | The state model above; a face's props; the twin's row count; a frozen-clock formatter; the empty reading pane's glyph. |

**Keys.** `j` and `k` (and the arrows) move through the list; once a message is open they step through the messages and the pane follows. Enter opens the focused message in the pane and puts the focus on its subject. Space toggles. `/` focuses the search. Esc goes up one depth: from the reading pane back to the list row, then a selection of several clears, then the open message closes, and only then the list lets go of the keys (D-128). Bare letters from the action list (`r`, `e`, `s`, `u`, `delete` in the gallery) are dead while a field has the focus (D-200). Right-click on a row opens the grouped menu for the selection when the row is in it, for the row alone otherwise.

**Responsive.** When the reader's own width is under `--rd-wide` (52rem), which is a phone and a window too small for three panes, only one pane shows at a time. The sources fold into one menu button in the list's head, beside the search field. Choosing a message shows the pane, with a back button in the header's title cell (the object view that `RecordPage` uses, D-260) that says "Terug naar Inbox" and answers Esc. The measure is of the reader's own box, never the viewport, so a wide window with a docked panel gets the same answer a phone does.

**States.**

| State | What it shows |
|---|---|
| Loading | Ten twin rows in the list's box (`skeletonRows`), and the reading pane's head and body as bars in their real boxes. The count in the list's head is a bar, never "0 berichten". |
| Message loading | `messageLoading` puts only the body in its twin. The subject and the toolbar are already there, so nothing moves while the body arrives. |
| Empty list | The list shows an `EmptyState` with the caller's line; the reading pane keeps its empty face. A search with no match says "Niets gevonden". |
| Failure | The list shows the failure face; the reading pane keeps its empty face. The sources stay, so the person can leave. |

**Do.** Keep the toolbar to the five things people do to a message every day. Mark the message read when it is shown (`onOpen`), not when it is clicked, so `j` and `k` through a list read what they pass. Reserve every slot that changes (the flag, the count, the attachment).

**Do not.** Draw an unread dot. Bold the subject, the preview and the time as well as the sender. Put a second primary button in the toolbar: the screen's one ink primary ("Bericht schrijven") lives in the header's action slot (D-012). Give the reading pane its own page below `lg` instead of the back button.

## 2. Entity cards (D-269)

For things you open one at a time and compare by name, not by column: clients, documents, projects, people. A table is right when the question is "which rows are over the line"; cards are right when the question is "which one is this". The reference CRM's documents screen is the reference: a short "Wacht op jou" table on top, then a grid of cards.

```
| Bakker Installatie...  [...] |
| 14 bestanden                 |
| Aan jou  Te laat     17 dec  |
```

| Part | Rule |
|---|---|
| Identity mark | The kit `Avatar`: a rounded square for a company (the default), round for a person (`kind="person"`, D-031). The colour names who and never how healthy. |
| Name | One line in the strong role, ellipsis at the end. |
| Count | One count in meta under the name, written through `counted` ("14 bestanden"). One, never a row of figures. |
| State words | At most two (`CARD_STATES`), each a glyph plus its word from the registry (`Mark`, D-029), at meta weight (D-265), most urgent first. More than two throws in development: pick the two that decide what to do. |
| Date | At the bottom right, written through `date`, meta weight, tabular figures. |
| Surface | `.s-1`, `--radius-md`, `--space-4` of padding. Hover, selected and focus are grounds of that surface (D-122); no shadow, no border. |
| Menu button | A `...` at the card's top right: visible on hover, focus and selection, and always on a touch screen. It reserves its slot at rest. |

**Props** (`EntityCardsProps<T>`): `label`, `rows`, `getId`, `name`, `kind?`, `keyOf?`, `meta`, `date?`, `states?`, `actions`, `actionGroup?`, `onOpen?`, `state?`, `empty?`, `result?`, `skeletonCards?`, `format?`. The caller owns sorting and filtering.

**Keys.** The cards are a grid (`role="grid"`, each card a row with one cell, `aria-selected`). They take the list's model: Left and Right and `j` and `k` move one, Up and Down move a whole row, Home and End jump, Shift extends, Space toggles, Mod+A selects all, Enter and a double click open, Esc clears the selection and then lets go. The cards per row are read back from the laid-out grid, so Up and Down are right at any width. Right-click and a long press open the grouped menu.

**Responsive.** The grid is container-query steps on the cards' own container: 1 column, 2 from 30rem, 3 from 45rem, 4 from 60rem and 5 from 75rem. The page's width is never asked.

**States.** Loading draws the same grid of twin cards (`skeletonCards`: the last known count, so the grid does not change height when the data lands). Every card has its state row and its date row at rest, so a card with no states is as tall as one with two. Empty and failure faces replace the grid; a minimum height keeps them from collapsing.

**Do.** Put a short "Wacht op jou" table above the grid when some cards need the person's own answer (section 4 shows how; `NextList` gives the rows). Show the state a person must act on first.

**Do not.** Use cards for data with many comparable numbers (that is a `ListView`, `data-display.md`). Add a third state word, a progress bar, a thumbnail or a second count to fill the card. Make the whole card a link and put a button inside it.

## 3. Week agenda (D-269)

Time as a grid: day columns by hour rows. Today is marked with the accent, which means "current" here and nothing else (D-025); events are blocks with a title, a time and the faces of the people in them; events that overlap sit side by side.

| Part | Rule |
|---|---|
| Toolbar | Previous, "Vandaag" (a button), next, then the week ("Week 51, 14 dec tot 20 dec"), and at the end a person filter: a `Segmented` ("Samen", then the first names). Under `--wa-day-view` the toolbar wraps and the filter takes a row of its own. |
| Head | The day names and numbers, sticky above the scrolling grid. Today's head is in the accent text colour. |
| Grid | An hour is `--wa-hour` tall (`--space-12` plus `--space-2`, 56px), from 08:00 to 20:00 by default (`hours`), so a working day fits one 900px screen. It scrolls in its own box and opens on the first hour; only when now is below the first screenful does it open with now about two thirds down. Hour lines are hairlines; hour labels sit on their lines. |
| Event block | `.s-2`, `--radius-sm`. The title in strong; from 60 minutes a second row with the time in meta ("09:00 tot 10:00") at the start and the faces (`Avatar` 24, overlapping, at most three) at the end. The faces show only where the block's own width holds the time and all of them (one container-query step per count: 7.5, 8.5 and 10rem of content), so two lanes side by side drop the faces before they squeeze the time. A block under 60 minutes is the title alone on one tight line, and its full text is its accessible name. |
| Overnight | An event that crosses midnight shows on every day it touches, each part clipped to its day (18:00 to 10:00 is the evening of the first day and the morning of the second). Its time text is the whole event's. |
| Overlap | Events that overlap, directly or through a third, share a cluster, and each cluster is as many lanes wide as its busiest moment. A block never covers another. |
| Now line | A `--focus-width` line in the accent across today's column only, with the time in the gutter. It moves each minute (or follows the `now` you pass). |

Times use the format module (D-175): `time` for the clock, `dayKey` to group by day, `minuteOfDay` for the position, `startOfDay` for a day's start, so a clock-change day never moves a block. The module has no weekday word, so the day names and the week's dates come from a local `Intl` formatter read in UTC from the day key; no label ever depends on the viewer's own zone, even at UTC+14.

**Props** (`WeekAgendaProps`): `label`, `events` (`id`, `title`, `start`, `end`, `people` as ids), `people` (`id`, `name`), `now?` (pass the frozen clock in a fixture), `format?`, `hours?`, `onOpen?`, `onWeek?` (the Monday's start, so the caller can fetch the week), `state?`, `empty?`, `result?`. The filter and the week are inside; the caller does not own them.

**Keys.** Left and Right step a week (a day in the day view), `t` goes to today. They answer only outside a field, a menu, a dialog and the controls that own the arrows (the day strip, the segmented control). Every block is a button: Tab reaches it, Enter and Space open it.

**Responsive.** Under `--wa-day-view` (44rem of the agenda's own width) the week becomes a day: a strip of seven day buttons (a radio group, each a 44px target, today in the accent, the chosen day on the selected ground) above one column of the same hour grid. Previous and next then step a day and carry over the week's edge.

**States.** The toolbar, the head and the hour lines are real in every state. Loading puts ghost blocks in fixed places on the events layer. A failure replaces the grid with the failure face. An empty week keeps the grid and lays one line over it ("Geen afspraken"), so the person still sees the week they are in.

**Do.** Pass `now` from the frozen fixture clock so "today" and the now line never differ between runs. Keep the filter to people (or rooms, or calendars): at most five.

**Do not.** Colour blocks by status or by person with a saturated fill (the faces carry who, D-206). Use the accent for anything but "current". Show a month grid: a month is a list of weeks, and this component is for the week you work in.

## 4. Work queue: a composition, not a component (D-269)

A work queue is the working surface of section 12 of `shell-and-layout.md` with one detail shape: a list of rows that each carry a type glyph and a state glyph, and, for the selected row, a worked detail with a meta row, variant tabs and a side column holding the one primary action. It does not get its own component because every part of it already exists.

```
+---------------------------+--------------------------------------+
| list: type glyph, title,  | title                  [ Primary ]   |
|   meta, state glyph+word  | meta row: customer, due, owner       |
|                           | [Overzicht] [Activiteit] [Bestanden] |
|                           | the tab's content     | side column  |
+---------------------------+--------------------------------------+
```

The sketch is built from `ListInspector`, `Tabs`, `Mark` and the action registry:

```tsx
const columns: ListColumn<Item>[] = [
  {
    id: "title",
    header: "Titel",
    primary: true,
    text: (r) => r.title,
    sortValue: (r) => r.title,
    // The type glyph, the title and one meta fact beside it (.lv-title gives the meta way first).
    cell: (r) => (
      <span className="lv-title">
        <Icon glyph={meanings[`type-${r.type}`].glyph} size="md" />
        <span className="lv-title-text">{r.title}</span>
        <span className="lv-title-meta t-meta">{r.customer}</span>
      </span>
    ),
  },
  { id: "due", header: "Deadline", numeric: true, priority: 2, text: (r) => fmt.date(r.due), cell: (r) => fmt.date(r.due) },
];

<ListInspector<Item>
  title="Opdrachten"
  storageKey="queue"
  rows={rows}
  getId={(r) => r.id}
  columns={columns}
  status={{ header: "Status", meaning: (r) => r.state }}       // the state glyph and word, from the registry
  actions={actions}                                              // one list: the primary has applies: "none", primary: true
  initialSelection="first"
  inspector={(r) => <Work item={r} />}
/>;

function Work({ item }: { item: Item }) {
  const [tab, setTab] = useState("overview");
  return (
    <div className="work">
      <dl className="work-meta">…customer, due, owner as label and value pairs in meta…</dl>
      <Tabs tabs={TABS} value={tab} onChange={setTab} />
      <div className="work-body">
        <section>{/* the tab's content */}</section>
        <aside>{/* the side column: facts, and the one primary action (Button variant="primary") */}</aside>
      </div>
    </div>
  );
}
```

Rules for it:

- The list row is the list's: one fixed height, the state in the status slot (a registry meaning, glyph plus word, never a dot). The type glyph belongs to the type, not to the status, so it sits beside the title and carries no colour. Two lines per row (title over the customer, `--row-2line-h`) is the Reader's row, so a queue that is read before it is worked can use the Reader instead: `sender` is the title, `subject` the customer, `unread` the "needs you" flag, and `message` the worked detail.
- The detail is the inspector's, or a record page when it needs the full width (`RecordPage`, D-260). The variant tabs are `Tabs` or the record page's `centre` slot; each tab's content is a section on the canvas, not a card inside a card.
- One primary action, in the side column: one ink button, the rest in the actions menu (D-012). The same action sits in the list's action registry, so its key and its palette row work without opening the detail.
- A "Wacht op jou" table above the list is a `ListContext` with a `NextList` (D-260).

## Checklist

- [ ] A reader is `Reader`, not three panes written by hand: sources, two-line rows, a reading pane with an icon toolbar. Every icon-only button has a name and a tooltip with its key; the unread mark is a glyph, never a dot; one emphasis per row. `[auto: canon-check, proof]`
- [ ] A reader shows one pane at a time when its own width is under `--rd-wide`, with a back button in the header's title cell that answers Esc. `[manual]`
- [ ] The empty reading pane is one glyph, one title and one line that names the shortcut. `[manual]`
- [ ] Cards per row come from the container's width, not the viewport; a card has an identity mark, a name, one count, a date and at most two state words. `[auto: dev throw, proof]`
- [ ] A card is focusable, takes the list's keys, opens on Enter and has the grouped right-click menu. `[manual]`
- [ ] A week agenda marks today and the now line with the accent only; overlapping events sit side by side; under `--wa-day-view` it is a day view with a day strip of 44px targets. `[manual]`
- [ ] Every time in a pattern goes through the format module; a fixture passes the frozen clock. `[manual]`
- [ ] Each pattern has its loading twin in the exact box, and the page does not shift between states. `[auto: proof]`
