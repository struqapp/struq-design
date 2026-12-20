// Screen A, "Overzicht": the operational view (D-151, D-153). Compact reading, polled every 30 seconds, with a
// freshness control, filters in the header, a band of four cells, a chart with two tabs, a heatmap, the alerts that
// need a decision and a closed list of deploys. Every state comes from the fixture: the same panels, the same boxes,
// different faces (D-017, D-099).
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import {
  AskTwiceButton, Button, EmptyState, FilterSelect, FitList, FreshnessControl, HeaderAction, HeaderSlot, Heatmap, KpiBand, Line, Mark, notifyUndo, Panel,
  useChangedKeys, type KpiCell, type PanelAction, type PanelState,
} from "@kit/components";
import { useScreenFixture, type FixtureId } from "@kit/fixtures";
import { variants } from "@kit/motion";
import {
  alertsFor, DEPLOY_AT, DEPLOYS, HEAT_BREACH, HEAT_MORE, HEAT_ROWS, heatValues, HOURS, overviewKpi, overviewSeries, overviewState, sortAlerts, type Alert, type PanelId,
} from "../app/data";
import { fmt } from "../app/fmt";
import { POLL_MS, STALE_AFTER_MS, useLive } from "../app/live";
import { BandTwin, BannerRow, ChartTwin, face } from "./shared";

export const OVERVIEW_FIXTURES: readonly FixtureId[] = ["normal", "stress", "empty", "loading", "stale", "unreachable", "unauthorised", "rejected", "no-reading"];

const PERIODS = [
  { id: "1h", label: "1 uur" },
  { id: "24h", label: "24 uur" },
  { id: "7d", label: "7 dagen" },
];
const ENVIRONMENTS = [
  { id: "prod", label: "Productie" },
  { id: "staging", label: "Staging" },
  { id: "test", label: "Test" },
];

const time = (x: number) => fmt.time(new Date(x));
const ms = (v: number) => `${fmt.int(v)} ms`;

function AlertRow({ alert, changed }: { alert: Alert; changed: boolean }) {
  const meaning = alert.severity === "failed" ? "failed" : alert.severity === "late" ? "late" : "info";
  return (
    <div className="gx-alert changed" data-changed={changed ? "" : undefined} data-alert={alert.id}>
      <Mark meaning={meaning} showWord={false} />
      <span className="t-body gx-alert-text">{alert.text}</span>
      <span className="t-meta gx-alert-host">{alert.host}</span>
      <span className="t-meta t-num gx-alert-time">{fmt.since(new Date(alert.at))}</span>
    </div>
  );
}

