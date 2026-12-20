// The page "Componenten": every kit component in every state, driven by the fixtures like the other screens. The large
// panel follows the fixture switch (D-017); the sections below show each component alone (D-189).
import { useEffect, useMemo, useState } from "react";
import {
  ActivityList, Avatar, Bars, Button, ChoiceGroup, Dialog, dismissLabel, EmptyState, Field, FilterSelect, FitList, Figure, FreshnessControl, HoldButton, Heatmap, Icon, IconButton,
  confirmHeavy, InlineEdit, Kbd, KpiBand, Line, Mark, Menu, Meter, notify, notifyUndo, Panel, Popup, RankList, ReadState, ResultFace, Ring, SaveLine, Segmented, SettingsRow,
  SettingsDangerButton, SettingsSection, Sheet, Skeleton, SkeletonRows, Spark, SplitMeter, StatusGlyph, StatusShape, Switch, TextArea, Tooltip, useAutosave,
  type KeyFigure, type PanelAction, type PanelState,
} from "@kit/components";
import { FIXTURE_IDS, useScreenFixture, type FixtureId } from "@kit/fixtures";
import { SHAPE_GLYPHS, kitMeanings } from "@kit/meanings";
import { HEAT_ROWS, heatValues, HOURS, latestMrr, NOW, planShares } from "../app/data";
import { fmt } from "../app/fmt";
import { STALE_AFTER_MS } from "../app/live";

// The ring demo splits the same month the Omzet screen shows, so the numbers agree across the gallery (D-017).
const DEMO_MRR = latestMrr("normal");
const DEMO_PLANS = planShares(DEMO_MRR);

type Job = { id: number; name: string; status: keyof typeof kitMeanings; amount: number };

const JOBS: Job[] = [
  { id: 1, name: "Dakrenovatie Vondelstraat", status: "needs-you", amount: 18450 },
  { id: 2, name: "Offerte Bakkerij De Gouden Korenaar", status: "waiting", amount: 6200 },
  { id: 3, name: "Keukenverbouwing familie Jansen", status: "working", amount: 24900 },
  { id: 4, name: "Onderhoud ventilatie kantoor", status: "late", amount: 2150 },
  { id: 5, name: "Schilderwerk trappenhuis", status: "done", amount: 3880 },
  { id: 6, name: "Zonnepanelen Dorpsweg 14", status: "paused", amount: 11200 },
  { id: 7, name: "Badkamer gastenverblijf", status: "working", amount: 9600 },
  { id: 8, name: "Vloerverwarming nieuwbouw", status: "waiting", amount: 14300 },
];

const STRESS_JOBS: Job[] = [
  ...JOBS,
  { id: 9, name: "Renovatie monumentaal pand aan de Herengracht met gevelrestauratie en nieuwe fundering", status: "late", amount: 1284500 },
  ...Array.from({ length: 24 }, (_, i): Job => ({ id: 100 + i, name: `Onderhoudscontract locatie ${i + 1}`, status: i % 3 === 0 ? "late" : "working", amount: 800 + i * 140 })),
];

function stateFor(id: FixtureId): PanelState {
  switch (id) {
    case "empty": return "empty";
    case "loading": return "loading";
    case "unreachable": return "unreachable";
    case "unauthorised": return "unauthorised";
    case "rejected": return "rejected";
    default: return "ready";
  }
}

