// REPLACE WITH YOUR DOMAIN. The project actions, declared once like actions.ts (D-255): the row menu, the right-click menu, the
// bulk bar, the palette, the "?" sheet and the keys all read this list. "Taken tonen" is the jump to the other list: it asks the
// screen to navigate (ProjectUi.showTasks), and the screen uses links.ts for the address.
import { notify, wordCount, type Action } from "@kit/components";
import { removeProjects, setProjectStatus } from "./projectStore";
import { allTasks, removeTasks } from "./store";
import type { Project } from "./model";

export type ProjectUi = { showTasks(project: Project): void };

const said = (n: number, verb: string) => (n === 1 ? `Project ${verb}` : `${n} projecten ${verb}`);

/** The tasks that belong to these projects: they go with them. */
const tasksOf = (ps: readonly Project[]) => allTasks().filter((t) => ps.some((p) => p.id === t.project));

// A project delete is heavy (D-267): the confirm takeover names the project and what goes with it, and the delete is for good.
// The menu groups are the canon's (D-260, see actions.ts): the jump is "open", the status changes are "edit", the key is "copy".
export const projectActions = (ui: ProjectUi): Action<Project>[] => [
  { id: "tasks", label: "Taken tonen", glyph: "table", keys: "t", applies: "one", section: "open", quick: true, run: (ps) => void ui.showTasks(ps[0]) },
  {
    id: "complete",
    label: "Afronden",
    glyph: "done",
    keys: "mod+enter",
    section: "edit",
    quick: true,
    disabledReason: (ps) => (ps.every((p) => p.status === "done") ? "Al afgerond" : undefined),
    run: (ps) => {
      const ids = ps.filter((p) => p.status !== "done").map((p) => p.id);
      return { message: said(ids.length, "afgerond"), undo: setProjectStatus(ids, "done") };
    },
  },
  {
    id: "pause",
    label: "Pauzeren",
    glyph: "pause",
    keys: "p",
    section: "edit",
    disabledReason: (ps) => (ps.every((p) => p.status !== "working") ? "Alleen lopende projecten" : undefined),
    run: (ps) => {
      const ids = ps.filter((p) => p.status === "working").map((p) => p.id);
      return { message: said(ids.length, "gepauzeerd"), undo: setProjectStatus(ids, "paused") };
    },
  },
  {
    id: "resume",
    label: "Hervatten",
    glyph: "play",
    keys: "r",
    section: "edit",
    disabledReason: (ps) => (ps.every((p) => p.status === "working") ? "Al bezig" : undefined),
    run: (ps) => {
      const ids = ps.filter((p) => p.status !== "working").map((p) => p.id);
      return { message: said(ids.length, "hervat"), undo: setProjectStatus(ids, "working") };
    },
  },
  {
    id: "copy-key",
    label: "Sleutel kopiëren",
    glyph: "hash",
    keys: "c",
    applies: "one",
    section: "copy",
    run: (ps) => {
      void navigator.clipboard.writeText(ps[0].key).then(() => notify.result("Sleutel gekopieerd"), () => notify.failure("Kopiëren lukte niet"));
    },
  },
  {
    id: "delete",
    label: "Verwijderen",
    glyph: "delete",
    keys: "delete",
    danger: true,
    heavy: (ps) => {
      const tasks = tasksOf(ps);
      const one = ps.length === 1;
      // The title names the project when it fits the 8 words a title may have; the affected list then names what goes with it.
      const named = one ? `Project ${ps[0].name} verwijderen?` : `${ps.length} projecten verwijderen?`;
      return {
        glyph: "delete",
        title: wordCount(named) <= 8 ? named : "Project verwijderen?",
        consequence: tasks.length === 0 ? "Het heeft geen taken." : tasks.length === 1 ? "De taak van het project gaat mee." : `De ${tasks.length} taken van ${one ? "het project" : "de projecten"} gaan mee.`,
        items: one && tasks.length > 0 ? tasks.map((t) => t.title) : ps.map((p) => p.name),
        confirmLabel: one ? "Project verwijderen" : `${ps.length} projecten verwijderen`,
      };
    },
    run: (ps) => {
      // Confirmed on the takeover: the project and its tasks are gone for good, with no undo (D-217, D-267).
      removeTasks(tasksOf(ps).map((t) => t.id));
      removeProjects(ps.map((p) => p.id));
      notify.result(said(ps.length, "verwijderd"));
    },
  },
];
