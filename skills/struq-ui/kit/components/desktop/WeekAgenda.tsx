// struq-ui kit: components/desktop/WeekAgenda.tsx
// Implements D-269 (3): a week agenda, drawn from the reference CRM's calendar in the canon's tokens.
// Day columns by hour rows, today's head in the accent (the accent means "current", D-025), event blocks with the title, the time and
// the faces of the people in them, overlapping events side by side in lanes, and a now line in the accent that crosses today's column
// only. A person filter (the kit Segmented) and week navigation (previous, today, next) sit in the toolbar above the grid.
// Every clock reading goes through the format module (D-175): the time through `time`, the day through `dayKey`, the minutes through
// `minuteOfDay`, the day's start through `startOfDay` (so a clock change never moves an event). The format module has no weekday word,
// so the day names come from a local Intl formatter read in UTC off the day key, which never depends on the viewer's own zone.
// Below --wa-day-view (measured from the agenda's own box, never the viewport, D-264) the week becomes one day: a strip of seven
// day buttons (each a 44px target) above one column of the same hour grid. The head, the hour lines and the toolbar are real in every
// state; loading puts ghost blocks on the events layer, a failure replaces the grid with a face, and an empty week keeps the grid and
// lays one line over it (D-091, D-092). The grid scrolls inside its own box and starts on its first hour (or, late in the day, with now in view), never on midnight.
// An event that crosses midnight shows on every day it touches, clipped to each. Day keys are the format's local days; the names of days
// and dates are formatted from the key itself in UTC, so a viewer's own zone (even UTC+14) never moves a label by a day.
// Keys: Left and Right step a week (a day in the day view), T goes to today. They answer only outside a field, a menu and a dialog.

import { useIsPresent } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent } from "react";
import type { Format } from "../../format";
import { useShell } from "../AppShell";
import { Avatar } from "../Avatar";
import { Button } from "../Button";
import { Segmented } from "../Controls";
import { IconButton } from "../IconButton";
import { EmptyState, ResultFace, type ResultAction, type ResultFaceProps, type ResultKind } from "../ResultFace";
import { Skeleton } from "../Skeleton";
import { useFormat } from "../useFormat";
import { cx, useLocale } from "../util";
import { patternsCopy } from "./patternsCopy";
import { layerOpen, typing, useNarrower } from "./patternsShared";

export type AgendaPerson = { id: string; name: string };

export type AgendaEvent = {
  id: string;
  title: string;
  start: Date;
  end: Date;
  /** The ids of the people in it. Their faces show on the block, at most three. */
  people: readonly string[];
};

export type WeekAgendaState = "ready" | "loading" | ResultKind;

export type WeekAgendaProps = {
  /** The agenda's accessible name: "Agenda". */
  label: string;
  events: readonly AgendaEvent[];
  /** The people the filter offers, in order. The filter adds "Samen" in front. */
  people: readonly AgendaPerson[];
  /** The clock: now. The caller passes it so a fixture can freeze time. Default: the real now, refreshed every minute. */
  now?: Date;
  /** The formatter. Default: the active locale's. An app that freezes time passes its own (the same one whose `now` it froze). */
  format?: Format;
  /** The first and last hour the grid shows: [8, 20] is 08:00 to 20:00. Events outside it are clipped to it. Default [8, 20]. */
  hours?: readonly [number, number];
  /** A block was chosen (click, Enter or Space). */
  onOpen?(event: AgendaEvent): void;
  state?: WeekAgendaState;
  /** The line over an empty week. Default "Geen afspraken". */
  empty?: { title: string; action?: ResultAction };
  result?: Omit<ResultFaceProps, "kind">;
  /** Called when the visible week changes, so the caller can fetch it. The argument is the Monday's start. */
  onWeek?(monday: Date): void;
  className?: string;
};

const DAY_MS = 86_400_000;
const MINUTE_MS = 60_000;
/** An event shorter than this still takes this many minutes in the lane layout, so two short ones never share a line. */
const MIN_MINUTES = 30;
/** From this many minutes a block has room for a second line, the time; under SHORT_MINUTES it is one tight line, the title alone. */
const TALL_MINUTES = 60;
const SHORT_MINUTES = 45;
const FACES = 3;

