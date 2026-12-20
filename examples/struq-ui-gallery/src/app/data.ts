// Deterministic data for the three screens, one value set per fixture (D-017). Nothing here reads the clock or a
// random number, so a fixture renders the same pixels every time. A figure always has a value in every fixture,
// including no-reading, where it is null (D-015). `n` is the refresh count: each poll moves a few numbers a little, so
// the changed mark has something to mark (D-180), and a refresh that changes nothing marks nothing.
import { FIXTURE_NOW, type FixtureId } from "@kit/fixtures";
import type { PanelState } from "@kit/components";

const HOUR = 3_600_000;
export const NOW = FIXTURE_NOW.getTime();

export type PanelId = "band" | "chart" | "heat" | "table" | "deploys";

/** What a panel shows under a fixture. Failures hit the panels that run the big query (D-125). */
export function overviewState(fixture: FixtureId, panel: PanelId): PanelState {
  switch (fixture) {
    case "empty": return panel === "deploys" ? "ready" : "empty";
    case "loading": return panel === "deploys" ? "ready" : "loading";
    case "unauthorised": return panel === "deploys" ? "ready" : "unauthorised";
    case "rejected": return panel === "chart" || panel === "heat" ? "rejected" : "ready";
    default: return "ready";
  }
}

const sin = (i: number, k: number) => Math.sin(i / k);

// ---------------------------------------------------------------------------
// Overzicht
// ---------------------------------------------------------------------------

export const HOURS = Array.from({ length: 24 }, (_, i) => NOW - (23 - i) * HOUR);
export const DEPLOY_AT = HOURS[21] - 50 * 60_000;

export type Kpi = { errors: number | null; p95: number | null; rps: number | null; alerts: number | null };

export function overviewKpi(fixture: FixtureId, n: number): Kpi {
  if (fixture === "no-reading") return { errors: null, p95: null, rps: null, alerts: null };
  const stress = fixture === "stress";
  const jitter = n % 3;
  return {
    errors: stress ? 0.028 : 0.0042 + jitter * 0.0003,
    p95: stress ? 412 : 287 + jitter * 3,
    rps: stress ? 3860 : 1240 + jitter * 18,
    alerts: stress ? 7 : 1,
  };
}

export type SeriesRows = { p50: Array<number | null>; p95: Array<number | null>; p99: Array<number | null>; errors: Array<number | null>; prevErrors: Array<number | null> };

export function overviewSeries(fixture: FixtureId, n: number): SeriesRows {
  const stress = fixture === "stress";
  const gapFrom = fixture === "no-reading" ? 17 : 99;
  const lift = stress ? 1.45 : 1;
  const p50 = HOURS.map((_, i) => Math.round((178 + 14 * sin(i, 2.6) + (i >= 19 ? (i - 18) * 6 : 0) + (i === 23 ? n % 3 : 0)) * lift));
  const p95 = p50.map((v, i) => Math.round(v * 1.34 + (i >= 20 ? (i - 19) * 7 : 0)));
  const p99 = p95.map((v, i) => Math.round(v * 1.38 + 6 * sin(i, 1.7)));
  const errors = HOURS.map((_, i) => Number(((stress ? 0.012 : 0.0028) + 0.0009 * sin(i, 2.1) + (i >= 20 ? (stress ? 0.007 : 0.0009) * (i - 19) : 0)).toFixed(4)));
  const prevErrors = HOURS.map((_, i) => Number((0.0026 + 0.0007 * sin(i + 3, 2.3)).toFixed(4)));
  const gap = <T,>(a: T[]): Array<T | null> => a.map((v, i) => (i >= gapFrom ? null : v));
  return { p50: gap(p50), p95: gap(p95), p99: gap(p99), errors: gap(errors), prevErrors };
}

export const HOSTS = Array.from({ length: 24 }, (_, i) => `web-${String(i + 1).padStart(2, "0")}`);
export const HEAT_ROWS = HOSTS.slice(0, 8);

/** 8 hosts by 24 hours of p95 latency in ms. The last hours of two hosts run hot. */
export function heatValues(fixture: FixtureId): Array<Array<number | null>> {
  const stress = fixture === "stress";
  return HEAT_ROWS.map((_, r) =>
    HOURS.map((_, c) => {
      if (fixture === "no-reading" && c >= 18) return null;
      const base = 140 + 22 * ((r * 7 + c * 3) % 5) + 14 * sin(c + r, 2.2);
      const hot = (r === 2 && c >= 20) || (stress && (r === 5 || r === 6) && c >= 17) ? 112 + (c - 16) * 6 : 0;
      return Math.round(base + hot);
    }),
  );
}
export const HEAT_BREACH = 300;
export const HEAT_MORE = HOSTS.length - HEAT_ROWS.length;

