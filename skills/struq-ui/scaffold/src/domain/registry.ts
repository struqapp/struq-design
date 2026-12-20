// REPLACE WITH YOUR DOMAIN. The app's meaning registry (D-013, D-211): every status, entity and place has one glyph, one tone,
// one word and one slot, and every screen reads them from here. Statuses that the kit already defines (working, waiting,
// done) are reused as they are; only what the kit lacks is added. A broken registry throws at startup in development.

import { isDev } from "@kit/env";
import { createRegistry, defineMeanings, kitMeanings } from "@kit/meanings";

export const meanings = defineMeanings({
  ...kitMeanings,
  // Task statuses: todo is new, working ("Bezig"), waiting ("Wacht") and done ("Klaar") come from the kit.
  todo: { kind: "status", glyph: "inbox", tone: "neutral", word: { nl: "Te doen", en: "To do" }, sr: { nl: "Nog niet begonnen", en: "Not started" }, slot: "lead" },
  // Priority: only what stands out gets a mark. Normal is the quiet default.
  "priority-high": { kind: "entity", glyph: "arrow-up", tone: "neutral", word: { nl: "Hoog", en: "High" }, sr: { nl: "Hoge prioriteit", en: "High priority" }, slot: "lead" },
  "priority-low": { kind: "entity", glyph: "arrow-down", tone: "neutral", word: { nl: "Laag", en: "Low" }, sr: { nl: "Lage prioriteit", en: "Low priority" }, slot: "lead" },
  // Inspector sections (D-259): every section title carries its glyph from the registry. "Open taken" is the task place's own look
  // under its own word (an alias), so the glyph the nav uses for tasks is the one the project inspector shows.
  "section-description": { kind: "entity", glyph: "text", tone: "neutral", word: { nl: "Omschrijving", en: "Description" }, sr: { nl: "Omschrijving", en: "Description" }, slot: "lead" },
  "section-activity": { kind: "entity", glyph: "history", tone: "neutral", word: { nl: "Activiteit", en: "Activity" }, sr: { nl: "Activiteit", en: "Activity" }, slot: "lead" },
  // The context above the lists and the record page (D-259, D-260): every figure label and panel title has its glyph.
  "section-next": { kind: "entity", glyph: "follow-up", tone: "neutral", word: { nl: "Wat nu", en: "Now" }, sr: { nl: "Wat nu te doen", en: "What to do now" }, slot: "lead" },
  "section-properties": { kind: "entity", glyph: "view-details", tone: "neutral", word: { nl: "Eigenschappen", en: "Properties" }, sr: { nl: "De eigenschappen van dit item", en: "The properties of this item" }, slot: "lead" },
  "metric-mine": { kind: "entity", glyph: "user", tone: "neutral", word: { nl: "Jouw taken", en: "Your tasks" }, sr: { nl: "Jouw open taken", en: "Your open tasks" }, slot: "lead" },
  "metric-ends": { kind: "entity", glyph: "calendar", tone: "neutral", word: { nl: "Einddatum", en: "End date" }, sr: { nl: "De einddatum", en: "The end date" }, slot: "lead" },
  "section-more": { aliasOf: "place-tasks", word: { nl: "Meer in", en: "More in" }, sr: { nl: "Meer open taken van dit project", en: "More open tasks of this project" } },
  "section-open-tasks": { aliasOf: "place-tasks", word: { nl: "Open taken", en: "Open tasks" }, sr: { nl: "De open taken van dit project", en: "The open tasks of this project" } },
  // The figures page (D-259): every figure label and panel title of Overzicht reads its glyph here. A figure that is the same thing as one
  // above (open, late, done, waiting, mine, projects) uses that meaning's glyph; a figure or section with its own word and no glyph of
  // its own is an alias of the meaning it is a view of ("Vandaag" is a date like "Einddatum"), so no glyph stands for two things. What
  // has no match here gets its own glyph, registered once: lead time, high priority, movements, load and the two "no date" figures.
  "metric-lead": { kind: "entity", glyph: "arrow-to-end", tone: "neutral", word: { nl: "Doorlooptijd", en: "Lead time" }, sr: { nl: "Dagen van begin tot klaar", en: "Days from start to done" }, slot: "lead" },
  "metric-high": { aliasOf: "priority-high", word: { nl: "Hoge prioriteit", en: "High priority" }, sr: { nl: "Open taken met hoge prioriteit", en: "Open tasks of high priority" } },
  "metric-deliver": { kind: "entity", glyph: "package", tone: "neutral", word: { nl: "Opleveren", en: "Deliver" }, sr: { nl: "Projecten die binnen 30 dagen opgeleverd moeten zijn", en: "Projects due for delivery within 30 days" }, slot: "lead" },
  "metric-undated": { kind: "entity", glyph: "slash", tone: "neutral", word: { nl: "Zonder deadline", en: "No deadline" }, sr: { nl: "Taken zonder deadline", en: "Tasks without a deadline" }, slot: "lead" },
  "metric-undated-end": { aliasOf: "metric-undated", word: { nl: "Zonder einddatum", en: "No end date" }, sr: { nl: "Projecten zonder einddatum", en: "Projects without an end date" } },
  "metric-today": { aliasOf: "metric-ends", word: { nl: "Vandaag", en: "Today" }, sr: { nl: "Taken met deadline vandaag", en: "Tasks due today" } },
  "metric-week": { aliasOf: "section-next", word: { nl: "Komende week", en: "Next week" }, sr: { nl: "Taken met deadline in de komende 7 dagen", en: "Tasks due in the next 7 days" } },
  "section-week": { aliasOf: "place-overview", word: { nl: "Deze week", en: "This week" }, sr: { nl: "De cijfers van deze week", en: "This week in figures" } },
  "section-done-daily": { aliasOf: "done", word: { nl: "Afgerond per dag", en: "Done per day" }, sr: { nl: "Afgeronde taken per dag", en: "Tasks done per day" } },
  "section-movements": { kind: "entity", glyph: "trend", tone: "neutral", word: { nl: "Grootste bewegingen", en: "Biggest moves" }, sr: { nl: "De grootste veranderingen ten opzichte van vorige week", en: "The biggest changes against last week" }, slot: "lead" },
  "section-load": { kind: "entity", glyph: "audience", tone: "neutral", word: { nl: "Belasting", en: "Load" }, sr: { nl: "Open taken per persoon", en: "Open tasks per person" }, slot: "lead" },
  "section-by-project": { aliasOf: "place-projects", word: { nl: "Per project", en: "Per project" }, sr: { nl: "Open taken per project", en: "Open tasks per project" } },
  "section-recent": { aliasOf: "section-activity", word: { nl: "Recent", en: "Recent" }, sr: { nl: "De laatste gebeurtenissen", en: "The latest events" } },
  // Settings (D-259, D-260): the section list and every card title read their glyph here. A card that belongs to a section looks like it.
  "settings-general": { kind: "entity", glyph: "home", tone: "neutral", word: { nl: "Algemeen", en: "General" }, sr: { nl: "Algemene instellingen", en: "General settings" }, slot: "lead" },
  "settings-appearance": { kind: "entity", glyph: "palette", tone: "neutral", word: { nl: "Weergave", en: "Appearance" }, sr: { nl: "Instellingen voor weergave", en: "Appearance settings" }, slot: "lead" },
  "settings-notifications": { kind: "entity", glyph: "bell", tone: "neutral", word: { nl: "Meldingen", en: "Notifications" }, sr: { nl: "Instellingen voor meldingen", en: "Notification settings" }, slot: "lead" },
  "settings-data": { kind: "entity", glyph: "database", tone: "neutral", word: { nl: "Gegevens", en: "Data" }, sr: { nl: "Instellingen voor gegevens", en: "Data settings" }, slot: "lead" },
  "settings-keys": { kind: "entity", glyph: "shortcuts", tone: "neutral", word: { nl: "Sneltoetsen", en: "Shortcuts" }, sr: { nl: "Sneltoetsen en toetsenbord", en: "Shortcuts and keyboard" }, slot: "lead" },
  "card-workspace": { kind: "entity", glyph: "company", tone: "neutral", word: { nl: "Werkruimte", en: "Workspace" }, sr: { nl: "De werkruimte van het team", en: "The team's workspace" }, slot: "lead" },
  "card-profile": { aliasOf: "metric-mine", word: { nl: "Profiel", en: "Profile" }, sr: { nl: "Jouw profiel", en: "Your profile" } },
  "card-look": { aliasOf: "settings-appearance", word: { nl: "Uiterlijk", en: "Look" }, sr: { nl: "Thema en dichtheid", en: "Theme and density" } },
  "card-mail": { kind: "entity", glyph: "mail", tone: "neutral", word: { nl: "E-mail", en: "Email" }, sr: { nl: "Meldingen per e-mail", en: "Notifications by email" }, slot: "lead" },
  "card-in-app": { aliasOf: "settings-notifications", word: { nl: "In de app", en: "In the app" }, sr: { nl: "Meldingen in de app", en: "Notifications in the app" } },
  "card-export": { kind: "entity", glyph: "download", tone: "neutral", word: { nl: "Exporteren", en: "Export" }, sr: { nl: "Gegevens exporteren", en: "Export your data" }, slot: "lead" },
  "card-keep": { aliasOf: "settings-data", word: { nl: "Bijhouden", en: "Keeping up" }, sr: { nl: "Hoe vaak gegevens vernieuwen", en: "How often data refreshes" } },
  "card-keyboard": { aliasOf: "settings-keys", word: { nl: "Toetsenbord", en: "Keyboard" }, sr: { nl: "Toetsenbord", en: "Keyboard" } },
  "card-connection": { kind: "entity", glyph: "key", tone: "neutral", word: { nl: "Verbinding", en: "Connection" }, sr: { nl: "De sleutel en de verbinding met de server", en: "The key and the connection to the server" }, slot: "lead" },
  "card-danger": { aliasOf: "delete", word: { nl: "Onomkeerbaar", en: "Irreversible" }, sr: { nl: "Acties die niet terug kunnen", en: "Actions that cannot be undone" } },
  // Places: the nav, the tab bar and the palette are all derived from these.
  "place-tasks": { kind: "place", glyph: "table", tone: "neutral", word: { nl: "Taken", en: "Tasks" }, sr: { nl: "Ga naar de taken", en: "Go to the tasks" }, slot: "nav" },
  "place-projects": { kind: "place", glyph: "folder", tone: "neutral", word: { nl: "Projecten", en: "Projects" }, sr: { nl: "Ga naar de projecten", en: "Go to the projects" }, slot: "nav" },
  "place-overview": { kind: "place", glyph: "gauge", tone: "neutral", word: { nl: "Overzicht", en: "Overview" }, sr: { nl: "Ga naar het overzicht", en: "Go to the overview" }, slot: "nav" },
  "place-settings": { kind: "place", glyph: "settings", tone: "neutral", word: { nl: "Instellingen", en: "Settings" }, sr: { nl: "Ga naar de instellingen", en: "Go to settings" }, slot: "nav" },
});

export const registry = createRegistry(meanings);

if (isDev) {
  const problems = registry.validate();
  for (const id of ["late", "failed"] as const) if (!(id in meanings)) problems.push(`missing meaning "${id}"`);
  if (problems.length) throw new Error(`Registry: ${problems.join("; ")}`);
}

export type MeaningId = keyof typeof meanings;
/** The glyph a meaning declares. */
export const glyphOf = (id: MeaningId) => meanings[id].glyph;
