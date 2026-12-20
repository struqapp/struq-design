// The inspector of one task and the summary of several (D-254). One title you edit in place, the fields as plain label and
// value rows (each value a quiet button that opens its menu, so an edit is one click and never a form), the description, and
// the activity. Every edit is an undoable change reported through reportAction with toast: false: the user just watched the
// field change, so nothing is said again (D-144), and Ctrl+Z still undoes it. The Project value also jumps to that project.
import { useState, type ReactNode } from "react";
import { Avatar, InlineEdit, Mark, Segmented, reportAction, type MenuItem } from "@kit/components";
import { DUE_CHOICES, rescheduleTasks } from "../domain/actions";
import { DueCell, ProjectCell } from "../domain/columns";
import { daysUntil, dueText } from "../domain/due";
import { showProject } from "../domain/links";
import { patchTasks } from "../domain/store";
import { PEOPLE, PRIORITIES, STATUSES, firstName, personName, type Priority, type Status, type Task } from "../domain/model";
import { useProjects } from "../domain/projectStore";
import { meanings } from "../domain/registry";
import { fmt } from "../app/fmt";
import { useRoute } from "../app/router";
import { Field, Pick, SectionTitle } from "./fields";

const statusWord = (s: Status) => meanings[s].word.nl;
const PRIORITY_WORDS: Record<Priority, string> = { low: "Laag", normal: "Normaal", high: "Hoog" };

function change(task: Task, patch: Parameters<typeof patchTasks>[1], note: string, message: string) {
  reportAction({ message, undo: patchTasks([task.id], patch, note), toast: false });
}

export type TaskField = "status" | "owner" | "due" | "priority" | "project";
const ALL_FIELDS: readonly TaskField[] = ["status", "owner", "due", "priority", "project"];

/**
 * The menus of a task's fields: who it is for, when it is due, where it lives, where it stands. One list per field, so the inspector's
 * rows and the record page's fact strip open the very same menu and a change reads the same wherever it is made (D-260).
 */
export function useTaskMenus(task: Task): Record<"status" | "owner" | "due" | "project", MenuItem[]> {
  const [, go] = useRoute();
  const projects = useProjects();
  const statusItems: MenuItem[] = STATUSES.map((s) => ({
    id: s,
    label: statusWord(s),
    glyph: s === task.status ? "check" : undefined,
    run: () => change(task, { status: s }, `zette de status op ${statusWord(s)}`, "Status gewijzigd"),
  }));
  const ownerItems: MenuItem[] = PEOPLE.map((p) => ({
    id: p.id,
    label: p.name,
    glyph: p.id === task.owner ? "check" : undefined,
    run: () => change(task, { owner: p.id }, `wees dit toe aan ${firstName(p.id)}`, `Taak toegewezen aan ${firstName(p.id)}`),
  }));
  const dueItems: MenuItem[] = DUE_CHOICES.map((c) => ({ id: c.id, label: c.label, run: () => rescheduleTasks([task], c.days) }));
  const projectItems: MenuItem[] = [
    ...projects.map((p) => ({
      id: p.id,
      label: p.name,
      glyph: p.id === task.project ? ("check" as const) : undefined,
      group: "Verplaatsen",
      run: () => change(task, { project: p.id }, `verplaatste de taak naar ${p.name}`, "Project gewijzigd"),
    })),
    { id: "show", label: "Project tonen", glyph: "chevron-right" as const, group: "Ga naar", run: () => go(showProject(task.project)) },
  ];
  return { status: statusItems, owner: ownerItems, due: dueItems, project: projectItems };
}

/** The names the menus carry, for the places that open them without a row (the record page's fact strip). */
export const FIELD_MENU_LABELS = { status: "Status wijzigen", owner: "Eigenaar wijzigen", due: "Deadline verzetten", project: "Project wijzigen" } as const;

/**
 * The fields of one task as label and value rows: status, owner, deadline, priority and project. Each value is a quiet button that
 * opens its menu, so an edit is one click. The inspector shows all five; the task's own page (TaskRecord) shows in its fact strip
 * the four that are in it and passes `show` and `children` to list only the rest, so a fact is said once on a page.
 */
