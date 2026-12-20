// REPLACE WITH YOUR DOMAIN. The nav registry (D-103): one list feeds the sidebar, the tab bar and the palette. A place is derived from
// its meaning in the registry, so icon and label are declared once. Only one place may carry the needs-you count (D-195): here
// Taken, with the open tasks that are yours.
import { useMemo } from "react";
import type { Place } from "@kit/components";
import { meanings } from "./registry";
import { ME, isOpen } from "./model";
import { useTasks } from "./store";

type PlaceId = "tasks" | "projects" | "overview" | "settings";

const place = (id: PlaceId, to: string, group: Place["group"], extra: Partial<Place> = {}): Place => {
  const m = meanings[`place-${id}` as const];
  return { id, to, label: m.word.nl, icon: m.glyph, group, ...extra };
};

export const buildPlaces = (needsYou: number): Place[] => [
  // A task's own page (/taak, D-260) belongs to Taken: the nav keeps it lit.
  place("tasks", "/", "main", { keywords: ["taken", "lijst", "todo", "opdrachten"], hint: "Alle taken met details", needsYou: needsYou || undefined, match: (path) => path === "/" || path === "/taak" }),
  place("projects", "/projecten", "main", { keywords: ["project", "groepen", "teams"], hint: "Projecten en hun taken" }),
  place("overview", "/overzicht", "main", { keywords: ["dashboard", "cijfers", "belasting", "te laat"], hint: "Hoe het team ervoor staat" }),
  place("settings", "/instellingen", "account", { tab: true, keywords: ["voorkeuren", "thema", "dichtheid", "mail"], hint: "Weergave, e-mail en werkruimte" }),
];

/** The places, with the needs-you count from the same tasks the list shows. */
export function usePlaces(): Place[] {
  const tasks = useTasks();
  const mine = useMemo(() => tasks.filter((t) => isOpen(t) && t.owner === ME).length, [tasks]);
  return useMemo(() => buildPlaces(mine), [mine]);
}
