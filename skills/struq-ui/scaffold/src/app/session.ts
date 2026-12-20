// Small shared state that is not domain data: the workspace name (a setting the sidebar shows) and the search focus. A store
// the domain needs (a dialog that is open) is made with store() in src/domain/ui.ts. Plain module stores read with useSyncExternalStore, so no provider is needed and nothing else re-renders.
import { useSyncExternalStore } from "react";

export function store<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(next: T) {
      if (Object.is(next, value)) return;
      value = next;
      listeners.forEach((l) => l());
    },
    use: () => useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => value, () => value),
  };
}

// ---- The workspace name: stored, shown at the top of the sidebar, edited in Instellingen ----

const NAME_KEY = "app-workspace";
const readName = (): string => {
  try {
    return window.localStorage.getItem(NAME_KEY) || "Mijn app";
  } catch {
    return "Mijn app";
  }
};
const workspace = store(readName());
export const useWorkspaceName = workspace.use;
export function setWorkspaceName(name: string): void {
  workspace.set(name);
  try {
    window.localStorage.setItem(NAME_KEY, name);
  } catch {
    /* storage blocked: the name lasts until reload */
  }
}

// ---- "/" focuses the search field of the screen that has one ----

export const searchFocus: { current: (() => void) | null } = { current: null };
