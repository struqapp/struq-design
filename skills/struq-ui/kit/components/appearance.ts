// struq-ui kit: components/appearance.ts
// Implements D-022 (a new app follows the OS theme until the user picks one), D-094 (the choice is stored under the keys
// theme-boot.js reads before first paint), D-214 (on a coarse pointer density is not a setting), D-253 (a fine pointer
// starts in compact) and D-081 (reduced motion is a stored choice too). It is the one place the app writes appearance:
// a settings screen calls `useAppearance()` and needs no storage or attribute code of its own.
//
// The html attributes are the source of truth, because theme-boot.js sets them before React runs. Everything here reads
// them, writes them live and stores the choice, so a reload comes back the same. Another tab, or any code that sets the
// attributes directly, is seen through a MutationObserver.

import { useCallback, useSyncExternalStore } from "react";
import { useCoarsePointer } from "./util";

export type Theme = "system" | "light" | "dark";
export type Density = "compact" | "comfortable" | "touch";

/** The storage keys theme-boot.js reads. Never write them anywhere else. */
export const APPEARANCE_KEYS = { theme: "struq-theme", density: "struq-density", motion: "struq-motion" } as const;

const html = () => document.documentElement;

function store(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* storage blocked: the choice lasts until reload */
  }
}

/** The density an app starts in when nothing is stored: compact on a fine pointer, touch on a coarse one (D-253, D-062). */
export const defaultDensity = (): Density => (window.matchMedia("(pointer: coarse)").matches ? "touch" : "compact");

/** The theme choice: "system" when no theme is pinned. */
export function getTheme(): Theme {
  const pinned = html().getAttribute("data-theme");
  return pinned === "light" || pinned === "dark" ? pinned : "system";
}

/** Pin a theme or return to the OS ("system" clears the stored key and the attribute). Applies at once. */
export function setTheme(theme: Theme): void {
  if (theme === "system") html().removeAttribute("data-theme");
  else html().setAttribute("data-theme", theme);
  store(APPEARANCE_KEYS.theme, theme === "system" ? null : theme);
}

/** The density in force, as theme-boot.js decided it. */
export function getDensity(): Density {
  const v = html().getAttribute("data-density");
  return v === "compact" || v === "comfortable" || v === "touch" ? v : defaultDensity();
}

/**
 * Choose a density: applies at once and is stored. Density is app-wide (D-224) and a coarse pointer always keeps touch
 * (D-214), so on one this does nothing.
 */
export function setDensity(density: Density): void {
  if (window.matchMedia("(pointer: coarse)").matches) return;
  html().setAttribute("data-density", density);
  store(APPEARANCE_KEYS.density, density);
}

/** True when the user asked for reduced motion in this app (the OS setting is honoured by the CSS on its own). */
export const getReducedMotion = (): boolean => html().getAttribute("data-motion") === "reduced";

export function setReducedMotion(reduced: boolean): void {
  if (reduced) html().setAttribute("data-motion", "reduced");
  else html().removeAttribute("data-motion");
  store(APPEARANCE_KEYS.motion, reduced ? "reduced" : null);
}

function subscribe(onChange: () => void): () => void {
  const mo = new MutationObserver(onChange);
  mo.observe(html(), { attributes: true, attributeFilter: ["data-theme", "data-density", "data-motion"] });
  return () => mo.disconnect();
}

/**
 * Theme, density and reduced motion as state, with their setters. Re-renders when any of them changes, from here or from
 * anywhere else. `densityChoosable` is false on a coarse pointer: hide the density control there (D-214).
 */
export function useAppearance() {
  const theme = useSyncExternalStore(subscribe, getTheme, () => "system" as Theme);
  const density = useSyncExternalStore(subscribe, getDensity, () => "compact" as Density);
  const reducedMotion = useSyncExternalStore(subscribe, getReducedMotion, () => false);
  const coarse = useCoarsePointer();
  return {
    theme,
    setTheme: useCallback((t: Theme) => setTheme(t), []),
    density,
    setDensity: useCallback((d: Density) => setDensity(d), []),
    densityChoosable: !coarse,
    reducedMotion,
    setReducedMotion: useCallback((r: boolean) => setReducedMotion(r), []),
  };
}
