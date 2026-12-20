// Deterministic demo data for the three back office pattern screens (D-269): Inbox, Klanten and Agenda. Nothing reads the clock or a random
// number (D-017): every instant is the frozen fixture clock plus a fixed offset, so a fixture renders the same pixels every time.
import { NOW } from "../app/data";

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

// ---------------------------------------------------------------------------
// Inbox
// ---------------------------------------------------------------------------

export type Folder = "inbox" | "drafts" | "sent" | "archive" | "trash";

export type Mail = {
  id: string;
  from: string;
  subject: string;
  preview: string;
  body: readonly string[];
  at: Date;
  unread: boolean;
  starred: boolean;
  attachment?: string;
  folder: Folder;
};

/** One address per sender, so the reading pane can show who a message is from the way a real client does. */
export const ADDRESS: Record<string, string> = {
  "Marieke de Vries": "marieke@devries-webwinkel.example",
  "Jeroen Bakker": "jeroen@bakker-installatie.example",
  "Sanne Jansen": "sanne@jansen-studio.example",
  "Studio Noord": "hallo@studionoord.example",
  "Peter van Dijk": "peter@vandijkbouw.example",
  "Smit en Co Accountants": "klanten@smitenco.example",
  "Lotte Hendriks": "lotte@hendriks-logistiek.example",
  "Gemeente Utrecht": "vergunningen@utrecht.example",
  "Fleur Mulder": "fleur@mulderadvies.example",
  "Tom Visser": "tom@visserenzonen.example",
  "Nina Bos": "nina@bosinterieur.example",
  "Hotel De Gouden Leeuw": "reserveringen@goudenleeuw.example",
  "Rik Smits": "rik@noordzeefoods.example",
  "Anouk de Groot": "anouk@groentuinen.example",
};

/** What a file is, for the card under a message: kind and size, as the file list of a mail client shows them. */
export const FILE_META: Record<string, string> = {
  "Offerte-webshop-Q1.pdf": "PDF, 214 KB",
  "Logo-v3.zip": "ZIP, 3,2 MB",
  "Contract-onderhoud-2027.pdf": "PDF, 486 KB",
  "Bouwplaats-foto's.zip": "ZIP, 12,4 MB",
  "Samenvatting.docx": "Word, 58 KB",
  "Jaaroverzicht-2025.pdf": "PDF, 1,1 MB",
  "Bijlage.pdf": "PDF, 96 KB",
};

const ago = (minutes: number) => new Date(NOW - minutes * MIN);

const mail = (id: string, from: string, subject: string, preview: string, body: readonly string[], minutesAgo: number, o: Partial<Mail> = {}): Mail => ({
  id, from, subject, preview, body, at: ago(minutesAgo), unread: false, starred: false, folder: "inbox", ...o,
});

