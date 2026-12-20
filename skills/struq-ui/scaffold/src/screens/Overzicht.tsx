// "Overzicht": the team at a glance, one screen that answers one question: how is the team doing this week? It is built to the
// level of a dedicated back office (D-260), a figures page that is full and every block earns its place: a band of eight figure
// tiles in 4 x 2 (a meter, a split or a spark each, one caption line), the main chart with its goal as a step line and a caption
// that states the result, the biggest movements ranked with thin meters, the people and the projects (each project a doorway to
// its tasks), the late tasks, two summaries that open Taken and Projecten, then the latest events. The canvas scrolls (D-260, 8);
// the shell never does. Every panel takes one span class (ov-full, ov-wide, ov-side, ov-half, ov-tall) and a FitList panel also
// ov-list or ov-feed: SCAFFOLD.md, "Overview grid" and "Size an overview list".
import { useMemo } from "react";
import { Avatar, Banner, Bars, EmptyState, FitList, HeaderSlot, FreshnessControl, KpiBand, Line, Mark, Meter, Panel, RankList, type KpiCell, type PanelState, type RankItem } from "@kit/components";
import { useScreenFixture, type FixtureId } from "@kit/fixtures";
import type { GlyphName } from "@kit/meanings";
import { glyphOf, meanings, type MeaningId } from "../domain/registry";
import { CAPACITY, DAYS, DONE_NOW, LATE_LIMIT, TARGET, overview } from "../domain/stats";
import { ME, TASK_NOUN, firstName, personName } from "../domain/model";
import { dueText } from "../domain/due";
import { showTask, showTasksOfProject } from "../domain/links";
import { useProjects } from "../domain/projectStore";
import { useTasks } from "../domain/store";
import { fmt } from "../app/fmt";
import { counted, nounFor } from "../app/plural";
import { useRoute } from "../app/router";
import { POLL_MS, STALE_AFTER_MS, nowMs, readingAt } from "../app/sync";

export const OVERZICHT_FIXTURES: readonly FixtureId[] = ["normal", "stress", "empty", "loading", "stale", "unreachable", "unauthorised", "rejected", "no-reading"];

const stateOf = (f: FixtureId): PanelState => (f === "loading" ? "loading" : f === "empty" ? "empty" : f === "unauthorised" ? "unauthorised" : f === "rejected" ? "rejected" : f === "no-reading" ? "ready" : "ready");

/** A figure that is compared with last week: it makes a tile delta and, ranked by its relative change, a row of the movements. */
type Compared = { id: string; label: string; icon: GlyphName; value: number; before: number; good: "down" | "up"; reserve: string; format?: (n: number) => string; round?: boolean; to?: string };

