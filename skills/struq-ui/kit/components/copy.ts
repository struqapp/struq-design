// struq-ui kit: components/copy.ts
// The words the kit components print themselves, nl first (D-143, D-174). Buttons use the infinitive in Dutch and the
// imperative in English; hints and tooltips use the je-form imperative. No dashes, no exclamation marks (D-141).

import type { Locale } from "../meanings";

type Strings = {
  close: string;
  undo: string;
  retry: string;
  open: string;
  holdHint: string;
  pauseLive: string;
  resumeLive: string;
  paused: string;
  loading: string;
  stale: string;
  discardCause: string;
  discard: string;
  keepEditing: string;
  grabber: string;
  more: (n: number, noun: string) => string;
  notifications: string;
  confirmVerb: string;
  cancel: string;
  // Shell
  skipToContent: string;
  mainNav: string;
  navCollapse: string;
  navExpand: string;
  menu: string;
  moreTab: string;
  moreSheetTitle: string;
  needsYou: (n: number) => string;
  search: string;
  // Palette and keys
  paletteTitle: string;
  palettePlaceholder: string;
  paletteEmpty: string;
  paletteResults: (n: number) => string;
  keysTitle: string;
  keysEscape: string;
  keysArrows: string;
  // Filters
  all: string;
  filtersClear: string;
  done: string;
  results: (n: number) => string;
  // Wizard and rows
  progress: string;
  stepOf: (n: number, total: number) => string;
  lastStep: string;
  next: (name: string) => string;
  back: string;
  skip: string;
  optional: string;
  finish: string;
  rowActions: string;
  notSaved: string;
  // Charts
  noReading: string;
  partial: string;
  previous: string;
  breach: string;
  // Split view, object header, conversation, capacity (rev 4)
  other: string;
  paneHide: (noun: string) => string;
  paneShow: (noun: string) => string;
  thread: string;
  composerSend: string;
  composerSendDisabled: string;
  composerVoice: string;
  limit: (value: string) => string;
  paceMark: (share: string) => string;
  objectVersions: string;
  actionsFor: string;
  // Confirm takeover and settings rows (D-267, D-268)
  cannotUndo: string;
  andMore: (n: number) => string;
  affected: string;
  save: string;
  nothingChanged: string;
  failed: string;
};

