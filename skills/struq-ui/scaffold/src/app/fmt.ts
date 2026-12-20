// One formatter for the whole app, on the frozen fixture clock (D-142, D-017). A real app drops the clock option. Money, dates,
// percents, row times and amounts the user types all come from here (kit/format.ts); a screen never builds a number string.
import { fixtureNow } from "@kit/fixtures";
import { makeFormat, type Format } from "@kit/format";
import { getSettings, subscribeSettings } from "../domain/settings";

// The time zone comes from the settings (Tijdzone): the formatter is rebuilt when it changes, and `fmt` always answers from the
// current one, so no call site changes. A screen reads it as it draws, so a new zone shows from the next screen that draws.
// A date with no clock ("2026-12-24", a deadline) is not an instant: write it with `dayText` below, which stays on that calendar day.
const build = (timeZone: string): Format => makeFormat("nl-NL", { now: fixtureNow, timeZone });
let format = build(getSettings().timezone);
let zone = getSettings().timezone;
subscribeSettings(() => {
  const next = getSettings().timezone;
  if (next === zone) return;
  zone = next;
  format = build(next);
});

export const fmt: Format = new Proxy({} as Format, { get: (_, key) => format[key as keyof Format] });

/** A calendar date with no time of day ("2026-12-24") as "24 dec", the same day in every time zone. Noon UTC is the same date from UTC-11 to UTC+11. */
export const dayText = (iso: string): string => fmt.date(new Date(`${iso}T12:00:00Z`));
