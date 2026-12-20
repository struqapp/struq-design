// REPLACE WITH YOUR DOMAIN. How a deadline reads, on the frozen fixture clock (D-017). A real app drops the fixture clock and
// counts from the real day.
import { fixtureNow } from "@kit/fixtures";
import { dayText } from "../app/fmt";

const rtf = new Intl.RelativeTimeFormat("nl-NL", { numeric: "auto", style: "long" });
const DAY = 86_400_000;
const dayOf = (d: Date) => Math.floor(d.getTime() / DAY);

/** Whole days from today to an ISO date: negative is in the past. */
export const daysUntil = (iso: string): number => dayOf(new Date(`${iso}T00:00:00Z`)) - dayOf(fixtureNow());

/** A deadline as people say it: "morgen", "over 3 dagen", "2 dagen geleden", then a date from a week out (D-175). */
export function dueText(iso: string | null): string {
  if (iso === null) return "";
  const n = daysUntil(iso);
  return Math.abs(n) < 7 ? rtf.format(n, "day") : dayText(iso);
}
