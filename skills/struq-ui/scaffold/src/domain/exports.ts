// REPLACE WITH YOUR DOMAIN. The file the app generates: every task as a CSV that opens in Dutch Excel (semicolons, a BOM so the
// accents survive). The button that downloads it is in Instellingen and uses the kit's useDownload (kit/download.ts): the file
// name comes from fileName(), the button shows pending while this is built, and the toast names the file only when the shell
// saves it where the user cannot see.
import { fixtureNow } from "@kit/fixtures";
import { fileName } from "@kit/download";
import { meanings } from "./registry";
import { personName, type Task } from "./model";
import { projectName } from "./projectStore";

const cell = (s: string): string => (/[";\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s);

export const tasksCsv = (tasks: readonly Task[]): string =>
  "\ufeff" +
  [["Nummer", "Titel", "Status", "Eigenaar", "Project", "Deadline"], ...tasks.map((t) => [t.key, t.title, meanings[t.status].word.nl, personName(t.owner), projectName(t.project), t.due ?? ""])]
    .map((row) => row.map(cell).join(";"))
    .join("\r\n");

/** "taken-2026-12-19.csv": an export carries the day it was made. */
export const tasksFileName = (): string => fileName({ kind: "taken", date: fixtureNow(), ext: "csv" });
