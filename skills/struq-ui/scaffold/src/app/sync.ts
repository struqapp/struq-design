// The reading time of the data, from the fixture (D-213, D-017). A real app sets `at` when its fetch answers. The clock is
// the frozen fixture clock, so a relative time never drifts between runs. The poll is 60 seconds, so stale is 120.
import { fixtureNow, type FixtureId } from "@kit/fixtures";

export const POLL_MS = 60_000;
/** Twice the poll interval (D-213). */
export const STALE_AFTER_MS = POLL_MS * 2;

export const nowMs = (): number => fixtureNow().getTime();

/** When the data was read, or null when it never was. */
export function readingAt(fixture: FixtureId): number | null {
  const now = nowMs();
  switch (fixture) {
    case "stale": return now - 40 * 60_000;
    case "unreachable": return now - 14 * 60_000;
    case "loading":
    case "unauthorised":
    case "rejected":
    case "no-reading": return null;
    default: return now - 20_000;
  }
}
