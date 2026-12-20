// The inspector of one project and the summary of several. The same anatomy as TaskInspector (a title you edit in place, label and
// value rows, then a list), and the other half of the jump between the two lists: the project's open tasks are rows that open on
// the task screen, and "Alle taken" shows that screen filtered to this project. An edit the user just made is not announced
// again (toast: false): it is on screen, and Ctrl+Z still undoes it (D-144).
import { Avatar, Button, InlineEdit, Mark, reportAction, type MenuItem } from "@kit/components";
import { fmt } from "../app/fmt";
import { useRoute } from "../app/router";
import { dueText } from "../domain/due";
import { showTask, showTasksOfProject } from "../domain/links";
import { PEOPLE, PROJECT_STATUSES, firstName, isOpen, personName, type Project, type ProjectStatus } from "../domain/model";
import { patchProjects, type ProjectPatch } from "../domain/projectStore";
import { meanings } from "../domain/registry";
import { useTasks } from "../domain/store";
import { Field, Pick, SectionTitle } from "./fields";

const statusWord = (s: ProjectStatus) => meanings[s].word.nl;

function change(project: Project, patch: ProjectPatch, message: string) {
  reportAction({ message, undo: patchProjects([project.id], patch), toast: false });
}

export function ProjectInspector({ project }: { project: Project }) {
  const [, go] = useRoute();
  const open = useTasks().filter((t) => t.project === project.id && isOpen(t));

  const statusItems: MenuItem[] = PROJECT_STATUSES.map((s) => ({
    id: s,
    label: statusWord(s),
    glyph: s === project.status ? "check" : undefined,
    run: () => change(project, { status: s }, "Status gewijzigd"),
  }));
  const leadItems: MenuItem[] = PEOPLE.map((p) => ({
    id: p.id,
    label: p.name,
    glyph: p.id === project.lead ? "check" : undefined,
    run: () => change(project, { lead: p.id }, "Eigenaar gewijzigd"),
  }));

  return (
    <>
      <InlineEdit
        key={`title-${project.id}`}
        className="rec-title"
        label="Naam"
        hideLabel
        value={project.name}
        validate={(v) => (v ? null : "Een project heeft een naam nodig")}
        onCommit={(v) => change(project, { name: v }, "Naam gewijzigd")}
      />
      <div className="rec-fields" role="group" aria-label="Eigenschappen">
        <Field label="Status">
          <Pick label="Status wijzigen" items={statusItems}>
            <Mark meaning={project.status} />
          </Pick>
        </Field>
        <Field label="Eigenaar">
          <Pick label="Eigenaar wijzigen" items={leadItems}>
            <Avatar name={personName(project.lead)} keyOf={project.lead} />
            <span>{personName(project.lead)}</span>
          </Pick>
        </Field>
        <Field label="Einddatum">{project.due === null ? <span className="rec-none">Geen einddatum</span> : <span className="t-num">{dueText(project.due)}</span>}</Field>
      </div>

      {project.description ? <p className="t-body">{project.description}</p> : null}

      <section className="rec-section" aria-labelledby={`tasks-${project.id}`}>
        <SectionTitle id={`tasks-${project.id}`} meaning="section-open-tasks" />
        {open.length === 0 ? (
          <p className="t-meta">Geen open taken</p>
        ) : (
          <>
            <ol className="rec-activity">
              {open.slice(0, 5).map((t) => (
                <li key={t.id}>
                  <button type="button" className="ctl rec-event rec-link" onClick={() => go(showTask(t.id))}>
                    <Mark meaning={t.status} showWord={false} />
                    <span className="rec-event-text">{t.title}</span>
                    <span className="t-meta t-num rec-event-time">{t.due === null ? "" : dueText(t.due)}</span>
                  </button>
                </li>
              ))}
            </ol>
            <div>
              {/* The visible label is the counted row of copy.md ("Nog 2 taken", D-212); the accessible name says what it does. */}
              <Button
                variant="secondary"
                glyph="table"
                aria-label={open.length > 5 ? `Nog ${fmt.int(open.length - 5)} ${open.length - 5 === 1 ? "taak" : "taken"} tonen` : undefined}
                onClick={() => go(showTasksOfProject(project.id))}
              >
                {open.length > 5 ? `Nog ${fmt.int(open.length - 5)} ${open.length - 5 === 1 ? "taak" : "taken"}` : "Alle taken tonen"}
              </Button>
            </div>
          </>
        )}
      </section>
    </>
  );
}

/** Several projects selected: how many are in each status, and who owns them. The bulk bar over the list holds the actions. */
export function ProjectSummary({ projects }: { projects: readonly Project[] }) {
  const byStatus = PROJECT_STATUSES.map((s) => ({ s, n: projects.filter((p) => p.status === s).length })).filter((x) => x.n > 0);
  const leads = PEOPLE.map((p) => ({ p, n: projects.filter((x) => x.lead === p.id).length })).filter((x) => x.n > 0);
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
        {leads.map(({ p, n }) => (
          <div className="rec-count" key={p.id}>
            <span className="cell-person">
              <Avatar name={p.name} keyOf={p.id} />
              <span>{firstName(p.id)}</span>
            </span>
            <span className="t-num">{fmt.int(n)}</span>
          </div>
        ))}
      </div>
    </>
  );
}
