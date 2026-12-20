// "Taken", the home screen (D-254): a list with an inspector, built to the level of a back office (D-260). Above the list a band
// of four figures and, on a tall canvas, the next actions ("Wat nu"); then a toolbar with the select-all box, the main filter as a
// segmented control (Alle, Te doen, Bezig, Wacht), a Filters menu for the rest (the other statuses too), the count, the search and the one primary action;
// a full-height list on the left, the selected task's detail on the right. Enter on a row opens the task as its own page
// (TaskRecord). The whole desktop layer comes from ListInspector: the keys, the right-click menu, the row menu button, the quick
// actions on hover, the bulk bar, sorting and the inspector pane. This file only says what the rows, the filters, the figures and the
// inspector are. Every fixture renders here from the same boxes (D-017, D-099).
import "./lists.css";
import { useEffect, useMemo, useState } from "react";
import { FilterMenu, FreshnessControl, HeaderSlot, KpiBand, ListContext, ListInspector, NextList, NextRow, Segmented, type FilterGroup, type ListInspectorProps, type ListSort } from "@kit/components";
import { useScreenFixture, type FixtureId } from "@kit/fixtures";
import { taskActions } from "../domain/actions";
import { columns, DueCell, ProjectCell, statusColumn } from "../domain/columns";
import { taskFigures } from "../domain/listFigures";
import { showRecord } from "../domain/links";
import { ME, PEOPLE, STATUSES, TASK_NOUN, personName, type Status, type Task } from "../domain/model";
import { projectName, useProjects } from "../domain/projectStore";
import { recordNav } from "../domain/recordNav";
import { glyphOf, meanings } from "../domain/registry";
import { useTasks } from "../domain/store";
import { takenView, type TaskTab } from "../domain/takenView";
import { addTaskOpen, justAdded } from "../domain/ui";
import { fmt } from "../app/fmt";
import { filterParam, openParam, useRoute } from "../app/router";
import { SearchField } from "../app/SearchField";
import { POLL_MS, STALE_AFTER_MS, nowMs, readingAt } from "../app/sync";
import { TaskInspector, TaskSummary } from "./TaskInspector";
import { useTaskUi } from "./useTaskUi";

export const TAKEN_FIXTURES: readonly FixtureId[] = ["normal", "stress", "empty", "loading", "stale", "unreachable", "unauthorised", "rejected"];

// The main filter: the work that is open, by where it stands. "Alle" includes the finished ones; the folded filters hold the rest.
const TABS: readonly { id: TaskTab; label: string }[] = [
  { id: "all", label: "Alle" },
  { id: "todo", label: meanings.todo.word.nl },
  { id: "working", label: meanings.working.word.nl },
  { id: "waiting", label: meanings.waiting.word.nl },
];

// The statuses that are not a segment: their own group in the Filters menu (single place, same list, still one click away). A domain with
// a dozen statuses does the same: "Alle" and the three that need action as segments, every other status here (SCAFFOLD.md, "A main filter
// with many statuses").
const REST = STATUSES.filter((s) => !TABS.some((t) => t.id === s));

const matches = (t: Task, q: string): boolean => !q || `${t.title} ${t.key} ${projectName(t.project)} ${personName(t.owner)}`.toLowerCase().includes(q);

