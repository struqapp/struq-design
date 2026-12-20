// REPLACE WITH YOUR DOMAIN. Which dataset the current fixture shows: the normal day, the stress set (many rows) or an empty
// one. Every store registers how to fill itself for a dataset (onDataset); the app root calls useDataset(fixture) once, so a
// screen never asks which fixture is on. A real app drops this file and loads from its source.

import type { FixtureId } from "@kit/fixtures";

export type DatasetKind = "normal" | "stress" | "empty";

let kind: DatasetKind | null = null;
const fillers = new Set<(kind: DatasetKind) => void>();

/** A store calls this once at load. It runs now when a dataset is already chosen, and again on every change of dataset. */
export function onDataset(fill: (kind: DatasetKind) => void): void {
  fillers.add(fill);
  if (kind) fill(kind);
}

/** Called every render by the app root, so it only does work when the dataset changes. */
export function useDataset(fixture: FixtureId): void {
  const next: DatasetKind = fixture === "stress" ? "stress" : fixture === "empty" ? "empty" : "normal";
  if (kind !== next) {
    kind = next;
    fillers.forEach((fill) => fill(next));
  }
}
