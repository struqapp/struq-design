// struq-ui kit: components/FreshnessControl.tsx
// Implements D-179 (a freshness control is one button in the panel header status slot: a glyph plus a relative time;
// pressing it pauses or resumes updates and reports the state with aria-pressed; the width is reserved so the time
// ticking never moves a neighbour; while the first load runs it says "Laden" with the loader glyph, never "Geen meting"), D-213 (stale is the clock glyph in muted ink with the word "Verouderd"; unknown
// is "Geen meting", never "Onbekend"; `staleAfter` is required, document it as twice the refresh interval; the width
// is reserved for the formatter's widest real output; the accent live glyph shows only for streamed data, polled data
// shows the clock with its relative time), D-024 and D-015 (an unknown time is never shown as now) and D-092.
// It is not an action, so it does not count towards the header limit.

import { useEffect, useState } from "react";
import { copy } from "./copy";
import { Icon } from "./Icon";
import { useMeaning } from "./RegistryProvider";
import { Tooltip } from "./Tooltip";
import { cx, useLocale } from "./util";

export type FreshnessControlProps = {
  /** The reading time as a timestamp in ms, or null when unknown. */
  at: number | null;
  /**
   * True while the first load runs: the control shows the loader and "Laden" instead of "Geen meting", because nothing has
   * failed yet. A failed first load is `at: null` with pending false, which reads "Geen meting".
   */
  pending?: boolean;
  /** The relative-time formatter from format.ts (`fmt.since`). */
  since: (at: Date) => string;
  /** The clock, so a frozen fixture never goes stale on its own. Default is the real time. */
  now?: () => number;
  paused: boolean;
  onPausedChange(paused: boolean): void;
  /** Older than this many ms counts as stale. Required: use twice the refresh interval (D-213). */
  staleAfter: number;
  /** True only for streamed data (a socket or event stream). Polled data shows the clock, never the live glyph. */
  streaming?: boolean;
  /** Re-render every this many ms so the relative time stays true. */
  tick?: number;
  /** The widest text the formatter prints. Default: what fmt.since prints at the far end of its range. */
  reserve?: string;
};

export function FreshnessControl({ at, pending, since, now: clock = Date.now, paused, onPausedChange, staleAfter, streaming, tick = 30000, reserve }: FreshnessControlProps) {
  const locale = useLocale();
  const t = copy[locale];
  const [now, setNow] = useState(() => clock());
  useEffect(() => {
    setNow(clock());
    if (paused) return;
    const i = setInterval(() => setNow(clock()), tick);
    return () => clearInterval(i);
  }, [paused, tick, clock, at]);

  const stale = at !== null && now - at > staleAfter;
  const id = pending ? "loading" : paused ? "paused" : at === null ? "unknown" : stale ? "stale" : streaming ? "live" : "polled";
  const m = useMeaning(id);
  const widest = reserve ?? (locale === "nl" ? "59 minuten geleden" : "59 minutes ago");
  const text = pending ? t.loading : paused ? t.paused : at === null ? t.noReading : stale ? t.stale : since(new Date(at));
  const label = paused ? t.resumeLive : t.pauseLive;

  return (
    <Tooltip content={label}>
      <button
        type="button"
        className={cx("freshness", "ctl")}
        aria-pressed={paused}
        aria-busy={pending || undefined}
        aria-label={`${label}. ${text}`}
        data-meaning={id}
        data-tone={m.tone}
        data-slot={m.slot}
        onClick={() => onPausedChange(!paused)}
      >
        <Icon glyph={m.glyph} size="sm" />
        <span className="freshness-text t-meta">
          <span className="freshness-ghost" aria-hidden="true">{widest}</span>
          <span className="freshness-live">{text}</span>
        </span>
      </button>
    </Tooltip>
  );
}
