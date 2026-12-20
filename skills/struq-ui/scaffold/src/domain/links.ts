// REPLACE WITH YOUR DOMAIN. "Show this row on the other screen": every jump from one list to another is named here once, so a
// screen says showTask(id) and never builds an address. A jump either opens a row ("?open=") or shows a list filtered
// ("?project="); the receiving screen reads it when it mounts (openParam and filterParam in app/router.ts). See SCAFFOLD.md,
// "A second list screen".

import { showOn } from "../app/router";

/** The task list with this task selected and its inspector open. */
export const showTask = (taskId: string): string => showOn("/", { open: taskId });

/** The task list filtered to one project's tasks. */
export const showTasksOfProject = (projectId: string): string => showOn("/", { project: projectId });

/** The project list with this project selected. */
export const showProject = (projectId: string): string => showOn("/projecten", { open: projectId });

/** A task as its own page (D-260): Enter on a row opens it. The record page reads "?open=" like the lists do. */
export const showRecord = (taskId: string): string => showOn("/taak", { open: taskId });

/** The record page's address when it is shown in the browser's bar: same path, the task now on screen, the fixture kept. Stepping with j and k replaces the entry, so Back still leaves for the list. */
export function replaceRecordAddress(taskId: string): void {
  const url = new URL(window.location.href);
  url.searchParams.set("open", taskId);
  window.history.replaceState(null, "", url);
}

/** Another record on the page that is already open: the address gets a new entry, so Back returns to the record before it. */
export function pushRecordAddress(taskId: string): void {
  const url = new URL(window.location.href);
  url.searchParams.set("open", taskId);
  window.history.pushState(null, "", url);
}
