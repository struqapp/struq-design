// REPLACE WITH YOUR DOMAIN. The context above each list (D-260): up to four figures for this list, each with a meter or a spark and one
// caption, and the next actions ("Wat nu"). Computed from the same rows the list shows (one source, D-017). The figures describe the whole
// list, not the filtered rows: a filter narrows what is below, never what the figures say. Cells are plain data for KpiBand
// layout="tiles"; the screen only passes them on. A caption is one short line: a tile on a 1280 screen with the inspector open is about 140
// wide, so the words are kept to what fits ("Per status", "Oudste 16 dec"), never a clause that gets cut with an ellipsis. The "last week" values come from stats.ts, which has no history of its own.

import type { KpiCell } from "@kit/components";
import { dayText, fmt } from "../app/fmt";
import { counted } from "../app/plural";
import { daysUntil } from "./due";
import { TASK_NOUN, isOpen, type Project, type Task } from "./model";
import { glyphOf } from "./registry";
import { CAPACITY, DONE_BEFORE, DONE_NOW, LATE_LIMIT } from "./stats";

const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const WEEK = 7;

/** Open tasks that are yours first by urgency: late, then the nearest deadline, then those with none. */
const urgency = (a: Task, b: Task) => (a.due === null ? 1 : b.due === null ? -1 : a.due.localeCompare(b.due));

export type TaskFigures = { cells: KpiCell[]; next: Task[] };

export function taskFigures(tasks: readonly Task[], me: string, unknown: boolean): TaskFigures {
  const open = tasks.filter(isOpen);
  const count = (s: Task["status"]) => open.filter((t) => t.status === s).length;
  const late = open.filter((t) => t.due !== null && daysUntil(t.due) < 0).sort(urgency);
  const mine = open.filter((t) => t.owner === me);
  const doneWeek = sum(DONE_NOW.slice(-WEEK));
  const doneBefore = sum(DONE_BEFORE.slice(-WEEK));
  const v = (n: number) => (unknown ? null : n);
  const cells: KpiCell[] = [
    {
      id: "open", label: "Open", icon: glyphOf("section-open-tasks"), value: v(open.length), format: fmt.int, reserve: "999",
      meter: { split: [{ id: "todo", label: "Te doen", value: count("todo"), tone: 1 }, { id: "working", label: "Bezig", value: count("working"), tone: 3 }, { id: "waiting", label: "Wacht", value: count("waiting"), tone: 5 }] },
      caption: "Te doen, bezig, wacht",
    },
    {
      id: "late", label: "Te laat", icon: glyphOf("late"), value: v(late.length), format: fmt.int, reserve: "99",
      meter: { value: late.length, limit: LATE_LIMIT }, status: late.length >= LATE_LIMIT * 0.8 ? "warn" : undefined,
      caption: late[0]?.due ? `Oudste ${dayText(late[0].due)}` : "Niets over de datum",
    },
    {
      id: "done", label: "Afgerond", icon: glyphOf("done"), value: v(doneWeek), format: fmt.int, reserve: "999",
      spark: DONE_NOW, sparkLabel: "Afgeronde taken per dag, de laatste 14 dagen",
      caption: `Vorige week ${fmt.int(doneBefore)}`,
    },
    {
      id: "mine", label: "Jouw taken", icon: glyphOf("metric-mine"), value: v(mine.length), format: fmt.int, reserve: "99",
      meter: { value: mine.length, limit: CAPACITY }, status: mine.length >= CAPACITY * 0.8 ? "warn" : undefined,
      caption: `Plek voor ${counted(CAPACITY, TASK_NOUN)}`,
    },
  ];
  return { cells, next: mine.sort(urgency) };
}

export type ProjectFigures = { cells: KpiCell[]; next: Project[] };

export function projectFigures(projects: readonly Project[], tasks: readonly Task[], unknown: boolean): ProjectFigures {
  const by = (s: Project["status"]) => projects.filter((p) => p.status === s).length;
  const live = projects.filter((p) => p.status !== "done");
  const openByProject = live.map((p) => ({ p, n: tasks.filter((t) => t.project === p.id && isOpen(t)).length })).sort((a, b) => b.n - a.n);
  const openTasks = openByProject.reduce((n, x) => n + x.n, 0);
  const soon = live.filter((p) => p.due !== null && daysUntil(p.due) <= 30).sort((a, b) => (a.due as string).localeCompare(b.due as string));
  const v = (n: number) => (unknown ? null : n);
  const cells: KpiCell[] = [
    {
      id: "running", label: "Bezig", icon: glyphOf("working"), value: v(by("working")), format: fmt.int, reserve: "99",
      meter: { split: [{ id: "working", label: "Bezig", value: by("working"), tone: 2 }, { id: "paused", label: "Gepauzeerd", value: by("paused"), tone: 5 }, { id: "done", label: "Klaar", value: by("done"), tone: 4 }] },
      caption: "Per status",
    },
    {
      id: "tasks", label: "Open taken", icon: glyphOf("section-open-tasks"), value: v(openTasks), format: fmt.int, reserve: "999",
      meter: { split: openByProject.filter((x) => x.n > 0).slice(0, 4).map((x, i) => ({ id: x.p.id, label: x.p.name, value: x.n, tone: ([1, 2, 3, 5] as const)[i] })) },
      caption: openByProject[0] ? "Per project" : "Niets open",
    },
    {
      id: "ends", label: "Einddatum", icon: glyphOf("metric-ends"), value: v(soon.length), format: fmt.int, reserve: "99",
      meter: { value: soon.length, limit: Math.max(1, live.length) },
      caption: soon[0] ? "Binnen 30 dagen" : "Geen einde binnen 30 dagen",
    },
    {
      id: "paused", label: "Gepauzeerd", icon: glyphOf("paused"), value: v(by("paused")), format: fmt.int, reserve: "99",
      meter: { value: by("paused"), limit: Math.max(1, projects.length) },
      caption: by("paused") ? "Wacht op besluit" : "Niets blijft liggen",
    },
  ];
  return { cells, next: [...live].sort((a, b) => (a.due === null ? 1 : b.due === null ? -1 : a.due.localeCompare(b.due))) };
}