export const copy: Record<Locale, Strings> = {
  nl: {
    close: "Sluiten",
    undo: "Ongedaan maken",
    retry: "Opnieuw proberen",
    open: "Openen",
    holdHint: "Houd ingedrukt",
    pauseLive: "Updates pauzeren",
    resumeLive: "Updates hervatten",
    paused: "Gepauzeerd",
    loading: "Laden",
    stale: "Verouderd",
    discardCause: "Wijzigingen gaan verloren",
    discard: "Weggooien",
    keepEditing: "Verder bewerken",
    grabber: "Sleep om te sluiten",
    more: (n, noun) => `Nog ${n} ${noun}`,
    notifications: "Meldingen",
    confirmVerb: "Bevestigen",
    cancel: "Annuleren",
    skipToContent: "Naar inhoud",
    mainNav: "Hoofdmenu",
    navCollapse: "Zijbalk inklappen",
    navExpand: "Zijbalk uitklappen",
    menu: "Menu",
    moreTab: "Meer",
    moreSheetTitle: "Meer",
    needsYou: (n) => (n === 1 ? "1 wacht op jou" : `${n} wachten op jou`),
    search: "Zoeken",
    paletteTitle: "Opdrachten",
    palettePlaceholder: "Zoek een plek of opdracht",
    paletteEmpty: "Niets gevonden",
    paletteResults: (n) => (n === 1 ? "1 resultaat" : `${n} resultaten`),
    keysTitle: "Sneltoetsen",
    keysEscape: "Een laag terug",
    keysArrows: "Door lijsten bladeren",
    all: "Alle",
    filtersClear: "Filters wissen",
    done: "Klaar",
    results: (n) => (n === 1 ? "1 resultaat" : `${n} resultaten`),
    progress: "Voortgang",
    stepOf: (n, total) => `Stap ${n} van ${total}`,
    lastStep: "Laatste stap",
    next: (name) => `Volgende: ${name}`,
    back: "Terug",
    skip: "Overslaan",
    optional: "Optioneel",
    finish: "Klaar",
    rowActions: "Acties",
    notSaved: "Niet opgeslagen.",
    noReading: "Geen meting",
    partial: "deels",
    previous: "Vorige periode",
    breach: "Over de grens",
    other: "Overig",
    paneHide: (noun) => `${noun} verbergen`,
    paneShow: (noun) => `${noun} tonen`,
    thread: "Gesprek",
    composerSend: "Bericht versturen",
    composerSendDisabled: "Typ eerst een bericht",
    composerVoice: "Inspreken",
    limit: (value) => `Limiet ${value}`,
    paceMark: (share) => `Verwacht tot nu toe: ${share}`,
    objectVersions: "Versies",
    actionsFor: "Acties",
    cannotUndo: "Dit kan niet ongedaan worden gemaakt.",
    andMore: (n) => `en ${n} meer`,
    affected: "Dit gaat mee",
    save: "Opslaan",
    nothingChanged: "Nog niets gewijzigd",
    failed: "Mislukt",
  },
  en: {
    close: "Close",
    undo: "Undo",
    retry: "Try again",
    open: "Open",
    holdHint: "Press and hold",
    pauseLive: "Pause updates",
    resumeLive: "Resume updates",
    paused: "Paused",
    loading: "Loading",
    stale: "Stale",
    discardCause: "Changes will be lost",
    discard: "Discard",
    keepEditing: "Keep editing",
    grabber: "Drag to close",
    more: (n, noun) => `${n} more ${noun}`,
    notifications: "Notifications",
    confirmVerb: "Confirm",
    cancel: "Cancel",
    skipToContent: "Skip to content",
    mainNav: "Main menu",
    navCollapse: "Collapse sidebar",
    navExpand: "Expand sidebar",
    menu: "Menu",
    moreTab: "More",
    moreSheetTitle: "More",
    needsYou: (n) => (n === 1 ? "1 needs you" : `${n} need you`),
    search: "Search",
    paletteTitle: "Commands",
    palettePlaceholder: "Find a place or command",
    paletteEmpty: "Nothing found",
    paletteResults: (n) => (n === 1 ? "1 result" : `${n} results`),
    keysTitle: "Shortcuts",
    keysEscape: "Back one layer",
    keysArrows: "Move through lists",
    all: "All",
    filtersClear: "Clear filters",
    done: "Done",
    results: (n) => (n === 1 ? "1 result" : `${n} results`),
    progress: "Progress",
    stepOf: (n, total) => `Step ${n} of ${total}`,
    lastStep: "Last step",
    next: (name) => `Next: ${name}`,
    back: "Back",
    skip: "Skip",
    optional: "Optional",
    finish: "Done",
    rowActions: "Actions",
    notSaved: "Not saved.",
    noReading: "No reading",
    partial: "partial",
    previous: "Previous period",
    breach: "Over the limit",
    other: "Other",
    paneHide: (noun) => `Hide ${noun}`,
    paneShow: (noun) => `Show ${noun}`,
    thread: "Conversation",
    composerSend: "Send message",
    composerSendDisabled: "Type a message first",
    composerVoice: "Dictate",
    limit: (value) => `Limit ${value}`,
    paceMark: (share) => `Expected so far: ${share}`,
    objectVersions: "Versions",
    actionsFor: "Actions",
    cannotUndo: "This cannot be undone.",
    andMore: (n) => `and ${n} more`,
    affected: "Goes with it",
    save: "Save",
    nothingChanged: "Nothing changed yet",
    failed: "Failed",
  },
};

/**
 * The dismiss twin of a confirm button (D-141, D-261). It reads "Annuleren" ("Cancel"), except when the confirm verb
 * itself is annuleren or cancel ("Bestelling annuleren"): then it reads "Terug" ("Back"), so the two buttons never share
 * a word that means opposite things.
 */
export function dismissLabel(confirm: string, locale: Locale = "nl"): string {
  const s = copy[locale];
  return /(^|\s)(annuleren|cancel)$/i.test(confirm.trim()) ? s.back : s.cancel;
}
