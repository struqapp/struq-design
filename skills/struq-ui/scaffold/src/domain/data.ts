// REPLACE WITH YOUR DOMAIN. The sample data: 48 hand-written tasks for the normal day, and a generated set of 240 for the
// stress fixture. In a real app this file becomes the fetch of your source and the store (store.ts) keeps its shape.
// Dates are written as offsets from the frozen fixture clock, so a screenshot is the same on every day (D-017).

import { FIXTURE_NOW } from "@kit/fixtures";
import { PEOPLE, PROJECT_NAMES, projectIdOf, type Activity, type Priority, type Project, type ProjectStatus, type Status, type Task } from "./model";

const DAY = 86_400_000;

export const isoDate = (offsetDays: number): string => new Date(Date.UTC(FIXTURE_NOW.getUTCFullYear(), FIXTURE_NOW.getUTCMonth(), FIXTURE_NOW.getUTCDate() + offsetDays)).toISOString().slice(0, 10);

type Seed = [title: string, project: string, owner: string, status: Status, due: number | null, priority: Priority, description?: string];

// Open tasks first, the most pressing at the top; finished ones last. This is the list's own order (source order).
const SEEDS: readonly Seed[] = [
  ["Betaallink in factuurmail repareren", "Facturatie", "sanne", "working", -3, "high", "Klanten krijgen een link die na een dag verloopt. De link moet tot de vervaldatum werken."],
  ["Offerte Bakkerij Smit versturen", "Klantportaal", "sanne", "todo", -2, "high", "Prijzen zijn akkoord met Lotte. Alleen de laatste controle op de btw ontbreekt nog."],
  ["Foutmelding bij uploaden van logo", "Website", "daan", "working", -2, "high", "Bestanden boven 4 MB geven een lege foutpagina. Een duidelijke melding en een hogere limiet."],
  ["Wachtwoord vergeten werkt niet op iOS", "Mobiele app", "milan", "waiting", -1, "high", "Wacht op het testaccount van Apple. Daarna de flow opnieuw doorlopen."],
  ["Rapportage maandomzet controleren", "Facturatie", "noor", "todo", -1, "normal"],
  ["Welkomstmail herschrijven", "Onboarding", "lotte", "working", 0, "normal", "De huidige mail is te lang. Eén vraag, één knop, geen bijlagen."],
  ["Teamoverleg van donderdag voorbereiden", "Intern", "sanne", "todo", 0, "normal"],
  ["Inlogpagina op smalle schermen nalopen", "Mobiele app", "daan", "working", 0, "normal", "Het veld voor de code springt onder het toetsenbord. Controleren op 360 en 390 breed."],
  ["Nieuwe prijzen op de website zetten", "Website", "joost", "todo", 1, "high", "Staan in het gedeelde document. Pas live zodra Sanne akkoord geeft."],
  ["Klantportaal: facturen downloaden als PDF", "Klantportaal", "milan", "working", 1, "normal"],
  ["Onboarding stap 3 inkorten", "Onboarding", "noor", "todo", 1, "normal", "Van zes velden naar drie. De rest vragen we later."],
  ["Back-up van de klantdata testen", "Intern", "joost", "todo", 2, "high", "Eén keer per kwartaal een volledige herstelproef op de testomgeving."],
  ["Herinneringen voor deadlines instellen", "Mobiele app", "daan", "todo", 2, "normal"],
  ["Contract met drukkerij nalezen", "Intern", "sanne", "waiting", 2, "normal", "De drukkerij stuurt een nieuwe versie met de gewijzigde levertijd."],
  ["Foto's productpagina vervangen", "Website", "lotte", "working", 3, "normal"],
  ["Btw-aangifte voorbereiden", "Facturatie", "noor", "todo", 3, "high", "Alle facturen van het kwartaal staan in de map. Controle door de boekhouder volgt."],
  ["Zoekfunctie in het portaal sneller maken", "Klantportaal", "milan", "todo", 4, "normal"],
  ["Handleiding nieuwe medewerkers bijwerken", "Onboarding", "lotte", "todo", 4, "low"],
  ["Cookiebanner aanpassen aan de nieuwe tekst", "Website", "joost", "todo", 4, "normal"],
  ["Pushberichten voor nieuwe taken testen", "Mobiele app", "daan", "waiting", 5, "normal", "Wacht op het certificaat van de leverancier."],
  ["Herinnering bij te late betaling instellen", "Facturatie", "sanne", "todo", 5, "normal"],
  ["Interviews met drie klanten plannen", "Klantportaal", "noor", "todo", 6, "normal", "Doel: begrijpen wat ze missen in het overzicht. Maximaal 30 minuten per gesprek."],
  ["Domeinnaam verlengen", "Intern", "joost", "todo", 6, "high"],
  ["Foutpagina 404 opnieuw ontwerpen", "Website", "lotte", "todo", 7, "low"],
  ["Importeren vanuit Excel verbeteren", "Klantportaal", "milan", "working", 7, "normal"],
  ["Nieuwsbrief van januari schrijven", "Website", "lotte", "todo", 8, "normal"],
  ["Beveiligingsupdate voor de server uitrollen", "Intern", "joost", "todo", 8, "high", "Het pakket krijgt vrijdag een patch. Eerst op staging, daarna op productie."],
  ["Donkere modus in de app afmaken", "Mobiele app", "daan", "working", 9, "low"],
  ["Betaalmethode iDEAL toevoegen", "Facturatie", "sanne", "todo", 10, "normal"],
  ["Checklist eerste werkdag maken", "Onboarding", "noor", "todo", 10, "low"],
  ["Toegangsrechten per rol nalopen", "Klantportaal", "milan", "waiting", 11, "normal", "Wacht op de lijst met rollen van Lotte."],
  ["Jaarplanning delen met het team", "Intern", "sanne", "todo", 12, "normal"],
  ["Laadtijd van de homepagina verlagen", "Website", "joost", "working", 12, "normal", "Nu 3,4 seconden op een gemiddelde verbinding. Doel is onder de 2 seconden."],
  ["Gebruikersonderzoek onboarding samenvatten", "Onboarding", "noor", "todo", 14, "normal"],
  ["Slim herinneren aan open facturen", "Facturatie", "daan", "todo", 15, "low"],
  ["Tekstcorrecties in de app doorvoeren", "Mobiele app", "lotte", "todo", 16, "low"],
  ["Archief van oude klantmails opruimen", "Intern", "sanne", "todo", null, "low"],
  ["Ideeën voor het klantportaal verzamelen", "Klantportaal", "noor", "todo", null, "low"],
  ["Gebruikersnamen in de export tonen", "Klantportaal", "milan", "todo", null, "normal"],
  ["Uitnodiging voor de teamdag versturen", "Intern", "sanne", "done", -4, "normal"],
  ["Logo in de e-mailhandtekening vervangen", "Website", "lotte", "done", -5, "low"],
  ["Foutmelding bij dubbele klant oplossen", "Klantportaal", "milan", "done", -6, "high"],
  ["Facturen november verzenden", "Facturatie", "noor", "done", -7, "high"],
  ["Testaccount voor de app aanmaken", "Mobiele app", "daan", "done", -8, "normal"],
  ["Welkomstscherm onboarding bouwen", "Onboarding", "lotte", "done", -9, "normal"],
  ["Privacyverklaring bijwerken", "Website", "joost", "done", -11, "normal"],
  ["Servermonitoring instellen", "Intern", "joost", "done", -13, "high"],
];

