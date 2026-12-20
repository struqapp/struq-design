// The screens of the app, in one table: the address, the header title, the component and the fixtures that apply to it. App.tsx
// reads this and nothing else about the screens, so adding a screen is one entry here, one place in domain/places.ts and one
// entry in proof.routes.json. RootDialogs holds the dialogs that open from anywhere (toolbar, key, palette): mounted once.
import type { ComponentType } from "react";
import type { FixtureId } from "@kit/fixtures";
import { AddTaskDialog } from "./AddTaskDialog";
import { INSTELLINGEN_FIXTURES, Instellingen } from "./Instellingen";
import { OVERZICHT_FIXTURES, Overzicht } from "./Overzicht";
import { PROJECTEN_FIXTURES, Projecten } from "./Projecten";
import { TAKEN_FIXTURES, Taken } from "./Taken";
import { TAAK_FIXTURES, TaskRecord } from "./TaskRecord";

export type Screen = { title: string; applies: readonly FixtureId[]; component: ComponentType<{ onKeys(): void }> };

export const SCREENS: Record<string, Screen> = {
  "/": { title: "Taken", applies: TAKEN_FIXTURES, component: Taken },
  // A task as its own page (D-260): Enter on a row of Taken opens it, Esc comes back. It belongs to Taken in the nav (domain/places.ts).
  "/taak": { title: "Taak", applies: TAAK_FIXTURES, component: TaskRecord },
  "/projecten": { title: "Projecten", applies: PROJECTEN_FIXTURES, component: Projecten },
  "/overzicht": { title: "Overzicht", applies: OVERZICHT_FIXTURES, component: Overzicht },
  "/instellingen": { title: "Instellingen", applies: INSTELLINGEN_FIXTURES, component: Instellingen },
};

export function RootDialogs({ go }: { go(to: string): void }) {
  return <AddTaskDialog onAdded={() => go("/")} />;
}
