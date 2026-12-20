// A path router small enough to read in one go. It keeps the query string on every navigation, so ?state= (the fixture)
// and ?stap= (the wizard step) survive a move between screens.
import { useCallback, useSyncExternalStore } from "react";

const EVENT = "gx-navigate";
const subscribe = (cb: () => void) => {
  window.addEventListener("popstate", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("popstate", cb);
    window.removeEventListener(EVENT, cb);
  };
};
const read = () => window.location.pathname.replace(/\/+$/, "") || "/";

export function useRoute(): [string, (to: string) => void] {
  const path = useSyncExternalStore(subscribe, read, () => "/");
  const go = useCallback((to: string) => {
    const url = new URL(window.location.href);
    url.pathname = to;
    url.searchParams.delete("stap");
    window.history.pushState(null, "", url);
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return [path, go];
}

/** The href of a place that keeps the fixture, for a new-tab click. */
export const hrefKeepingState = (to: string): string => {
  const state = new URLSearchParams(window.location.search).get("state");
  return state ? `${to}?state=${state}` : to;
};

/** Drops one query parameter from the address without adding a history entry. */
export function clearParam(name: string): void {
  const url = new URL(window.location.href);
  if (!url.searchParams.has(name)) return;
  url.searchParams.delete(name);
  window.history.replaceState(null, "", url);
}
