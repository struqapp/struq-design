// struq-ui kit: components/auth/stageData.ts
// Fixture data for the auth stage (D-271): the app's own KPI tiles, kept app-neutral. An app passes its real figures instead
// (the scaffold passes the cells of its list band), so the tiles that travel in the reveal are the tiles the dashboard shows.

import type { KpiCell } from "../KpiBand";

const int = (n: number) => String(n);

/** Four tiles with the ids of a task list band; the same ids let the reveal pair a stage tile with its place in the band. */
export const stageTiles: readonly KpiCell[] = [
  { id: "open", label: "Open", icon: "list", value: 42, format: int, reserve: "999", meter: { split: [{ id: "a", label: "Te doen", value: 21, tone: 1 }, { id: "b", label: "Bezig", value: 14, tone: 3 }, { id: "c", label: "Wacht", value: 7, tone: 5 }] }, caption: "Te doen, bezig, wacht" },
  { id: "late", label: "Te laat", icon: "clock", value: 3, format: int, reserve: "99", meter: { value: 3, limit: 10 }, caption: "Oudste 16 dec" },
  { id: "done", label: "Afgerond", icon: "done", value: 58, format: int, reserve: "999", spark: [6, 8, 7, 11, 9, 12, 10, 14, 13, 15, 12, 16, 15, 18], sparkLabel: "Afgeronde taken per dag", caption: "Vorige week 49" },
  { id: "mine", label: "Jouw taken", icon: "user", value: 9, format: int, reserve: "99", meter: { value: 9, limit: 12 }, caption: "Plek voor 12 taken" },
];

/** The curves behind the tiles, in a 1000 by 400 drawing space: two faint ink series and the one accent curve (D-271, D-277). The accent's last point is at x 1000, so when the form is sent it meets the form column's edge. `accentFull` is the same for the full-screen layout, where the form sits in the middle: it ends in the right flank. */
export const stageCurves = {
  ink: [
    [0, 330, 160, 300, 320, 316, 480, 270, 640, 284, 820, 236, 1000, 250],
    [0, 380, 180, 352, 340, 362, 520, 322, 700, 338, 860, 300, 1000, 310],
  ],
  accent: [0, 350, 130, 322, 260, 334, 390, 286, 520, 296, 650, 244, 780, 252, 900, 200, 1000, 176],
  accentFull: [0, 350, 150, 322, 300, 334, 450, 290, 600, 300, 740, 258, 860, 236, 960, 196],
} as const;
