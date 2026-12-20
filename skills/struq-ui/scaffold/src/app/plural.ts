// A count with its noun, in the right number: counted(1, STUK) gives "1 stuk", counted(2, STUK) gives "2 stuks". The formatter lives in
// the kit now (kit/format.ts: `fmt.counted` and `fmt.nounFor`, with selftest cases); this file keeps the app's names for it so the call
// sites stay as they are. The same { one, other } pair is what FitList and NextList take as `noun`. Every "N things" in the UI goes
// through this (or a `noun` prop), never `${n} stuks`: "1 stuks" is a defect (references/copy.md, section 8).
import type { Noun } from "@kit/format";
import { fmt } from "./fmt";

export type { Noun };

/** The noun for n: "stuk" for one, "stuks" for everything else (zero included: "0 stuks"). */
export const nounFor = (n: number, noun: Noun): string => fmt.nounFor(n, noun);

/** "1 stuk", "2 stuks", "1.250 stuks": the count as fmt.int writes it, then the noun in the right number. */
export const counted = (n: number, noun: Noun): string => fmt.counted(n, noun);
