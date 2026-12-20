// REPLACE WITH YOUR DOMAIN. The figures of "Overzicht", computed from the same tasks the list shows (one source, D-017). The
// "last week" values and the daily series are written out here because the sample has no history; a real app reads them from
// its own reporting. Everything the screen draws (the eight figure tiles, the chart with its target, the ranked movements, the
// people, the projects and the two summaries) comes out of overview(): the screen formats and lays out, it never counts.

import { FIXTURE_NOW } from "@kit/fixtures";
import { daysUntil } from "./due";
import { isOpen, PEOPLE, type Project, type Task } from "./model";

const DAY = 86_400_000;
const dayStart = FIXTURE_NOW.getTime() - (FIXTURE_NOW.getTime() % DAY);

/** The two weeks the chart draws: the last day is today. */
export const DAYS: readonly number[] = Array.from({ length: 14 }, (_, i) => dayStart - (13 - i) * DAY);

/** Tasks finished per day, this period and the one before it. */
export const DONE_NOW: readonly number[] = [3, 5, 4, 6, 2, 0, 1, 4, 6, 7, 5, 8, 6, 3];
export const DONE_BEFORE: readonly number[] = [2, 4, 5, 3, 3, 1, 0, 3, 4, 5, 6, 4, 5, 4];

/** The goal per day: a step line, 4 for the first week and 5 from the second (D-260). Each point holds until the next one. */
export const TARGET: readonly { x: number; y: number }[] = [{ x: DAYS[0], y: 4 }, { x: DAYS[7], y: 5 }];

/** What the team can carry: open tasks per person before the bar warns. */
export const CAPACITY = 9;
/** How many late tasks the team accepts before the meter warns. */
export const LATE_LIMIT = 10;

/** The recent shape of a count that ends at today's value: the offsets from it, oldest first. Written out, like the series above. */
const trend = (end: number, offsets: readonly number[]): number[] => offsets.map((o) => Math.max(0, end + o));
const OPEN_SHAPE = [-5, -4, -5, -3, -4, -2, -3, -3, -2, -2, 0, -1, 1, 0];
const WAITING_SHAPE = [-2, -1, -2, 0, -1, -1, 1, 0, 1, 2, 1, 1, 0, 0];
/** Days from begin to done, per day, and what the week before averaged. */
export const LEAD_DAYS: readonly number[] = [4.1, 3.8, 4, 3.6, 3.9, 3.5, 3.7, 3.4, 3.6, 3.3, 3.5, 3.1, 3.4, 3.2];
export const LEAD_BEFORE = 3.7;

export type Overview = {
  open: number;
  late: number;
  doneWeek: number;
  mine: number;
  waiting: number;
  high: number;
  /** Mean days from begin to done over the last week, and the week before. */
  leadDays: number;
  /** The same figures, last week, for the shared "vs vorige week" deltas. */
  before: { open: number; late: number; doneWeek: number; mine: number; waiting: number; high: number; leadDays: number };
  /** The recent values behind a spark, oldest first, ending at the figure itself. */
  series: { open: number[]; waiting: number[]; done: readonly number[]; lead: readonly number[] };
  projects: { total: number; working: number; paused: number; done: number };
  /** How often the daily goal was met over the days drawn. */
  goal: { current: number; met: number; days: number };
  load: { id: string; label: string; value: number }[];
  /** Open tasks per project, the most first. */
  byProject: { id: string; label: string; open: number; late: number }[];
  /** What is coming up: for the Taken summary and the Projecten summary. */
  tasksSoon: { today: number; week: number; undated: number };
  projectsSoon: { overdue: number; soon: number; undated: number };
  lateTasks: Task[];
  /** The latest events across every task, newest first. */
  recent: { id: string; taskId: string; task: string; who: string; text: string; at: string }[];
};

export function overview(tasks: readonly Task[], projects: readonly Project[], me: string): Overview {
  const open = tasks.filter(isOpen);
  const lateTasks = open.filter((t) => t.due !== null && daysUntil(t.due) < 0).sort((a, b) => (a.due as string).localeCompare(b.due as string));
  const sum = (v: readonly number[]) => v.reduce((a, b) => a + b, 0);
  const doneWeek = sum(DONE_NOW.slice(-7));
  const mine = open.filter((t) => t.owner === me).length;
  const waiting = open.filter((t) => t.status === "waiting").length;
  const high = open.filter((t) => t.priority === "high").length;
  const goalAt = (x: number) => [...TARGET].reverse().find((p) => p.x <= x)?.y ?? TARGET[0].y;
  const notDone = projects.filter((p) => p.status !== "done");
  return {
    open: open.length,
    late: lateTasks.length,
    doneWeek,
    mine,
    waiting,
    high,
    leadDays: LEAD_DAYS[LEAD_DAYS.length - 1],
    before: { open: Math.max(0, open.length - 3), late: lateTasks.length + 2, doneWeek: sum(DONE_BEFORE.slice(-7)), mine: Math.max(0, mine - 1), waiting: waiting + 1, high: Math.max(0, high - 1), leadDays: LEAD_BEFORE },
    series: { open: trend(open.length, OPEN_SHAPE), waiting: trend(waiting, WAITING_SHAPE), done: DONE_NOW, lead: LEAD_DAYS },
    projects: { total: projects.length, working: projects.filter((p) => p.status === "working").length, paused: projects.filter((p) => p.status === "paused").length, done: projects.filter((p) => p.status === "done").length },
    goal: { current: goalAt(DAYS[DAYS.length - 1]), met: DONE_NOW.filter((v, i) => v >= goalAt(DAYS[i])).length, days: DAYS.length },
    load: PEOPLE.map((p) => ({ id: p.id, label: p.name.split(" ")[0], value: open.filter((t) => t.owner === p.id).length })).sort((a, b) => b.value - a.value),
    byProject: projects
      .map((p) => ({ id: p.id, label: p.name, open: open.filter((t) => t.project === p.id).length, late: lateTasks.filter((t) => t.project === p.id).length }))
      .sort((a, b) => b.open - a.open),
    tasksSoon: {
      today: open.filter((t) => t.due !== null && daysUntil(t.due) === 0).length,
      week: open.filter((t) => t.due !== null && daysUntil(t.due) >= 1 && daysUntil(t.due) <= 7).length,
      undated: open.filter((t) => t.due === null).length,
    },
    projectsSoon: {
      overdue: notDone.filter((p) => p.due !== null && daysUntil(p.due) < 0).length,
      soon: notDone.filter((p) => p.due !== null && daysUntil(p.due) >= 0 && daysUntil(p.due) <= 30).length,
      undated: notDone.filter((p) => p.due === null).length,
    },
    lateTasks,
    recent: tasks
      .flatMap((t) => t.activity.map((a) => ({ id: a.id, taskId: t.id, task: t.title, who: a.who, text: a.text, at: a.at })))
      .sort((a, b) => b.at.localeCompare(a.at))
      .slice(0, 20),
  };
}