function JobRow({ job }: { job: Job }) {
  return (
    <div className="gx-list-row">
      <Mark meaning={job.status} showWord={false} />
      <span className="t-body selectable" style={{ flex: 1, minInlineSize: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{job.name}</span>
      <span className="t-body t-num">{fmt.money(job.amount)}</span>
    </div>
  );
}

function FixturePanel() {
  const fixture = useScreenFixture(FIXTURE_IDS);
  const [tab, setTab] = useState("all");
  const [paused, setPaused] = useState(false);
  const state = stateFor(fixture);
  const jobs = fixture === "stress" ? STRESS_JOBS : JOBS;
  const unknown = fixture === "no-reading";
  const shown = tab === "late" ? jobs.filter((j) => j.status === "late") : tab === "mine" ? jobs.filter((j) => j.status === "needs-you") : jobs;
  const figures: KeyFigure[] = [
    { id: "open", label: "Open taken", value: unknown ? null : jobs.length, format: fmt.int, reserve: "9.999" },
    { id: "late", label: "Te laat", value: unknown ? null : jobs.filter((j) => j.status === "late").length, format: fmt.int, reserve: "99" },
    { id: "value", label: "Waarde", value: unknown ? null : jobs.reduce((s, j) => s + j.amount, 0), format: fmt.money, reserve: fmt.money(9999999) },
    { id: "rate", label: "Op schema", value: unknown ? null : 0.82, format: fmt.pct, round: false, reserve: "100%" },
  ];
  const headerActions: PanelAction[] = [
    { id: "filter", label: "Filteren", glyph: "filter", run: () => undefined },
    { id: "export", label: "Exporteren", glyph: "download", run: () => notify.result("Export klaar") },
  ];
  const bar: PanelAction[] = [
    { id: "open-all", label: "Alles openen", glyph: "chevron-right", run: () => undefined },
    { id: "add", label: "Taak toevoegen", glyph: "plus", kind: "primary", run: () => undefined, keys: "N" },
  ];
  return (
    <Panel
      id="jobs"
      glyph="list"
      title="Opdrachten"
      count={state === "ready" ? shown.length : undefined}
      status={<FreshnessControl at={unknown ? null : fixture === "stale" ? NOW - 40 * 60000 : NOW - 120000} since={fmt.since} now={() => NOW} paused={paused} onPausedChange={setPaused} staleAfter={STALE_AFTER_MS} />}
      actions={headerActions}
      figures={figures}
      tabs={[{ id: "all", label: "Alle" }, { id: "mine", label: "Voor mij" }, { id: "late", label: "Te laat" }]}
      tab={tab}
      onTab={setTab}
      bar={bar}
      state={state}
      result={
        state === "empty"
          ? { title: "Nog geen opdrachten", action: { label: "Taak toevoegen", glyph: "plus", run: () => undefined } }
          : state === "rejected"
            ? { detail: "De aanvraag is niet verwerkt. Controleer de velden en probeer het opnieuw.", action: { label: "Opnieuw proberen", glyph: "retry", run: () => undefined } }
            : state === "unreachable"
              ? { action: { label: "Opnieuw proberen", glyph: "retry", run: () => undefined } }
              : undefined
      }
      className="gx-panel-jobs gx-panel-fixed"
    >
      <FitList items={shown} noun={{ one: "opdracht", other: "opdrachten" }} row={(j) => <JobRow job={j} />} onOpen={() => undefined} />
    </Panel>
  );
}

// ---------------------------------------------------------------------------
// Sections
// ---------------------------------------------------------------------------

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="gx-section">
      <h2 className="t-heading">{title}</h2>
      {note ? <p className="t-meta gx-note">{note}</p> : null}
      {children}
    </section>
  );
}

function Case({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="gx-case">
      <span className="t-label">{label}</span>
      {children}
    </div>
  );
}

function Buttons() {
  const [pending, setPending] = useState(false);
  const run = () => {
    setPending(true);
    setTimeout(() => setPending(false), 1600);
  };
  return (
    <Section title="Knoppen" note="Primair is inkt, één per overzicht, uiterst rechts. Wachten houdt label en breedte vast. Uitgeschakeld is inkt, met de reden in een tooltip.">
      <div className="gx-row">
        <Case label="Primair"><Button variant="primary" glyph="plus" keys="N">Taak toevoegen</Button></Case>
        <Case label="Secundair"><Button variant="secondary" glyph="download">Exporteren</Button></Case>
        <Case label="Rustig"><Button variant="quiet" glyph="filter">Filteren</Button></Case>
        <Case label="Gevaar"><Button variant="danger" glyph="delete">Verwijderen</Button></Case>
        <Case label="Wachten"><Button variant="primary" glyph="save" pending={pending} onClick={run}>Opslaan</Button></Case>
        <Case label="Uitgeschakeld"><Button variant="primary" glyph="send" disabledReason="Vul eerst een ontvanger in">Versturen</Button></Case>
        <Case label="Uitgeschakeld, secundair"><Button variant="secondary" glyph="send" disabledReason="Je hebt hiervoor geen rechten">Delen</Button></Case>
      </div>
      <div className="gx-row">
        <Case label="Icoonknop"><IconButton glyph="settings" label="Instellingen" keys="," /></Case>
        <Case label="Met beweging"><IconButton glyph="bell" label="Meldingen" motion /></Case>
        <Case label="Ingedrukt"><IconButton glyph="pause" label="Live updates pauzeren" pressed /></Case>
        <Case label="Uitgeschakeld"><IconButton glyph="trend" label="Trend" disabledReason="Nog geen meting" /></Case>
        <Case label="Toetsaanduiding"><span className="gx-row"><Kbd>Ctrl</Kbd><Kbd>K</Kbd></span></Case>
      </div>
    </Section>
  );
}

