// REPLACE WITH YOUR DOMAIN. src/domain/ is the one folder that knows what the app is about: here a team task tracker, "Taken",
// with "Projecten" as the second list. Everything outside it (src/app, App.tsx) knows no domain word; the screens read the
// domain through these types, so swapping the domain means rewriting this folder and the screens' words, never the shell.
// See SCAFFOLD.md.

export type Status = "todo" | "working" | "waiting" | "done";
export type Priority = "low" | "normal" | "high";

export type Person = { id: string; name: string };

export type ProjectStatus = "working" | "paused" | "done";

/** The second entity: a project groups tasks. Its status words come from the kit (Bezig, Gepauzeerd, Klaar). */
export type Project = {
  id: string;
  /** The short reference the inspector header shows: "PRJ-2". */
  key: string;
  name: string;
  status: ProjectStatus;
  lead: string;
  /** ISO date (no time), or null when there is no end date. */
  due: string | null;
  description: string;
};

export type Activity = {
  id: string;
  /** ISO time of the event. */
  at: string;
  who: string;
  /** What happened, in one line, without the name: "wees dit toe aan Daan". */
  text: string;
};

export type Task = {
  id: string;
  /** The short reference the inspector header shows: "TAK-12". */
  key: string;
  title: string;
  status: Status;
  owner: string;
  /** The id of the project the task belongs to. */
  project: string;
  /** ISO date (no time), or null when there is no deadline. */
  due: string | null;
  priority: Priority;
  description: string;
  activity: readonly Activity[];
};

export const PEOPLE: readonly Person[] = [
  { id: "sanne", name: "Sanne de Vries" },
  { id: "daan", name: "Daan Jansen" },
  { id: "lotte", name: "Lotte Bakker" },
  { id: "milan", name: "Milan Smit" },
  { id: "noor", name: "Noor Visser" },
  { id: "joost", name: "Joost Mulder" },
];

/** The person using the app. Their open tasks are what "needs you" in the nav. */
export const ME = "sanne";

/** The names of the sample projects (the projects themselves live in projectStore.ts). */
export const PROJECT_NAMES: readonly string[] = ["Website", "Mobiele app", "Facturatie", "Onboarding", "Klantportaal", "Intern"];
export const PROJECT_STATUSES: readonly ProjectStatus[] = ["working", "paused", "done"];

/** The workflow order, for sorting and for the status filter. */
/** The noun of a task in both numbers: a count and a FitList or NextList `noun` both take this pair (app/plural.ts). */
export const TASK_NOUN = { one: "taak", other: "taken" } as const;

export const STATUSES: readonly Status[] = ["todo", "working", "waiting", "done"];
export const PRIORITIES: readonly Priority[] = ["low", "normal", "high"];

export const personName = (id: string): string => PEOPLE.find((p) => p.id === id)?.name ?? "Onbekend";
export const firstName = (id: string): string => personName(id).split(" ")[0];

export const isOpen = (t: Task): boolean => t.status !== "done";

/** The project id a seed or a form gives as a name ("Website" is "website"). */
export const projectIdOf = (name: string): string => name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
