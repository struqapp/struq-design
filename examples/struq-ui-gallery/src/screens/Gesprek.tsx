// Screen C, "Gesprek": a conversation beside the document it produces (D-228 to D-238). The thread pane runs the full
// window height next to the sidebar; the header, an object header with its action cluster, sits over the canvas only.
// The canvas is a document: an ObjectHead, sections with plain text on the canvas, one chart-like module (the capacity
// bar) and a plain key row, in a reading column. Every box is a module, every text block a section.
import { useMemo, useState } from "react";
import {
  ActionCluster, ArtifactCard, Button, CapacityBar, Composer, EmptyState, HeaderSlot, IconButton, KpiBand, Menu, ObjectHead, ObjectSwitcher, Panel, SplitView, Thread, Turn,
  type KpiCell, type TurnAction,
} from "@kit/components";
import { useScreenFixture, type FixtureId } from "@kit/fixtures";
import { NOW } from "../app/data";
import { fmt } from "../app/fmt";
import { BannerRow, CapacityTwin, ChartTwin } from "./shared";

export const CONVERSATION_FIXTURES: readonly FixtureId[] = ["normal", "stress", "empty", "loading", "unreachable"];

const MIN = 60_000;
const at = (minutesAgo: number) => new Date(NOW - minutesAgo * MIN);

type Entry = { id: string; from: "you" | "agent"; time: Date; text: string[]; artifact?: boolean; working?: string };

const THREAD: Entry[] = [
  { id: "t1", from: "you", time: at(47), text: ["Kun je me helpen met de voorbereiding op het kasstroomoverleg van morgen? Ik wil goed beslagen ten ijs komen."] },
  {
    id: "t2",
    from: "agent",
    time: at(46),
    text: [
      "Graag. Ik zie een paar invalshoeken die het gesprek waarschijnlijk bepalen. Wil je dat ik me op één richt, of schets ik het hele plaatje?",
      "De debiteurenpositie en wat die voor je liquiditeit betekent, of de afwijking van de prognose dit kwartaal.",
    ],
  },
  { id: "t3", from: "you", time: at(41), text: ["De debiteurenpositie en de afwijking van de prognose. Daar gaat het gesprek over."] },
  { id: "t4", from: "agent", time: at(40), text: ["Ik heb een concept gemaakt met de cijfers van dit kwartaal."], artifact: true },
];
const EXTRA: Entry[] = [
  { id: "t5", from: "you", time: at(22), text: ["Zet de betaaltermijn er ook bij, en welke klanten het meeste opschuiven."] },
  { id: "t6", from: "agent", time: at(21), text: ["Gedaan. De grootste verschuiving zit bij drie klanten met een langere betaaltermijn, de rest ligt op schema."] },
  { id: "t7", from: "you", time: at(9), text: ["Kun je de verschillen met vorig kwartaal ook laten zien?"] },
  { id: "t8", from: "agent", time: at(8), text: ["Ja. Ik heb ze onderaan het concept toegevoegd."], artifact: true },
];
const LOADING: Entry[] = [
  { id: "l1", from: "you", time: at(2), text: ["Kun je de laatste cijfers uit de boekhouding halen?"] },
  { id: "l2", from: "agent", time: at(1), text: ["Goed, ik haal de nieuwste cijfers op en zet ze overzichtelijk neer."], working: "Gegevens ophalen" },
];

const VERSIONS = [
  { id: "v4", name: "Kasstroom Q4", version: "V4" },
  { id: "v3", name: "Kasstroom Q4", version: "V3" },
  { id: "v2", name: "Kasstroom Q4", version: "V2" },
  { id: "o1", name: "Kasstroom Q3", version: "V6" },
];

const PROJECTS = [
  { id: "p1", label: "Kasstroom", glyph: "layers" as const },
  { id: "p2", label: "Debiteuren", glyph: "receipt" as const },
];

