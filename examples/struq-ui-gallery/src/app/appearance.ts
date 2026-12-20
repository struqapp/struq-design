// Theme, density and motion preferences. The pre-paint script in index.html reads the same storage keys (D-094,
// D-022); this hook is the one place that writes them. On a coarse pointer density is not a setting (D-214).
import { useCallback, useEffect, useState } from "react";

export type Theme = "system" | "light" | "dark";
export type Density = "compact" | "comfortable" | "touch";

const read = (key: string, fallback: string) => {
  try {
    return window.localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
};
const write = (key: string, value: string | null) => {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* storage blocked: the choice lasts until reload */
  }
};

export function useAppearance() {
  const [theme, setThemeState] = useState<Theme>(() => read("struq-theme", "system") as Theme);
  const [density, setDensityState] = useState<Density>(() => (document.documentElement.getAttribute("data-density") as Density) ?? "comfortable");
  const [reduced, setReducedState] = useState(() => read("struq-motion", "full") === "reduced");

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", theme);
  }, [theme]);
  useEffect(() => {
    document.documentElement.setAttribute("data-density", density);
  }, [density]);
  useEffect(() => {
    const root = document.documentElement;
    if (reduced) root.setAttribute("data-motion", "reduced");
    else root.removeAttribute("data-motion");
  }, [reduced]);

  const setTheme = useCallback((t: Theme) => {
    setThemeState(t);
    write("struq-theme", t === "system" ? null : t);
  }, []);
  const setDensity = useCallback((d: Density) => {
    setDensityState(d);
    write("struq-density", d);
  }, []);
  const setReduced = useCallback((r: boolean) => {
    setReducedState(r);
    write("struq-motion", r ? "reduced" : "full");
  }, []);
  return { theme, setTheme, density, setDensity, reduced, setReduced };
}
