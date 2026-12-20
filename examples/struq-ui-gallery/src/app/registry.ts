// The gallery's own registry: the kit meanings plus the places and metric entities of the three screens (D-013,
// D-103, D-211). Every screen reads glyphs and words from here; nothing is typed twice. Places carry kind "place"
// and the slot "nav"; the nav registry in places.ts is derived from them, so the sidebar, the tab bar and the
// palette can never disagree.
import { isDev } from "@kit/env";
import { createRegistry, defineMeanings, kitMeanings } from "@kit/meanings";

export const meanings = defineMeanings({
  ...kitMeanings,
  "place-overview": { kind: "place", glyph: "gauge", tone: "neutral", word: { nl: "Overzicht", en: "Overview" }, sr: { nl: "Ga naar het overzicht", en: "Go to the overview" }, slot: "nav" },
  "place-revenue": { kind: "place", glyph: "euro", tone: "neutral", word: { nl: "Omzet", en: "Revenue" }, sr: { nl: "Ga naar de omzet", en: "Go to revenue" }, slot: "nav" },
  "place-settings": { kind: "place", glyph: "settings", tone: "neutral", word: { nl: "Instellingen", en: "Settings" }, sr: { nl: "Ga naar de instellingen", en: "Go to settings" }, slot: "nav" },
  "place-inbox": { kind: "place", glyph: "inbox", tone: "neutral", word: { nl: "Inbox", en: "Inbox" }, sr: { nl: "Ga naar de inbox", en: "Go to the inbox" }, slot: "nav" },
  "place-clients": { kind: "place", glyph: "company", tone: "neutral", word: { nl: "Klanten", en: "Clients" }, sr: { nl: "Ga naar de klanten", en: "Go to the clients" }, slot: "nav" },
  "place-agenda": { kind: "place", glyph: "calendar", tone: "neutral", word: { nl: "Agenda", en: "Agenda" }, sr: { nl: "Ga naar de agenda", en: "Go to the agenda" }, slot: "nav" },
  "place-signin": { kind: "place", glyph: "key", tone: "neutral", word: { nl: "Inloggen", en: "Sign in" }, sr: { nl: "Ga naar het inloggen", en: "Go to sign in" }, slot: "nav" },
  "place-components": { kind: "place", glyph: "layers", tone: "neutral", word: { nl: "Componenten", en: "Components" }, sr: { nl: "Ga naar de componenten", en: "Go to the components" }, slot: "nav" },
  // Metric entities: the glyph a KPI label carries (D-221).
  "metric-errors": { kind: "entity", glyph: "bug", tone: "neutral", word: { nl: "Fouten", en: "Errors" }, sr: { nl: "Foutpercentage", en: "Error rate" }, slot: "lead" },
  "metric-latency": { kind: "entity", glyph: "timer", tone: "neutral", word: { nl: "Latentie", en: "Latency" }, sr: { nl: "Latentie", en: "Latency" }, slot: "lead" },
  "metric-traffic": { kind: "entity", glyph: "analytics", tone: "neutral", word: { nl: "Verkeer", en: "Traffic" }, sr: { nl: "Verzoeken per seconde", en: "Requests per second" }, slot: "lead" },
  "metric-alerts": { kind: "entity", glyph: "bell", tone: "neutral", word: { nl: "Waarschuwingen", en: "Alerts" }, sr: { nl: "Openstaande waarschuwingen", en: "Open alerts" }, slot: "lead" },
  "metric-mrr": { kind: "entity", glyph: "euro", tone: "neutral", word: { nl: "Maandomzet", en: "Monthly revenue" }, sr: { nl: "Maandelijks terugkerende omzet", en: "Monthly recurring revenue" }, slot: "lead" },
  "metric-net-new": { kind: "entity", glyph: "trend", tone: "neutral", word: { nl: "Nieuw", en: "Net new" }, sr: { nl: "Netto nieuwe omzet", en: "Net new revenue" }, slot: "lead" },
  "metric-churn": { kind: "entity", glyph: "customer", tone: "neutral", word: { nl: "Verloop", en: "Churn" }, sr: { nl: "Verloop van klanten", en: "Customer churn" }, slot: "lead" },
  "metric-arpu": { kind: "entity", glyph: "receipt", tone: "neutral", word: { nl: "Per klant", en: "Per customer" }, sr: { nl: "Gemiddelde omzet per klant", en: "Average revenue per customer" }, slot: "lead" },
  "place-conversation": { kind: "place", glyph: "chat", tone: "neutral", word: { nl: "Gesprek", en: "Conversation" }, sr: { nl: "Ga naar het gesprek", en: "Go to the conversation" }, slot: "nav" },
  "metric-receivables": { kind: "entity", glyph: "receipt", tone: "neutral", word: { nl: "Openstaand", en: "Outstanding" }, sr: { nl: "Openstaande facturen", en: "Outstanding invoices" }, slot: "lead" },
  "metric-term": { kind: "entity", glyph: "timer", tone: "neutral", word: { nl: "Betaaltermijn", en: "Payment term" }, sr: { nl: "Gemiddelde betaaltermijn", en: "Average payment term" }, slot: "lead" },
  "metric-overdue": { kind: "entity", glyph: "calendar", tone: "neutral", word: { nl: "Achterstallig", en: "Overdue" }, sr: { nl: "Facturen langer dan 30 dagen open", en: "Invoices open longer than 30 days" }, slot: "lead" },
  "metric-variance": { kind: "entity", glyph: "trend", tone: "neutral", word: { nl: "Afwijking", en: "Variance" }, sr: { nl: "Afwijking van de prognose", en: "Variance against the forecast" }, slot: "lead" },
  "panel-item": { kind: "entity", glyph: "layers", tone: "neutral", word: { nl: "Paneel", en: "Panel" }, sr: { nl: "Een paneel", en: "A panel" }, slot: "lead" },
});

export const registry = createRegistry(meanings);

// A broken registry throws at startup in development, so no gate has to remember to call validate() (D-211). KpiBand's
// status needs `late` and `failed`, which the kit meanings define.
if (isDev) {
  const problems = registry.validate();
  for (const id of ["late", "failed"] as const) if (!(id in meanings)) problems.push(`missing meaning "${id}"`);
  if (problems.length) throw new Error(`Registry: ${problems.join("; ")}`);
}
export type MeaningId = keyof typeof meanings;
/** The glyph a meaning declares. */
export const glyphOf = (id: MeaningId) => meanings[id].glyph;
