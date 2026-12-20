// struq-ui kit: components/desktop/patternsCopy.ts
// The words the three back office patterns print themselves (D-269): the reader, the entity cards and the week agenda. nl first, the same
// shape as desktop/copy.ts. Buttons and menu items use the infinitive in Dutch, hints use the je-form, no dashes and no exclamation
// marks (D-141). Kept apart from desktop/copy.ts so a pattern can change its words without touching the list layer.

import type { Locale } from "../../meanings";

export type PatternStrings = {
  // Reader
  readerSources: string;
  readerPickSource: string;
  readerSearch: string;
  readerSearchPlaceholder: string;
  readerSearchClear: string;
  readerPane: string;
  readerToolbar: string;
  readerBack: (name: string) => string;
  readerEmptyTitle: string;
  /** One line that names the shortcut. */
  readerEmptyLine: string;
  readerManyLine: string;
  readerUnread: string;
  readerResize: string;
  readerAttachment: string;
  // Entity cards
  cardsOpenHint: string;
  cardsActions: string;
  // Week agenda
  agendaPrev: string;
  agendaNext: string;
  agendaPrevDay: string;
  agendaNextDay: string;
  agendaToday: string;
  agendaPeople: string;
  agendaAll: string;
  agendaDays: string;
  agendaGrid: string;
  agendaEmpty: string;
  agendaTo: string;
  agendaNow: (time: string) => string;
  /** "Week 51, 14 dec tot 20 dec". */
  agendaWeek: (n: number, from: string, to: string) => string;
  agendaMore: (n: number) => string;
};

export const patternsCopy: Record<Locale, PatternStrings> = {
  nl: {
    readerSources: "Bronnen",
    readerPickSource: "Bron kiezen",
    readerSearch: "Berichten zoeken",
    readerSearchPlaceholder: "Zoeken",
    readerSearchClear: "Zoekopdracht wissen",
    readerPane: "Bericht",
    readerToolbar: "Acties voor het bericht",
    readerBack: (name) => `Terug naar ${name}`,
    readerEmptyTitle: "Kies een bericht",
    readerEmptyLine: "Druk op Enter om het geselecteerde bericht te lezen",
    readerManyLine: "Kies één bericht om het te lezen",
    readerUnread: "Ongelezen",
    readerResize: "Breedte van de lijst aanpassen",
    readerAttachment: "Met bijlage",
    cardsOpenHint: "Druk op Enter om te openen",
    cardsActions: "Acties",
    agendaPrev: "Vorige week",
    agendaNext: "Volgende week",
    agendaPrevDay: "Vorige dag",
    agendaNextDay: "Volgende dag",
    agendaToday: "Vandaag",
    agendaPeople: "Persoon",
    agendaAll: "Samen",
    agendaDays: "Dag kiezen",
    agendaGrid: "Agenda",
    agendaEmpty: "Geen afspraken",
    agendaTo: "tot",
    agendaNow: (time) => `Nu, ${time}`,
    agendaWeek: (n, from, to) => `Week ${n}, ${from} tot ${to}`,
    agendaMore: (n) => `Nog ${n}`,
  },
  en: {
    readerSources: "Sources",
    readerPickSource: "Choose a source",
    readerSearch: "Search messages",
    readerSearchPlaceholder: "Search",
    readerSearchClear: "Clear search",
    readerPane: "Message",
    readerToolbar: "Actions for the message",
    readerBack: (name) => `Back to ${name}`,
    readerEmptyTitle: "Pick a message",
    readerEmptyLine: "Press Enter to read the selected message",
    readerManyLine: "Pick one message to read it",
    readerUnread: "Unread",
    readerResize: "Resize the list",
    readerAttachment: "Has an attachment",
    cardsOpenHint: "Press Enter to open",
    cardsActions: "Actions",
    agendaPrev: "Previous week",
    agendaNext: "Next week",
    agendaPrevDay: "Previous day",
    agendaNextDay: "Next day",
    agendaToday: "Today",
    agendaPeople: "Person",
    agendaAll: "Together",
    agendaDays: "Pick a day",
    agendaGrid: "Agenda",
    agendaEmpty: "No appointments",
    agendaTo: "to",
    agendaNow: (time) => `Now, ${time}`,
    agendaWeek: (n, from, to) => `Week ${n}, ${from} to ${to}`,
    agendaMore: (n) => `${n} more`,
  },
};