const parseKey = (key: string): number => {
  const [y, m, d] = key.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
/** A day key shifted by n days, as a key. */
const shiftKey = (key: string, n: number): string => new Date(parseKey(key) + n * DAY_MS).toISOString().slice(0, 10);
/** The key's Monday. */
const mondayOf = (key: string): string => {
  const dow = new Date(parseKey(key)).getUTCDay(); // 0 Sunday
  return shiftKey(key, -((dow + 6) % 7));
};
/** ISO week number of a day key. */
const isoWeek = (key: string): number => {
  const d = new Date(parseKey(shiftKey(key, 3 - ((new Date(parseKey(key)).getUTCDay() + 6) % 7))));
  const jan4 = Date.UTC(d.getUTCFullYear(), 0, 4);
  return 1 + Math.round(((d.getTime() - jan4) / DAY_MS - 3 + ((new Date(jan4).getUTCDay() + 6) % 7)) / 7);
};

type Placed = { event: AgendaEvent; s: number; d: number; col: number; cols: number };

/** Lanes for one day: events that overlap (directly or through a third) share a cluster, and each cluster is as many lanes wide as its busiest moment. */
function lanes(items: readonly { event: AgendaEvent; s: number; e: number }[]): Placed[] {
  const sorted = [...items].sort((a, b) => a.s - b.s || b.e - a.e);
  const out: Placed[] = [];
  let cluster: Placed[] = [];
  let laneEnds: number[] = [];
  let clusterEnd = -1;
  const flush = () => {
    for (const p of cluster) p.cols = laneEnds.length;
    out.push(...cluster);
    cluster = [];
    laneEnds = [];
  };
  for (const it of sorted) {
    const end = Math.max(it.e, it.s + MIN_MINUTES);
    if (cluster.length && it.s >= clusterEnd) flush();
    let lane = laneEnds.findIndex((e) => e <= it.s);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(end);
    } else laneEnds[lane] = end;
    clusterEnd = cluster.length ? Math.max(clusterEnd, end) : end;
    cluster.push({ event: it.event, s: it.s, d: it.e - it.s, col: lane, cols: 1 });
  }
  flush();
  return out;
}

