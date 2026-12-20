// REPLACE WITH YOUR DOMAIN. The task actions, declared once (D-255): the row menu button, the right-click menu, the bulk bar,
// the toolbar, the palette, the "?" sheet and the keys all read this one list, so a shortcut shown anywhere is the one that
// works. An action that changes data returns { message, undo }: the undo toast and Ctrl+Z
// answer the same undo (reportAction, undo.ts). An action that needs a choice first opens its dialog and settles through
// `settle` when the choice is made. "Openen" (Enter) is built into the list pattern and is not declared here.
// Each action names its menu group in `section` (D-260): open, create, edit, move, send, copy, and the danger action last. The menus
// draw the groups in that fixed order under small labels; the palette and the "?" sheet ignore it and read `group`. `quick` marks the
// two actions a row also shows as icon buttons on hover. A delete of several tasks is a heavy decision (D-267): `heavy` says what the
// confirm takeover shows, and `run` then deletes for good, with no undo toast (the ladder never stacks a confirm and an undo).

import { type Action, type ActionResult, notify, reportAction } from "@kit/components";
import { duplicateTasks, patchTasks, removeTasks, setStatus } from "./store";
import { firstName, type Task } from "./model";
import { isoDate } from "./data";
import { showRecord } from "./links";

/** What the actions need from the screen: the ones that open something, and the jump to the project. */
export type TaskUi = {
  assign(tasks: readonly Task[]): void;
  reschedule(tasks: readonly Task[]): void;
  /** Pick the project to move the tasks to. */
  moveTo(tasks: readonly Task[]): void;
  /** Show the task's project on the project screen. */
  showProject(task: Task): void;
  add(): void;
};

/** Puts text on the clipboard and says so: nothing on screen changes, so the result is told once, out of view (D-144). */
async function copyText(text: string, done: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    notify.result(done);
  } catch {
    notify.failure("Kopiëren lukte niet");
  }
}

/** From this many tasks a delete is heavy (D-267). The bulk bar shows from two; a single task is deleted at once, with undo. */
export const BULK_DELETE_FROM = 2;

const count = (n: number, one: string, other: string) => (n === 1 ? `1 ${one}` : `${n} ${other}`);

/** The result line for a number of tasks: "Taak afgerond", "3 taken afgerond". */
const said = (n: number, verb: string) => (n === 1 ? `Taak ${verb}` : `${n} taken ${verb}`);