function Figures() {
  const [n, setN] = useState(18);
  const [m, setM] = useState<number | null>(4820);
  return (
    <Section title="Cijfers" note="Een cijfer rolt alleen als de waarde verandert. Bij het eerste tekenen, onder beperkte beweging en zonder meting rolt er niets. De breedte is vooraf gereserveerd.">
      <div className="gx-row">
        <Case label="Aantal"><span className="t-figure"><Figure value={n} format={fmt.int} reserve="9.999" /></span></Case>
        <Case label="Bedrag"><span className="t-figure"><Figure value={m} format={fmt.money} reserve={fmt.money(999999)} /></span></Case>
        <Case label="Geen meting"><span className="t-figure"><Figure value={null} format={fmt.int} /></span></Case>
        <Button variant="secondary" glyph="plus" onClick={() => setN(n + 7)}>Ophogen</Button>
        <Button variant="secondary" glyph="trend" onClick={() => setM(m === null ? 4820 : m + 1375)}>Bedrag wijzigen</Button>
        <Button variant="quiet" glyph="close" onClick={() => setM(null)}>Meting wissen</Button>
      </div>
    </Section>
  );
}

function Panels() {
  const full: PanelAction[] = [
    { id: "a", label: "Filteren", glyph: "filter", run: () => undefined },
    { id: "b", label: "Exporteren", glyph: "download", run: () => undefined },
    { id: "c", label: "Instellingen", glyph: "settings", run: () => undefined },
  ];
  const figs: KeyFigure[] = [
    { id: "1", label: "Open", icon: "inbox", value: 128, format: fmt.int },
    { id: "2", label: "Te laat", value: 9, format: fmt.int },
    { id: "3", label: "Omzet", icon: "euro", value: 1284500, format: fmt.big, reserve: "9,9 mln" },
    { id: "4", label: "Marge", value: 0.184, format: fmt.pct, round: false },
  ];
  return (
    <Section title="Paneel" note="Bovenaan het toegestane: vier cijfers, vier tabs, drie acties in de kop en twee onderaan. Meer gooit in ontwikkeling een fout.">
      <div className="gx-grid">
        <Panel
          id="limits"
          glyph="gauge"
          title="Alles op de grens"
          figures={figs}
          tabs={[{ id: "1", label: "Alles" }, { id: "2", label: "Open" }, { id: "3", label: "Gesloten" }, { id: "4", label: "Archief" }]}
          actions={full}
          bar={[{ id: "x", label: "Annuleren", glyph: "close", run: () => undefined }, { id: "y", label: "Bewaren", glyph: "save", kind: "primary", run: () => undefined }]}
          className="gx-panel-fit"
        >
          <p className="t-body" style={{ margin: "var(--space-3) var(--inset)" }}>Inhoud van het paneel.</p>
        </Panel>
        <Panel id="load" glyph="loader" title="Laden" state="loading" className="gx-panel-fixed" />
        <Panel id="err-1" glyph="offline" title="Geen verbinding" state="unreachable" result={{ action: { label: "Opnieuw proberen", glyph: "retry", run: () => undefined } }} className="gx-panel-fixed" />
        <Panel id="err-2" glyph="lock" title="Geen toegang" state="unauthorised" className="gx-panel-fixed" />
      </div>
    </Section>
  );
}

function Loading() {
  const [pending, setPending] = useState(true);
  useEffect(() => {
    if (!pending) return;
    const t = setTimeout(() => setPending(false), 1500);
    return () => clearTimeout(t);
  }, [pending]);
  const rows = JOBS.slice(0, 4);
  return (
    <Section title="Laden en lijsten" note="De skeleton is verborgen tot 200 ms, blijft minstens 300 ms staan en wisselt in hetzelfde vak. Een lijst past zijn rijen en eindigt in een geteld vervolg.">
      <div className="gx-grid">
        <div className="gx-case" style={{ inlineSize: "100%" }}>
          <Button variant="secondary" glyph="refresh" onClick={() => setPending(true)}>Vernieuwen</Button>
          <div className="s-1" style={{ inlineSize: "100%", borderRadius: "var(--radius-md)", padding: "var(--space-3) var(--inset)" }}>
            <ReadState
              pending={pending}
              skeleton={<SkeletonRows count={rows.length} row={() => <Skeleton block="var(--row-h)" radius="sm" />} />}
            >
              {rows.map((j) => (
                <div key={j.id} style={{ minBlockSize: "var(--row-h)", display: "flex", alignItems: "center" }}>
                  <JobRow job={j} />
                </div>
              ))}
            </ReadState>
          </div>
        </div>
        <Panel id="fit" glyph="list" title="Past zijn rijen" className="gx-panel-fixed" status={<span className="t-meta">{STRESS_JOBS.length} totaal</span>}>
          <FitList items={STRESS_JOBS} noun={{ one: "opdracht", other: "opdrachten" }} row={(j) => <JobRow job={j} />} onOpen={() => undefined} />
        </Panel>
      </div>
    </Section>
  );
}

