// The nav registry (D-103): one list feeds the sidebar, the tab bar and the palette. A place is derived from its
// meaning in the registry, so icon and label are declared once. Only Overzicht can carry the needs-you badge (D-195).
import type { Place } from "@kit/components";
import { meanings } from "./registry";

type PlaceId = "overview" | "inbox" | "clients" | "agenda" | "revenue" | "conversation" | "signin" | "settings" | "components";

const place = (id: PlaceId, to: string, group: Place["group"], extra: Partial<Place> = {}): Place => {
  const m = meanings[`place-${id}` as const];
  return { id, to, label: m.word.nl, icon: m.glyph, group, ...extra };
};

export const buildPlaces = (needsYou: number): Place[] => [
  place("overview", "/", "main", { keywords: ["gezondheid", "waarschuwingen", "latentie", "fouten"], hint: "Gezondheid van de checkout", needsYou: needsYou || undefined }),
  place("inbox", "/inbox", "main", { keywords: ["mail", "berichten", "lezen", "postvak"], hint: "Berichten lezen en beantwoorden" }),
  place("clients", "/klanten", "main", { keywords: ["bedrijven", "relaties", "contacten", "kaarten"], hint: "Klanten als kaarten" }),
  place("agenda", "/agenda", "main", { keywords: ["week", "afspraken", "kalender", "planning"], hint: "Een week aan afspraken" }),
  place("revenue", "/omzet", "main", { keywords: ["mrr", "groei", "kanalen", "cohort"], hint: "Terugkerende omzet en groei" }),
  place("conversation", "/gesprek", "main", { keywords: ["chat", "document", "kasstroom", "concept"], hint: "Een gesprek naast een document" }),
  place("settings", "/instellingen", "main", { keywords: ["voorkeuren", "paneel", "thema", "meldingen"], hint: "Panelen bouwen en voorkeuren" }),
  place("signin", "/inloggen", "tools", { tab: false, keywords: ["login", "aanmelden", "wachtwoord", "code", "account"], hint: "Inloggen, aanmelden en de onthulling" }),
  place("components", "/componenten", "tools", { tab: false, keywords: ["knoppen", "grafieken", "formulieren"], hint: "Alle onderdelen van de kit" }),
];
