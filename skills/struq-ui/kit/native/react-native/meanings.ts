// struq-ui native kit (React Native): meanings.ts
// Implements D-013 (one registry: every status has one glyph, tone, word and slot), D-014 (healthy is quiet), D-015 (unknown is a
// meaning) and D-029 (a glyph in a solid tone plus the word, never colour alone). The same data as kit/meanings.ts, the kit
// meanings only; an app adds its own through createRegistry({ ...kitMeanings, ... }) and passes the registry to StruqThemeProvider.

export type Tone = "neutral" | "ok" | "warn" | "danger" | "info" | "accent" | "muted";
export type Locale = "nl" | "en";
export type Words = { nl: string; en: string };

/** Inline status shapes drawn in code by glyphs.tsx (D-204). Every other glyph name is a drawing from glyph-data.ts. */
export const SHAPE_GLYPHS = ["needs-you", "waiting", "working", "paused", "live", "unknown"] as const;
export type ShapeGlyphName = (typeof SHAPE_GLYPHS)[number];
export type GlyphName = ShapeGlyphName | (string & {});

export type Meaning = {
  kind: "status" | "action" | "entity" | "place";
  glyph: GlyphName;
  tone: Tone;
  word: Words;
  sr: Words;
  /** Healthy is quiet: only the screen reader word is drawn (D-014). */
  quiet?: true;
};

export const kitMeanings = {
  "needs-you": { kind: "status", glyph: "needs-you", tone: "accent", word: { nl: "Aan jou", en: "Yours" }, sr: { nl: "Wacht op jouw besluit", en: "Waiting for your decision" } },
  waiting: { kind: "status", glyph: "waiting", tone: "warn", word: { nl: "Wacht", en: "Waiting" }, sr: { nl: "Wacht op iemand anders", en: "Waiting for someone else" } },
  working: { kind: "status", glyph: "working", tone: "info", word: { nl: "Bezig", en: "Working" }, sr: { nl: "Er wordt aan gewerkt", en: "Work is under way" } },
  paused: { kind: "status", glyph: "paused", tone: "muted", word: { nl: "Gepauzeerd", en: "Paused" }, sr: { nl: "Gepauzeerd door jou", en: "Paused by you" } },
  live: { kind: "status", glyph: "live", tone: "accent", word: { nl: "Live", en: "Live" }, sr: { nl: "Wordt live bijgewerkt", en: "Updating live" } },
  done: { kind: "status", glyph: "done", tone: "ok", word: { nl: "Klaar", en: "Done" }, sr: { nl: "Afgerond", en: "Completed" } },
  healthy: { kind: "status", glyph: "check", tone: "ok", word: { nl: "Op schema", en: "On track" }, sr: { nl: "Op schema", en: "On track" }, quiet: true },
  stale: { kind: "status", glyph: "history", tone: "muted", word: { nl: "Verouderd", en: "Stale" }, sr: { nl: "De gegevens zijn verouderd", en: "The data is stale" } },
  loading: { kind: "status", glyph: "loader", tone: "muted", word: { nl: "Laden", en: "Loading" }, sr: { nl: "De gegevens worden geladen", en: "The data is loading" } },
  polled: { kind: "status", glyph: "clock", tone: "neutral", word: { nl: "Bijgewerkt", en: "Updated" }, sr: { nl: "Gegevens worden periodiek opgehaald", en: "Data is fetched periodically" } },
  late: { kind: "status", glyph: "warning", tone: "warn", word: { nl: "Te laat", en: "Late" }, sr: { nl: "Later dan afgesproken", en: "Later than agreed" } },
  failed: { kind: "status", glyph: "error", tone: "danger", word: { nl: "Mislukt", en: "Failed" }, sr: { nl: "Dit is mislukt", en: "This failed" } },
  // Threshold words are about a number, never about timing (KpiTile `status`).
  "over-warn": { kind: "status", glyph: "warning", tone: "warn", word: { nl: "Boven grens", en: "Over the line" }, sr: { nl: "Boven de waarschuwingsgrens", en: "Past the warning line" } },
  "over-limit": { kind: "status", glyph: "error", tone: "danger", word: { nl: "Boven limiet", en: "Over the limit" }, sr: { nl: "Boven de kritieke grens", en: "Past the critical line" } },
  info: { kind: "status", glyph: "info", tone: "info", word: { nl: "Info", en: "Info" }, sr: { nl: "Ter informatie", en: "For your information" } },
  unknown: { kind: "status", glyph: "unknown", tone: "muted", word: { nl: "Geen meting", en: "No reading" }, sr: { nl: "Er is nog geen meting", en: "No reading yet" } },
  empty: { kind: "status", glyph: "inbox", tone: "muted", word: { nl: "Leeg", en: "Empty" }, sr: { nl: "Hier staat nog niets", en: "Nothing here yet" } },
  unreachable: { kind: "status", glyph: "offline", tone: "warn", word: { nl: "Geen verbinding", en: "Offline" }, sr: { nl: "De server is niet bereikbaar", en: "The server is unreachable" } },
  unauthorised: { kind: "status", glyph: "lock", tone: "warn", word: { nl: "Geen toegang", en: "No access" }, sr: { nl: "Je hebt hier geen toegang", en: "You do not have access" } },
  rejected: { kind: "status", glyph: "blocked", tone: "danger", word: { nl: "Geweigerd", en: "Rejected" }, sr: { nl: "De server weigerde dit", en: "The server rejected this" } },
  hold: { kind: "action", glyph: "timer", tone: "neutral", word: { nl: "Vasthouden", en: "Hold" }, sr: { nl: "Houd ingedrukt", en: "Press and hold" } },
  delete: { kind: "action", glyph: "delete", tone: "neutral", word: { nl: "Verwijderen", en: "Delete" }, sr: { nl: "Verwijder dit item", en: "Delete this item" } },
  retry: { kind: "action", glyph: "retry", tone: "neutral", word: { nl: "Opnieuw proberen", en: "Try again" }, sr: { nl: "Probeer het opnieuw", en: "Try again" } },
  undo: { kind: "action", glyph: "undo", tone: "neutral", word: { nl: "Ongedaan maken", en: "Undo" }, sr: { nl: "Maak dit ongedaan", en: "Undo this" } },
  close: { kind: "action", glyph: "close", tone: "neutral", word: { nl: "Sluiten", en: "Close" }, sr: { nl: "Sluit dit paneel", en: "Close this panel" } },
} as const satisfies Record<string, Meaning>;

export type KitMeaningId = keyof typeof kitMeanings;

export type Registry<T extends Record<string, Meaning>> = {
  meanings: T;
  /** An unregistered id throws in development and renders `unknown` in production with a console report (D-013). */
  get(id: keyof T & string): Meaning;
};

export function createRegistry<T extends Record<string, Meaning>>(meanings: T): Registry<T> {
  const reported = new Set<string>();
  return {
    meanings,
    get(id) {
      const m = (meanings as Record<string, Meaning>)[id];
      if (m) return m;
      if (__DEV__) throw new Error(`Meaning "${id}" is not in the registry (D-013).`);
      if (!reported.has(id)) {
        reported.add(id);
        console.error(`[meanings] unknown id "${id}", rendering unknown`);
      }
      return kitMeanings.unknown;
    },
  };
}

export const defaultRegistry = createRegistry(kitMeanings);
