// struq-ui gallery: the app. One shell (D-100), four places, one registry (D-013), one palette (D-128), one key
// table (D-130). The three screens are real screens driven by the fixtures; "Componenten" shows every kit component alone.
import { useEffect, useMemo, useState } from "react";
import {
  AppShell, ConfirmHeavyHost, CommandPalette, HelpSheet, IconButton, Popup, RegistryProvider, Segmented, Switch, Toaster, TooltipProvider, placeItem, runUndo, useKeys, useCoarsePointer,
  type NavMode, type PaletteItem,
} from "@kit/components";
import { FixtureSwitcher, useFixture, type FixtureId } from "@kit/fixtures";
import { MotionRoot } from "@kit/motion";
import { type Density, type Theme, useAppearance } from "./app/appearance";
import { alertsFor } from "./app/data";
import { buildPlaces } from "./app/places";
import { registry } from "./app/registry";
import { hrefKeepingState, useRoute } from "./app/router";
import { Agenda, AGENDA_FIXTURES } from "./screens/Agenda";
import { Components } from "./screens/Components";
import { Gesprek, CONVERSATION_FIXTURES } from "./screens/Gesprek";
import { Inbox, INBOX_FIXTURES } from "./screens/Inbox";
import { Inloggen, SIGNIN_FIXTURES } from "./screens/Inloggen";
import { Klanten, CLIENTS_FIXTURES } from "./screens/Klanten";
import { Overview, OVERVIEW_FIXTURES } from "./screens/Overview";
import { Revenue, REVENUE_FIXTURES } from "./screens/Revenue";
import { Settings, SETTINGS_FIXTURES } from "./screens/Settings";
import { FIXTURE_IDS } from "@kit/fixtures";

type Screen = { title: string; applies: readonly FixtureId[] };
const SCREENS: Record<string, Screen> = {
  "/": { title: "Overzicht", applies: OVERVIEW_FIXTURES },
  "/inbox": { title: "Inbox", applies: INBOX_FIXTURES },
  "/klanten": { title: "Klanten", applies: CLIENTS_FIXTURES },
  "/agenda": { title: "Agenda", applies: AGENDA_FIXTURES },
  "/omzet": { title: "Omzet", applies: REVENUE_FIXTURES },
  "/gesprek": { title: "Gesprek", applies: CONVERSATION_FIXTURES },
  "/instellingen": { title: "Instellingen", applies: SETTINGS_FIXTURES },
  "/inloggen": { title: "Inloggen", applies: SIGNIN_FIXTURES },
  "/componenten": { title: "Componenten", applies: FIXTURE_IDS },
};

function Tools({ appearance, applies }: { appearance: ReturnType<typeof useAppearance>; applies: readonly FixtureId[] }) {
  const [open, setOpen] = useState(false);
  const coarse = useCoarsePointer();
  return (
    <Popup
      open={open}
      onOpenChange={setOpen}
      title="Weergave"
      tooltip="Weergave"
      trigger={<IconButton glyph="theme-auto" label="Weergave" size="xl" />}
      align="end"
    >
      <div className="gx-tools">
        <Segmented<Theme>
          label="Thema"
          value={appearance.theme}
          onChange={appearance.setTheme}
          options={[{ id: "system", label: "Systeem", glyph: "theme-auto" }, { id: "light", label: "Licht", glyph: "theme-light" }, { id: "dark", label: "Donker", glyph: "theme-dark" }]}
        />
        {coarse ? null : (
          <Segmented<Density>
            label="Dichtheid"
            value={appearance.density}
            onChange={appearance.setDensity}
            options={[{ id: "compact", label: "Compact", glyph: "density-compact" }, { id: "comfortable", label: "Ruim", glyph: "density-comfortable" }]}
          />
        )}
        <label className="gx-tools-row">
          <span className="t-body">Beperkte beweging</span>
          <Switch label="Beperkte beweging" checked={appearance.reduced} onCheckedChange={appearance.setReduced} />
        </label>
        <FixtureSwitcher locale="nl" applies={applies} />
      </div>
    </Popup>
  );
}

export function App() {
  const [path, go] = useRoute();
  const [fixture] = useFixture();
  const appearance = useAppearance();
  const [mode, setMode] = useState<NavMode>("open");
  const [palette, setPalette] = useState(false);
  const [help, setHelp] = useState(false);

  const key = SCREENS[path] ? path : "/";
  const screen = SCREENS[key];
  const needsYou = useMemo(() => alertsFor(fixture).filter((a) => a.severity !== "info").length, [fixture]);
  const places = useMemo(() => buildPlaces(needsYou), [needsYou]);

  useEffect(() => {
    document.title = `${screen.title} · struq-ui`;
  }, [screen.title]);

  useKeys({
    palette: () => setPalette(true),
    help: () => setHelp(true),
    undo: () => {
      runUndo();
    },
  });

  const items: PaletteItem[] = useMemo(
    () => [
      ...places.map((p) => placeItem(p, "Plekken", go)),
      { id: "act-keys", label: "Sneltoetsen bekijken", icon: "shortcuts", group: "Acties", keys: "?", run: () => setHelp(true) },
      { id: "act-theme", label: "Thema wisselen", icon: "theme-auto", group: "Acties", run: () => appearance.setTheme(appearance.theme === "dark" ? "light" : "dark") },
      { id: "act-build", label: "Paneel bouwen", icon: "plus", group: "Acties", run: () => go("/instellingen") },
    ],
    [places, go, appearance],
  );

  return (
    <MotionRoot>
      <RegistryProvider registry={registry}>
        <TooltipProvider>
          <AppShell
            places={places}
            path={key}
            onNavigate={go}
            hrefFor={hrefKeepingState}
            brand="Studio Noord"
            title={screen.title}
            routeKey={key}
            onMode={setMode}
            global={
              <>
                <IconButton glyph="search" label="Zoeken" keys="mod+k" size="xl" onClick={() => setPalette(true)} />
                <Tools appearance={appearance} applies={screen.applies} />
              </>
            }
          >
            {key === "/" ? <Overview /> : key === "/inbox" ? <Inbox /> : key === "/klanten" ? <Klanten /> : key === "/agenda" ? <Agenda /> : key === "/omzet" ? <Revenue /> : key === "/gesprek" ? <Gesprek onClose={() => go("/")} /> : key === "/instellingen" ? <Settings appearance={appearance} /> : key === "/inloggen" ? <Inloggen /> : <Components />}
          </AppShell>
          <CommandPalette open={palette} onOpenChange={setPalette} items={items} />
          <HelpSheet open={help} onOpenChange={setHelp} />
          <ConfirmHeavyHost />
          <Toaster aboveTabBar={mode === "tabbar"} />
        </TooltipProvider>
      </RegistryProvider>
    </MotionRoot>
  );
}