export function Overzicht() {
  const fixture = useScreenFixture(OVERZICHT_FIXTURES);
  const tasks = useTasks();
  const projects = useProjects();
  const [, go] = useRoute();
  const o = useMemo(() => overview(tasks, projects, ME), [tasks, projects]);
  const state = stateOf(fixture);
  const unknown = fixture === "no-reading";
  const at = readingAt(fixture);
  const time = at === null ? "" : fmt.time(new Date(at));
  const banner = fixture === "unreachable" ? { meaning: "unreachable" as const, text: `Gegevens van ${time}, geen verbinding` } : fixture === "stale" ? { meaning: "stale" as const, text: `Gegevens van ${time}, nog niet vernieuwd` } : null;
  const loading = state === "loading";

  const days = (n: number) => `${fmt.decimal(n)} d`;
  const compared: Compared[] = [
    { id: "open", label: meanings["section-open-tasks"].word.nl, icon: glyphOf("section-open-tasks"), value: o.open, before: o.before.open, good: "down", reserve: "999", to: "/" },
    { id: "late", label: meanings.late.word.nl, icon: glyphOf("late"), value: o.late, before: o.before.late, good: "down", reserve: "99", to: "/" },
    { id: "done", label: "Afgerond", icon: glyphOf("done"), value: o.doneWeek, before: o.before.doneWeek, good: "up", reserve: "999" },
    { id: "mine", label: meanings["metric-mine"].word.nl, icon: glyphOf("metric-mine"), value: o.mine, before: o.before.mine, good: "down", reserve: "99", to: "/" },
    { id: "waiting", label: meanings.waiting.word.nl, icon: glyphOf("waiting"), value: o.waiting, before: o.before.waiting, good: "down", reserve: "99", to: "/" },
    { id: "lead", label: meanings["metric-lead"].word.nl, icon: glyphOf("metric-lead"), value: o.leadDays, before: o.before.leadDays, good: "down", reserve: "9,9 d", format: days, round: false },
    { id: "high", label: meanings["metric-high"].word.nl, icon: glyphOf("metric-high"), value: o.high, before: o.before.high, good: "down", reserve: "99", to: "/" },
  ];
  const by = (id: string) => compared.find((c) => c.id === id) as Compared;
  const tile = (id: string, extra: Partial<KpiCell>): KpiCell => {
    const c = by(id);
    const d = c.value - c.before;
    return {
      id: c.id, label: c.label, icon: c.icon, value: unknown ? null : c.value, format: c.format ?? fmt.int, reserve: c.reserve, round: c.round,
      delta: { text: fmt.delta(d), direction: d > 0 ? "up" : d < 0 ? "down" : "flat", good: d === 0 ? null : (d > 0) === (c.good === "up") },
      onOpen: c.to ? () => go(c.to as string) : undefined,
      ...extra,
    };
  };
  const warn = (value: number, limit: number) => (value >= limit * 0.8 ? ("warn" as const) : undefined);
  const cells: KpiCell[] = [
    tile("open", { spark: o.series.open, caption: "Nog te doen" }),
    tile("late", { meter: { value: o.late, limit: LATE_LIMIT }, status: warn(o.late, LATE_LIMIT), caption: `Grens is ${counted(LATE_LIMIT, TASK_NOUN)}` }),
    tile("done", { spark: o.series.done, caption: "Per dag, 14 dagen" }),
    tile("mine", { meter: { value: o.mine, limit: CAPACITY }, status: warn(o.mine, CAPACITY), caption: `Plek voor ${counted(CAPACITY, TASK_NOUN)}` }),
    {
      id: "projects", label: meanings["place-projects"].word.nl, icon: glyphOf("place-projects"), value: unknown ? null : o.projects.total, format: fmt.int, reserve: "99",
      meter: { split: [{ id: "working", label: "Bezig", value: o.projects.working, tone: 2 }, { id: "paused", label: "Gepauzeerd", value: o.projects.paused, tone: 5 }, { id: "done", label: "Klaar", value: o.projects.done, tone: 4 }] },
      caption: "Per status", onOpen: () => go("/projecten"),
    },
    tile("waiting", { spark: o.series.waiting, caption: "Wacht op anderen" }),
    tile("lead", { spark: o.series.lead, caption: "Van begin tot klaar" }),
    tile("high", { meter: { value: o.high, limit: Math.max(1, o.open) }, caption: `${fmt.int(o.high)} van ${fmt.int(o.open)} open ${nounFor(o.open, TASK_NOUN)}` }),
  ];

  // The movements: the figures compared with last week, the largest relative change first. The meter is the share of the largest.
  const moves: RankItem[] = compared
    .filter((c) => c.before > 0)
    .map((c) => ({ c, change: (c.value - c.before) / c.before }))
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change))
    .map(({ c, change }) => ({
      id: c.id, label: c.label, icon: c.icon, value: change, text: fmt.deltaPct(change),
      direction: change > 0 ? ("up" as const) : change < 0 ? ("down" as const) : ("flat" as const),
      good: change === 0 ? null : (change > 0) === (c.good === "up"),
      onOpen: c.to ? () => go(c.to as string) : undefined,
    }));

  const retry = () => undefined;
  const result =
    state === "empty" ? { title: "Nog geen taken", action: { label: "Taak toevoegen", glyph: "plus" as const, run: () => go("/") } }
    : state === "unauthorised" ? { title: "Geen toegang tot dit team", action: { label: "Toegang aanvragen", glyph: "lock" as const, run: retry } }
    : state === "rejected" ? { detail: "De server weigerde deze periode. Probeer een kortere.", action: { label: "Opnieuw proberen", glyph: "retry" as const, run: retry } }
    : undefined;

  // The chart's days are UTC midnights; noon keeps each label on its own day in every time zone.
  const dayLabel = (x: number) => fmt.date(new Date(x + 12 * 3_600_000));
  const teamLoad = o.load.reduce((n, l) => n + l.value, 0);
  // A summary figure takes its label and glyph from its meaning, so the registry is the one place either is written.
  const soon = (id: string, meaning: MeaningId, value: number, caption: string): KpiCell => ({ id, label: meanings[meaning].word.nl, icon: glyphOf(meaning), value: unknown ? null : value, format: fmt.int, reserve: "99", caption });

  return (
    <>
      <HeaderSlot slot="status">
        {fixture === "loading" ? null : (
          <FreshnessControl at={at} since={fmt.since} now={nowMs} paused={false} onPausedChange={() => undefined} staleAfter={STALE_AFTER_MS} tick={POLL_MS} />
        )}
      </HeaderSlot>
      <Banner meaning={banner?.meaning}>{banner?.text ?? null}</Banner>
      <div className="ov-grid">
        <Panel id="week" glyph={glyphOf("section-week")} title={meanings["section-week"].word.nl} frame="section" meta="vs vorige week" state={state} result={result} className="ov-full">
          <KpiBand label="Deze week" layout="tiles" cells={cells} basis="vs vorige week" pending={loading} />
        </Panel>

        <Panel id="done" glyph={glyphOf("section-done-daily")} title={meanings["section-done-daily"].word.nl} meta="14 dagen" link={{ label: "Open Taken", run: () => go("/") }} state={state} result={result} className="ov-wide">
          <div className="panel-pad">
            <Line
              label="Afgeronde taken per dag, met het doel als stapjeslijn"
              height={280}
              series={[{ id: "done", label: "Afgerond", tone: 1, points: DAYS.map((x, i) => ({ x, y: unknown ? null : DONE_NOW[i] })) }]}
              target={{ id: "goal", label: "Doel", points: TARGET }}
              caption={unknown ? "" : `Doel ${fmt.int(o.goal.current)} per dag. ${fmt.int(o.goal.met)} van ${counted(o.goal.days, { one: "dag", other: "dagen" })} gehaald`}
              xLabel={dayLabel}
              yFormat={fmt.int}
              pending={loading}
            />
          </div>
        </Panel>

        <Panel id="moves" glyph={glyphOf("section-movements")} title={meanings["section-movements"].word.nl} meta="vs vorige week" state={state} result={result} className="ov-side">
          <div className="panel-pad">
            <RankList label="De grootste veranderingen ten opzichte van vorige week" items={unknown ? [] : moves} />
          </div>
        </Panel>

        <Panel id="load" glyph={glyphOf("section-load")} title={meanings["section-load"].word.nl} meta="open taken" state={state} result={result} className="ov-side">
          <div className="ov-body">
            {/* One figure, one meter, then the people: the team load is said once, each person once (D-248). */}
            <p className="ov-total"><span className="t-figure t-num">{fmt.int(teamLoad)}</span> <span className="t-meta">van {counted(CAPACITY * o.load.length, { one: "plek", other: "plekken" })}</span></p>
            <Meter label="Belasting van het team" value={teamLoad} limit={CAPACITY * o.load.length} warnAt={CAPACITY * o.load.length * 0.85} />
            <Bars label="Open taken per persoon" items={o.load.map((l) => ({ id: l.id, label: l.label, value: l.value }))} format={fmt.int} />
          </div>
        </Panel>

        <Panel id="projects" glyph={glyphOf("section-by-project")} title={meanings["section-by-project"].word.nl} meta="open taken" link={{ label: "Open Projecten", run: () => go("/projecten") }} state={state} result={result} className="ov-side">
          <div className="panel-pad">
            {/* Each project is a doorway: it opens the task list filtered to that project. */}
            <RankList
              label="Open taken per project"
              items={o.byProject.filter((p) => p.open > 0).slice(0, 6).map((p) => ({ id: p.id, label: p.label, value: p.open, text: `${fmt.int(p.open)} open`, onOpen: () => go(showTasksOfProject(p.id)) }))}
            />
          </div>
        </Panel>

        <Panel id="late" glyph={glyphOf("late")} title={meanings.late.word.nl} count={state === "ready" ? o.lateTasks.length : undefined} state={state} result={result} className="ov-side ov-list">
          {o.lateTasks.length > 0 ? (
            <FitList
              items={o.lateTasks}
              noun={TASK_NOUN}
              row={(t) => (
                <button type="button" className="ctl ov-row" onClick={() => go(showTask(t.id))}>
                  <Mark meaning="late" showWord={false} />
                  <span className="t-body ov-row-title">{t.title}</span>
                  <Avatar name={personName(t.owner)} keyOf={t.owner} />
                  <span className="t-meta t-num ov-row-due">{dueText(t.due)}</span>
                </button>
              )}
              onOpen={() => go("/")}
            />
          ) : (
            <EmptyState title="Niets te laat" />
          )}
        </Panel>

        <Panel
          id="taken" glyph={glyphOf("place-tasks")} title={meanings["place-tasks"].word.nl} summary link={{ label: "Open Taken", run: () => go("/") }} state={state} result={result} className="ov-half"
          keyRow={<KpiBand label="Taken in het kort" pending={loading} cells={[soon("today", "metric-today", o.tasksSoon.today, "deadline vandaag"), soon("week", "metric-week", o.tasksSoon.week, "deadline binnen 7 dagen"), soon("undated", "metric-undated", o.tasksSoon.undated, "geen datum")]} />}
        />
        <Panel
          id="projecten" glyph={glyphOf("place-projects")} title={meanings["place-projects"].word.nl} summary link={{ label: "Open Projecten", run: () => go("/projecten") }} state={state} result={result} className="ov-half"
          keyRow={<KpiBand label="Projecten in het kort" pending={loading} cells={[soon("overdue", "late", o.projectsSoon.overdue, "einddatum voorbij"), soon("soon", "metric-deliver", o.projectsSoon.soon, "binnen 30 dagen"), soon("undated", "metric-undated-end", o.projectsSoon.undated, "nog geen datum")]} />}
        />

        <Panel id="recent" glyph={glyphOf("section-recent")} title={meanings["section-recent"].word.nl} state={state} result={result} className="ov-full ov-feed">
          <FitList
            items={o.recent}
            noun={{ one: "gebeurtenis", other: "gebeurtenissen" }}
            row={(e) => (
              <button type="button" className="ctl ov-event" onClick={() => go(showTask(e.taskId))}>
                <Avatar name={personName(e.who)} keyOf={e.who} />
                <span className="ov-event-text">
                  <strong className="t-strong">{firstName(e.who)}</strong> {e.text}
                </span>
                <span className="t-meta ov-event-aside">{e.task}</span>
                <span className="t-meta t-num">{fmt.since(new Date(e.at))}</span>
              </button>
            )}
            onOpen={() => go("/")}
          />
        </Panel>
      </div>
    </>
  );
}
