// REPLACE WITH YOUR DOMAIN. The second store: projects in memory, read through useProjects() and changed through functions that
// return their own undo, the same shape as store.ts (see SCAFFOLD.md, "A second list screen"). Each list owns its store; the
// two meet only where one row points at the other (a task's project id, shown through projectName).

import { useSyncExternalStore } from "react";
import { seedProjects } from "./data";
import { onDataset } from "./dataset";
import type { Project, ProjectStatus } from "./model";

let projects: readonly Project[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

onDataset((kind) => {
  projects = kind === "empty" ? [] : seedProjects();
});

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Every project, in the source's own order. */
export const useProjects = (): readonly Project[] => useSyncExternalStore(subscribe, () => projects, () => projects);

/** The name of a project, for a task that points at it. A project that is gone reads "Onbekend" (D-219), never an id. */
export const projectName = (id: string): string => projects.find((p) => p.id === id)?.name ?? "Onbekend";

export type ProjectPatch = Partial<Pick<Project, "name" | "status" | "lead" | "due" | "description">>;

/** Changes projects. Returns the function that puts every changed project back exactly as it was. */
export function patchProjects(ids: readonly string[], patch: ProjectPatch): () => void {
  const before = new Map<string, Project>();
  projects = projects.map((p) => {
    if (!ids.includes(p.id)) return p;
    before.set(p.id, p);
    return { ...p, ...patch };
  });
  emit();
  return () => {
    projects = projects.map((p) => before.get(p.id) ?? p);
    emit();
  };
}

export const setProjectStatus = (ids: readonly string[], status: ProjectStatus): (() => void) => patchProjects(ids, { status });

/** Removes projects for good: a heavy decision the confirm takeover asked for (D-267), so there is no undo. */
export function removeProjects(ids: readonly string[]): void {
  projects = projects.filter((p) => !ids.includes(p.id));
  emit();
}