function Statuses() {
  const ids = Object.keys(kitMeanings);
  return (
    <Section title="Status en betekenis" note="Alles komt uit het register: glyph, toon, woord en plek. Gezond is stil. Onbekend is een gebroken ring, nooit een nul.">
      <div className="gx-grid">
        <Case label="Met woord">
          <div className="gx-row" style={{ display: "grid", gap: "var(--space-2)" }}>
            {ids.map((id) => <Mark key={id} meaning={id} />)}
          </div>
        </Case>
        <Case label="Alleen glyph, woord in tooltip">
          <div className="gx-row">
            {ids.map((id) => <Mark key={id} meaning={id} showWord={false} />)}
          </div>
        </Case>
        <Case label="Eigen status-vormen">
          <div className="gx-row">
            {SHAPE_GLYPHS.map((g) => <span key={g} className="status-slot" data-tone="neutral"><StatusShape shape={g} size={24} /></span>)}
          </div>
        </Case>
        <Case label="Glyph in een vast vak">
          <div className="gx-row">
            <StatusGlyph glyph="done" tone="ok" />
            <StatusGlyph glyph="warning" tone="warn" />
            <StatusGlyph glyph="error" tone="danger" />
            <StatusGlyph glyph="info" tone="info" />
            <StatusGlyph glyph="blocked" tone="muted" />
            <StatusGlyph glyph="offline" tone="muted" />
          </div>
        </Case>
        <Case label="Identiteit">
          <div className="gx-row">
            {["Anna de Vries", "Pieter Bakker", "Sanne Jansen", "Mohamed Aziz"].map((n) => <Avatar key={n} name={n} size={32} />)}
            {["Bakkerij De Gouden Korenaar", "Dakdekkers Oost", "Elektra Zuid"].map((n) => <Avatar key={n} name={n} kind="company" size={32} />)}
          </div>
        </Case>
        <Case label="Warmtekaart, vijf stappen">
          <div className="gx-swatches">
            {[1, 2, 3, 4, 5].map((i) => <span key={i} className="gx-swatch" style={{ background: `var(--chart-ramp-${i})` }} />)}
          </div>
        </Case>
      </div>
    </Section>
  );
}

function Faces() {
  return (
    <Section title="Leeg en fout" note="Leeg is een icoon, één regel en hooguit één actie. Mislukken heeft drie gezichten en lijkt nooit op leeg.">
      <div className="gx-grid">
        <div className="s-1" style={{ borderRadius: "var(--radius-md)" }}><EmptyState title="Nog geen opdrachten" action={{ label: "Taak toevoegen", glyph: "plus", run: () => undefined }} /></div>
        <div className="s-1" style={{ borderRadius: "var(--radius-md)" }}><ResultFace kind="unreachable" action={{ label: "Opnieuw proberen", glyph: "retry", run: () => undefined }} /></div>
        <div className="s-1" style={{ borderRadius: "var(--radius-md)" }}><ResultFace kind="unauthorised" /></div>
        <div className="s-1" style={{ borderRadius: "var(--radius-md)" }}><ResultFace kind="rejected" detail="Het bedrag ontbreekt. Vul het in en probeer het opnieuw." action={{ label: "Opnieuw proberen", glyph: "retry", run: () => undefined }} /></div>
      </div>
    </Section>
  );
}

function Toasts() {
  return (
    <Section title="Meldingen" note="Drie redenen en niet meer: ongedaan maken, een resultaat buiten beeld, een mislukking. Hover, focus en indrukken pauzeren de timer. Alt+T springt naar het gebied.">
      <div className="gx-row">
        <Button variant="secondary" glyph="undo" onClick={() => notify.undo("Taak verwijderd", () => notify.result("Teruggezet"))}>Herstel tonen</Button>
        <Button variant="secondary" glyph="done" onClick={() => notify.result("Export staat klaar")}>Resultaat tonen</Button>
        <Button variant="secondary" glyph="download" onClick={() => notify.result("Export staat klaar", { action: { run: () => undefined } })}>Download tonen</Button>
        <Button variant="secondary" glyph="error" onClick={() => notify.failure("Opslaan mislukt", { retry: () => undefined })}>Fout tonen</Button>
        <Button variant="secondary" glyph="blocked" onClick={() => notify.failure("De sessie is verlopen. Log opnieuw in.", { decision: true })}>Blokkade tonen</Button>
      </div>
    </Section>
  );
}

