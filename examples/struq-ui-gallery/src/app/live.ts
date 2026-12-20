// Polled data for the operational screen (D-153): a poll every 30 seconds that pauses on request, a refresh on demand,
// and a reading time that follows the fixture. The clock is the frozen fixture clock, so a relative time never drifts
// between runs; the data moves a little on each poll so the changed mark has something to mark (D-180).
import { useCallback, useEffect, useState } from "react";
import type { FixtureId } from "@kit/fixtures";
import { NOW } from "./data";

export const POLL_MS = 30_000;
/** Twice the poll interval (D-213). */
export const STALE_AFTER_MS = POLL_MS * 2;

const readingAt = (fixture: FixtureId): number | null => {
  switch (fixture) {
    case "stale": return NOW - 40 * 60_000;
    case "unreachable": return NOW - 58 * 60_000;
    case "empty":
    case "loading":
    case "unauthorised":
    case "no-reading": return null;
    default: return NOW - 20_000;
  }
};

export function useLive(fixture: FixtureId) {
  const [n, setN] = useState(0);
  const [paused, setPaused] = useState(false);
  const [at, setAt] = useState<number | null>(() => readingAt(fixture));
  const polling = fixture === "normal" || fixture === "stress";

  useEffect(() => {
    setAt(readingAt(fixture));
  }, [fixture]);

  const refresh = useCallback(() => {
    setN((v) => v + 1);
    if (fixture === "normal" || fixture === "stress") setAt(NOW);
  }, [fixture]);

  useEffect(() => {
    if (!polling || paused) return;
    const id = setInterval(refresh, POLL_MS);
    return () => clearInterval(id);
  }, [polling, paused, refresh]);

  return { n, at, paused, setPaused, refresh };
}