export type Alert = { id: string; severity: "failed" | "late" | "info"; text: string; host: string; at: number };

const ALERT_TEXTS = ["Latentie boven de waarschuwing", "Certificaat verloopt over 12 dagen", "Schijfruimte onder 20 procent", "Trage query op de bestelling", "Herstart na een nieuwe versie", "Geheugengebruik loopt op", "Time-outs naar de betaalbron", "Verbindingen naar de database", "Wachtrij groeit sneller dan hij leegloopt", "Back-up langer dan verwacht", "Kleine piek in 404 antwoorden", "Cache is bijna vol", "Nieuwe versie uitgerold", "Gezondheidscheck herstelde zich", "Logvolume hoger dan normaal"];

export function alertsFor(fixture: FixtureId, n = 0): Alert[] {
  if (fixture === "empty") return [];
  const stress = fixture === "stress";
  const total = stress ? 22 : 4;
  const failed = stress ? 3 : 0;
  const late = stress ? 4 : 1;
  return Array.from({ length: total }, (_, i): Alert => ({
    id: `a${i}`,
    severity: i < failed ? "failed" : i < failed + late || (n % 2 === 1 && i === failed + late) ? "late" : "info",
    text: ALERT_TEXTS[i % ALERT_TEXTS.length],
    host: HOSTS[(i * 5) % HOSTS.length],
    at: NOW - (i * 11 + 4) * 60_000,
  }));
}
const rank = { failed: 0, late: 1, info: 2 } as const;
export const sortAlerts = (a: Alert[]) => [...a].sort((x, y) => rank[x.severity] - rank[y.severity] || y.at - x.at);

export const DEPLOYS = [
  { id: "d1", name: "checkout 2026.12.19-3", at: DEPLOY_AT, by: "Anna de Vries" },
  { id: "d2", name: "checkout 2026.12.19-2", at: NOW - 9 * HOUR, by: "Pieter Bakker" },
  { id: "d3", name: "betaling 2026.12.18-1", at: NOW - 22 * HOUR, by: "Sanne Jansen" },
  { id: "d4", name: "checkout 2026.12.17-4", at: NOW - 45 * HOUR, by: "Anna de Vries" },
  { id: "d5", name: "voorraad 2026.12.16-2", at: NOW - 70 * HOUR, by: "Mohamed Aziz" },
  { id: "d6", name: "checkout 2026.12.15-1", at: NOW - 95 * HOUR, by: "Pieter Bakker" },
];

// ---------------------------------------------------------------------------
// Omzet
// ---------------------------------------------------------------------------

export type RevenueState = (fixture: FixtureId, panel: "band" | "trend" | "channels" | "cohort" | "accounts") => PanelState;

export const revenueState: RevenueState = (fixture, panel) => {
  switch (fixture) {
    case "empty": return "empty";
    case "loading": return "loading";
    case "unreachable": return "unreachable";
    case "unauthorised": return panel === "accounts" ? "unauthorised" : "ready";
    case "rejected": return panel === "trend" ? "rejected" : "ready";
    default: return "ready";
  }
};

export const MONTHS = Array.from({ length: 18 }, (_, i) => Date.UTC(2025, 1 + i, 1));
export const TREND_MARKER = Date.UTC(2026, 3, 1);

export function mrrSeries(fixture: FixtureId): { now: Array<number | null>; previous: Array<number | null> } {
  const stress = fixture === "stress" ? 1.6 : 1;
  const now = MONTHS.map((_, i) => Math.round((296000 + i * 11200 + (i >= 14 ? (i - 13) * 3600 : 0) + 3400 * sin(i, 1.6)) * stress));
  const previous = MONTHS.map((_, i) => Math.round((258000 + i * 9300 + 2200 * sin(i + 2, 1.9)) * stress));
  const gapped = now.map((v, i) => (fixture === "no-reading" && i >= MONTHS.length - 3 ? null : v));
  return { now: gapped, previous };
}

/** Revenue by plan for one month's total, so the ring and the Maandomzet figure are the same number (D-017). */
const PLAN_SPLIT = [["Enterprise", 188400], ["Team", 176900], ["Starter", 107300]] as const;
export function planShares(total: number): Array<{ id: string; label: string; value: number }> {
  const sum = PLAN_SPLIT.reduce((n, [, v]) => n + v, 0);
  const parts = PLAN_SPLIT.map(([id, v]) => ({ id, label: id, value: Math.round((total * v) / sum) }));
  // The last share takes the rounding, so the parts always add up to the total.
  const head = parts.slice(0, -1).reduce((n, p) => n + p.value, 0);
  parts[parts.length - 1].value = total - head;
  return parts;
}
/** The latest month with a reading: what the band and the ring both start from. */
export function latestMrr(fixture: FixtureId): number {
  const known = mrrSeries(fixture).now.filter((v): v is number => v !== null);
  return known[known.length - 1] ?? 0;
}