export function TaskFields({ task, show = ALL_FIELDS, children }: { task: Task; show?: readonly TaskField[]; children?: ReactNode }) {
  const menus = useTaskMenus(task);
  const on = (f: TaskField) => show.includes(f);
  return (
    <div className="rec-fields" role="group" aria-label="Eigenschappen">
      {on("status") ? (
        <Field label="Status">
          <Pick label={FIELD_MENU_LABELS.status} items={menus.status}>
            <Mark meaning={task.status} />
          </Pick>
        </Field>
      ) : null}
      {on("owner") ? (
        <Field label="Eigenaar">
          <Pick label={FIELD_MENU_LABELS.owner} items={menus.owner}>
            <Avatar name={personName(task.owner)} keyOf={task.owner} />
            <span>{personName(task.owner)}</span>
          </Pick>
        </Field>
      ) : null}
      {on("due") ? (
        <Field label="Deadline">
          <Pick label={FIELD_MENU_LABELS.due} items={menus.due}>
            {task.due === null ? <span className="rec-none">Geen deadline</span> : <DueCell task={task} />}
          </Pick>
        </Field>
      ) : null}
      {on("priority") ? (
        <Field label="Prioriteit">
          <Segmented<Priority>
            label="Prioriteit"
            value={task.priority}
            onChange={(p) => change(task, { priority: p }, `zette de prioriteit op ${PRIORITY_WORDS[p].toLowerCase()}`, "Prioriteit gewijzigd")}
            options={PRIORITIES.map((p) => ({ id: p, label: PRIORITY_WORDS[p] }))}
          />
        </Field>
      ) : null}
      {on("project") ? (
        <Field label="Project">
          <Pick label={FIELD_MENU_LABELS.project} items={menus.project}>
            <span><ProjectCell id={task.project} /></span>
          </Pick>
        </Field>
      ) : null}
      {children}
    </div>
  );
}

/** The description as a text area that saves when it loses focus. Key it by the task, so the draft never leaks between tasks. */
export function TaskDescription({ task }: { task: Task }) {
  const [description, setDescription] = useState(task.description);
  return (
    <textarea
      className="field rec-description"
      rows={4}
      value={description}
      placeholder="Voeg een omschrijving toe"
      aria-label="Omschrijving"
      onChange={(e) => setDescription(e.target.value)}
      onBlur={() => description !== task.description && change(task, { description }, "paste de omschrijving aan", "Omschrijving gewijzigd")}
    />
  );
}

/** The activity of a task, newest first. `limit` shows only the latest few (the record page's overview); the full list is its own view. */
export function TaskActivity({ task, limit }: { task: Task; limit?: number }) {
  const events = limit ? task.activity.slice(0, limit) : task.activity;
  return (
    <ol className="rec-activity">
      {events.map((a) => (
        <li key={a.id} className="rec-event">
          <Avatar name={personName(a.who)} keyOf={a.who} />
          <span className="rec-event-text rec-event-said">
            <span className="rec-actor">{firstName(a.who)}</span> {a.text}
          </span>
          <span className="t-meta t-num rec-event-time">{fmt.since(new Date(a.at))}</span>
        </li>
      ))}
    </ol>
  );
}

export function TaskInspector({ task }: { task: Task }) {
  return (
    <>
      <InlineEdit
        key={`title-${task.id}`}
        className="rec-title"
        label="Titel"
        hideLabel
        value={task.title}
        validate={(v) => (v ? null : "Een taak heeft een titel nodig")}
        onCommit={(v) => change(task, { title: v }, "paste de titel aan", "Titel gewijzigd")}
      />
      <TaskFields task={task} />

      <section className="rec-section" aria-labelledby={`desc-${task.id}`}>
        <SectionTitle id={`desc-${task.id}`} meaning="section-description" />
        <TaskDescription key={task.id} task={task} />
      </section>

      <section className="rec-section" aria-labelledby={`act-${task.id}`}>
        <SectionTitle id={`act-${task.id}`} meaning="section-activity" />
        <TaskActivity task={task} />
      </section>
    </>
  );
}

/** Several tasks selected: what they have in common, counted. The bulk bar over the list holds the actions. */
export function TaskSummary({ tasks }: { tasks: readonly Task[] }) {
  const byStatus = STATUSES.map((s) => ({ s, n: tasks.filter((t) => t.status === s).length })).filter((x) => x.n > 0);
  const owners = PEOPLE.map((p) => ({ p, n: tasks.filter((t) => t.owner === p.id).length })).filter((x) => x.n > 0);
  const dated = tasks.filter((t) => t.due !== null && t.status !== "done").sort((a, b) => (a.due as string).localeCompare(b.due as string));
  const first = dated[0];
  const late = dated.filter((t) => daysUntil(t.due as string) < 0).length;
  return (
    <>
      <div className="rec-fields" role="group" aria-label="Status van de selectie">
        {byStatus.map(({ s, n }) => (
          <div className="rec-count" key={s}>
            <Mark meaning={s} />
            <span className="t-num">{fmt.int(n)}</span>
          </div>
        ))}
      </div>
      <div className="rec-fields" role="group" aria-label="Eigenaren van de selectie">
        {owners.map(({ p, n }) => (
          <div className="rec-count" key={p.id}>
            <span className="cell-person">
              <Avatar name={p.name} keyOf={p.id} />
              <span>{p.name}</span>
            </span>
            <span className="t-num">{fmt.int(n)}</span>
          </div>
        ))}
      </div>
      <div className="rec-fields" role="group" aria-label="Deadlines van de selectie">
        <Field label="Eerste deadline">{first ? <span>{dueText(first.due)}</span> : <span className="rec-none">Geen deadline</span>}</Field>
        <Field label="Te laat">{late > 0 ? <span className="t-num">{fmt.int(late)}</span> : <span className="rec-none">Geen</span>}</Field>
      </div>
    </>
  );
}