export const taskActions = (ui: TaskUi): Action<Task>[] => [
  // Openen: "Openen" itself (Enter) is built into the list; this is the jump to the other screen.
  { id: "project", label: "Project tonen", glyph: "folder", keys: "p", applies: "one", section: "open", run: (tasks) => void ui.showProject(tasks[0]) },
  // Maken
  {
    id: "duplicate",
    label: "Dupliceren",
    glyph: "copy",
    keys: "mod+d",
    section: "create",
    run: (tasks) => {
      const { copies, undo } = duplicateTasks(tasks.map((t) => t.id));
      return { message: said(copies.length, "gedupliceerd"), undo };
    },
  },
  // Bewerken: the two quick ones, the finish and the hand-over, also sit at the row's end on hover.
  {
    id: "complete",
    label: "Afronden",
    glyph: "done",
    keys: "mod+enter",
    section: "edit",
    quick: true,
    disabledReason: (tasks) => (tasks.length > 0 && tasks.every((t) => t.status === "done") ? "Al afgerond" : undefined),
    run: (tasks) => {
      const ids = tasks.filter((t) => t.status !== "done").map((t) => t.id);
      return { message: said(ids.length, "afgerond"), undo: setStatus(ids, "done", "rondde de taak af") };
    },
  },
  { id: "assign", label: "Toewijzen", glyph: "user", keys: "a", section: "edit", quick: true, run: (tasks) => void ui.assign(tasks) },
  { id: "reschedule", label: "Deadline verzetten", glyph: "calendar", keys: "d", section: "edit", run: (tasks) => void ui.reschedule(tasks) },
  // Verplaatsen
  {
    id: "start",
    label: "Op Bezig zetten",
    glyph: "play",
    keys: "s",
    section: "move",
    disabledReason: (tasks) => (tasks.length > 0 && tasks.every((t) => t.status === "working") ? "Al bezig" : undefined),
    run: (tasks) => {
      const ids = tasks.filter((t) => t.status !== "working").map((t) => t.id);
      return { message: said(ids.length, "op Bezig gezet"), undo: setStatus(ids, "working", "zette de status op Bezig") };
    },
  },
  { id: "move", label: "Naar project verplaatsen", glyph: "folder-move", keys: "m", section: "move", run: (tasks) => void ui.moveTo(tasks) },
  // Versturen: nothing leaves the sample app; a real one sends the mail here.
  {
    id: "remind",
    label: "Herinnering sturen",
    glyph: "remind",
    keys: "r",
    section: "send",
    run: (tasks) => {
      const owners = [...new Set(tasks.map((t) => t.owner))];
      notify.result(owners.length === 1 ? `Herinnering gestuurd aan ${firstName(owners[0])}` : `Herinnering gestuurd aan ${owners.length} eigenaren`);
    },
  },
  // Kopiëren
  { id: "copy-key", label: "Sleutel kopiëren", glyph: "hash", keys: "c", applies: "one", section: "copy", run: (tasks) => void copyText(tasks[0].key, "Sleutel gekopieerd") },
  {
    id: "copy-link",
    label: "Link kopiëren",
    glyph: "link",
    keys: "l",
    applies: "one",
    section: "copy",
    run: (tasks) => void copyText(new URL(showRecord(tasks[0].id), window.location.origin).href, "Link gekopieerd"),
  },
  // The danger action sits last in every menu, whatever its section.
  {
    id: "delete",
    label: "Verwijderen",
    glyph: "delete",
    keys: "delete",
    danger: true,
    heavy: (tasks) =>
      tasks.length < BULK_DELETE_FROM
        ? null
        : { glyph: "delete", title: `${tasks.length} taken verwijderen?`, consequence: "Ze verdwijnen uit alle lijsten, met hun activiteit.", items: tasks.map((t) => t.title), confirmLabel: `${tasks.length} taken verwijderen` },
    run: (tasks) => {
      const ids = tasks.map((t) => t.id);
      if (tasks.length < BULK_DELETE_FROM) return { message: said(tasks.length, "verwijderd"), undo: removeTasks(ids) };
      // Confirmed on the takeover: gone for good, so the toast only says it was done, out of view of the rows that went (D-144).
      removeTasks(ids);
      notify.result(said(tasks.length, "verwijderd"));
    },
  },
  // A screen-level action: no targets, drawn in the toolbar as the one ink primary (D-012).
  { id: "add", label: "Taak toevoegen", glyph: "plus", keys: "n", primary: true, applies: "none", run: () => void ui.add() },
];

// ---- Results the dialogs and the inspector report when a choice was made ----

export function assignTasks(tasks: readonly Task[], owner: string): void {
  const ids = tasks.map((t) => t.id);
  reportAction({ message: `${count(ids.length, "taak", "taken")} toegewezen aan ${firstName(owner)}`, undo: patchTasks(ids, { owner }, `wees dit toe aan ${firstName(owner)}`) } satisfies ActionResult);
}

export function rescheduleTasks(tasks: readonly Task[], offsetDays: number | null): void {
  const ids = tasks.map((t) => t.id);
  const due = offsetDays === null ? null : isoDate(offsetDays);
  reportAction({ message: offsetDays === null ? said(ids.length, "zonder deadline") : said(ids.length, "verzet"), undo: patchTasks(ids, { due }, offsetDays === null ? "haalde de deadline weg" : "verzette de deadline") });
}

/** The quick choices of the "Deadline verzetten" dialog and the inspector's deadline menu. */
export const DUE_CHOICES: readonly { id: string; label: string; days: number | null }[] = [
  { id: "today", label: "Vandaag", days: 0 },
  { id: "tomorrow", label: "Morgen", days: 1 },
  { id: "week", label: "Over een week", days: 7 },
  { id: "twoweeks", label: "Over twee weken", days: 14 },
  { id: "none", label: "Geen deadline", days: null },
];

export function moveTasks(tasks: readonly Task[], project: string, projectName: string): void {
  const ids = tasks.map((t) => t.id);
  reportAction({ message: `${count(ids.length, "taak", "taken")} verplaatst naar ${projectName}`, undo: patchTasks(ids, { project }, `verplaatste de taak naar ${projectName}`) });
}
