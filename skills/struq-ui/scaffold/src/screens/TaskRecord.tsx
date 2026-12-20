// "Taak": a task as its own page (D-260), the third depth after the row and the inspector. It opens with Enter on a row of Taken.
// The header holds the way back, the task's name and its status, the two views (Overzicht, Activiteit) centred, and the primary
// action with the overflow menu; under it a strip of four facts and a pager that steps through the list the task was opened from, in
// its order and filter (j and k step, Esc returns to the row). The body is panels: the fields, the description, the activity. The
// address is /taak?open=<id>. A fact is said once on the page: the strip holds status, owner, deadline and project and each opens
// the menu its inspector row opens; the Eigenschappen panel lists only what the strip lacks (priority, created, key); "Meer in
// <project>" lists that project's other open tasks and each opens its own record. The page registers the same task actions as the list (useTaskUi, taskActions), so its keys, its
// overflow menu and the palette read the one list (D-255). The inspector and Space on the list keep working as they do (D-258).
import "./record.css";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Avatar, EmptyState, FitList, Mark, Panel, RecordPage, actionMenuItems, runAction, useActions, type RecordFact, type RecordPager } from "@kit/components";
import { useScreenFixture, type FixtureId } from "@kit/fixtures";
import { taskActions } from "../domain/actions";
import { DueCell, NextFact, ProjectCell } from "../domain/columns";
import { pushRecordAddress, replaceRecordAddress, showTask, showTasksOfProject } from "../domain/links";
import { TASK_NOUN, isOpen, personName, type Task } from "../domain/model";
import { projectName } from "../domain/projectStore";
import { recordNav } from "../domain/recordNav";
import { glyphOf, meanings } from "../domain/registry";
import { useTasks } from "../domain/store";
import { EMPTY_VIEW, takenView } from "../domain/takenView";
import { fmt } from "../app/fmt";
import { openParam, useRoute } from "../app/router";
import { Field } from "./fields";
import { FIELD_MENU_LABELS, TaskActivity, TaskDescription, TaskFields, useTaskMenus } from "./TaskInspector";
import { useTaskUi } from "./useTaskUi";

export const TAAK_FIXTURES: readonly FixtureId[] = ["normal", "stress", "empty", "loading"];

/** The activity the overview shows before "Alles tonen". */
const RECENT = 5;
/** The most rows "Meer in <project>" holds, counted row included (the box is sized by it in record.css). */
const MORE_ROWS = 7;

type View = "overview" | "activity";
const EMPTY_TASK: Task = { id: "", key: "", title: "", status: "todo", owner: "", project: "", due: null, priority: "normal", description: "", activity: [] };
const VIEWS: readonly { id: View; label: string }[] = [
  { id: "overview", label: "Overzicht" },
  { id: "activity", label: "Activiteit" },
];