export const MAILS: readonly Mail[] = [
  mail("m1", "Marieke de Vries", "Offerte webshop eerste kwartaal", "Hoi, bedankt voor de snelle terugkoppeling. Ik heb de aangepaste offerte bijgevoegd.", [
    "Hoi,",
    "Bedankt voor de snelle terugkoppeling. Ik heb de aangepaste offerte bijgevoegd met de drie punten die we vorige week bespraken: de koppeling met de boekhouding, de extra betaalmethode en de oplevering in twee stappen.",
    "Als je akkoord bent, kunnen we volgende week woensdag beginnen. Laat je het me weten voor vrijdag?",
    "Groet,",
    "Marieke",
  ], 22, { unread: true, attachment: "Offerte-webshop-Q1.pdf", starred: true }),
  mail("m2", "Jeroen Bakker", "Factuur 2026-1142 is betaald", "De betaling is vanochtend overgemaakt. Wil je de ontvangst bevestigen?", [
    "Goedemiddag,",
    "De betaling van factuur 2026-1142 is vanochtend overgemaakt. Wil je de ontvangst bevestigen, dan zet ik het intern op afgerond.",
    "Met vriendelijke groet,",
    "Jeroen Bakker",
    "Bakker Installatietechniek",
  ], 100, { unread: true }),
  mail("m3", "Sanne Jansen", "Planning kickoff volgende week", "Ik heb dinsdag en donderdag vrij. Wat past jou het beste voor de eerste sessie?", [
    "Hoi,",
    "Ik heb dinsdag en donderdag vrij voor de kickoff. Wat past jou het beste? Dan zet ik de uitnodiging door naar de rest van het team.",
    "Groet,",
    "Sanne",
  ], 190, { unread: true }),
  mail("m4", "Studio Noord", "Nieuwe versie van het logo", "We hebben de kleuren aangepast en de afstanden rond het merkteken verbeterd.", [
    "Hallo,",
    "In de bijlage vind je de nieuwe versie van het logo. We hebben de kleuren iets rustiger gemaakt en de afstanden rond het merkteken verbeterd, zodat het ook klein goed leesbaar blijft.",
    "Laat maar horen wat je ervan vindt.",
    "Studio Noord",
  ], 300, { attachment: "Logo-v3.zip" }),
  mail("m5", "Peter van Dijk", "Vraag over de levertijd", "Kun je bevestigen of de levering nog voor kerst lukt? Mijn klant wacht erop.", [
    "Hoi,",
    "Kun je bevestigen of de levering nog voor kerst lukt? Mijn klant wacht erop en ik wil hem vandaag nog uitsluitsel geven.",
    "Alvast bedankt,",
    "Peter",
  ], 1190),
  mail("m6", "Smit en Co Accountants", "Aangifte omzetbelasting vierde kwartaal", "Voor de aangifte missen we nog twee inkoopfacturen uit november.", [
    "Beste klant,",
    "Voor de aangifte omzetbelasting van het vierde kwartaal missen we nog twee inkoopfacturen uit november. Wil je die uiterlijk 5 januari aanleveren?",
    "Met vriendelijke groet,",
    "Smit en Co Accountants",
  ], 1650, { unread: true }),
  mail("m7", "Lotte Hendriks", "Contract onderhoud 2027", "Ik heb de opmerkingen van onze jurist verwerkt. Past dit zo voor jullie?", [
    "Hoi,",
    "Ik heb de opmerkingen van onze jurist verwerkt in het contract voor 2027. De belangrijkste wijziging is de reactietijd bij storingen, die gaat van acht naar vier uur.",
    "Past dit zo voor jullie?",
    "Groet,",
    "Lotte",
  ], 2200, { attachment: "Contract-onderhoud-2027.pdf" }),
  mail("m8", "Gemeente Utrecht", "Bevestiging van uw aanvraag", "Wij hebben uw aanvraag ontvangen. U hoort binnen vier weken van ons.", [
    "Geachte heer, mevrouw,",
    "Wij hebben uw aanvraag voor een evenementenvergunning ontvangen. U hoort binnen vier weken van ons.",
    "Met vriendelijke groet,",
    "Gemeente Utrecht",
  ], 3000),
  mail("m9", "Fleur Mulder", "Foto's van de bouwplaats", "Ik heb de foto's van vanmorgen gedeeld. Het fundament is dit weekend klaar.", [
    "Hoi,",
    "Ik heb de foto's van vanmorgen gedeeld. Het fundament is dit weekend klaar, dus maandag kan de ruwbouw beginnen.",
    "Groet,",
    "Fleur",
  ], 3300, { attachment: "Bouwplaats-foto's.zip", starred: true }),
  mail("m10", "Tom Visser", "Terugbellen morgen?", "Heb je morgenmiddag even tijd? Dan loop ik de laatste punten met je door.", [
    "Hoi,",
    "Heb je morgenmiddag even tijd? Dan loop ik de laatste punten met je door voordat we de definitieve versie versturen.",
    "Tom",
  ], 4400),
  mail("m11", "Nina Bos", "Agenda voor het teamoverleg", "Dit zijn de punten voor maandag. Mis je er een? Laat het me weten.", [
    "Hoi allemaal,",
    "Dit zijn de punten voor maandag: de planning van januari, de nieuwe klanten en de evaluatie van de laatste oplevering. Mis je er een? Laat het me weten.",
    "Nina",
  ], 5800),
  mail("m12", "Hotel De Gouden Leeuw", "Reservering bevestigd", "Uw reservering voor 18 december is bevestigd. Wij verwelkomen u graag.", [
    "Beste gast,",
    "Uw reservering voor 18 december is bevestigd: twee kamers, inclusief ontbijt. Wij verwelkomen u graag.",
    "Met vriendelijke groet,",
    "Hotel De Gouden Leeuw",
  ], 14000),
  mail("m13", "Rik Smits", "Uitnodiging: borrel 18 december", "We sluiten het jaar af met een borrel op vrijdag. Kom je ook?", [
    "Hoi,",
    "We sluiten het jaar af met een borrel op vrijdag 18 december vanaf half vijf. Kom je ook?",
    "Rik",
  ], 17000),
  mail("m14", "Anouk de Groot", "Samenvatting klantgesprek", "Hierbij de samenvatting van ons gesprek van vorige week met de actiepunten.", [
    "Hoi,",
    "Hierbij de samenvatting van ons gesprek van vorige week met de actiepunten. De deadlines staan erbij, zodat we ze in de planning kunnen zetten.",
    "Anouk",
  ], 21000, { attachment: "Samenvatting.docx" }),
  // Other folders
  mail("s1", "Aan Marieke de Vries", "Re: Offerte webshop eerste kwartaal", "Bedankt, ik kijk er vandaag naar en kom morgen bij je terug.", ["Bedankt, ik kijk er vandaag naar en kom morgen bij je terug."], 400, { folder: "sent" }),
  mail("s2", "Aan Peter van Dijk", "Planning oplevering", "De oplevering staat voor 22 december. Ik stuur je de details nog.", ["De oplevering staat voor 22 december. Ik stuur je de details nog."], 2500, { folder: "sent" }),
  mail("d1", "Aan Tom Visser", "Voorstel nieuwe prijzen", "Hoi Tom, hierbij een eerste voorstel voor de nieuwe prijzen in het nieuwe jaar.", ["Hoi Tom, hierbij een eerste voorstel voor de nieuwe prijzen in het nieuwe jaar."], 800, { folder: "drafts" }),
  mail("a1", "Boekhouding", "Jaaroverzicht 2025", "Het jaaroverzicht van vorig jaar voor je administratie.", ["Het jaaroverzicht van vorig jaar voor je administratie."], 40000, { folder: "archive", attachment: "Jaaroverzicht-2025.pdf" }),
  mail("a2", "Nieuwsbrief Ondernemend", "Vijf tips voor het nieuwe jaar", "Begin het jaar met een schone lei: dit zijn onze vijf tips.", ["Begin het jaar met een schone lei: dit zijn onze vijf tips."], 30000, { folder: "archive" }),
];