function Sheets() {
  const [open, setOpen] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [confirm, setConfirm] = useState(false);
  return (
    <Section title="Sheet en vasthouden" note="De sheet sluit door slepen, Escape of de knop. Met wijzigingen vraagt hij eerst. Vasthouden bevestigt zonder dialoog; een klik zonder houden opent de bevestiging. Een zwaar besluit krijgt een eigen scherm: vasthouden duurt daar een hele seconde, Terug en Escape sluiten het.">
      <div className="gx-row">
        <Button variant="secondary" glyph="chevron-right" onClick={() => setOpen(true)}>Sheet openen</Button>
        <Button variant="quiet" glyph="pause" aria-pressed={dirty} onClick={() => setDirty(!dirty)}>Wijziging simuleren</Button>
        <Case label="Vasthouden, 600 ms">
          <HoldButton onConfirm={() => notify.result("Taak verwijderd")} onFallback={() => setConfirm(true)}>Taak verwijderen</HoldButton>
        </Case>
        <Case label="Eigen scherm, 1000 ms">
          <SettingsDangerButton
            data-demo="takeover"
            onClick={() =>
              void confirmHeavy({
                glyph: "delete",
                title: "Project Zonnepanelen verwijderen?",
                consequence: "De 12 taken van het project gaan mee.",
                items: ["Dakinspectie plannen", "Offerte omvormers vergelijken", "Vergunning aanvragen", "Planning met monteurs", "Netbeheerder bellen", "Keuring inplannen", "Garantie vastleggen", "Eindfactuur sturen", "Foto's opleveren", "Klant bellen", "Dossier archiveren", "Evaluatie plannen"],
                total: 12,
                confirmLabel: "Project verwijderen",
              }).then((yes) => yes && notify.result("Project verwijderd"))
            }
          >
            Project verwijderen
          </SettingsDangerButton>
        </Case>
      </div>
      <Sheet
        open={open}
        onOpenChange={setOpen}
        title="Taak bewerken"
        description="Dakrenovatie Vondelstraat"
        dirty={dirty}
        footer={<Button variant="primary" glyph="save" onClick={() => { setDirty(false); setOpen(false); }}>Opslaan</Button>}
      >
        <p className="t-body selectable" style={{ margin: 0 }}>Sleep de sheet omlaag om te sluiten. Met een wijziging vraagt hij eerst of je door wilt gaan.</p>
        <div style={{ blockSize: "40rem" }} />
      </Sheet>
      <Sheet
        open={confirm}
        onOpenChange={setConfirm}
        title="Taak verwijderen?"
        footer={<Button variant="danger" glyph="delete" onClick={() => { setConfirm(false); notify.result("Taak verwijderd"); }}>Verwijderen</Button>}
      >
        <p className="t-body" style={{ margin: 0 }}>De taak staat daarna 30 dagen in de prullenbak.</p>
      </Sheet>
    </Section>
  );
}

function Freshness() {
  const [a, setA] = useState(false);
  const [b, setB] = useState(true);
  const now = () => NOW;
  return (
    <Section title="Versheid" note="Eén knop in de kop: bijgewerkt of gepauzeerd, verouderd of geen meting. Alleen een stroom heeft een live-teken. De breedte staat vast, dus de tijd verspringt niets.">
      <div className="gx-row">
        <Case label="Live"><FreshnessControl at={now() - 90000} since={fmt.since} now={now} paused={a} onPausedChange={setA} staleAfter={STALE_AFTER_MS} /></Case>
        <Case label="Gepauzeerd"><FreshnessControl at={now() - 90000} since={fmt.since} now={now} paused={b} onPausedChange={setB} staleAfter={STALE_AFTER_MS} /></Case>
        <Case label="Streaming, live"><FreshnessControl at={now() - 4000} since={fmt.since} now={now} paused={false} onPausedChange={() => undefined} staleAfter={STALE_AFTER_MS} streaming /></Case>
        <Case label="Verouderd"><FreshnessControl at={now() - 3600000} since={fmt.since} now={now} paused={false} onPausedChange={() => undefined} staleAfter={STALE_AFTER_MS} /></Case>
        <Case label="Geen meting"><FreshnessControl at={null} since={fmt.since} now={now} paused={false} onPausedChange={() => undefined} staleAfter={STALE_AFTER_MS} /></Case>
      </div>
    </Section>
  );
}

function Formats() {
  return (
    <Section title="Formaten" note="Eén formatter per soort getal. Lange namen kappen in het midden en houden de extensie.">
      <div className="gx-row">
        <Case label="Bedrag">{fmt.money(1284500)}</Case>
        <Case label="Met centen">{fmt.money2(1284.5)}</Case>
        <Case label="Percentage">{fmt.pct(0.184)}</Case>
        <Case label="Groot">{fmt.big(2480000)}</Case>
        <Case label="Datum">{fmt.date(new Date("2026-03-02T09:00:00Z"))}</Case>
        <Case label="Eerder">{fmt.since(new Date(NOW - 7200000))}</Case>
        <Case label="Midden kappen">
          <Tooltip content="Jaarrekening-2026-definitief-versie-3.pdf">
            <span className="t-body gx-truncate" tabIndex={0}>{fmt.middle("Jaarrekening-2026-definitief-versie-3.pdf", 28)}</span>
          </Tooltip>
        </Case>
        <Case label="Pictogrammen"><span className="gx-row"><Icon glyph="receipt" size="lg" /><Icon glyph="euro" size="lg" /><Icon glyph="calendar" size="lg" /><Icon glyph="user" size="lg" /></span></Case>
      </div>
    </Section>
  );
}


