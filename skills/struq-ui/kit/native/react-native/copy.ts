// struq-ui native kit (React Native): copy.ts
// The words the kit components print themselves, nl first (D-143, D-174). The same strings as kit/components/copy.ts, only the
// ones the native kit prints. No dashes, no exclamation marks (D-141).

import type { Locale } from "./meanings";

export type Strings = {
  close: string;
  undo: string;
  retry: string;
  holdHint: string;
  confirmVerb: string;
  cancel: string;
  back: string;
  cannotUndo: string;
  andMore: (n: number) => string;
  affected: string;
  grabber: string;
  discardCause: string;
  discard: string;
  keepEditing: string;
  noReading: string;
};

export const copy: Record<Locale, Strings> = {
  nl: {
    close: "Sluiten",
    undo: "Ongedaan maken",
    retry: "Opnieuw proberen",
    holdHint: "Houd ingedrukt",
    confirmVerb: "Bevestigen",
    cancel: "Annuleren",
    back: "Terug",
    cannotUndo: "Dit kan niet ongedaan worden gemaakt.",
    andMore: (n) => `en ${n} meer`,
    affected: "Dit gaat mee",
    grabber: "Sleep om te sluiten",
    discardCause: "Wijzigingen gaan verloren",
    discard: "Weggooien",
    keepEditing: "Verder bewerken",
    noReading: "Geen meting",
  },
  en: {
    close: "Close",
    undo: "Undo",
    retry: "Try again",
    holdHint: "Press and hold",
    confirmVerb: "Confirm",
    cancel: "Cancel",
    back: "Back",
    cannotUndo: "This cannot be undone.",
    andMore: (n) => `and ${n} more`,
    affected: "Goes with it",
    grabber: "Drag to close",
    discardCause: "Changes will be lost",
    discard: "Discard",
    keepEditing: "Keep editing",
    noReading: "No reading",
  },
};

/**
 * The dismiss twin of a confirm button (D-141, D-261). It reads "Annuleren" ("Cancel"), except when the confirm verb itself is
 * annuleren or cancel ("Bestelling annuleren"): then it reads "Terug" ("Back"), so the two buttons never share a word that means
 * the opposite.
 */
export function dismissLabel(confirm: string, locale: Locale = "nl"): string {
  const s = copy[locale];
  return /(^|\s)(annuleren|cancel)$/i.test(confirm.trim()) ? s.back : s.cancel;
}