function activityFor(seed: Seed, index: number): Activity[] {
  const [, , owner, status, due] = seed;
  const base = FIXTURE_NOW.getTime();
  const at = (days: number, hours: number) => new Date(base - days * DAY - hours * 3_600_000).toISOString();
  const events: Activity[] = [{ id: `a${index}-1`, at: at(12 + (index % 5), 3), who: PEOPLE[(index + 1) % PEOPLE.length].id, text: "heeft de taak aangemaakt" }];
  if (owner !== PEOPLE[(index + 1) % PEOPLE.length].id) events.push({ id: `a${index}-2`, at: at(9, 5), who: PEOPLE[(index + 1) % PEOPLE.length].id, text: `wees dit toe aan ${PEOPLE.find((p) => p.id === owner)?.name.split(" ")[0]}` });
  if (status === "working") events.push({ id: `a${index}-3`, at: at(2 + (index % 3), 1), who: owner, text: "zette de status op Bezig" });
  if (status === "waiting") events.push({ id: `a${index}-4`, at: at(1 + (index % 4), 6), who: owner, text: "zette de status op Wacht" });
  if (status === "done") events.push({ id: `a${index}-5`, at: at(Math.max(1, -(due ?? -2) - 1), 2), who: owner, text: "rondde de taak af" });
  if (due !== null && due < 0 && status !== "done") events.push({ id: `a${index}-6`, at: at(1, 8), who: owner, text: "verzette de deadline" });
  return events.sort((a, b) => b.at.localeCompare(a.at));
}

