// "Projecten", the second list (see SCAFFOLD.md, "A second list screen"): the same pattern as Taken with its own store, its own
// storageKey and its own actions, and the same context above the list (D-260): four figures and the next actions. It shares no state
// with Taken; the two meet in links.ts, where a project jumps to its tasks and a task jumps to its project. Every fixture renders
// here from the same boxes (D-017, D-099).
import "./lists.css";
import { useMemo, useState } from "react";
import { FreshnessControl, HeaderSlot, KpiBand, ListContext, ListInspector, NextList, NextRow, Segmented, type ListInspectorProps } from "@kit/components";
import { useScreenFixture, type FixtureId } from "@kit/fixtures";
import { fmt } from "../app/fmt";
import { openParam, useRoute } from "../app/router";
import { SearchField } from "../app/SearchField";
import { POLL_MS, STALE_AFTER_MS, nowMs, readingAt } from "../app/sync";
import { dueText } from "../domain/due";
import { projectFigures } from "../domain/listFigures";
import { showTasksOfProject } from "../domain/links";
import { firstName, personName, type Project, type ProjectStatus } from "../domain/model";
import { projectActions } from "../domain/projectActions";
import { projectColumns, projectStatusColumn, useOpenCounts } from "../domain/projectColumns";
import { useProjects } from "../domain/projectStore";
import { glyphOf, meanings } from "../domain/registry";
import { useTasks } from "../domain/store";
import { ProjectInspector, ProjectSummary } from "./ProjectInspector";

export const PROJECTEN_FIXTURES: readonly FixtureId[] = ["normal", "stress", "empty", "loading", "stale", "unreachable", "unauthorised", "rejected"];

type Tab = "all" | ProjectStatus;
const TABS: readonly { id: Tab; label: string }[] = [
  { id: "all", label: "Alle" },
  { id: "working", label: meanings.working.word.nl },
  { id: "paused", label: meanings.paused.word.nl },
  { id: "done", label: meanings.done.word.nl },
];
const matches = (p: Project, q: string): boolean => !q || `${p.name} ${p.key} ${personName(p.lead)}`.toLowerCase().includes(q);

export function Projecten() {
  const fixture = useScreenFixture(PROJECTEN_FIXTURES);
  const [, go] = useRoute();
  const all = useProjects();
  const tasks = useTasks();
  const counts = useOpenCounts();
  const [tab, setTab] = useState<Tab>("all");
  const [query, setQuery] = useState("");
  const [pick, setPick] = useState<{ id: string; n: number } | null>(null);

  const q = query.trim().toLowerCase();
  const rows = useMemo(() => all.filter((p) => (tab === "all" || p.status === tab) && matches(p, q)), [all, tab, q]);
  const filtered = tab !== "all" || q !== "";
  const clear = () => {
    setTab("all");
    setQuery("");
  };

  const actions = useMemo(() => projectActions({ showTasks: (p) => go(showTasksOfProject(p.id)) }), [go]);
  const columns = useMemo(() => projectColumns(counts), [counts]);

  const at = readingAt(fixture);
  const time = at === null ? "" : fmt.time(new Date(at));
  const banner = fixture === "unreachable" ? { meaning: "unreachable" as const, text: `Gegevens van ${time}, geen verbinding` } : fixture === "stale" ? { meaning: "stale" as const, text: `Gegevens van ${time}, nog niet vernieuwd` } : null;
  const state: ListInspectorProps<Project>["state"] = fixture === "loading" ? "loading" : fixture === "unauthorised" ? "unauthorised" : fixture === "rejected" ? "rejected" : "ready";
  const shown = state === "ready" ? rows : [];

  const figures = useMemo(() => projectFigures(all, tasks, state === "loading"), [all, tasks, state]);
  const reveal = (p: Project) => {
    if (!rows.some((r) => r.id === p.id)) clear();
    setPick({ id: p.id, n: Date.now() });
  };
  const context =
    (state === "ready" || state === "loading") && all.length > 0 ? (
      <ListContext
        band={<KpiBand layout="tiles" label="De projecten in cijfers" cells={figures.cells} pending={state === "loading"} />}
        next={
          figures.next.length > 0 && state === "ready" ? (
            <NextList
              title={meanings["section-next"].word.nl}
              glyph={glyphOf("section-next")}
              items={figures.next}
              noun={{ one: "project", other: "projecten" }}
              row={(p) => <NextRow title={p.name} meta={firstName(p.lead)} trailing={p.due === null ? <span className="t-meta">Geen einddatum</span> : <span>{dueText(p.due)}</span>} onClick={() => reveal(p)} />}
            />
          ) : undefined
        }
      />
    ) : undefined;

  const filters = (
    <>
      <Segmented<Tab> label="Status" value={tab} onChange={setTab} options={TABS} />
      <div className="ws-filters-end">
        <SearchField value={query} onChange={setQuery} label="Projecten zoeken" placeholder="Zoeken" />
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
      <ListInspector<Project>
        title="Projecten"
        heading={false}
        noun="projecten"
        rows={shown}
        getId={(p) => p.id}
        columns={columns}
        status={projectStatusColumn}
        count={rows.length}
        filters={filters}
        context={context}
        actions={actions}
        actionGroup="Project"
        storageKey="app-inspector-projecten"
        state={state}
        banner={banner}
        initialSelection={openParam() ?? "first"}
        select={pick}
        defaultSort={null}
        inspectorTitle={(p) => p.key}
        inspector={(p) => <ProjectInspector project={p} />}
        summary={(ps) => <ProjectSummary projects={ps} />}
        empty={filtered ? { title: "Geen projecten gevonden", action: { label: "Filters wissen", glyph: "close", run: clear } } : { title: "Nog geen projecten" }}
        result={{
          action: { label: fixture === "unauthorised" ? "Toegang aanvragen" : "Opnieuw proberen", glyph: fixture === "unauthorised" ? "lock" : "retry", run: () => undefined },
          detail: fixture === "rejected" ? "De server weigerde deze lijst. Probeer het met minder filters." : undefined,
        }}
      />
    </>
  );
}
