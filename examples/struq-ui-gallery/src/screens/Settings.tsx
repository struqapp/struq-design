// Screen C, "Instellingen": the mobile-first flow (D-163, D-168, D-169, D-217, D-222). Building the first item is a
// wizard on one screen; the list of what was built swipes on touch and carries an overflow menu everywhere; a row opens a
// sheet that asks before it throws a change away; a switch saves itself and says nothing unless it fails; the team name
// edits in place; the one destructive action opens the confirm takeover (D-267). Everything reversible runs at once and offers Ongedaan maken.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Avatar, Button, EmptyState, Field, FitList, HeaderAction, HeaderSlot, InlineEdit, confirmHeavy, notify, notifyUndo, Panel, SaveLine,
  Segmented, SettingsDangerButton, SettingsRow, SettingsSection, Sheet, SwipeRow, Switch, Tabs, useAutosave, useChangedKeys, Wizard, ChoiceGroup, type FieldErrors, type PanelState,
  type WizardStep,
} from "@kit/components";
import { useCoarsePointer } from "@kit/components/util";
import { useScreenFixture, type FixtureId } from "@kit/fixtures";
import { SEED_PANELS, STRESS_PANELS, type PanelItem } from "../app/data";
import type { Density, Theme, useAppearance } from "../app/appearance";
import { fmt } from "../app/fmt";
import { clearParam } from "../app/router";
import { face } from "./shared";

export const SETTINGS_FIXTURES: readonly FixtureId[] = ["normal", "stress", "empty", "loading", "unreachable", "unauthorised", "rejected"];

type Goal = "revenue" | "errors" | "custom";
type Draft = { goal: Goal | ""; name: string; source: string };
const GOAL_LABEL: Record<Goal, string> = { revenue: "Omzet volgen", errors: "Fouten vinden", custom: "Eigen vraag" };
const INITIAL: Draft = { goal: "", name: "", source: "" };

const STEPS: readonly WizardStep<Draft>[] = [
  {
    id: "goal",
    title: "Doel",
    heading: "Wat wil je weten?",
    validate: (v) => {
      const e: FieldErrors<Draft> = {};
      if (!v.goal) e.goal = "Kies wat je wilt weten.";
      if (!v.name.trim()) e.name = "Geef het paneel een naam.";
      else if (v.name.trim().length > 40) e.name = "Maximaal 40 tekens.";
      return e;
    },
    render: (ctx) => (
      <>
        <ChoiceGroup
          label="Doel"
          value={ctx.values.goal}
          onChange={(v) => ctx.set("goal", v)}
          onBlur={() => ctx.blur("goal")}
          options={[
            { id: "revenue", label: GOAL_LABEL.revenue, glyph: "euro", hint: "Omzet per week en per kanaal" },
            { id: "errors", label: GOAL_LABEL.errors, glyph: "bug", hint: "Fouten na een uitrol" },
            { id: "custom", label: GOAL_LABEL.custom, glyph: "search", hint: "Begin met een lege vraag" },
          ]}
        />
        {ctx.errors.goal ? <p className="t-meta gx-step-error" role="alert">{ctx.errors.goal}</p> : null}
        <Field label="Naam" value={ctx.values.name} onChange={(v) => ctx.set("name", v)} onBlur={() => ctx.blur("name")} error={ctx.errors.name} placeholder="Omzet per week" autoComplete="off" />
      </>
    ),
  },
  {
    id: "source",
    title: "Bron",
    heading: "Waar komt het vandaan?",
    optional: true,
    render: (ctx) => (
      <>
        <Field label="Bron" optional value={ctx.values.source} onChange={(v) => ctx.set("source", v)} placeholder="Betaalbron" hint="Je kunt dit later verbinden." autoComplete="off" />
      </>
    ),
  },
  {
    id: "review",
    title: "Controle",
    heading: "Jouw eerste paneel",
    render: (ctx) => (
      <>
        <dl className="gx-summary">
          <div><dt className="t-meta">Naam</dt><dd className="t-body">{ctx.values.name}</dd></div>
          <div><dt className="t-meta">Doel</dt><dd className="t-body">{ctx.values.goal ? GOAL_LABEL[ctx.values.goal] : "Onbekend"}</dd></div>
          <div><dt className="t-meta">Bron</dt><dd className="t-body">{ctx.values.source.trim() || "Onbekend"}</dd></div>
        </dl>
      </>
    ),
  },
];

const stateOf = (fixture: FixtureId): PanelState => {
  switch (fixture) {
    case "empty": return "empty";
    case "loading": return "loading";
    case "unreachable": return "unreachable";
    case "unauthorised": return "unauthorised";
    default: return "ready";
  }
};