export function seedTasks(): Task[] {
  return SEEDS.map((s, i) => ({
    id: `t${i + 1}`,
    key: `TAK-${i + 1}`,
    title: s[0],
    project: projectIdOf(s[1]),
    owner: s[2],
    status: s[3],
    due: s[4] === null ? null : isoDate(s[4]),
    priority: s[5],
    description: s[6] ?? "",
    activity: activityFor(s, i),
  }));
}

// ---- The stress set: the same shapes, many of them, to prove the list stays fast and aligned (D-191) ----

const VERBS = ["Controleren", "Herschrijven", "Opruimen", "Plannen", "Testen", "Afstemmen", "Documenteren", "Verbeteren", "Migreren", "Nalopen"];
const OBJECTS = ["de offertemodule", "het inlogscherm", "de exportfunctie", "de factuurlayout", "het welkomstscherm", "de zoekresultaten", "het dashboard", "de rollenlijst", "de e-mailsjablonen", "de back-ups", "de prijslijst", "het klantoverzicht"];
const STATUS_CYCLE: readonly Status[] = ["todo", "todo", "working", "waiting", "todo", "done", "working"];
const PRIORITY_CYCLE: readonly Priority[] = ["normal", "low", "high", "normal", "normal"];

export function stressTasks(count = 240): Task[] {
  const base = seedTasks();
  const out: Task[] = [...base];
  for (let i = base.length; i < count; i++) {
    const status = STATUS_CYCLE[i % STATUS_CYCLE.length];
    const due = i % 9 === 0 ? null : ((i * 7) % 40) - 8;
    const seed: Seed = [`${VERBS[i % VERBS.length]} ${OBJECTS[(i * 3) % OBJECTS.length]}`, PROJECT_NAMES[i % PROJECT_NAMES.length], PEOPLE[(i * 5) % PEOPLE.length].id, status, due, PRIORITY_CYCLE[i % PRIORITY_CYCLE.length]];
    out.push({ id: `t${i + 1}`, key: `TAK-${i + 1}`, title: seed[0], project: projectIdOf(seed[1]), owner: seed[2], status, due: due === null ? null : isoDate(due), priority: seed[5], description: "", activity: activityFor(seed, i) });
  }
  return out;
}

// ---- The projects: the second list of the scaffold (see SCAFFOLD.md, "A second list screen") ----

type ProjectSeed = [name: string, lead: string, status: ProjectStatus, due: number | null, description: string];

const PROJECT_SEEDS: readonly ProjectSeed[] = [
  ["Website", "joost", "working", 21, "De nieuwe site met prijzen, logo en cookiebanner. Live voor het einde van het kwartaal."],
  ["Mobiele app", "daan", "working", 45, "Inloggen, herinneringen en pushberichten. Eerst iOS, daarna Android."],
  ["Facturatie", "noor", "working", 14, "Facturen, betaallinks en de btw-aangifte op een rij."],
  ["Onboarding", "lotte", "paused", null, "Wacht op het gebruikersonderzoek. Daarna de stappen opnieuw inkorten."],
  ["Klantportaal", "milan", "working", 60, "Facturen, offertes en rechten per rol voor klanten."],
  ["Intern", "sanne", "working", null, "Alles wat het team zelf nodig heeft: back-ups, planning en beheer."],
  ["Marketing", "lotte", "working", 30, "Nieuwsbrief, campagnepagina's en de teksten voor de lancering."],
  ["Support", "noor", "paused", null, "Een helpdesk voor klanten. Pas starten zodra het klantportaal live is."],
  ["Archief", "sanne", "done", -20, "Het oude klantarchief, opgeruimd en overgezet."],
];

export function seedProjects(): Project[] {
  return PROJECT_SEEDS.map((s, i) => ({
    id: projectIdOf(s[0]),
    key: `PRJ-${i + 1}`,
    name: s[0],
    lead: s[1],
    status: s[2],
    due: s[3] === null ? null : isoDate(s[3]),
    description: s[4],
  }));
}
