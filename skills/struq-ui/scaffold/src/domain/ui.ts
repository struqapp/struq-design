// REPLACE WITH YOUR DOMAIN. The small bits of screen state the domain shares between a screen, a dialog at the app root and the
// palette. Made with the same store() the app uses for the workspace name, so nothing needs a provider.

import { store } from "../app/session";

/** The "Taak toevoegen" dialog: opened from the toolbar, the key, the palette and the empty face. */
export const addTaskOpen = store(false);

/** A task that was just added: the list selects it and scrolls it into view. `n` makes the same id count twice. */
export const justAdded = store<{ id: string; n: number } | null>(null);