export function TaskRecord() {
  const fixture = useScreenFixture(TAAK_FIXTURES);
  const [, go] = useRoute();
  const tasks = useTasks();
  const nav = recordNav.use();
  const { ui, dialogs } = useTaskUi();
  const [id, setId] = useState(() => openParam() ?? "");
  const [view, setView] = useState<View>("overview");
  const loading = fixture === "loading";

  const task = tasks.find((t) => t.id === id);
  // The pager steps through the list the task was opened from. Opened from an address, it steps through every task in source order.
  const ids = useMemo(() => {
    const known = new Set(tasks.map((t) => t.id));
    return (nav?.ids ?? tasks.map((t) => t.id)).filter((i) => known.has(i));
  }, [nav, tasks]);
  const index = ids.indexOf(id);
  const step = (to: number) => {
    const next = ids[to];
    if (next === undefined) return;
    setId(next);
    replaceRecordAddress(next);
  };
  // Back and forward move between the records this page showed: the address is the truth.
  useEffect(() => {
    const sync = () => setId(openParam() ?? "");
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  const toList = () => go(showTask(id));
  // Another record of the same project, from the "Meer in" panel. It opens on this page, a new entry in the history. When the list
  // the page came from does not hold it, the pager steps through every task instead and the list comes back unfiltered.
  const openOther = (next: string) => {
    if (nav && !nav.ids.includes(next)) {
      recordNav.set(null);
      takenView.set(EMPTY_VIEW);
    }
    setId(next);
    setView("overview");
    pushRecordAddress(next);
  };
  const menus = useTaskMenus(task ?? EMPTY_TASK);

  // A task that was deleted from here leaves the page: the next one in the list, or the list when it was the last.
  useEffect(() => {
    if (task || tasks.length === 0 || !id) return;
    const next = ids[Math.min(Math.max(index, 0), ids.length - 1)];
    if (next !== undefined && next !== id) {
      setId(next);
      replaceRecordAddress(next);
    } else go("/");
  }, [task, tasks.length, id, ids, index, go]);

  const actions = useMemo(() => taskActions(ui), [ui]);
  useActions(actions, { targets: () => (task ? [task] : []), group: "Taak" });
  const complete = actions.find((a) => a.id === "complete");

  if (!task) {
    return (
      <>
        <EmptyState title="Deze taak bestaat niet meer" action={{ label: "Naar de taken", glyph: "arrow-left", run: () => go("/") }} />
        {dialogs}
      </>
    );
  }

  const pager: RecordPager | undefined = index < 0 ? undefined : {
    index,
    total: ids.length,
    scope: nav?.scope ?? meanings["place-tasks"].word.nl,
    onPrev: index > 0 ? () => step(index - 1) : undefined,
    onNext: index < ids.length - 1 ? () => step(index + 1) : undefined,
  };
  const facts: RecordFact[] = [
    { id: "status", label: "Status", value: <Mark meaning={task.status} />, menu: menus.status, menuLabel: FIELD_MENU_LABELS.status },
    { id: "owner", label: "Eigenaar", value: <span className="rp-fact-person"><Avatar name={personName(task.owner)} keyOf={task.owner} /><span>{personName(task.owner)}</span></span>, menu: menus.owner, menuLabel: FIELD_MENU_LABELS.owner },
    { id: "due", label: "Deadline", value: task.due === null ? <span className="rec-none">Geen deadline</span> : <NextFact task={task} />, menu: menus.due, menuLabel: FIELD_MENU_LABELS.due },
    { id: "project", label: "Project", value: <ProjectCell id={task.project} />, menu: menus.project, menuLabel: FIELD_MENU_LABELS.project },
  ];
  // The project's other open tasks, the most urgent first (no deadline last).
  const siblings = tasks
    .filter((t) => t.project === task.project && t.id !== task.id && isOpen(t))
    .sort((a, b) => (a.due === null ? 1 : b.due === null ? -1 : a.due.localeCompare(b.due)));
  const created = task.activity[task.activity.length - 1]?.at;
  const panelState = loading ? "loading" : "ready";

  return (
    <>
      <RecordPage
        title={task.title}
        status={<Mark meaning={task.status} showWord={false} />}
        back={{ label: "Terug naar Taken", run: toList }}
        tabs={VIEWS}
        tab={view}
        onTab={(v) => setView(v as View)}
        action={
          complete
            ? {
                id: "complete",
                label: complete.label,
                glyph: complete.glyph,
                keys: complete.keys,
                disabledReason: task.status === "done" ? "Al afgerond" : undefined,
                run: () => void runAction(complete, [task]),
              }
            : undefined
        }
        menu={() => actionMenuItems(actions, [task])}
        facts={facts}
        pager={pager}
      >
        {view === "overview" ? (
          <div className="rp-grid">
            <Panel id="props" glyph={glyphOf("section-properties")} title={meanings["section-properties"].word.nl} state={panelState}>
              <TaskFields task={task} show={["priority"]}>
                <Field label="Aangemaakt">{created ? <span>{fmt.date(new Date(created))}</span> : <span className="rec-none">Onbekend</span>}</Field>
                <Field label="Sleutel"><span className="t-num">{task.key}</span></Field>
              </TaskFields>
            </Panel>
            <Panel id="description" glyph={glyphOf("section-description")} title={meanings["section-description"].word.nl} state={panelState}>
              <TaskDescription key={task.id} task={task} />
            </Panel>
            <Panel
              id="recent"
              glyph={glyphOf("section-activity")}
              title={meanings["section-activity"].word.nl}
              link={task.activity.length > RECENT ? { label: "Alles tonen", run: () => setView("activity") } : undefined}
              state={panelState}
            >
              <TaskActivity task={task} limit={RECENT} />
            </Panel>
            <Panel
              id="more"
              className="rp-more"
              style={{ "--rows": Math.max(3, Math.min(siblings.length, MORE_ROWS)) } as CSSProperties}
              glyph={glyphOf("section-more")}
              title={`${meanings["section-more"].word.nl} ${projectName(task.project)}`}
              count={loading ? undefined : siblings.length}
              state={panelState}
            >
              {siblings.length > 0 ? (
                <FitList
                  items={siblings}
                  noun={TASK_NOUN}
                  row={(t) => (
                    <button type="button" className="ctl rp-sibling" onClick={() => openOther(t.id)}>
                      <Mark meaning={t.status} showWord={false} />
                      <span className="t-body rp-sibling-title">{t.title}</span>
                      <span className="t-meta rp-sibling-due"><DueCell task={t} /></span>
                    </button>
                  )}
                  onOpen={() => go(showTasksOfProject(task.project))}
                />
              ) : (
                <EmptyState title="Geen andere open taken" />
              )}
            </Panel>
          </div>
        ) : (
          <Panel id="activity" glyph={glyphOf("section-activity")} title={meanings["section-activity"].word.nl} count={task.activity.length} state={panelState}>
            <TaskActivity task={task} />
          </Panel>
        )}
      </RecordPage>
      {dialogs}
    </>
  );
}