const SENDERS = ["Bram Koster", "Iris Peters", "Daan Willems", "Eva Brouwer", "Lars Mol", "Maud Dekker", "Sem Jacobs", "Julia Kok", "Thijs Vermeulen", "Roos Kuipers", "Niels Smeets", "Lieke Hermans"];
const SUBJECTS = [
  ["Afspraak inplannen", "Heb je volgende week tijd voor een korte afstemming over de planning?"],
  ["Documenten ter ondertekening", "Zou je de bijgevoegde documenten voor vrijdag willen ondertekenen?"],
  ["Update project", "Een korte update: de eerste fase is afgerond en we liggen op schema."],
  ["Vraag over factuur", "Ik zie op de factuur een bedrag dat ik niet herken. Kun je dat toelichten?"],
  ["Reactie op je voorstel", "Bedankt voor je voorstel. We hebben het intern besproken en hebben nog twee vragen."],
  ["Verslag overleg", "Hierbij het verslag van het overleg met de actiepunten per persoon."],
  ["Bestelling bevestigd", "Je bestelling is bevestigd en wordt binnen drie werkdagen geleverd."],
];

/** More mail for the stress fixture: the list is long enough to scroll a long way and to carry a thousand-row count. */
export const STRESS_MAILS: readonly Mail[] = [
  ...MAILS,
  ...Array.from({ length: 120 }, (_, i) => {
    const [subject, preview] = SUBJECTS[i % SUBJECTS.length];
    return mail(`x${i}`, SENDERS[i % SENDERS.length], `${subject}${i % 5 === 0 ? ` (${Math.floor(i / 5) + 1})` : ""}`, preview, [preview, "Groet."], 24000 + i * 340, { unread: i % 7 === 0, attachment: i % 9 === 0 ? "Bijlage.pdf" : undefined });
  }),
];

// ---------------------------------------------------------------------------
// Klanten
// ---------------------------------------------------------------------------

export type Client = {
  id: string;
  name: string;
  files: number;
  at: Date;
  states: readonly string[];
};

const day = (n: number) => new Date(NOW - n * DAY);