export function Gesprek({ onClose }: { onClose(): void }) {
  const fixture = useScreenFixture(CONVERSATION_FIXTURES);
  const [draft, setDraft] = useState("");
  const [sent, setSent] = useState<Entry[]>([]);
  const [version, setVersion] = useState("v4");
  const current = VERSIONS.find((v) => v.id === version) ?? VERSIONS[0];

  const base = fixture === "empty" ? [] : fixture === "loading" ? LOADING : fixture === "stress" ? [...THREAD, ...EXTRA] : THREAD;
  const entries = [...base, ...sent];
  const stress = fixture === "stress";

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    setSent((s) => [...s, { id: `s${s.length}`, from: "you", time: new Date(NOW + (s.length + 1) * MIN), text: [text] }]);
    setDraft("");
  };

  const youActions: TurnAction[] = [
    { id: "copy", glyph: "copy", label: "Bericht kopiëren", run: () => undefined },
    { id: "edit", glyph: "edit", label: "Bericht bewerken", run: () => undefined },
    { id: "retry", glyph: "retry", label: "Bericht opnieuw sturen", run: () => undefined },
  ];
  const agentActions: TurnAction[] = [
    { id: "copy", glyph: "copy", label: "Antwoord kopiëren", run: () => undefined },
    { id: "retry", glyph: "retry", label: "Antwoord opnieuw maken", run: () => undefined },
    { id: "more", glyph: "more", label: "Meer acties", run: () => undefined },
  ];

  const pane = (
    <>
      <Thread>
        {entries.length === 0 ? (
          <EmptyState title="Nog geen berichten" />
        ) : (
          entries.map((e) => (
            <Turn key={e.id} from={e.from} time={e.time} actions={e.from === "you" ? youActions : agentActions} working={e.working}>
              {e.text.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
              {e.artifact ? <ArtifactCard glyph="file-text" kind="Concept" title={`${current.name} \u00b7 ${current.version}`} onOpen={() => undefined} /> : null}
            </Turn>
          ))
        )}
      </Thread>
      <Composer
        placeholder="Wat heb je nodig?"
        value={draft}
        onChange={setDraft}
        onSend={send}
        voice
        note="Een agent kan fouten maken."
        tools={<IconButton glyph="attach" label="Bijlage toevoegen" size="xl" />}
        select={
          <Menu
            title="Project"
            items={PROJECTS.map((p) => ({ id: p.id, label: p.label, glyph: p.glyph, run: () => undefined }))}
            trigger={<Button variant="quiet" glyph="chevron-down">Project kiezen</Button>}
          />
        }
      />
    </>
  );

  const cells: KpiCell[] = useMemo(
    () => [
      { id: "open", label: "Openstaand", icon: "receipt", value: fixture === "stress" ? 318400 : 241900, format: fmt.money, reserve: "€ 999.999", delta: { text: fmt.money(18200), direction: "up", good: false, basis: "vs Q3" } },
      { id: "term", label: "Betaaltermijn", icon: "timer", value: stress ? 41 : 34, format: (n) => `${fmt.int(n)} dagen`, reserve: "99 dagen", delta: { text: `${fmt.delta(stress ? 7 : 2)} dagen`, direction: "up", good: false, basis: "vs Q3" } },
      { id: "overdue", label: "Achterstallig", icon: "calendar", value: stress ? 19 : 12, format: fmt.int, reserve: "99", caption: "ouder dan 30 dagen" },
      { id: "variance", label: "Afwijking", icon: "trend", value: stress ? -0.068 : -0.021, format: fmt.pct, round: false, reserve: "-99,9%", delta: { text: `${fmt.delta(stress ? -2.9 : -0.4)} pp`, direction: "down", good: false, basis: "vs prognose" } },
    ],
    [fixture, stress],
  );

  const segments = [
    { id: "chats", label: "Gesprekken", value: stress ? 71200 : 62000 },
    { id: "drafts", label: "Concepten", value: stress ? 38400 : 31000 },
    { id: "context", label: "Context", value: stress ? 21500 : 15500 },
    { id: "links", label: "Koppelingen", value: stress ? 10100 : 9916 },
  ];

  const hasObject = fixture !== "empty" && fixture !== "loading";

  return (
    <>
      {hasObject ? (
        <HeaderSlot slot="actions">
          <ActionCluster>
            <IconButton glyph="copy" label="Document kopiëren" size="xl" />
            <IconButton glyph="external" label="Document openen" size="xl" />
            <ObjectSwitcher name={current.name} version={current.version} items={VERSIONS} onSelect={setVersion} />
          </ActionCluster>
          <IconButton glyph="close" label="Sluiten" size="xl" onClick={onClose} />
        </HeaderSlot>
      ) : null}

      <SplitView pane={pane} paneNoun="Chat" storageKey="gx-split-chat">
        {fixture === "unreachable" ? <BannerRow meaning="unreachable">Concept van 12:00, verbinding weg</BannerRow> : null}
        {fixture === "empty" ? (
          <div className="gx-doc">
            <Panel id="doc-empty" glyph="file-text" title="Document" className="gx-h-list" state="empty" result={{ title: "Nog geen document. Stel een vraag in de chat." }} />
          </div>
        ) : fixture === "loading" ? (
          <div className="gx-doc">
            <Panel id="doc-load" glyph="file-text" title="Document" className="gx-h-chart" state="loading" skeleton={<ChartTwin height={240} />} />
          </div>
        ) : (
          <div className="gx-doc">
            <ObjectHead
              chips={
                <>
                  <span className="t-meta">Q4 2026</span>
                  <span className="t-meta">Kasstroom</span>
                </>
              }
              title="Kasstroom Q4 2026, voorbereiding"
              lede="Een korte briefing voor het overleg van morgen, over de twee punten die het gesprek waarschijnlijk bepalen: de debiteurenpositie en de afwijking van de prognose."
            />

            <Panel id="doc-covers" glyph="checks" title="Wat dit omvat" frame="section">
              <div className="prose">
                <p>Openstaande facturen zijn gegroeid ten opzichte van vorig kwartaal. Het is goed om te weten of dat een timingkwestie is, een paar grote klanten met een langere betaaltermijn, of iets structurelers.</p>
                <p>Waar de gegevens een gat of een onduidelijkheid hadden, heb ik dat aangegeven in plaats van te gokken.</p>
              </div>
            </Panel>

            <Panel id="doc-summary" glyph="article" title="Samenvatting" frame="section">
              <KpiBand label="Samenvatting" cells={cells} />
            </Panel>

            <Panel id="doc-usage" glyph="gauge" title="Tokengebruik" meta={`Limiet ${fmt.int(150000)}`} skeleton={<CapacityTwin />}>
              <CapacityBar title="Tokengebruik" showTitle={false} segments={segments} limit={150000} remaining={(n) => `${fmt.int(n)} tokens over`} />
            </Panel>

            <Panel id="doc-ready" glyph="clipboard" title="Handig om klaar te hebben" frame="section">
              <div className="prose">
                <p>Het totaal aan openstaande facturen en de gemiddelde betaaltermijn.</p>
                <p>Welke facturen langer dan 30 dagen openstaan, en wie de opvolging oppakt.</p>
                <p>Of er opvolgacties zijn ingepland, en wie die in handen heeft.</p>
              </div>
            </Panel>

            <Panel id="doc-next" glyph="arrow-right" title="Hoe nu verder" frame="section">
              <div className="prose">
                <p>Ik kan dit rechtstreeks uit de boekhouding ophalen als dat helpt, zonder dat je cijfers hoeft over te typen. Zeg het maar, dan werk ik het concept bij.</p>
              </div>
            </Panel>
          </div>
        )}
      </SplitView>
    </>
  );
}
