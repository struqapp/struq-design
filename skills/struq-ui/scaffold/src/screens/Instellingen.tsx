// "Instellingen": a section list on the left beside grouped cards (D-260, 5), each row a label with one muted line on the left and
// its own control on the right (D-239, D-268). Sections: Algemeen, Weergave, Meldingen, Gegevens, Sneltoetsen; each has its registry
// glyph (D-259). Every row type is here with real behaviour against local state (domain/settings.ts, kept in localStorage):
//   a choice (select, segmented, switch) saves at once and shows nothing unless it fails, and then the row's description line says so;
//   a field commits with Opslaan or Enter (Opslaan stays disabled until the field differs, Esc puts the old value back);
//   an action cluster has Vervangen, a danger-ink Verwijderen and Test verbinding (a pending state, then a result on the description line);
//   the danger group sits last in its section, and its heavy actions open the confirm takeover (D-267, confirmHeavy).
// Theme, density and reduced motion go through the kit's own helpers (useAppearance), so the choice is stored under the keys
// theme-boot.js reads before paint. "?bevestig=taken" opens the takeover for "Alle taken wissen" on load: the proof's fixture state.
import { useEffect, useRef, useState } from "react";
import {
  Banner, Button, KeyCaps, Panel, Segmented, Select, SettingsActions, SettingsDangerButton, SettingsFieldRow, SettingsLayout, SettingsRow, SettingsSection, Switch, confirmHeavy, notify,
  useAppearance, useSettingsTest, type Density, type SettingsSectionItem, type Theme,
} from "@kit/components";
import { useDownload } from "@kit/download";
import { useScreenFixture, type FixtureId } from "@kit/fixtures";
import { setWorkspaceName, useWorkspaceName } from "../app/session";
import { tasksCsv, tasksFileName } from "../domain/exports";
import { ME, personName } from "../domain/model";
import { glyphOf, meanings, type MeaningId } from "../domain/registry";
import { maskKey, newKey, QUIET_FROM, QUIET_TO, testConnection, updateSettings, useSettings, ZONES, type Language, type NotifyKey, type Settings } from "../domain/settings";
import { allTasks, removeTasks, useTasks } from "../domain/store";
import { fmt } from "../app/fmt";
import { POLL_MS, readingAt } from "../app/sync";

export const INSTELLINGEN_FIXTURES: readonly FixtureId[] = ["normal", "loading", "unreachable", "unauthorised", "rejected"];

// A section or card says its word and its glyph through one registry id, so neither is written here.
const meaning = (id: MeaningId) => ({ glyph: glyphOf(id), label: meanings[id].word.nl });
const SECTIONS: readonly SettingsSectionItem[] = [
  { id: "algemeen", ...meaning("settings-general") },
  { id: "weergave", ...meaning("settings-appearance") },
  { id: "meldingen", ...meaning("settings-notifications") },
  { id: "gegevens", ...meaning("settings-data") },
  { id: "sneltoetsen", ...meaning("settings-keys") },
];

/** What a row says when a change applied but could not be kept for the next visit (storage full or blocked). */
const NOT_KEPT = "Niet opgeslagen. Het geldt tot je de pagina sluit.";

const LANGUAGES = [{ id: "nl", label: "Nederlands" }, { id: "en", label: "English" }] as const satisfies readonly { id: Language; label: string }[];
const hours = (list: readonly string[]) => list.map((h) => ({ id: h, label: h }));

const MAIL: readonly { id: NotifyKey; label: string; description: string }[] = [
  { id: "dueMail", label: "Deadlines mailen", description: "Een dag van tevoren" },
  { id: "assignedMail", label: "Toewijzingen mailen", description: "Zodra iemand je een taak geeft" },
  { id: "weekMail", label: "Weekoverzicht sturen", description: "Elke maandag om 8:00" },
];
const IN_APP: readonly { id: NotifyKey; label: string; description: string }[] = [
  { id: "appNew", label: "Nieuwe taken", description: "Een melding als er een taak voor je bijkomt" },
  { id: "appMention", label: "Reacties", description: "Een melding als iemand jou noemt" },
];