export const CLIENTS: readonly Client[] = [
  { id: "c1", name: "Bakker Installatietechniek", files: 14, at: day(2), states: ["needs-you", "late"] },
  { id: "c2", name: "Studio Noord", files: 6, at: day(1), states: ["waiting"] },
  { id: "c3", name: "Van Dijk Bouw", files: 22, at: day(4), states: ["working"] },
  { id: "c4", name: "Visser en Zonen", files: 3, at: day(9), states: ["paused"] },
  { id: "c5", name: "Hotel De Gouden Leeuw", files: 9, at: day(12), states: ["done"] },
  { id: "c6", name: "Hendriks Logistiek", files: 18, at: day(3), states: ["needs-you"] },
  { id: "c7", name: "Mulder Advies", files: 0, at: day(20), states: [] },
  { id: "c8", name: "Smit en Co Accountants", files: 31, at: day(6), states: ["working", "waiting"] },
  { id: "c9", name: "Bos Interieur", files: 7, at: day(15), states: ["late"] },
  { id: "c10", name: "Noordzee Foods", files: 11, at: day(8), states: ["done"] },
  { id: "c11", name: "Groen Tuinen", files: 1, at: day(30), states: ["paused"] },
  { id: "c12", name: "Oranje Fietsen", files: 5, at: day(5), states: ["working"] },
  { id: "c13", name: "Dijkstra Notarissen", files: 8, at: day(7), states: ["waiting"] },
  { id: "c14", name: "Peeters Catering", files: 4, at: day(11), states: ["working"] },
  { id: "c15", name: "Kuiper Verhuizingen", files: 12, at: day(10), states: ["done"] },
];

const WORDS_A = ["Noord", "Zuid", "Oost", "West", "Maas", "Rijn", "Delta", "Vecht", "Linden", "Berk", "Eiken", "Hollandse"];
const WORDS_B = ["Techniek", "Advies", "Bouw", "Logistiek", "Interieur", "Print", "Groep", "Montage", "Reizen", "Metaal"];
const STATE_SETS: readonly (readonly string[])[] = [[], ["working"], ["waiting"], ["needs-you"], ["done"], ["late"], ["paused"], ["needs-you", "waiting"]];

export const STRESS_CLIENTS: readonly Client[] = [
  ...CLIENTS,
  ...Array.from({ length: 52 }, (_, i): Client => ({
    id: `cx${i}`,
    name: `${WORDS_A[i % WORDS_A.length]} ${WORDS_B[(i * 3) % WORDS_B.length]}`,
    files: (i * 7) % 40,
    at: day(1 + ((i * 5) % 90)),
    states: STATE_SETS[i % STATE_SETS.length],
  })),
];

export type Waiting = { id: string; what: string; client: string; state: "needs-you" | "late" | "waiting" };

export const WAITING: readonly Waiting[] = [
  { id: "w1", what: "Offerte goedkeuren", client: "Bakker Installatietechniek", state: "late" },
  { id: "w2", what: "Contract tekenen", client: "Hendriks Logistiek", state: "needs-you" },
  { id: "w3", what: "Ontwerp beoordelen", client: "Studio Noord", state: "needs-you" },
  { id: "w4", what: "Factuur controleren", client: "Bos Interieur", state: "late" },
  { id: "w5", what: "Planning bevestigen", client: "Van Dijk Bouw", state: "needs-you" },
  { id: "w6", what: "Gegevens aanleveren", client: "Smit en Co Accountants", state: "waiting" },
];

// ---------------------------------------------------------------------------
// Agenda
// ---------------------------------------------------------------------------

export const PEOPLE = [
  { id: "sanne", name: "Sanne Jansen" },
  { id: "peter", name: "Peter van Dijk" },
  { id: "fleur", name: "Fleur Mulder" },
] as const;

export type Appointment = { id: string; title: string; start: Date; end: Date; people: readonly string[] };

type Slot = { day: number; from: [number, number]; to: [number, number]; title: string; people: readonly string[]; every?: number };

const ALL = ["sanne", "peter", "fleur"];

