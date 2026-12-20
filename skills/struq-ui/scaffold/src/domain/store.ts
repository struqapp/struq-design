// REPLACE WITH YOUR DOMAIN. The one place tasks live in memory, read through useTasks() and changed through the functions
// below. Every change returns what it takes to undo it, so an action can hand that to the one undo stack (undo.ts, D-126).
// A real app swaps the body of these functions for calls to its source and keeps the signatures; the screens never know.

import { useSyncExternalStore } from "react";
import { FIXTURE_NOW } from "@kit/fixtures";
import { seedTasks, stressTasks } from "./data";
import { onDataset } from "./dataset";
import { ME, type Priority, type Status, type Task } from "./model";

let tasks: readonly Task[] = [];
let serial = 1000;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

onDataset((kind) => {
  tasks = kind === "stress" ? stressTasks() : kind === "empty" ? [] : seedTasks();
});

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Every task right now, for code that is not a component (an action that counts what it would remove). */
export const allTasks = (): readonly Task[] => tasks;

/** Every task, in the source's own order. */
export const useTasks = (): readonly Task[] => useSyncExternalStore(subscribe, () => tasks, () => tasks);

const stamp = (who: string, text: string) => ({ id: `n${++serial}`, at: FIXTURE_NOW.toISOString(), who, text });

export type Patch = Partial<Pick<Task, "title" | "status" | "owner" | "project" | "due" | "priority" | "description">>;

/** Changes tasks and notes it in their activity. Returns the function that puts every changed task back exactly as it was. */
export function patchTasks(ids: readonly string[], patch: Patch | ((t: Task) => Patch), note: string | ((t: Task) => string)): () => void {
  const before = new Map<string, Task>();
  tasks = tasks.map((t) => {
    if (!ids.includes(t.id)) return t;
    before.set(t.id, t);
    const p = typeof patch === "function" ? patch(t) : patch;
    const text = typeof note === "function" ? note(t) : note;
    return { ...t, ...p, activity: [stamp(ME, text), ...t.activity] };
  });
  emit();
  return () => {
    tasks = tasks.map((t) => before.get(t.id) ?? t);
    emit();
  };
}

export function setStatus(ids: readonly string[], status: Status, note: string): () => void {
  return patchTasks(ids, { status }, note);
}

export function setPriority(ids: readonly string[], priority: Priority, note: string): () => void {
  return patchTasks(ids, { priority }, note);
}

/** Adds a task at the top and returns it with its undo. */
export function addTask(title: string, owner: string = ME): { task: Task; undo: () => void } {
  const n = ++serial;
  const task: Task = {
    id: `t${n}`,
    key: `TAK-${n}`,
    title,
    status: "todo",
    owner,
    project: "intern",
    due: null,
    priority: "normal",
    description: "",
    activity: [stamp(ME, "heeft de taak aangemaakt")],
  };
  tasks = [task, ...tasks];
  emit();
  return {
    task,
    undo: () => {
      tasks = tasks.filter((t) => t.id !== task.id);
      emit();
    },
  };
}

/** Duplicates tasks, each right below its original. Returns the copies and the undo. */
export function duplicateTasks(ids: readonly string[]): { copies: Task[]; undo: () => void } {
  const copies: Task[] = [];
  const next: Task[] = [];
  for (const t of tasks) {
    next.push(t);
    if (ids.includes(t.id)) {
      const n = ++serial;
      const copy: Task = { ...t, id: `t${n}`, key: `TAK-${n}`, title: `${t.title} (kopie)`, status: "todo", activity: [stamp(ME, "heeft de taak gedupliceerd")] };
      copies.push(copy);
      next.push(copy);
    }
  }
  tasks = next;
  emit();
  const gone = new Set(copies.map((c) => c.id));
  return {
    copies,
    undo: () => {
      tasks = tasks.filter((t) => !gone.has(t.id));
      emit();
    },
  };
}

/** Removes tasks. The undo puts each back at the place it had. */
export function removeTasks(ids: readonly string[]): () => void {
  const removed = tasks.map((t, i) => ({ t, i })).filter((x) => ids.includes(x.t.id));
  tasks = tasks.filter((t) => !ids.includes(t.id));
  emit();
  return () => {
    const next = [...tasks];
    for (const { t, i } of removed) next.splice(Math.min(i, next.length), 0, t);
    tasks = next;
    emit();
  };
}