export function WeekAgenda({ label, events, people, now: nowProp, format, hours = [8, 20], onOpen, state = "ready", empty, result, onWeek, className }: WeekAgendaProps) {
  const locale = useLocale();
  const p = patternsCopy[locale];
  const own = useFormat();
  const f = format ?? own;
  const shell = useShell();
  const present = useIsPresent();
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const { narrow, settled } = useNarrower(root, "var(--wa-day-view)");

  // The clock: the caller's, or the real one refreshed each minute so the now line walks.
  const [tick, setTick] = useState(() => new Date());
  useEffect(() => {
    if (nowProp) return;
    const id = window.setInterval(() => setTick(new Date()), MINUTE_MS);
    return () => window.clearInterval(id);
  }, [nowProp]);
  const now = nowProp ?? tick;
  const todayKey = f.dayKey(now);

  // The surface fills the canvas and the grid scrolls in its own box (D-254).
  const setFill = shell?.setFill;
  useLayoutEffect(() => {
    if (!setFill || !present) return;
    setFill(true);
    return () => setFill(false);
  }, [setFill, present]);

  // ---- The week and the day ----
  const [monday, setMonday] = useState(() => mondayOf(todayKey));
  const [dayIndex, setDayIndex] = useState(() => Math.max(0, Math.min(6, Math.round((parseKey(todayKey) - parseKey(mondayOf(todayKey))) / DAY_MS))));
  const [person, setPerson] = useState("all");
  const dayKeys = useMemo(() => Array.from({ length: 7 }, (_, i) => shiftKey(monday, i)), [monday]);
  const shownKeys = narrow ? [dayKeys[dayIndex]] : dayKeys;

  const onWeekRef = useRef(onWeek);
  onWeekRef.current = onWeek;
  // An instant that falls on the key's local day in the format's zone: noon UTC, moved by half a day where the zone is far ahead or behind.
  const instantOn = useCallback(
    (key: string): Date => {
      let d = new Date(parseKey(key) + DAY_MS / 2);
      for (let i = 0; i < 3; i++) {
        const k = f.dayKey(d);
        if (k === key) break;
        d = new Date(d.getTime() + (k < key ? 1 : -1) * (DAY_MS / 2));
      }
      return d;
    },
    [f],
  );
  const mondayDate = useMemo(() => f.startOfDay(instantOn(monday)), [f, instantOn, monday]);
  useEffect(() => onWeekRef.current?.(mondayDate), [mondayDate]);

  const goDay = useCallback(
    (delta: number) => {
      // The day view steps a day and carries over the week's edge; the week view steps a week.
      if (!narrow) {
        setMonday((m) => shiftKey(m, delta * 7));
        return;
      }
      const next = dayIndex + delta;
      if (next < 0) {
        setMonday((m) => shiftKey(m, -7));
        setDayIndex(6);
      } else if (next > 6) {
        setMonday((m) => shiftKey(m, 7));
        setDayIndex(0);
      } else setDayIndex(next);
    },
    [narrow, dayIndex],
  );
  const goToday = useCallback(() => {
    const m = mondayOf(todayKey);
    setMonday(m);
    setDayIndex(Math.max(0, Math.min(6, Math.round((parseKey(todayKey) - parseKey(m)) / DAY_MS))));
  }, [todayKey]);

  // Left, Right and T answer outside a field, a menu, a dialog and the controls that own the arrows themselves (D-200).
  const goDayRef = useRef(goDay);
  goDayRef.current = goDay;
  const goTodayRef = useRef(goToday);
  goTodayRef.current = goToday;
  useEffect(() => {
    if (!present) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      const key = e.key.toLowerCase();
      if (key !== "arrowleft" && key !== "arrowright" && key !== "t") return;
      const target = e.target as HTMLElement | null;
      if (typing(target) || layerOpen()) return;
      if (target && target !== document.body && !root.current?.contains(target)) return;
      if (target?.closest('[role="radiogroup"], [role="menu"], [role="dialog"], [role="slider"], [role="separator"]')) return;
      e.preventDefault();
      if (key === "t") goTodayRef.current();
      else goDayRef.current(key === "arrowleft" ? -1 : 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [present]);

  // ---- The events of the visible days, in lanes ----
  const [h0, h1] = hours;
  const range = (h1 - h0) * 60;
  const byId = useMemo(() => new Map(people.map((x) => [x.id, x])), [people]);
  const visible = useMemo(() => (person === "all" ? events : events.filter((e) => e.people.includes(person))), [events, person]);
  const perDay = useMemo(() => {
    const out = new Map<string, Placed[]>();
    for (const key of dayKeys) {
      const items: { event: AgendaEvent; s: number; e: number }[] = [];
      for (const event of visible) {
        const startKey = f.dayKey(event.start);
        const endKey = f.dayKey(event.end);
        if (key < startKey || key > endKey) continue;
        // An event that crosses midnight is cut per day: it starts at the day's first minute where it began earlier, and ends at the day's last where it ends later.
        const startMin = key === startKey ? f.minuteOfDay(event.start) : 0;
        const endMin = key === endKey ? f.minuteOfDay(event.end) : 24 * 60;
        const s = Math.max(0, startMin - h0 * 60);
        const e = Math.min(range, endMin - h0 * 60);
        if (e <= 0 || s >= range || e <= s) continue;
        items.push({ event, s, e });
      }
      out.set(key, lanes(items));
    }
    return out;
  }, [visible, dayKeys, f, h0, range]);
  const weekEmpty = state === "ready" && dayKeys.every((k) => (perDay.get(k)?.length ?? 0) === 0);

  // ---- Names ----
  const intl = locale === "nl" ? "nl-NL" : "en-GB";
  const dayName = useMemo(() => new Intl.DateTimeFormat(intl, { timeZone: "UTC", weekday: "short" }), [intl]);
  const dayLong = useMemo(() => new Intl.DateTimeFormat(intl, { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }), [intl]);
  // Names come from the key in UTC: noon UTC of the key is the same calendar day for a UTC formatter in every viewer's zone.
  const noon = (key: string) => new Date(parseKey(key) + DAY_MS / 2);
  const dayShort = useMemo(() => new Intl.DateTimeFormat(intl, { timeZone: "UTC", day: "numeric", month: "short" }), [intl]);
  const shortDate = (key: string) => dayShort.format(noon(key));
  const clean = (s: string) => s.replace(/\.$/, "");
  const weekText = p.agendaWeek(isoWeek(monday), clean(shortDate(dayKeys[0])), clean(shortDate(dayKeys[6])));

  // ---- Start on the working day: the first hour, unless now is below the first screenful ----
  const started = useRef(false);
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!settled || started.current || !el) return;
    started.current = true;
    const hour = el.querySelector<HTMLElement>(".wa-hours")?.getBoundingClientRect().height ?? 0;
    const perHour = hour / Math.max(1, h1 - h0);
    const nowMin = f.minuteOfDay(now) - h0 * 60;
    // The grid opens on its first hour while now is in view there; later in the day it opens with now about two thirds down.
    if (todayKey && dayKeys.includes(todayKey) && nowMin > 0) {
      const nowY = (nowMin / 60) * perHour;
      if (nowY > el.clientHeight - perHour * 2) el.scrollTop = Math.max(0, nowY - el.clientHeight * 0.6);
    }
    // Once, on the first settled frame: later weeks keep whatever scroll the person chose.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settled]);

  const nowMinute = f.minuteOfDay(now) - h0 * 60;
  const nowShown = nowMinute >= 0 && nowMinute <= range;

  const failed = state !== "ready" && state !== "loading";
  const loading = state === "loading";
  const options = useMemo(() => [{ id: "all", label: p.agendaAll }, ...people.map((x) => ({ id: x.id, label: x.name.split(" ")[0] }))], [people, p.agendaAll]);

  // The day strip is a radio group: arrows move between days and select, Home and End jump (the group owns its arrows).
  const onStripKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const delta = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : e.key === "Home" ? -dayIndex : e.key === "End" ? 6 - dayIndex : 0;
    if (!delta) return;
    e.preventDefault();
    const next = Math.max(0, Math.min(6, dayIndex + delta));
    setDayIndex(next);
    requestAnimationFrame(() => root.current?.querySelectorAll<HTMLElement>(".wa-day-btn")[next]?.focus());
  };

  const hourLabels = Array.from({ length: h1 - h0 }, (_, i) => h0 + i);
  const timeLabel = (hour: number) => f.time(new Date(f.startOfDay(instantOn(todayKey)).getTime() + hour * 3_600_000));

  const renderEvent = (pl: Placed) => {
    const { event } = pl;
    const tall = pl.d >= TALL_MINUTES;
    const short = pl.d < SHORT_MINUTES;
    const when = `${f.time(event.start)} ${p.agendaTo} ${f.time(event.end)}`;
    const names = event.people.map((id) => byId.get(id)?.name).filter((n): n is string => !!n);
    const faces = event.people.slice(0, FACES);
    return (
      <button
        key={event.id}
        type="button"
        className="wa-event s-2"
        data-tall={tall ? "" : undefined}
        data-short={short ? "" : undefined}
        data-faces={tall ? faces.length : 0}
        style={{ "--s": pl.s, "--d": pl.d, "--col": pl.col, "--cols": pl.cols } as CSSProperties}
        aria-label={`${event.title}, ${when}${names.length ? `, ${names.join(", ")}` : ""}`}
        onClick={() => onOpen?.(event)}
      >
        <span className="t-strong wa-event-title">{event.title}</span>
        {tall ? (
          <span className="wa-event-row">
            <span className="t-meta t-num wa-event-time">{when}</span>
            {faces.length ? (
              <span className="wa-faces" aria-hidden="true">
                {faces.map((id) => (
                  <Avatar key={id} name={byId.get(id)?.name ?? id} keyOf={id} kind="person" size={24} />
                ))}
              </span>
            ) : null}
          </span>
        ) : null}
      </button>
    );
  };

  // Ghost blocks for the loading state: fixed places and sizes, so the twin never depends on data (D-091).
  const GHOSTS: readonly { day: number; s: number; d: number }[] = [
    { day: 0, s: 60, d: 60 }, { day: 1, s: 180, d: 90 }, { day: 2, s: 30, d: 60 }, { day: 2, s: 240, d: 60 },
    { day: 3, s: 120, d: 90 }, { day: 4, s: 0, d: 60 }, { day: 4, s: 210, d: 60 }, { day: 5, s: 90, d: 60 },
  ];

  const toolbar = (
    <div className="wa-bar">
      <div className="wa-nav" role="group" aria-label={weekText}>
        <IconButton glyph="chevron-left" label={narrow ? p.agendaPrevDay : p.agendaPrev} keys="arrowleft" size="lg" className="wa-prev" onClick={() => goDay(-1)} />
        {narrow ? (
          <IconButton glyph="calendar" label={p.agendaToday} keys="t" size="lg" className="wa-today" onClick={goToday} />
        ) : (
          <Button variant="secondary" glyph="calendar" keys="t" className="wa-today" onClick={goToday}>
            {p.agendaToday}
          </Button>
        )}
        <IconButton glyph="chevron-right" label={narrow ? p.agendaNextDay : p.agendaNext} keys="arrowright" size="lg" className="wa-next" onClick={() => goDay(1)} />
      </div>
      <span className="t-strong t-num wa-week" aria-live="polite">{weekText}</span>
      <div className="wa-filter">
        <Segmented options={options} value={person} onChange={setPerson} label={p.agendaPeople} fold={false} />
      </div>
    </div>
  );

  const strip = narrow ? (
    <div className="wa-strip" role="radiogroup" aria-label={p.agendaDays} onKeyDown={onStripKey}>
      {dayKeys.map((key, i) => {
        const date = noon(key);
        const isToday = key === todayKey;
        const checked = i === dayIndex;
        return (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={dayLong.format(date)}
            tabIndex={checked ? 0 : -1}
            className="ctl wa-day-btn"
            data-today={isToday ? "" : undefined}
            data-selected={checked ? "" : undefined}
            onClick={() => setDayIndex(i)}
          >
            <span className="t-meta wa-day-name">{clean(dayName.format(date))}</span>
            <span className="t-strong t-num wa-day-num">{date.getUTCDate()}</span>
          </button>
        );
      })}
    </div>
  ) : null;

  return (
    <div ref={root} className={cx("wa", className)} data-agenda="" data-day-view={narrow ? "" : undefined} data-state={state} data-settled={settled ? "" : undefined}>
      {toolbar}
      {strip}
      {failed ? (
        <div className="wa-face">
          <ResultFace kind={state as ResultKind} {...result} />
        </div>
      ) : (
        <div className="wa-frame">
          <div ref={scroller} className="wa-scroll" data-scroll="agenda" role="group" aria-label={label} aria-busy={loading || undefined}>
            <div className="wa-inner">
              <div className="wa-grid" style={{ "--wa-count": h1 - h0, "--wa-cols": shownKeys.length } as CSSProperties}>
                <div className="wa-gutter" aria-hidden="true">
                  {hourLabels.map((h) => (
                    <span key={h} className="t-meta t-num wa-hour-label">{timeLabel(h)}</span>
                  ))}
                  {nowShown && shownKeys.includes(todayKey) ? (
                    <span className="t-meta t-num wa-now-label" style={{ "--s": nowMinute } as CSSProperties}>{f.time(now)}</span>
                  ) : null}
                </div>
                <div className="wa-hours" aria-hidden="true">
                  {hourLabels.map((h) => (
                    <span key={h} className="wa-hour-line" />
                  ))}
                </div>
                {shownKeys.map((key, ci) => {
                  const date = noon(key);
                  const isToday = key === todayKey;
                  return (
                    <div key={key} className="wa-col" role="group" aria-label={dayLong.format(date)} data-today={isToday ? "" : undefined} style={{ "--ci": ci } as CSSProperties}>
                      {loading
                        ? GHOSTS.filter((g) => g.day === (narrow ? dayIndex : ci)).map((g, i) => (
                            <span key={i} className="wa-event wa-ghost" aria-hidden="true" style={{ "--s": g.s, "--d": g.d, "--col": 0, "--cols": 1 } as CSSProperties}>
                              <Skeleton inline="60%" />
                            </span>
                          ))
                        : (perDay.get(key) ?? []).map(renderEvent)}
                      {isToday && nowShown ? <span className="wa-now" style={{ "--s": nowMinute } as CSSProperties} aria-hidden="true" /> : null}
                    </div>
                  );
                })}
              </div>
              {narrow ? null : (
                <div className="wa-head" aria-hidden="true">
                  <span className="wa-head-gutter" />
                  {dayKeys.map((key) => {
                    const date = noon(key);
                    const isToday = key === todayKey;
                    return (
                      <span key={key} className="wa-head-day" data-today={isToday ? "" : undefined}>
                        <span className="t-meta wa-head-name">{clean(dayName.format(date))}</span>
                        <span className="t-strong t-num wa-head-num">{date.getUTCDate()}</span>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
          {weekEmpty ? (
            <div className="wa-empty">
              <EmptyState title={empty?.title ?? p.agendaEmpty} action={empty?.action} />
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
