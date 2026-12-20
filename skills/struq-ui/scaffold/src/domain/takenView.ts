// REPLACE WITH YOUR DOMAIN. The task list's own view state (the main filter, the folded filters, the search and the sort), kept in
// memory so a trip to the record page and back (Enter, then Esc) returns to the same list with the same rows (D-260). A link that
// asks for a filter (links.ts) overrides it once, when the list mounts.

import { store } from "../app/session";
import type { ListSort } from "@kit/components";
import type { Status } from "./model";

export type TaskTab = "all" | "todo" | "working" | "waiting";

export type TakenView = {
  tab: TaskTab;
  /** The statuses that do not fit as segments, chosen in the Filters menu (Taken.tsx). */
  rest: Status[];
  project: string[];
  owner: string[];
  query: string;
  sort: ListSort;
};

export const EMPTY_VIEW: TakenView = { tab: "all", rest: [], project: [], owner: [], query: "", sort: null };

export const takenView = store<TakenView>(EMPTY_VIEW);
