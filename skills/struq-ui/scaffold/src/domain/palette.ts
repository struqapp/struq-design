// REPLACE WITH YOUR DOMAIN. The palette items that belong to the domain. The places, "Sneltoetsen tonen" and "Thema wisselen" are
// the shell's (App.tsx); what the user can do with the data is named here. On the task list "Taak toevoegen" comes from the
// screen's own actions, so it is offered here only elsewhere and the palette shows it once.
import type { PaletteItem } from "@kit/components";
import { addTaskOpen } from "./ui";

export const domainPaletteItems = (path: string, go: (to: string) => void): PaletteItem[] =>
  path === "/" ? [] : [{ id: "act-add", label: "Taak toevoegen", icon: "plus", group: "Acties", keys: "n", run: () => { go("/"); addTaskOpen.set(true); } }];