export function Taken() {
  const fixture = useScreenFixture(TAKEN_FIXTURES);
  const [, go] = useRoute();
  const all = useTasks();
  const projects = useProjects();
  const { ui, dialogs } = useTaskUi();
  // The view is kept while the user is on a task's own page and comes back with Esc (takenView.ts). A link that asks for a filter
  // (links.ts, "?project=") starts the list with it, once.
  const back = takenView.get();
  const [tab, setTabState] = useState<TaskTab>(back.tab);
  const [rest, setRestState] = useState<Status[]>(back.rest);
  // A segment and a folded status never narrow together: choosing one resets the other, so the two controls cannot contradict.
  const setTab = (next: TaskTab) => {
    setTabState(next);
    if (next !== "all") setRestState([]);
  };
  const setRest = (next: Status[]) => {
    setRestState(next);
    if (next.length > 0) setTabState("all");
  };
  const [project, setProject] = useState<string[]>(() => {
    const asked = filterParam("project");
    return asked.length ? asked : back.project;
  });
  const [owner, setOwner] = useState<string[]>(back.owner);
  const [query, setQuery] = useState(back.query);
  const [sort, setSort] = useState<ListSort>(back.sort);
  useEffect(() => takenView.set({ tab, rest, project, owner, query, sort }), [tab, rest, project, owner, query, sort]);

  const added = justAdded.use();
  // A task the list should select and bring into view: one that was just added, or one picked in "Wat nu".
  const [pick, setPick] = useState(added);
  useEffect(() => {
    if (added) setPick(added);
  }, [added]);

  const q = query.trim().toLowerCase();
  const rows = useMemo(
    () =>
      all.filter(
        (t) => (tab === "all" || t.status === tab) && (rest.length === 0 || rest.includes(t.status)) && (project.length === 0 || project.includes(t.project)) && (owner.length === 0 || owner.includes(t.owner)) && matches(t, q),
      ),
    [all, tab, rest, project, owner, q],
  );
  const filtered = tab !== "all" || rest.length > 0 || project.length > 0 || owner.length > 0 || q !== "";
  const clear = () => {
    setTab("all");
    setRest([]);
    setProject([]);
    setOwner([]);
    setQuery("");
  };

  const actions = useMemo(() => taskActions(ui), [ui]);

  // One state for the whole screen: unreachable and stale keep the last rows and say so once, in the banner (D-251).
  const at = readingAt(fixture);
  const time = at === null ? "" : fmt.time(new Date(at));
  const banner = fixture === "unreachable" ? { meaning: "unreachable" as const, text: `Gegevens van ${time}, geen verbinding` } : fixture === "stale" ? { meaning: "stale" as const, text: `Gegevens van ${time}, nog niet vernieuwd` } : null;
  const state: ListInspectorProps<Task>["state"] = fixture === "loading" ? "loading" : fixture === "unauthorised" ? "unauthorised" : fixture === "rejected" ? "rejected" : "ready";
  const shown = state === "ready" ? rows : [];

  // The context above the list: four figures for the whole list and the open tasks that are yours, by urgency (D-260).
  const figures = useMemo(() => taskFigures(all, ME, state === "loading"), [all, state]);
  const reveal = (t: Task) => {
    if (!rows.some((r) => r.id === t.id)) clear();
    setPick({ id: t.id, n: Date.now() });
  };
  const showMine = () => {
    setTab("all");
    setRest([]);
    setProject([]);
    setQuery("");
    setOwner([ME]);
  };
  const context =
    (state === "ready" || state === "loading") && all.length > 0 ? (
      <ListContext
        band={<KpiBand layout="tiles" label="De taken in cijfers" cells={figures.cells} pending={state === "loading"} />}
        next={
          figures.next.length > 0 && state === "ready" ? (
            <NextList
              title={meanings["section-next"].word.nl}
              glyph={glyphOf("section-next")}
              items={figures.next}
              noun={TASK_NOUN}
              onOpen={showMine}
              row={(t) => <NextRow title={t.title} meta={<ProjectCell id={t.project} />} trailing={<DueCell task={t} />} onClick={() => reveal(t)} />}
            />
          ) : undefined
        }
      />
    ) : undefined;

  const groups: FilterGroup[] = [
    { id: "status", axis: "Status", options: REST.map((s) => ({ id: s, label: meanings[s].word.nl })), value: rest, onChange: (v) => setRest(v as Status[]), multiple: true },
    { id: "project", axis: "Project", options: projects.map((p) => ({ id: p.id, label: p.name })), value: project, onChange: setProject, multiple: true },
    { id: "owner", axis: "Eigenaar", options: PEOPLE.map((p) => ({ id: p.id, label: p.id === ME ? `${p.name} (jij)` : p.name })), value: owner, onChange: setOwner, multiple: true },
  ];
  const filters = (
    <>
      <Segmented<TaskTab> label="Status" value={tab} onChange={setTab} options={TABS} />
      <div className="ws-filters-end">
        <FilterMenu groups={groups} resultCount={rows.length} />
        <SearchField value={query} onChange={setQuery} label="Taken zoeken" placeholder="Zoeken" />
      </div>
    </>
  );

  return (
    <>
      <HeaderSlot slot="status">
        {fixture === "loading" ? null : (
          <FreshnessControl at={at} since={fmt.since} now={nowMs} paused={false} onPausedChange={() => undefined} staleAfter={STALE_AFTER_MS} tick={POLL_MS} />
        )}
      </HeaderSlot>
      <ListInspector<Task>
        title="Taken"
        heading={false}
        noun="taken"
        rows={shown}
        getId={(t) => t.id}
        columns={columns}
        status={statusColumn}
        count={rows.length}
        filters={filters}
        context={context}
        actions={actions}
        actionGroup="Taak"
        storageKey="app-inspector"
        state={state}
        banner={banner}
        initialSelection={openParam() ?? "first"}
        select={pick}
        defaultSort={back.sort}
        onSortChange={setSort}
        inspectorTitle={(t) => t.key}
        inspector={(t) => <TaskInspector task={t} />}
        summary={(ts) => <TaskSummary tasks={ts} />}
        // Enter and a double click open the task as its own page; the pager there steps through the list as it shows now (D-260).
        onOpen={(t, list) => {
          recordNav.set({ ids: list.map((r) => r.id), scope: tab !== "all" ? TABS.find((x) => x.id === tab)?.label : rest.length === 1 ? meanings[rest[0]].word.nl : undefined });
          go(showRecord(t.id));
        }}
        empty={
          filtered
            ? { title: "Geen taken gevonden", action: { label: "Filters wissen", glyph: "close", run: clear } }
            : { title: "Nog geen taken", action: { label: "Taak toevoegen", glyph: "plus", run: () => addTaskOpen.set(true) } }
        }
        result={{
          action: { label: fixture === "unauthorised" ? "Toegang aanvragen" : "Opnieuw proberen", glyph: fixture === "unauthorised" ? "lock" : "retry", run: () => undefined },
          detail: fixture === "rejected" ? "De server weigerde deze lijst. Probeer het met minder filters." : undefined,
        }}
      />
      {dialogs}
    </>
  );
}
