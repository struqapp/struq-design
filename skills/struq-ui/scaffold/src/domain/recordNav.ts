// REPLACE WITH YOUR DOMAIN. What a record page needs to know about the list it was opened from (D-260): the ids in the order and
// the filter the list showed, and the name of the filter, so the pager steps through exactly that list and says "3 van 47 in Bezig".
// The list screen writes it when Enter opens a row; the record page reads it. A record page opened straight from an address has
// none, and steps through every task in the source's order. Kept in memory for the session, like the other small stores (ui.ts).

import { store } from "../app/session";

export type RecordNav = {
  /** The ids of the list, in the order it showed them. */
  ids: readonly string[];
  /** The list's name when a filter narrowed it: "Bezig". Undefined for the whole list. */
  scope?: string;
};

export const recordNav = store<RecordNav | null>(null);