function PanelRow({ item, onOpen }: { item: PanelItem; onOpen(): void }) {
  return (
    <button type="button" className="gx-panel-row" onClick={onOpen} data-panel-row={item.id}>
      <Avatar name={item.name} kind="company" size={32} />
      <span className="gx-panel-row-text">
        <span className="t-body gx-panel-row-name">{item.name}</span>
        <span className="t-meta">{item.source ?? "Onbekend"}</span>
      </span>
      <span className="t-meta t-num">{fmt.since(new Date(item.made))}</span>
    </button>
  );
}

export function Settings({ appearance }: { appearance: ReturnType<typeof useAppearance> }) {
  const fixture = useScreenFixture(SETTINGS_FIXTURES);
  const coarse = useCoarsePointer();
  const [view, setView] = useState("panels");
  const [building, setBuilding] = useState(() => new URLSearchParams(window.location.search).has("stap"));
  const [items, setItems] = useState<PanelItem[]>(() => (fixture === "stress" ? STRESS_PANELS : SEED_PANELS));
  const [fixtureSeen, setFixtureSeen] = useState(fixture);
  if (fixtureSeen !== fixture) {
    setFixtureSeen(fixture);
    setItems(fixture === "stress" ? STRESS_PANELS : SEED_PANELS);
  }
  const [editing, setEditing] = useState<PanelItem | null>(null);
  const [draftName, setDraftName] = useState("");
  const [mail, setMail] = useState(true);
  const [digest, setDigest] = useState(false);
  const [team, setTeam] = useState("Team Noord");
  const nextId = useRef(100);

  // The wizard mirrors its step in ?stap=; once it is gone, so is the parameter (finished, closed or left by a tab).
  useEffect(() => {
    if (!building) clearParam("stap");
  }, [building]);

  const failing = fixture === "unreachable" || fixture === "rejected";
  const failRef = useRef(failing);
  failRef.current = failing;
  const save = useCallback(
    (_v: unknown) =>
      new Promise<void>((resolve, reject) => setTimeout(() => (failRef.current ? reject(new Error("niet opgeslagen")) : resolve()), 350)),
    [],
  );
  const mailSave = useAutosave<boolean>(save);
  const digestSave = useAutosave<boolean>(save);
  const teamSave = useAutosave<string>(save);

  const shown = fixture === "empty" ? [] : items;
  const state = stateOf(fixture);
  const changed = useChangedKeys(items, (i) => i.id, (i) => i.name);

  const remove = (item: PanelItem) => {
    setItems((list) => list.filter((i) => i.id !== item.id));
    notifyUndo("Paneel verwijderd", () => setItems((list) => (list.some((i) => i.id === item.id) ? list : [item, ...list])));
  };
  const archive = (item: PanelItem) => {
    setItems((list) => list.filter((i) => i.id !== item.id));
    notifyUndo("Paneel gearchiveerd", () => setItems((list) => (list.some((i) => i.id === item.id) ? list : [item, ...list])));
  };
  const open = (item: PanelItem) => {
    setEditing(item);
    setDraftName(item.name);
  };
  const dirty = editing !== null && draftName.trim() !== editing.name;
  const saveEdit = () => {
    if (!editing || !draftName.trim()) return;
    const name = draftName.trim();
    setItems((list) => list.map((i) => (i.id === editing.id ? { ...i, name } : i)));
    setEditing(null);
  };
  const finish = (v: Draft) => {
    const made: PanelItem = { id: `n${nextId.current++}`, name: v.name.trim(), question: v.goal || "custom", source: v.source.trim() || null, made: Date.now() };
    setItems((list) => [made, ...list]);
    setBuilding(false);
    setView("panels");
    notifyUndo("Paneel gebouwd", () => setItems((list) => list.filter((i) => i.id !== made.id)));
  };
  const removeAll = async () => {
    const ask = await confirmHeavy({
      title: `Alle ${items.length} panelen verwijderen?`,
      consequence: "Ze verdwijnen met hun bronnen.",
      items: items.map((i) => i.name),
      confirmLabel: "Alle panelen verwijderen",
    });
    if (!ask) return;
    setItems([]);
    notify.result("Alle panelen verwijderd");
  };

  const nameError = useMemo(() => (editing && !draftName.trim() ? "Geef het paneel een naam." : null), [editing, draftName]);
  const build = { id: "build", label: "Paneel bouwen", glyph: "plus" as const, kind: "primary" as const, run: () => { setView("panels"); setBuilding(true); } };

  return (
    <>
      <HeaderSlot slot="tabs">
        <Tabs tabs={[{ id: "panels", label: "Panelen" }, { id: "prefs", label: "Voorkeuren" }]} value={view} onChange={(id) => { setView(id); setBuilding(false); }} />
      </HeaderSlot>
      {/* Building belongs to the list of panels, so the action shows on that tab only. */}
      {view === "panels" ? (
        <HeaderSlot slot="actions">
          <HeaderAction action={build} />
        </HeaderSlot>
      ) : null}

      {view === "panels" && building ? (
        <div className="gx-wizard s-1">
          <Wizard<Draft> steps={STEPS} initial={INITIAL} storageKey="gx-wizard" onFinish={finish} onClose={() => setBuilding(false)} finishLabel="Paneel bouwen" />
        </div>
      ) : null}

      {view === "panels" && !building ? (
        <Panel
          id="panels"
          glyph="layers"
          title="Panelen"
          count={state === "ready" ? shown.length : undefined}
          state={state}
          result={face(state, { emptyTitle: "Nog geen panelen. Bouw je eerste.", emptyAction: build, retry: () => undefined, request: () => undefined })}
          className="gx-h-list"
        >
          {shown.length ? (
            <FitList
              items={shown}
              noun={{ one: "paneel", other: "panelen" }}
              onOpen={() => undefined}
              row={(item) => (
                <div className="changed gx-fill" data-changed={changed.has(item.id) ? "" : undefined}>
                  <SwipeRow
                    rowLabel={item.name}
                    leading={{ id: "archive", label: "Archiveren", glyph: "inbox", tone: "primary", run: () => archive(item) }}
                    trailing={[{ id: "delete", label: "Verwijderen", glyph: "delete", tone: "danger", run: () => remove(item) }]}
                  >
                    <PanelRow item={item} onOpen={() => open(item)} />
                  </SwipeRow>
                </div>
              )}
            />
          ) : (
            <EmptyState title="Nog geen panelen. Bouw je eerste." action={build} />
          )}
        </Panel>
      ) : null}

      {view === "panels" && !building && state === "ready" ? (
        <div className="gx-danger-zone">
          <span className="t-meta">Verwijderen kan niet ongedaan worden gemaakt.</span>
          <SettingsDangerButton onClick={removeAll}>Alle panelen verwijderen</SettingsDangerButton>
        </div>
      ) : null}

      {view === "prefs" ? (
        <div className="gx-prefs">
          <SettingsSection label="Weergave">
            <SettingsRow
              label="Thema"
              control={
                <Segmented<Theme>
                  label="Thema"
                  value={appearance.theme}
                  onChange={appearance.setTheme}
                  options={[{ id: "system", label: "Systeem", glyph: "theme-auto" }, { id: "light", label: "Licht", glyph: "theme-light" }, { id: "dark", label: "Donker", glyph: "theme-dark" }]}
                />
              }
            />
            {coarse ? null : (
              <SettingsRow
                label="Dichtheid"
                description="Geldt voor de hele app"
                control={
                  <Segmented<Density>
                    label="Dichtheid"
                    value={appearance.density}
                    onChange={appearance.setDensity}
                    options={[{ id: "compact", label: "Compact", glyph: "density-compact" }, { id: "comfortable", label: "Ruim", glyph: "density-comfortable" }]}
                  />
                }
              />
            )}
            <SettingsRow label="Beperkte beweging" description="Alleen vervagen, niets schuift" control={<Switch label="Beperkte beweging" checked={appearance.reduced} onCheckedChange={appearance.setReduced} />} />
          </SettingsSection>
          {/* Saving says nothing unless it fails; a failure takes the row's description line, so no row ever moves. */}
          <SettingsSection label="E-mail">
            <SettingsRow
              label="Waarschuwingen mailen"
              description={mailSave.status === "failed" ? <SaveLine status={mailSave.status} retry={mailSave.retry} /> : "Een mail bij elke nieuwe waarschuwing"}
              control={<Switch label="Waarschuwingen mailen" checked={mail} onCheckedChange={(v) => { setMail(v); mailSave.commit(v); }} />}
            />
            <SettingsRow
              label="Weekoverzicht sturen"
              description={digestSave.status === "failed" ? <SaveLine status={digestSave.status} retry={digestSave.retry} /> : "Elke maandag om 8:00"}
              control={<Switch label="Weekoverzicht sturen" checked={digest} onCheckedChange={(v) => { setDigest(v); digestSave.commit(v); }} />}
            />
          </SettingsSection>
          <SettingsSection label="Team">
            <SettingsRow
              label="Teamnaam"
              description={teamSave.status === "failed" ? <SaveLine status={teamSave.status} retry={teamSave.retry} /> : "Staat boven elk rapport"}
              control={<InlineEdit label="Teamnaam" hideLabel value={team} onCommit={(v) => { setTeam(v); teamSave.commit(v); }} validate={(v) => (v.trim() ? null : "Geef het team een naam.")} />}
            />
          </SettingsSection>
        </div>
      ) : null}

      <Sheet
        open={editing !== null}
        onOpenChange={(o) => { if (!o) setEditing(null); }}
        title="Paneel bewerken"
        description={editing?.source ?? "Geen bron verbonden"}
        dirty={dirty}
        footer={<Button variant="primary" glyph="save" onClick={saveEdit} disabledReason={dirty && !nameError ? undefined : "Nog niets gewijzigd"}>Opslaan</Button>}
      >
        <Field label="Naam" value={draftName} onChange={setDraftName} error={nameError} autoComplete="off" />
      </Sheet>
    </>
  );
}
