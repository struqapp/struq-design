// struq-ui kit: components/nav.ts
// Implements D-103 (one nav registry feeds the sidebar, the mobile tab bar and the command palette), D-104 (the tab
// bar holds at most 4 places plus "Meer") and D-195 (the nav carries at most one count: the needs-you badge, in the
// accent, on the place that holds the queue). A place is declared once; every surface reads it from here.
// See references/shell-and-layout.md section 4.

import { shell } from "../generated/tokens";
import { isDev } from "../env";
import type { GlyphName } from "../meanings";

export type PlaceGroup = "main" | "tools" | "account";

export interface Place {
  id: string;
  to: string;
  /** One or two words (D-140). */
  label: string;
  icon: GlyphName;
  group: PlaceGroup;
  /** Eligible for the tab bar. Default: main places. The first four eligible places get a tab; the rest go to "Meer". */
  tab?: boolean;
  /** Palette search only. */
  keywords?: string[];
  /** One line, palette and tooltip only, never in chrome. */
  hint?: string;
  /** The needs-you count. At most one place carries it (D-195). */
  needsYou?: number;
  match?(path: string): boolean;
  visible?(): boolean;
}

export const isActive = (place: Place, path: string): boolean => {
  if (place.match) return place.match(path);
  if (place.to === "/") return path === "/";
  return path === place.to || path.startsWith(`${place.to}/`);
};

export const visiblePlaces = (places: readonly Place[]): Place[] => places.filter((p) => p.visible?.() ?? true);

/** The tab bar split: at most `max` tabs, everything else under "Meer" (D-104). */
export function splitTabs(places: readonly Place[], max: number = shell.tabbarPlaces): { tabs: Place[]; more: Place[] } {
  const all = visiblePlaces(places);
  const eligible = all.filter((p) => p.tab ?? p.group === "main");
  const tabs = eligible.slice(0, max);
  return { tabs, more: all.filter((p) => !tabs.includes(p)) };
}

/** Development guard: a second needs-you badge throws (D-195). */
export function assertOneBadge(places: readonly Place[]): void {
  if (!isDev) return;
  const carrying = places.filter((p) => (p.needsYou ?? 0) > 0);
  if (carrying.length > 1) throw new Error(`Nav: ${carrying.map((p) => p.id).join(", ")} all carry a needs-you count; at most one place may (D-195)`);
}