export const MOVEMENT = (fixture: FixtureId) => {
  const k = fixture === "stress" ? 1.6 : 1;
  return [
    { id: "new", label: "Nieuw", value: Math.round(31800 * k) },
    { id: "expansion", label: "Uitbreiding", value: Math.round(12400 * k) },
    { id: "contraction", label: "Krimp", value: -Math.round(6200 * k) },
    { id: "churn", label: "Verloop", value: -Math.round(23800 * k) },
  ];
};

export const CHANNELS = [
  { id: "organic", label: "Zoeken", value: 148200 },
  { id: "partners", label: "Partners", value: 121400 },
  { id: "direct", label: "Direct", value: 96800 },
  { id: "email", label: "E-mail", value: 54300 },
  { id: "social", label: "Social", value: 31200 },
  { id: "events", label: "Evenementen", value: 20700 },
];
export const CHANNELS_MORE = 4;

export const COHORT_ROWS = Array.from({ length: 8 }, (_, i) => ({ id: `c${i}`, label: new Intl.DateTimeFormat("nl-NL", { month: "short", year: "2-digit", timeZone: "UTC" }).format(Date.UTC(2026, i, 1)) }));
export const COHORT_COLS = Array.from({ length: 12 }, (_, i) => ({ id: `m${i}`, label: `Mnd ${i}` }));
/** Share of the cohort lost by month: a triangle, older cohorts have more months. */
export function cohortValues(fixture: FixtureId): Array<Array<number | null>> {
  const k = fixture === "stress" ? 1.5 : 1;
  return COHORT_ROWS.map((_, r) => COHORT_COLS.map((_, c) => (c > 7 - r + 3 ? null : Number((Math.min(0.5, (0.01 + c * 0.018 + 0.004 * ((r + c) % 3)) * k)).toFixed(3)))));
}

export type Account = { id: string; name: string; plan: "Starter" | "Team" | "Enterprise"; change: number; usage: number; limit: number };
const NAMES = ["Bakkerij De Gouden Korenaar", "Dakdekkers Oost", "Elektra Zuid", "Vondel Notarissen", "Haven Logistiek", "Studio Noord", "Kaasboer Alkmaar", "Fietsenmaker Utrecht", "Zonnepanelen Dorpsweg", "Tuinbouw De Lier", "Brouwerij Het Anker", "Accountants Rijn", "Loodgieter Limburg", "Schildersbedrijf Vos", "Boekhandel De Kring", "Autoschade Zwolle"];
export function accountsFor(fixture: FixtureId, plans: readonly string[]): Account[] {
  const everyone = NAMES.map((name, i): Account => ({
    id: `acc${i}`,
    name,
    plan: i % 5 === 0 ? "Enterprise" : i % 2 ? "Team" : "Starter",
    change: Math.round((i % 4 === 3 ? -1 : 1) * (4800 - i * 230) * (fixture === "stress" ? 1.6 : 1)),
    usage: [62, 91, 48, 104, 77, 83, 39, 95, 70, 58, 88, 66, 52, 99, 45, 73][i],
    limit: 100,
  }));
  const all = everyone;
  return plans.length ? all.filter((a) => plans.includes(a.plan)) : all;
}

// ---------------------------------------------------------------------------
// Instellingen
// ---------------------------------------------------------------------------

export type PanelItem = { id: string; name: string; question: string; source: string | null; made: number };
export const SEED_PANELS: PanelItem[] = [
  { id: "p1", name: "Omzet per week", question: "revenue", source: "Betaalbron", made: NOW - 9 * 24 * HOUR },
  { id: "p2", name: "Fouten na een uitrol", question: "errors", source: "Logboek", made: NOW - 6 * 24 * HOUR },
  { id: "p3", name: "Wachttijd in de winkel", question: "custom", source: null, made: NOW - 2 * 24 * HOUR },
  { id: "p4", name: "Nieuwe klanten", question: "revenue", source: "Betaalbron", made: NOW - 1 * 24 * HOUR },
];
export const STRESS_PANELS: PanelItem[] = [
  ...SEED_PANELS,
  { id: "px", name: "Wekelijkse terugblik op omzet, verloop en uitbreiding per kanaal voor alle landen", question: "revenue", source: "Betaalbron", made: NOW - 3 * HOUR },
  ...Array.from({ length: 26 }, (_, i): PanelItem => ({ id: `ps${i}`, name: `Paneel voor locatie ${i + 1}`, question: i % 2 ? "errors" : "revenue", source: i % 3 ? "Logboek" : null, made: NOW - (i + 5) * HOUR })),
];