const OPTIONS = [
  { id: "a", label: "Productie" },
  { id: "b", label: "Staging" },
  { id: "c", label: "Test" },
];

function Forms() {
  const [on, setOn] = useState(true);
  const [digest, setDigest] = useState(false);
  const [seg, setSeg] = useState("dag");
  const [name, setName] = useState("");
  const [touched, setTouched] = useState(false);
  const [body, setBody] = useState("");
  const [goal, setGoal] = useState<"revenue" | "errors" | "">("");
  const [team, setTeam] = useState("Team Noord");
  const save = useAutosave<string>(() => Promise.reject(new Error("mislukt")));
  return (
    <Section title="Formulieren" note="Een schakelaar slaat zichzelf op en meldt alleen een mislukking, inline. Een veld heeft één gereserveerde regel voor de foutmelding. Uitgeschakeld is inkt met een reden.">
      <div className="gx-row">
        <Case label="Schakelaar, aan"><Switch label="Meldingen mailen" checked={on} onCheckedChange={setOn} /></Case>
        <Case label="Schakelaar, uit"><Switch label="Weekoverzicht sturen" checked={false} onCheckedChange={() => undefined} /></Case>
        <Case label="Schakelaar, geblokkeerd"><Switch label="Beheer" checked={false} onCheckedChange={() => undefined} disabledReason="Alleen beheerders" /></Case>
        <Case label="Gesegmenteerd">
          <Segmented label="Periode" value={seg} onChange={setSeg} options={[{ id: "dag", label: "Dag" }, { id: "week", label: "Week" }, { id: "maand", label: "Maand" }]} />
        </Case>
      </div>
      <div className="gx-grid">
        <Case label="Veld met fout">
          <Field label="Naam" value={name} onChange={setName} onBlur={() => setTouched(true)} error={touched && !name.trim() ? "Geef het paneel een naam." : null} placeholder="Omzet per week" />
        </Case>
        <Case label="Meerregelig veld, met hint">
          <TextArea label="Bericht" optional value={body} onChange={setBody} hint="De klant ziet dit in de mail." placeholder="Hoi Anouk," rows={4} />
        </Case>
        <Case label="Meerregelig veld, met fout">
          <TextArea label="Notitie" value="" onChange={() => undefined} error="Schrijf eerst een notitie." rows={3} />
        </Case>
        <Case label="Veld, uitgeschakeld">
          <Field label="Bron" value="Betaalbron" onChange={() => undefined} disabledReason="Alleen beheerders kunnen de bron wijzigen" />
        </Case>
        <Case label="Keuzekaarten">
          <ChoiceGroup<"revenue" | "errors"> label="Doel" value={goal} onChange={setGoal} options={[{ id: "revenue", label: "Omzet volgen", glyph: "euro", hint: "Per week" }, { id: "errors", label: "Fouten vinden", glyph: "bug" }]} />
        </Case>
        <Case label="Op de plek bewerken, opslaan mislukt">
          <InlineEdit label="Teamnaam" value={team} onCommit={(v) => { setTeam(v); save.commit(v); }} validate={(v) => (v.trim() ? null : "Geef het team een naam.")} />
          <SaveLine status={save.status} retry={save.retry} />
        </Case>
      </div>
      <SettingsSection label="Instellingenrijen">
        <SettingsRow label="Meldingen" description="Alleen bij kritieke fouten" control={<Switch label="Meldingen" checked={on} onCheckedChange={setOn} />} />
        <SettingsRow label="Weekoverzicht" description="Elke maandag om 8:00" control={<Switch label="Weekoverzicht" checked={digest} onCheckedChange={setDigest} />} />
      </SettingsSection>
    </Section>
  );
}

