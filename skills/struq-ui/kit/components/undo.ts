// struq-ui kit: components/undo.ts
// Implements D-126 (the undo ladder) and the rule of Toaster.tsx that every toast action also exists elsewhere: an
// undoable action pushes onto one stack, shows the undo toast, and the same stack answers Cmd/Ctrl+Z. Pressing the
// toast action or the key removes the entry, so an undo never runs twice. `pushUndo` is the silent
// door (no toast): reportAction (keys.tsx) uses it for a result that asks for no toast, so Ctrl+Z still answers it (D-255).

import { notify } from "./Toaster";

type Entry = { id: number; run: () => void; done?: () => void };
const stack: Entry[] = [];
let next = 1;

/**
 * Pushes an undo onto the stack without a toast. Returns the function that runs it once and removes it: hand that one to
 * a button or a toast. `done` runs after the undo ran, from any door.
 */
export function pushUndo(undo: () => void, done?: () => void): () => void {
  const entry: Entry = { id: next++, run: undo, done };
  stack.push(entry);
  return () => {
    const i = stack.indexOf(entry);
    if (i < 0) return;
    stack.splice(i, 1);
    entry.run();
    entry.done?.();
  };
}

/**
 * Run `undo` from the toast, or from Cmd/Ctrl+Z. Whichever door ran it, the toast closes: an "Ongedaan maken" button
 * that has nothing left to undo must not stay on screen.
 */
export function notifyUndo(message: string, undo: () => void): void {
  let toastId: string | number | undefined;
  const run = pushUndo(undo, () => {
    if (toastId !== undefined) notify.dismiss(toastId);
  });
  toastId = notify.undo(message, run);
}

/** Cmd/Ctrl+Z: undo the latest undoable action. Returns whether something was undone. */
export function runUndo(): boolean {
  const entry = stack.pop();
  if (!entry) return false;
  entry.run();
  entry.done?.();
  return true;
}

export const undoDepth = (): number => stack.length;