export function Overview() {
  const fixture = useScreenFixture(OVERVIEW_FIXTURES);
  const live = useLive(fixture);
  const [period, setPeriod] = useState<string[]>(["24h"]);
  const [env, setEnv] = useState<string[]>(["prod"]);
  const [tab, setTab] = useState("latency");
  const [deploysOpen, setDeploysOpen] = useState(false);
  const [acked, setAcked] = useState<ReadonlySet<string>>(new Set());
  const [later, setLater] = useState<readonly string[]>([]);

  const state = (panel: PanelId): PanelState => overviewState(fixture, panel);
  const kpi = overviewKpi(fixture, live.n);
  const series = useMemo(() => overviewSeries(fixture, live.n), [fixture, live.n]);
  const heat = useMemo(() => heatValues(fixture), [fixture]);
  const allAlerts = useMemo(() => sortAlerts(alertsFor(fixture, live.n)), [fixture, live.n]);
  const open = allAlerts.filter((a) => !acked.has(a.id));
  // The queue: postponed items go to the back, in the order they were postponed (D-080, D-218).
  const alerts = [...open.filter((a) => !later.includes(a.id)), ...later.flatMap((id) => open.filter((a) => a.id === id))];
  const current = alerts[0];
  const queue = alerts.slice(1);
  // A short queue shows every row and the box takes its content height; a long one is fitted and counted (D-097).
  const compactQueue = queue.length <= 5;
  const changed = useChangedKeys(allAlerts, (a) => a.id, (a) => `${a.severity}|${a.text}`);

  const retry = () => live.refresh();
  const request = () => undefined;
  const connect = { label: "Bron verbinden", glyph: "plus" as const, run: () => undefined };
  const empty = (title: string, action = connect) => ({ emptyTitle: title, emptyAction: action, retry, request });
  // Nothing at all is one reason, so it is said once for the whole screen (D-125, D-248).
  const nothing = fixture === "empty";

  const failed = alerts.filter((a) => a.severity === "failed").length;
  const late = alerts.filter((a) => a.severity === "late").length;
  // The figure and its caption read the same list the panel below shows: one source (D-017).
  const alertCaption = failed ? `${failed} kritiek` : late ? `${late} te laat` : "Alles rustig";
  const errStatus = kpi.errors === null ? undefined : kpi.errors >= 0.01 ? "danger" : kpi.errors >= 0.008 ? "warn" : undefined;
  const p95Status = kpi.p95 === null ? undefined : kpi.p95 >= 300 ? "danger" : kpi.p95 >= 240 ? "warn" : undefined;

  const cells: KpiCell[] = [
    {
      id: "errors", label: "Foutpercentage", icon: "bug", value: kpi.errors, format: fmt.pct, round: false, reserve: "99,9%", status: errStatus,
      delta: { text: `${fmt.delta(0.1)} pp`, direction: "up", good: false },
    },
    {
      id: "p95", label: "P95-latentie", icon: "timer", value: kpi.p95, format: ms, reserve: "9.999 ms", status: p95Status,
      delta: { text: `${fmt.delta(12)} ms`, direction: "up", good: false },
    },
    {
      id: "rps", label: "Verzoeken/s", icon: "analytics", value: kpi.rps, format: fmt.int, reserve: "99.999",
      delta: { text: `${fmt.delta(4)}%`, direction: "up", good: null },
    },
    {
      id: "alerts", label: "Waarschuwingen", icon: "bell", value: kpi.alerts === null ? null : alerts.length, format: fmt.int, reserve: "99",
      status: failed ? "danger" : undefined, caption: alertCaption,
    },
  ];

  const lineSeries = (key: "p50" | "p95" | "p99", label: string, tone: 1 | 2 | 3) => ({ id: key, label, tone, points: HOURS.map((x, i) => ({ x, y: series[key][i] })) });

  const ack = (id: string) => {
    setAcked((s) => new Set(s).add(id));
    notifyUndo("Waarschuwing bevestigd", () => setAcked((s) => { const n = new Set(s); n.delete(id); return n; }));
  };

  const postpone = (id: string) => setLater((l) => [...l.filter((x) => x !== id), id]);
  // The outward verb has no undo: it leaves the building (D-217), so the item simply leaves the queue.
  const send = (id: string) => setAcked((s) => new Set(s).add(id));

  const headerActions: PanelAction = { id: "refresh", label: "Vernieuwen", glyph: "refresh", kind: "secondary", run: live.refresh, keys: "R" };
  const hostsAction: PanelAction = { id: "hosts", label: `Nog ${HEAT_MORE} hosts`, glyph: "chevron-right", run: () => undefined };

  const banner = <BannerRow meaning="unreachable">{fixture === "unreachable" ? `Gegevens van ${time(live.at ?? HOURS[0])}, verbinding weg` : null}</BannerRow>;

  if (nothing) {
    return (
      <>
        {banner}
        <div className="gx-screen-empty">
          <EmptyState title="Nog geen verkeer" action={connect} />
        </div>
      </>
    );
  }

  return (
    <>
      <HeaderSlot slot="status">
        <FreshnessControl at={live.at} since={fmt.since} now={() => HOURS[HOURS.length - 1]} paused={live.paused} onPausedChange={live.setPaused} staleAfter={STALE_AFTER_MS} tick={POLL_MS} />
      </HeaderSlot>
      <HeaderSlot slot="actions">
        <FilterSelect axis="Periode" options={PERIODS} value={period} onChange={setPeriod} defaultValue={["24h"]} />
        <FilterSelect axis="Omgeving" options={ENVIRONMENTS} value={env} onChange={setEnv} defaultValue={["prod"]} />
        <HeaderAction action={headerActions} />
      </HeaderSlot>

      {banner}

      <Panel
        id="health"
        glyph="gauge"
        title="Gezondheid" frame="section"
        meta="vs vorig uur"
        state={state("band")}
        skeleton={<BandTwin />}
        result={face(state("band"), empty("Nog geen verkeer. Verbind een bron."))}
        className="gx-h-band"
      >
        <KpiBand label="Gezondheid" cells={cells} basis="vs vorig uur" />
      </Panel>

      <Panel
        id="latency"
        glyph="timer"
        title="Waarom is de latentie hoger?"
        tabs={[{ id: "latency", label: "Latentie" }, { id: "errors", label: "Fouten" }]}
        tab={tab}
        onTab={setTab}
        state={state("chart")}
        skeleton={<ChartTwin height={200} />}
        result={face(state("chart"), { ...empty("Nog geen verkeer. Verbind een bron."), detail: "Query afgewezen, venster te groot. Kies minder uren." })}
        className="gx-h-chart"
      >
        <div className="panel-pad">
          {tab === "latency" ? (
            <Line
              label="Latentie per uur: P50, P95 en P99"
              series={[lineSeries("p50", "P50", 1), lineSeries("p95", "P95", 2), lineSeries("p99", "P99", 3)]}
              xLabel={time}
              yFormat={ms}
              references={[
                { id: "limit", y: 300, label: "limiet 300 ms", tone: "danger" },
                { id: "warn", y: 240, label: "waarschuwing 240 ms", tone: "warn", dashed: true },
              ]}
              markers={[{ x: DEPLOY_AT, label: `deploy ${time(DEPLOY_AT)}` }]}
            />
          ) : (
            <Line
              label="Foutpercentage per uur, met de vorige dag erachter"
              series={[
                { id: "previous", label: "Vorige dag", previous: true, points: HOURS.map((x, i) => ({ x, y: series.prevErrors[i] })) },
                { id: "errors", label: "Fouten", tone: 1, points: HOURS.map((x, i) => ({ x, y: series.errors[i] })) },
              ]}
              xLabel={time}
              yFormat={fmt.pct}
              references={[{ id: "limit", y: 0.01, label: "limiet 1%", tone: "danger" }]}
              markers={[{ x: DEPLOY_AT, label: `deploy ${time(DEPLOY_AT)}` }]}
            />
          )}
        </div>
      </Panel>

      <Panel
        id="hosts"
        glyph="device"
        title="Waar zit het?"
        state={state("heat")}
        skeleton={<ChartTwin height={186} />}
        result={face(state("heat"), { ...empty("Nog geen verkeer. Verbind een bron."), detail: "Query afgewezen, venster te groot. Kies minder uren." })}
        bar={state("heat") === "ready" ? [hostsAction] : undefined}
        className="gx-h-heat gx-has-bar"
      >
        <div className="panel-pad">
          <Heatmap
            label="P95-latentie per host per uur"
            rows={HEAT_ROWS.map((label) => ({ id: label, label }))}
            cols={HOURS.map((x) => ({ id: String(x), label: time(x) }))}
            values={heat}
            format={ms}
            breach={HEAT_BREACH}
          />
        </div>
      </Panel>

      <Panel
        id="alerts"
        glyph="bell"
        title="Waarschuwingen"
        count={state("table") === "ready" ? alerts.length : undefined}
        state={state("table")}
        skeleton={<ChartTwin height={182} />}
        result={face(state("table"), empty("Geen open waarschuwingen", undefined as never))}
        className={compactQueue ? "gx-h-fit" : "gx-h-table"}
      >
        {current ? (
          <div className="gx-queue">
            <div className="gx-current" data-current={current.id}>
              <AlertRow alert={current} changed={changed.has(current.id)} />
              <div className="gx-verbs" role="group" aria-label="Acties voor deze waarschuwing">
                <Button variant="secondary" glyph="check" onClick={() => ack(current.id)}>Bevestigen</Button>
                <Button variant="secondary" glyph="clock" onClick={() => postpone(current.id)}>Uitstellen</Button>
                <AskTwiceButton glyph="send" confirmLabel="Nu versturen" onConfirm={() => send(current.id)}>Klant mailen</AskTwiceButton>
              </div>
            </div>
            {queue.length && compactQueue ? (
              <div className="fit-list" role="list">
                {queue.map((a) => (
                  <div role="listitem" className="fit-row" key={a.id}>
                    <AlertRow alert={a} changed={changed.has(a.id)} />
                  </div>
                ))}
              </div>
            ) : queue.length ? (
              <FitList items={queue} noun={{ one: "waarschuwing", other: "waarschuwingen" }} row={(a) => <AlertRow alert={a} changed={changed.has(a.id)} />} onOpen={() => undefined} />
            ) : (
              <div />
            )}
          </div>
        ) : (
          <EmptyState title="Geen open waarschuwingen" />
        )}
      </Panel>

      <Panel
        id="deploys"
        glyph="package"
        title="Recente deploys"
        count={DEPLOYS.length}
        skeleton={<span />}
        actions={[{ id: "toggle", label: deploysOpen ? "Sluiten" : "Openen", glyph: deploysOpen ? "chevron-up" : "chevron-down", run: () => setDeploysOpen((o) => !o) }]}
      >
        <AnimatePresence initial={false}>
          {deploysOpen ? (
            <motion.div key="open" variants={variants.fold} initial="closed" animate="open" exit="closed" className="gx-fold">
              {DEPLOYS.map((d) => (
                <div className="gx-deploy" key={d.id}>
                  <span className="t-body gx-alert-text">{d.name}</span>
                  <span className="t-meta">{d.by}</span>
                  <span className="t-meta t-num">{fmt.since(new Date(d.at))}</span>
                </div>
              ))}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </Panel>
    </>
  );
}
