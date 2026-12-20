// Screen B, "Omzet": the analytical view (D-151, D-152). A batch screen: the data is daily, so there is no live control
// and the header states how fresh it is in plain words. Wide, read in one go: a band of four, a trend against the
// previous period with the price change marked, the movement behind the number, channels, a cohort heatmap and the
// accounts behind it, all under one plan filter. One question per panel; the number is never alone (D-152).
import { useMemo, useState } from "react";
import {
  Avatar, Bars, EmptyState, FilterSelect, FitList, HeaderSlot, Heatmap, KpiBand, Line, Meter, Panel, Ring, type KpiCell, type PanelAction,
} from "@kit/components";
import { useScreenFixture, type FixtureId } from "@kit/fixtures";
import {
  accountsFor, CHANNELS, CHANNELS_MORE, COHORT_COLS, COHORT_ROWS, cohortValues, latestMrr, MONTHS, mrrSeries, MOVEMENT, NOW, planShares, revenueState, TREND_MARKER, type Account,
} from "../app/data";
import { fmt } from "../app/fmt";
import { BandTwin, BannerRow, ChartTwin, face } from "./shared";

export const REVENUE_FIXTURES: readonly FixtureId[] = ["normal", "stress", "empty", "loading", "stale", "unreachable", "unauthorised", "rejected", "no-reading"];

const PLANS = [
  { id: "Starter", label: "Starter" },
  { id: "Team", label: "Team" },
  { id: "Enterprise", label: "Enterprise" },
];
const PERIODS = [
  { id: "12m", label: "12 maanden" },
  { id: "18m", label: "18 maanden" },
];
const monthLabel = (x: number) => new Intl.DateTimeFormat("nl-NL", { month: "short", year: "2-digit", timeZone: "UTC" }).format(x);

function AccountRow({ account }: { account: Account }) {
  return (
    <div className="gx-account">
      <Avatar name={account.name} kind="company" size={24} />
      <span className="t-body gx-account-name">{account.name}</span>
      <span className="t-meta gx-account-plan">{account.plan}</span>
      <span className="t-body t-num gx-account-change" data-neg={account.change < 0 ? "" : undefined}>{fmt.delta(account.change)}</span>
      <span className="gx-account-meter">
        <Meter value={account.usage} limit={100} label={`Verbruik ${account.name}`} />
      </span>
    </div>
  );
}