export function Instellingen({ onKeys }: { onKeys(): void }) {
  const fixture = useScreenFixture(INSTELLINGEN_FIXTURES);
  const a = useAppearance();
  const tasks = useTasks();
  const dl = useDownload();
  const name = useWorkspaceName();
  const s = useSettings();
  const ask = new URLSearchParams(window.location.search).get("bevestig");
  const [section, setSection] = useState(ask ? "gegevens" : "algemeen");
  // A row whose change could not be kept tells it on its description line; the id is the row's.
  const [lost, setLost] = useState<Record<string, boolean>>({});
  const notice = (id: string) => (lost[id] ? { tone: "error" as const, text: NOT_KEPT } : null);
  const choose = (id: string, patch: Partial<Settings>) => {
    const kept = updateSettings(patch);
    setLost((l) => ({ ...l, [id]: !kept }));
  };
  const flag = (id: NotifyKey, on: boolean) => choose(id, { notify: { ...s.notify, [id]: on } });

  const test = useSettingsTest(() => testConnection(s));

  const wipe = async () => {
    const list = allTasks();
    if (list.length === 0) return;
    const yes = await confirmHeavy({
      glyph: "delete",
      title: list.length === 1 ? "De taak wissen?" : `Alle ${list.length} taken wissen?`,
      consequence: "Elke taak verdwijnt, met zijn activiteit.",
      items: list.map((t) => t.title),
      confirmLabel: "Alle taken wissen",
    });
    if (!yes) return;
    removeTasks(list.map((t) => t.id));
    notify.result(list.length === 1 ? "Taak gewist" : `${list.length} taken gewist`);
  };
  const dropKey = async () => {
    const yes = await confirmHeavy({ glyph: "key", title: "API-sleutel verwijderen?", consequence: "Alles wat deze sleutel gebruikt, werkt niet meer.", confirmLabel: "Sleutel verwijderen" });
    if (yes) choose("key", { apiKey: null });
  };

  // The proof opens the takeover from the address, once, so it can check the screen without clicking through.
  const asked = useRef(false);
  useEffect(() => {
    if (ask !== "taken" || asked.current || fixture === "loading") return;
    asked.current = true;
    void wipe();
  }, [ask, fixture]);

  const at = readingAt(fixture);
  const banner = fixture === "unreachable" && at !== null ? `Gegevens van ${fmt.time(new Date(at))}, geen verbinding` : null;
  const failed = fixture === "unauthorised" || fixture === "rejected";

  return (
    <>
      <Banner meaning="unreachable">{banner}</Banner>
      {fixture === "loading" || failed ? (
        <Panel
          id="settings"
          glyph={glyphOf("place-settings")}
          frame="section"
          title="Voorkeuren"
          state={fixture === "loading" ? "loading" : failed ? (fixture as "unauthorised" | "rejected") : "ready"}
          result={
            fixture === "unauthorised"
              ? { title: "Geen toegang tot deze instellingen", action: { label: "Toegang aanvragen", glyph: "lock", run: () => undefined } }
              : fixture === "rejected"
                ? { detail: "De server weigerde de instellingen. Probeer het later.", action: { label: "Opnieuw proberen", glyph: "retry", run: () => undefined } }
                : undefined
          }
          className="set-panel"
        >
          <span />
        </Panel>
      ) : (
        <SettingsLayout label="Onderdelen van de instellingen" sections={SECTIONS} value={section} onChange={setSection}>
          {section === "algemeen" ? (
            <>
              <SettingsSection card {...meaning("card-workspace")}>
                <SettingsFieldRow
                  label="Naam"
                  description="Staat boven in de zijbalk"
                  fieldLabel="Naam van de werkruimte"
                  value={name}
                  validate={(v) => (v.trim() ? null : "Geef de werkruimte een naam")}
                  onSave={(v) => setWorkspaceName(v.trim())}
                />
                <SettingsRow
                  label="Taal"
                  description="De taal van de hele app"
                  notice={notice("language")}
                  control={<Select<Language> label="Taal" options={LANGUAGES} value={s.language} onChange={(v) => choose("language", { language: v })} />}
                />
                <SettingsRow
                  label="Tijdzone"
                  description="Alle tijden in de app"
                  notice={notice("timezone")}
                  control={<Select label="Tijdzone" options={ZONES} value={s.timezone} onChange={(v) => choose("timezone", { timezone: v })} />}
                />
              </SettingsSection>
              <SettingsSection card {...meaning("card-profile")}>
                <SettingsRow label="Ingelogd als" description="Zo zien collega's je" value={personName(ME)} />
              </SettingsSection>
            </>
          ) : null}

          {section === "weergave" ? (
            <SettingsSection card {...meaning("card-look")}>
              <SettingsRow
                label="Thema"
                description="Licht, donker of dat van je apparaat"
                control={
                  <Segmented<Theme>
                    label="Thema"
                    value={a.theme}
                    onChange={a.setTheme}
                    options={[
                      { id: "system", label: "Systeem", glyph: "theme-auto" },
                      { id: "light", label: "Licht", glyph: "theme-light" },
                      { id: "dark", label: "Donker", glyph: "theme-dark" },
                    ]}
                  />
                }
              />
              {a.densityChoosable ? (
                <SettingsRow
                  label="Dichtheid"
                  description="Geldt voor de hele app"
                  control={
                    <Segmented<Density>
                      label="Dichtheid"
                      value={a.density}
                      onChange={a.setDensity}
                      options={[{ id: "compact", label: "Compact", glyph: "density-compact" }, { id: "comfortable", label: "Ruim", glyph: "density-comfortable" }]}
                    />
                  }
                />
              ) : null}
              <SettingsRow label="Beperkte beweging" description="Alleen vervagen, niets schuift" control={<Switch label="Beperkte beweging" checked={a.reducedMotion} onCheckedChange={a.setReducedMotion} />} />
            </SettingsSection>
          ) : null}

          {section === "meldingen" ? (
            <>
              <SettingsSection card {...meaning("card-mail")}>
                {MAIL.map((m) => (
                  <SettingsRow key={m.id} label={m.label} description={m.description} notice={notice(m.id)} control={<Switch label={m.label} checked={s.notify[m.id]} onCheckedChange={(on) => flag(m.id, on)} />} />
                ))}
              </SettingsSection>
              <SettingsSection card {...meaning("card-in-app")}>
                {IN_APP.map((m) => (
                  <SettingsRow key={m.id} label={m.label} description={m.description} notice={notice(m.id)} control={<Switch label={m.label} checked={s.notify[m.id]} onCheckedChange={(on) => flag(m.id, on)} />} />
                ))}
                <SettingsRow
                  label="Stille uren"
                  description="Geen meldingen in de nacht"
                  notice={notice("quiet")}
                  control={<Switch label="Stille uren" checked={s.quiet.on} onCheckedChange={(on) => choose("quiet", { quiet: { ...s.quiet, on } })} />}
                />
                <SettingsRow
                  wide
                  label="Periode"
                  description="Tussen deze twee tijden"
                  notice={notice("quietHours")}
                  control={
                    <SettingsActions>
                      <Select label="Stille uren vanaf" options={hours(QUIET_FROM)} value={s.quiet.from} disabledReason={s.quiet.on ? undefined : "Zet stille uren aan"} onChange={(v) => choose("quietHours", { quiet: { ...s.quiet, from: v } })} />
                      <Select label="Stille uren tot" options={hours(QUIET_TO)} value={s.quiet.to} disabledReason={s.quiet.on ? undefined : "Zet stille uren aan"} onChange={(v) => choose("quietHours", { quiet: { ...s.quiet, to: v } })} />
                    </SettingsActions>
                  }
                />
              </SettingsSection>
            </>
          ) : null}

          {section === "gegevens" ? (
            <>
              <SettingsSection card {...meaning("card-export")}>
                <SettingsRow
                  label="Taken exporteren"
                  description="Alle taken als CSV voor Excel"
                  control={
                    <Button variant="secondary" glyph="download" pending={dl.pending} onClick={() => void dl.run({ name: tasksFileName(), make: () => tasksCsv(tasks), mime: "text/csv;charset=utf-8" })}>
                      Downloaden
                    </Button>
                  }
                />
              </SettingsSection>
              <SettingsSection card {...meaning("card-connection")}>
                <SettingsFieldRow
                  label="Basis-URL"
                  description="Het adres van de server"
                  fieldLabel="Basis-URL van de server"
                  type="url"
                  inputMode="url"
                  value={s.baseUrl}
                  validate={(v) => (/^https?:\/\/\S+$/.test(v.trim()) ? null : "Begin met http:// of https://")}
                  onSave={(v) => {
                    if (!updateSettings({ baseUrl: v.trim() })) throw new Error(NOT_KEPT);
                  }}
                />
                <SettingsRow
                  wide
                  label="API-sleutel"
                  description={s.apiKey ? maskKey(s.apiKey) : "Nog geen sleutel"}
                  notice={notice("key")}
                  control={
                    <SettingsActions>
                      <Button variant="secondary" glyph={s.apiKey ? "replace" : "key"} onClick={() => choose("key", { apiKey: newKey() })}>
                        {s.apiKey ? "Vervangen" : "Sleutel maken"}
                      </Button>
                      {s.apiKey ? <SettingsDangerButton onClick={() => void dropKey()}>Verwijderen</SettingsDangerButton> : null}
                    </SettingsActions>
                  }
                />
                <SettingsRow
                  label="Status en verbinding"
                  description="Test of de verbinding werkt"
                  notice={test.notice}
                  control={
                    <Button variant="secondary" glyph="refresh" pending={test.pending} disabledReason={s.apiKey ? undefined : "Maak eerst een sleutel"} onClick={test.start}>
                      Test verbinding
                    </Button>
                  }
                />
              </SettingsSection>
              <SettingsSection card {...meaning("card-keep")}>
                <SettingsRow label="Gegevens vernieuwen" description="Hoe vaak de app naar nieuwe gegevens kijkt" value={`Elke ${Math.round(POLL_MS / 60_000)} minuut`} />
              </SettingsSection>
              <SettingsSection card danger {...meaning("card-danger")}>
                <SettingsRow
                  label="Alle taken wissen"
                  description="Elke taak verdwijnt, ook uit de projecten"
                  control={
                    <SettingsDangerButton disabledReason={tasks.length === 0 ? "Er zijn geen taken" : undefined} onClick={() => void wipe()}>
                      Wissen
                    </SettingsDangerButton>
                  }
                />
              </SettingsSection>
            </>
          ) : null}

          {section === "sneltoetsen" ? (
            <SettingsSection card {...meaning("card-keyboard")}>
              <SettingsRow label="Alle sneltoetsen" description="Ook te openen met een vraagteken" value="?" onOpen={onKeys} />
              <SettingsRow label="Commandopalet" description="Zoek een scherm of voer een actie uit" control={<KeyCaps combo="mod+k" />} />
            </SettingsSection>
          ) : null}
        </SettingsLayout>
      )}
    </>
  );
}