function Overlays() {
  const [dialog, setDialog] = useState(false);
  const [pop, setPop] = useState(false);
  const [filters, setFilters] = useState<string[]>([]);
  const [env, setEnv] = useState<string[]>(["a"]);
  return (
    <Section title="Menu, dialoog en filter" note="Een menu, popover of dialoog hoort op een aanwijzer met fijne precisie en wordt op een telefoon een sheet. Een filter houdt een vaste breedte en toont zijn aantal vooraf.">
      <div className="gx-row">
        <Case label="Menu">
          <Menu
            title="Acties"
            trigger={<Button variant="secondary" glyph="more">Acties</Button>}
            items={[
              { id: "edit", label: "Paneel bewerken", glyph: "edit", run: () => notify.result("Bewerken geopend") },
              { id: "dup", label: "Paneel dupliceren", glyph: "layers", run: () => undefined, disabledReason: "Kan nog niet" },
              { id: "del", label: "Paneel verwijderen", glyph: "delete", danger: true, run: () => notifyUndo("Paneel verwijderd", () => notify.result("Teruggezet")) },
            ]}
          />
        </Case>
        <Case label="Popover"><Popup open={pop} onOpenChange={setPop} title="Kolommen" trigger={<Button variant="secondary" glyph="table">Kolommen</Button>}><p className="t-body" style={{ margin: 0 }}>Kies welke kolommen je ziet.</p></Popup></Case>
        <Case label="Dialoog"><Button variant="secondary" glyph="chevron-right" onClick={() => setDialog(true)}>Dialoog openen</Button></Case>
        <Case label="Filter, meer keuzes"><FilterSelect axis="Plan" options={OPTIONS} value={filters} onChange={setFilters} multiple /></Case>
        <Case label="Filter, één keuze"><FilterSelect axis="Omgeving" options={OPTIONS} value={env} onChange={setEnv} defaultValue={["a"]} /></Case>
      </div>
      <Dialog open={dialog} onOpenChange={setDialog} title="Paneel verwijderen?" size="sm" footer={
          <>
            <Button variant="quiet" glyph="close" onClick={() => setDialog(false)}>{dismissLabel("Paneel verwijderen")}</Button>
            <Button variant="danger" glyph="delete" onClick={() => setDialog(false)}>Paneel verwijderen</Button>
          </>
        }>
        <p className="t-body" style={{ margin: 0 }}>Het paneel staat daarna 30 dagen in de prullenbak.</p>
      </Dialog>
    </Section>
  );
}