export function Revenue() {
  const fixture = useScreenFixture(REVENUE_FIXTURES);
  const [plans, setPlans] = useState<string[]>([]);
  const [period, setPeriod] = useState<string[]>(["18m"]);
  const [tab, setTab] = useState("trend");

  const state = (panel: Parameters<typeof revenueState>[1]) => revenueState(fixture, panel);
  const mrr = useMemo(() => mrrSeries(fixture), [fixture]);
  const stress = fixture === "stress" ? 1.6 : 1;
  const none = fixture === "no-reading";
  const accounts = useMemo(() => accountsFor(fixture, plans), [fixture, plans]);
  const cohort = useMemo(() => cohortValues(fixture), [fixture]);
  const through = new Date(NOW - 86_400_000);
  const months = period[0] === "12m" ? 12 : 18;
  const from = MONTHS.length - months;

  const retry = () => undefined;
  const request = () => undefined;
  const connect = { label: "Bron verbinden", glyph: "plus" as const, run: () => undefined };
  const faceOf = (s: ReturnType<typeof state>, title: string) => face(s, { emptyTitle: title, emptyAction: connect, retry, request, detail: "Query afgewezen, venster te groot. Kies minder maanden." });

  const latest = mrr.now[MONTHS.length - 1];
  const before = mrr.now[MONTHS.length - 2];
  const cells: KpiCell[] = [
    {
      id: "mrr", label: "Maandomzet", icon: "euro", value: latest, format: fmt.money, reserve: "€ 999.999",
      delta: before !== null && latest !== null ? { text: fmt.pct((latest - before) / before), direction: "up", good: true } : undefined,
    },
    { id: "net", label: "Nieuw", icon: "trend", value: none ? null : Math.round(31800 * stress), format: fmt.money, reserve: "€ 99.999", delta: { text: fmt.money(2100), direction: "up", good: true } },
    {
      id: "churn", label: "Verloop", icon: "customer", value: none ? null : 0.021 * stress, format: fmt.pct, round: false, reserve: "99,9%", status: stress > 1 ? "danger" : undefined,
      delta: { text: "+0,2 pp", direction: "up", good: false },
    },
    { id: "arpu", label: "Per klant", icon: "receipt", value: none ? null : Math.round(412 * stress), format: fmt.money, reserve: "€ 9.999", delta: { text: fmt.delta(0.014 * 100) + "%", direction: "up", good: true } },
  ];

  const trendSeries = [
    { id: "previous", label: "Vorig jaar", previous: true, points: MONTHS.slice(from).map((x, i) => ({ x, y: mrr.previous[from + i] })) },
    { id: "now", label: "Dit jaar", tone: 1 as const, points: MONTHS.slice(from).map((x, i) => ({ x, y: mrr.now[from + i] })) },
  ];
  // The ring splits the same month the Maandomzet figure shows, so the two agree (D-017).
  const planShare = planShares(latestMrr(fixture));
  const planTotal = planShare.reduce((s, p) => s + p.value, 0);

  const exportAction: PanelAction = { id: "export", label: "Exporteren", glyph: "download", run: () => undefined };
  const channelsAction: PanelAction = { id: "channels", label: `Nog ${CHANNELS_MORE} kanalen`, glyph: "chevron-right", run: () => undefined };
  const staleBanner = fixture === "stale" ? `Gegevens van ${fmt.since(new Date(NOW - 3 * 86_400_000))}, de nachtelijke run mislukte` : null;
  const unreachableBanner = fixture === "unreachable" ? "Gegevens niet van nu, geen verbinding" : null;
  const banner = <BannerRow meaning={fixture === "stale" ? "stale" : "unreachable"}>{staleBanner ?? unreachableBanner}</BannerRow>;

  // No data at all is one reason, so the screen says it once: no sections, tabs, export or "Gegevens t/m" line (D-125, D-248).
  if (fixture === "empty") {
    return (
      <>
        {banner}
        <div className="gx-screen-empty">
          <EmptyState title="Nog geen omzet" action={connect} />
        </div>
      </>
    );
  }

  return (
    <>
      <HeaderSlot slot="status">
        <span className="t-meta gx-batch" data-state={fixture === "stale" ? "stale" : "fresh"}>
          {none || fixture === "loading" ? "Geen meting" : `Gegevens t/m ${fmt.date(through)} (dagelijks)`}
        </span>
      </HeaderSlot>
      <HeaderSlot slot="actions">
        <FilterSelect axis="Plan" options={PLANS} value={plans} onChange={setPlans} multiple resultCount={accounts.length} />
        <FilterSelect axis="Periode" options={PERIODS} value={period} onChange={setPeriod} defaultValue={["18m"]} />
      </HeaderSlot>

      <p className="t-meta gx-batch-line">{none || fixture === "loading" ? "Geen meting" : `Gegevens t/m ${fmt.date(through)} (dagelijks)`}</p>
      {banner}

      <Panel id="mrr-band" glyph="euro" title="Omzet" meta="vs vorige maand" frame="section" state={state("band")} skeleton={<BandTwin />} result={faceOf(state("band"), "Nog geen omzet. Verbind een bron.")} actions={[exportAction]} className="gx-h-band">
        <KpiBand label="Omzet" cells={cells} basis="vs vorige maand" />
      </Panel>

      <Panel
        id="trend"
        glyph="trend"
        title="Groeit de omzet sneller dan vorig jaar?"
        tabs={[{ id: "trend", label: "Trend" }, { id: "plan", label: "Per plan" }]}
        tab={tab}
        onTab={setTab}
        state={state("trend")}
        skeleton={<ChartTwin height={240} />}
        result={faceOf(state("trend"), "Nog geen omzet. Verbind een bron.")}
        className="gx-h-chart-lg"
      >
        <div className="panel-pad">
          {tab === "trend" ? (
            <Line
              label="Terugkerende omzet per maand, met vorig jaar erachter"
              series={trendSeries}
              xLabel={monthLabel}
              yFormat={fmt.money}
              height={240}
              markers={[{ x: TREND_MARKER, label: "prijswijziging" }]}
              inProgress={{ open: MONTHS[MONTHS.length - 1] }}
            />
          ) : (
            <Ring label="Aandeel per plan" shares={planShare} total={fmt.big(planTotal)} format={fmt.big} />
          )}
        </div>
      </Panel>

      <div className="row-equal" data-cols="2">
        <Panel id="movement" glyph="swap" title="Wat bewoog de omzet?" state={state("channels")} skeleton={<ChartTwin height={146} />} result={faceOf(state("channels"), "Nog geen omzet. Verbind een bron.")} className="gx-h-bars gx-has-bar">
          <Bars label="Beweging van de omzet deze maand" items={MOVEMENT(fixture)} format={fmt.delta} signed />
        </Panel>
        <Panel
          id="channels"
          glyph="globe"
          title="Waar komt het vandaan?"
          state={state("channels")}
          skeleton={<ChartTwin height={146} />}
          result={faceOf(state("channels"), "Nog geen omzet. Verbind een bron.")}
          bar={state("channels") === "ready" ? [channelsAction] : undefined}
          className="gx-h-bars gx-has-bar"
        >
          <Bars label="Omzet per kanaal" items={CHANNELS.map((c) => ({ ...c, value: Math.round(c.value * stress) }))} format={fmt.big} tone={2} />
        </Panel>
      </div>

      <Panel
        id="cohort"
        glyph="customer"
        title="Hoeveel klanten blijven?"
        state={state("cohort")}
        skeleton={<ChartTwin height={186} />}
        result={faceOf(state("cohort"), "Nog geen klanten. Verbind een bron.")}
        className="gx-h-heat"
      >
        <div className="panel-pad">
          <Heatmap label="Verloop per instroommaand" rows={COHORT_ROWS} cols={COHORT_COLS} values={cohort} format={fmt.pct} breach={0.2} />
        </div>
      </Panel>

      <Panel
        id="accounts"
        glyph="company"
        title="Wie draagt het bij?"
        count={state("accounts") === "ready" ? accounts.length : undefined}
        state={state("accounts")}
        result={faceOf(state("accounts"), "Nog geen accounts. Verbind een bron.")}
        className="gx-h-table"
      >
        {accounts.length ? (
          <FitList items={accounts} noun={{ one: "account", other: "accounts" }} row={(a) => <AccountRow account={a} />} onOpen={() => undefined} />
        ) : (
          <EmptyState title="Geen accounts met deze filters" action={{ label: "Filters wissen", glyph: "close", run: () => setPlans([]) }} />
        )}
      </Panel>
    </>
  );
}

