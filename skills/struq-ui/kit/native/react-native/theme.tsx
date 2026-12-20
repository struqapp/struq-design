// struq-ui native kit (React Native): theme.tsx
// Implements D-022 (follow the OS theme, the in-app pick wins), D-265 (type weights per theme: light on dark reads one weight
// heavier, so every weight above 400 drops about 40 in dark; a variable Onest renders the exact value), D-062 and D-224 (density is
// app wide; native starts in touch), D-081 (the live reduced motion setting) and D-023 (grounds resolve against the surface they
// sit on). One provider, one hook: `useStruqTheme()` gives the palette for the scheme, the type roles, the density row and the
// locale. Role keys of the palette match the CSS variable names (`c["surface-1"]` is --surface-1).

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { AccessibilityInfo, useColorScheme, type TextStyle } from "react-native";
import { defaultRegistry, type Locale, type Meaning, type Registry } from "./meanings";
import * as tk from "./tokens";

export type Scheme = tk.Theme;
export type DensityName = "compact" | "comfortable" | "touch";
export type Palette = (typeof tk.colors)[Scheme];
export type TextRole = keyof typeof tk.type;
/** "variable" sets the exact wght axis value (a variable Onest bundled as one file); "static" rounds to the nearest hundred file. */
export type FontMode = "variable" | "static";

export type TextOptions = {
  /** Use the compact size of a role that has one (body and strong, 14 / 20). */
  compact?: boolean;
  color?: string;
};

export type StruqTheme = {
  scheme: Scheme;
  c: Palette;
  density: DensityName;
  /** The density row: control, controlSm, row, row2line, inset (px). */
  d: (typeof tk.density)[DensityName];
  locale: Locale;
  reduceMotion: boolean;
  registry: Registry<Record<string, Meaning>>;
  /** The style of a type role for the scheme being drawn, with its per-theme weight (D-265). */
  text(role: TextRole, options?: TextOptions): TextStyle;
  /** The ground (hover, press, selected, focus, skeleton) for a host surface in this scheme (D-023). */
  ground(surface: tk.Surface, kind: tk.Ground): string;
};

/** The exact weight for the scheme: tokens.ts `type.<role>.weight.light` or `.dark`. */
export function weightFor(role: TextRole, scheme: Scheme): number {
  return tk.type[role].weight[scheme];
}

const STATIC_FILES = [400, 500] as const;

/** The style that carries a weight. A variable font takes the exact axis value, a static family the nearest file. */
export function weightStyle(weight: number, mode: FontMode): TextStyle {
  if (mode === "variable") return { fontVariationSettings: { wght: weight } };
  const nearest = STATIC_FILES.reduce((a, b) => (Math.abs(b - weight) < Math.abs(a - weight) ? b : a));
  return { fontWeight: nearest === 400 ? "400" : "500" };
}

/** Opaque mix of two #rrggbb colours: `t` of the second. Used for the hold fill (a danger tint on the surface it sits on). */
export function mix(a: string, b: string, t: number): string {
  const p = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  const ch = (i: number) => Math.round(p(a, i) * (1 - t) + p(b, i) * t).toString(16).padStart(2, "0");
  return `#${ch(0)}${ch(1)}${ch(2)}`;
}

const ThemeContext = createContext<StruqTheme | null>(null);
const SurfaceContext = createContext<tk.Surface>("surface-0");

export type StruqThemeProviderProps = {
  /** "system" follows the OS (the default); "light" or "dark" is the saved in-app pick. */
  scheme?: Scheme | "system";
  /** Density is app wide. Native starts in touch. */
  density?: DensityName;
  locale?: Locale;
  fontMode?: FontMode;
  /** The app's registry: createRegistry({ ...kitMeanings, ...yours }). Default: the kit meanings. */
  registry?: Registry<Record<string, Meaning>>;
  children: ReactNode;
};

/** The live reduced motion setting. useReducedMotion() of Reanimated reads it once at start, so this subscribes instead. */
export function useReduceMotionLive(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let alive = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((v) => {
      if (alive) setReduced(v);
    });
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return reduced;
}

export function StruqThemeProvider({ scheme = "system", density = "touch", locale = "nl", fontMode = "variable", registry = defaultRegistry, children }: StruqThemeProviderProps) {
  const system = useColorScheme();
  const reduceMotion = useReduceMotionLive();
  const resolved: Scheme = scheme === "light" || scheme === "dark" ? scheme : system === "dark" ? "dark" : "light";
  const value = useMemo<StruqTheme>(() => {
    const c = tk.colors[resolved];
    return {
      scheme: resolved,
      c,
      density,
      d: tk.density[density],
      locale,
      reduceMotion,
      registry,
      text(role, options) {
        const t = tk.type[role];
        const small = options?.compact && "compact" in t ? t.compact : undefined;
        const size = small?.size ?? t.size;
        const line = small?.line ?? t.line;
        const quiet = role === "meta" || role === "label";
        return {
          fontFamily: tk.font.uiNative,
          fontSize: size,
          lineHeight: line,
          letterSpacing: t.trackingEm * size,
          color: options?.color ?? (quiet ? c["ink-muted"] : c.ink),
          ...(role === "figure" ? { fontVariant: ["tabular-nums"] as const } : null),
          ...weightStyle(t.weight[resolved], fontMode),
        };
      },
      ground: (surface, kind) => tk.grounds[resolved].hosts[surface][kind],
    };
  }, [resolved, density, locale, reduceMotion, registry, fontMode]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useStruqTheme(): StruqTheme {
  const v = useContext(ThemeContext);
  if (!v) throw new Error("useStruqTheme: wrap the app in <StruqThemeProvider>.");
  return v;
}

/** Marks the surface its children sit on, so grounds and knock-outs resolve against it (the web's --host). */
export function SurfaceProvider({ surface, children }: { surface: tk.Surface; children: ReactNode }) {
  return <SurfaceContext.Provider value={surface}>{children}</SurfaceContext.Provider>;
}

export function useSurface(): tk.Surface {
  return useContext(SurfaceContext);
}

/** Pixels of a token given in rem ("40rem"), at 16 per rem. */
export function rem(value: string): number {
  return parseFloat(value) * 16;
}