// One week as it repeats (day 0 is Monday). `every` thins a slot out: it shows when the week number is a multiple of it.
const WEEK: readonly Slot[] = [
  { day: 0, from: [9, 0], to: [9, 30], title: "Weekstart", people: ALL },
  { day: 0, from: [10, 0], to: [11, 30], title: "Klantgesprek Bakker", people: ["sanne", "peter"] },
  { day: 0, from: [10, 30], to: [11, 0], title: "Leverancier bellen", people: ["fleur"] },
  { day: 0, from: [14, 0], to: [15, 0], title: "Offerte doornemen", people: ["peter"] },
  { day: 1, from: [9, 30], to: [10, 30], title: "Sprintplanning", people: ALL },
  { day: 1, from: [13, 0], to: [14, 0], title: "Lunch Studio Noord", people: ["sanne"], every: 2 },
  { day: 1, from: [15, 0], to: [16, 30], title: "Ontwerpreview", people: ["fleur", "sanne"] },
  // Past midnight: an hour past 24 is the next day, so this one shows on Tuesday evening and again on Wednesday morning.
  { day: 1, from: [18, 0], to: [34, 0], title: "Servermigratie", people: ["peter"] },
  { day: 2, from: [11, 0], to: [12, 0], title: "Intake nieuwe klant", people: ["peter", "fleur"] },
  { day: 2, from: [11, 30], to: [12, 30], title: "Boekhouder", people: ["sanne"], every: 2 },
  { day: 2, from: [16, 0], to: [16, 30], title: "Terugbellen Visser", people: ["peter"] },
  { day: 3, from: [9, 0], to: [12, 0], title: "Workshop onboarding", people: ALL, every: 2 },
  { day: 3, from: [14, 0], to: [15, 30], title: "Demo voor gemeente", people: ["sanne", "peter"] },
  { day: 4, from: [10, 0], to: [10, 45], title: "Terugblik", people: ALL },
  { day: 4, from: [13, 30], to: [14, 30], title: "Planning eerste kwartaal", people: ["fleur", "peter"] },
  { day: 4, from: [15, 30], to: [17, 0], title: "Vrijdagborrel", people: ALL },
  { day: 5, from: [8, 30], to: [10, 30], title: "Kraam opbouwen", people: ["fleur", "peter"] },
  { day: 5, from: [11, 0], to: [13, 0], title: "Kerstmarkt Utrecht", people: ["fleur"] },
  { day: 5, from: [15, 30], to: [17, 0], title: "Kassa afrekenen", people: ["fleur", "sanne"] },
];

const STRESS_WEEK: readonly Slot[] = [
  ...WEEK,
  { day: 0, from: [10, 15], to: [11, 15], title: "Intake leverancier", people: ["peter", "fleur"] },
  { day: 0, from: [10, 45], to: [11, 45], title: "Budgetoverleg", people: ["sanne"] },
  { day: 1, from: [9, 45], to: [10, 15], title: "Korte check", people: ["fleur"] },
  { day: 1, from: [10, 0], to: [11, 0], title: "Klantbezoek Hendriks", people: ["sanne", "peter"] },
  { day: 2, from: [11, 15], to: [12, 15], title: "Contractbespreking", people: ["peter"] },
  { day: 2, from: [13, 0], to: [14, 30], title: "Werkessie roadmap", people: ALL },
  { day: 3, from: [9, 30], to: [10, 30], title: "Interview kandidaat", people: ["fleur"] },
  { day: 3, from: [10, 0], to: [11, 0], title: "Telefoon bank", people: ["sanne"] },
  { day: 4, from: [10, 15], to: [11, 0], title: "Voorbereiding borrel", people: ["fleur"] },
  { day: 4, from: [16, 0], to: [17, 30], title: "Afscheid stagiair", people: ["sanne", "peter"] },
];

// The demo window is mid November to mid January, when Amsterdam is one hour ahead of UTC.
const MONDAY = Date.UTC(2026, 11, 14);
const LOCAL_AHEAD = HOUR;
const at = (week: number, d: number, [h, m]: [number, number]) => new Date(MONDAY + (week * 7 + d) * DAY + h * HOUR + m * MIN - LOCAL_AHEAD);

const expand = (slots: readonly Slot[], weeks: number): Appointment[] =>
  Array.from({ length: weeks * 2 + 1 }, (_, i) => i - weeks).flatMap((w) =>
    slots
      .filter((s) => !s.every || Math.abs(w) % s.every === 0)
      .map((s, i) => ({ id: `e${w}-${s.day}-${i}`, title: s.title, start: at(w, s.day, s.from), end: at(w, s.day, s.to), people: s.people })),
  );

export const APPOINTMENTS: readonly Appointment[] = expand(WEEK, 4);
export const STRESS_APPOINTMENTS: readonly Appointment[] = expand(STRESS_WEEK, 4);
