// struq-ui kit: components/desktop/copy.ts
// The words the desktop layer prints itself, nl first, the same shape as components/copy.ts (D-143, D-174). Menu items
// and buttons use the infinitive in Dutch and the imperative in English; hints use the je-form. No dashes, no
// exclamation marks (D-141). Kept apart from components/copy.ts so the layer travels as one folder (D-255).

import type { Locale } from "../../meanings";

export type DesktopStrings = {
  // Help sheet groups (D-128, D-255)
  groupGeneral: string;
  groupLists: string;
  groupScreen: string;
  /** The built-in verb of a list with an inspector: Enter and a double click. */
  open: string;
  // Why an action is off (D-216)
  needsOne: string;
  needsSome: string;
  // List
  listLabel: string;
  selectedCount: (n: number) => string;
  clearSelection: string;
  rowActions: string;
  moreActions: string;
  bulkActions: string;
  emptyList: string;
  // Inspector
  inspectorNoun: string;
  inspectorEmpty: string;
  inspectorMany: (n: number, noun?: string) => string;
  inspectorResize: string;
  inspectorClose: string;
  // Toolbar
  toolbarLabel: string;
  count: (n: number, one: string, other: string) => string;
  moreItems: (n: number, noun?: string) => string;
  selectAll: string;
  selectNone: string;
  filtersMenu: string;
  /** The small label over a group of menu items (D-260), in the fixed order of ACTION_SECTIONS. */
  menuGroups: Record<"open" | "create" | "edit" | "move" | "send" | "copy", string>;
  // Quick actions at a row's end (D-260)
  quickActions: string;
  // Context above a list (D-260)
  contextLabel: string;
  // Record page (D-260)
  recordTabs: string;
  recordFacts: string;
  recordPager: string;
  recordPrev: string;
  recordNext: string;
  /** Why a step is off at either end of the list (D-216). */
  recordFirst: string;
  recordLast: string;
  recordMore: string;
  /** "3 van 47", with the scope ("in Bezig") when the list was filtered. */
  pagerOf: (n: number, total: number, scope?: string) => string;
};

export const desktopCopy: Record<Locale, DesktopStrings> = {
  nl: {
    groupGeneral: "Algemeen",
    groupLists: "Lijsten",
    groupScreen: "Dit scherm",
    open: "Openen",
    needsOne: "Kies één item",
    needsSome: "Kies eerst een item",
    listLabel: "Lijst",
    selectedCount: (n) => `${n} geselecteerd`,
    clearSelection: "Selectie wissen",
    rowActions: "Acties",
    moreActions: "Meer acties",
    bulkActions: "Acties voor de selectie",
    emptyList: "Hier staat nog niets",
    inspectorNoun: "Details",
    inspectorEmpty: "Kies een item om de details te zien",
    inspectorMany: (n, noun) => `${n} ${noun ?? "items"} geselecteerd`,
    inspectorResize: "Breedte van de details aanpassen",
    inspectorClose: "Details sluiten",
    toolbarLabel: "Werkbalk",
    count: (n, one, other) => `${n} ${n === 1 ? one : other}`,
    moreItems: (n, noun) => `Nog ${n} ${noun ?? "items"}`,
    selectAll: "Alles selecteren",
    selectNone: "Selectie wissen",
    filtersMenu: "Filters",
    menuGroups: { open: "Openen", create: "Maken", edit: "Bewerken", move: "Verplaatsen", send: "Versturen", copy: "Kopiëren" },
    quickActions: "Snelle acties",
    contextLabel: "Overzicht van de lijst",
    recordTabs: "Weergave",
    recordFacts: "Kerngegevens",
    recordPager: "Blader door de lijst",
    recordPrev: "Vorige",
    recordNext: "Volgende",
    recordFirst: "Dit is de eerste in de lijst",
    recordLast: "Dit is de laatste in de lijst",
    recordMore: "Meer acties",
    pagerOf: (n, total, scope) => `${n} van ${total}${scope ? ` in ${scope}` : ""}`,
  },
  en: {
    groupGeneral: "General",
    groupLists: "Lists",
    groupScreen: "This screen",
    open: "Open",
    needsOne: "Pick one item",
    needsSome: "Pick an item first",
    listLabel: "List",
    selectedCount: (n) => `${n} selected`,
    clearSelection: "Clear selection",
    rowActions: "Actions",
    moreActions: "More actions",
    bulkActions: "Actions for the selection",
    emptyList: "Nothing here yet",
    inspectorNoun: "Details",
    inspectorEmpty: "Pick an item to see its details",
    inspectorMany: (n, noun) => `${n} ${noun ?? "items"} selected`,
    inspectorResize: "Resize the details",
    inspectorClose: "Close details",
    toolbarLabel: "Toolbar",
    count: (n, one, other) => `${n} ${n === 1 ? one : other}`,
    moreItems: (n) => `${n} more`,
    selectAll: "Select all",
    selectNone: "Clear selection",
    filtersMenu: "Filters",
    menuGroups: { open: "Open", create: "Create", edit: "Edit", move: "Move", send: "Send", copy: "Copy" },
    quickActions: "Quick actions",
    contextLabel: "List overview",
    recordTabs: "View",
    recordFacts: "Key facts",
    recordPager: "Step through the list",
    recordPrev: "Previous",
    recordNext: "Next",
    recordFirst: "This is the first in the list",
    recordLast: "This is the last in the list",
    recordMore: "More actions",
    pagerOf: (n, total, scope) => `${n} of ${total}${scope ? ` in ${scope}` : ""}`,
  },
};