function ChartsSection() {
  const heat = useMemo(() => heatValues("normal"), []);
  const points = HOURS.map((x, i) => ({ x, y: 180 + 20 * Math.sin(i / 3) + i * 2 }));
  // "Vandaag tot nu": 24 hours on the axis, today only up to the last complete hour (13), yesterday in full and dashed.
  const dayHours = Array.from({ length: 24 }, (_, h) => h);
  const yesterday = dayHours.map((h) => ({ x: h, y: Math.round(12 + 30 * Math.sin((h - 6) / 3.8) ** 2 + (h > 10 ? 8 : 0)) }));
  const today = yesterday.slice(0, 14).map((p) => ({ x: p.x, y: Math.round(p.y * 1.12) }));
  return (
    <Section title="Grafieken" note="Handgetekend, zonder bibliotheek. Een lijn heeft een wash en één basislijn; een staaf begint bij nul; een ring neemt hooguit vijf delen; een warmtekaart heeft één kleurlijn en een teken bij een overschrijding.">
      <div className="gx-grid">
        <Case label="Lijn"><Line label="Latentie per uur" series={[{ id: "a", label: "P95", tone: 1, points }]} xLabel={(x) => fmt.time(new Date(x))} yFormat={(y) => `${fmt.int(y)} ms`} height={180} /></Case>
        <Case label="Lijn, periode loopt"><Line label="Bestellingen per uur, vandaag tot nu" series={[{ id: "yesterday", label: "Gisteren", previous: true, points: yesterday }, { id: "today", label: "Vandaag", tone: 1, points: today }]} inProgress={{ open: 14, end: 23 }} xLabel={(x) => `${String(x).padStart(2, "0")}:00`} yFormat={fmt.int} height={180} /></Case>
        <Case label="Staven"><Bars label="Omzet per kanaal" items={[{ id: "1", label: "Zoeken", value: 148200 }, { id: "2", label: "Partners", value: 121400 }, { id: "3", label: "Direct", value: 96800 }]} format={fmt.big} /></Case>
        <Case label="Staven met teken"><Bars label="Beweging" signed items={[{ id: "1", label: "Nieuw", value: 31800 }, { id: "2", label: "Krimp", value: -6200 }]} format={fmt.delta} /></Case>
        <Case label="Ring"><Ring label="Aandeel per plan" shares={DEMO_PLANS} total={fmt.big(DEMO_MRR)} format={fmt.big} size={120} /></Case>
        <Case label="Lijntje"><div style={{ inlineSize: "12rem" }}><Spark label="Aanvragen, laatste 12 dagen" values={[3, 5, 4, 6, 2, 3, 1, 4, 6, 7, 5, 8]} /></div></Case>
        <Case label="Gedeelde meter"><div style={{ inlineSize: "12rem" }}><SplitMeter label="Deals per fase" segments={[{ id: "a", label: "Open", value: 4, tone: 2 }, { id: "b", label: "Binnen", value: 1, tone: 4 }]} /></div></Case>
        <Case label="Meters"><div style={{ display: "grid", gap: "var(--space-3)", inlineSize: "16rem" }}><Meter label="Verbruik" value={48} limit={100} /><Meter label="Verbruik, bijna vol" value={86} limit={100} /><Meter label="Verbruik, vol" value={104} limit={100} /><Meter label="Budget, voor op schema" value={86} limit={100} pace={0.6} /><Meter label="Budget, op schema" value={86} limit={100} pace={0.9} /></div></Case>
        <Case label="Meters met richting (goed is omhoog of geen)"><div style={{ display: "grid", gap: "var(--space-3)", inlineSize: "16rem" }}><Meter label="Voortgang, bijna klaar" value={92} limit={100} good="up" /><Meter label="Voortgang, achter" value={20} limit={100} good="up" warnAt={30} /><Meter label="Aandeel, neutraal" value={85} limit={100} good="none" /></div></Case>
        <Case label="Activiteit, lange regel loopt door"><div style={{ inlineSize: "20rem" }}><ActivityList events={[{ id: "a", name: "Systeem", text: "ontving de betaling via iDEAL en zette de bestelling op Te verzenden", at: NOW }, { id: "b", name: "Sanne de Vries", text: "verzette de deadline", at: NOW }]} /></div></Case>
        <Case label="Lijn met doel en resultaat"><Line label="Taken per dag met doel" series={[{ id: "a", label: "Afgerond", tone: 1, points: [3, 5, 4, 6, 2, 0, 1, 4, 6, 7, 5, 8].map((y, i) => ({ x: i, y })) }]} target={{ id: "t", label: "Doel", points: [{ x: 0, y: 4 }, { x: 6, y: 5 }] }} caption="Doel 5 per dag. 7 van 12 dagen gehaald" xLabel={(x) => `dag ${x + 1}`} yFormat={fmt.int} height={180} /></Case>
        <Case label="Rangorde met dunne meters"><RankList label="Grootste bewegingen" items={[{ id: "1", label: "Te laat", icon: "clock", value: -0.29, text: "-28,6%", direction: "down", good: true }, { id: "2", label: "Afgerond", icon: "check", value: 0.26, text: "+25,8%", direction: "up", good: true }, { id: "3", label: "Jouw taken", icon: "user", value: 0.14, text: "+14,3%", direction: "up", good: false, onOpen: () => undefined }]} /></Case>
        <Case label="Warmtekaart"><Heatmap label="Latentie per host" rows={HEAT_ROWS.slice(0, 4).map((label) => ({ id: label, label }))} cols={HOURS.slice(-12).map((x) => ({ id: String(x), label: fmt.time(new Date(x)) }))} values={heat.slice(0, 4).map((r) => r.slice(-12))} format={(n) => `${fmt.int(n)} ms`} breach={300} /></Case>
      </div>
      <KpiBand
        label="Voorbeeld, figuurtegels"
        layout="tiles"
        basis="vs vorige week"
        cells={[
          { id: "t1", label: "Open", icon: "table", value: 39, format: fmt.int, reserve: "999", delta: { text: "+3", direction: "up", good: false }, spark: [34, 35, 33, 36, 35, 37, 36, 38, 37, 39], caption: "Alle projecten" },
          { id: "t2", label: "Te laat", icon: "clock", value: 5, format: fmt.int, reserve: "99", delta: { text: "-2", direction: "down", good: true }, meter: { value: 5, limit: 10 }, caption: "Grens is 10" },
          { id: "t3", label: "Pijplijn", icon: "trend", value: 5, format: fmt.int, reserve: "99", meter: { split: [{ id: "a", label: "Open", value: 4, tone: 2 }, { id: "b", label: "Binnen", value: 1, tone: 4 }] }, caption: "Open en binnen" },
          { id: "t4", label: "Marge", icon: "trend", value: null, format: fmt.pct, caption: "Geen meting" },
        ]}
      />
      <KpiBand
        label="Voorbeeldband"
        cells={[
          { id: "1", label: "Open", value: 128, format: fmt.int, reserve: "9.999", delta: { text: "+4", direction: "up", good: null, basis: "vs vorige week" } },
          { id: "2", label: "Te laat", icon: "clock", value: 9, format: fmt.int, reserve: "99", status: "warn", caption: "limiet 10" },
          { id: "3", label: "Omzet", value: 1284500, format: fmt.big, reserve: "9,9 mln", delta: { text: "+3,0%", direction: "up", good: true, basis: "vs vorige maand" } },
          { id: "4", label: "Marge", icon: "trend", value: null, format: fmt.pct },
        ]}
      />
    </Section>
  );
}

export function Components() {
  const first = useMemo(() => true, []);
  return (
    <div className="gx-components" data-first={first}>
      <Section title="Toestanden" note="Het grote paneel volgt de toestand in de adresbalk: voeg ?state=loading toe.">
        <FixturePanel />
      </Section>
      <Buttons />
      <Figures />
      <Panels />
      <Loading />
      <Statuses />
      <Faces />
      <Toasts />
      <Sheets />
      <Freshness />
      <Forms />
      <Overlays />
      <ChartsSection />
      <Formats />
    </div>
  );
}
