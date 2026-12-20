// A path router small enough to read in one go. Moving to another screen keeps one thing from the address, the ?state= fixture,
// and drops every other parameter, so a screen never inherits another screen's filter. A target brings its own parameters:
// "/other?open=r3" opens that row in the list, "/?owner=anna" shows the list filtered. The names of the parameters
// are the domain's (src/domain/links.ts); this file knows only "open" and the ones a screen asks for by name.
import { useCallback, useSyncExternalStore } from "react";

const EVENT = "app-navigate";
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
    const target = new URL(to, window.location.origin);
    const url = new URL(window.location.href);
    const state = url.searchParams.get("state");
    url.pathname = target.pathname;
    url.search = "";
    if (state) url.searchParams.set("state", state);
    target.searchParams.forEach((v, k) => url.searchParams.set(k, v));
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

/** A path with parameters: showOn("/other", { open: "r3" }) gives "/other?open=r3". */
export const showOn = (path: string, params: Record<string, string>): string => {
  const q = new URLSearchParams(params).toString();
  return q ? `${path}?${q}` : path;
};

/** The row a link asked to open on this screen ("?open="), if any. */
export const openParam = (): string | null => new URLSearchParams(window.location.search).get("open");

/** A filter a link asked for ("?owner=anna"): the values, or none. Read once when the screen mounts. */
export const filterParam = (name: string): string[] => new URLSearchParams(window.location.search).getAll(name);
