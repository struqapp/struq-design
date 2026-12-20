// The app: one shell (D-100), one registry (D-013), one palette (D-128) and one key table (D-130). Everything an app needs to be a
// desktop app is wired here once; the screens only say what they show. This file knows no domain word: the places, the palette
// items and the screens come from src/domain and src/screens. KEEP THIS FILE when you replace the sample domain.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AppShell, ConfirmHeavyHost, CommandPalette, HelpSheet, IconButton, RegistryProvider, SignInReveal, Toaster, TooltipProvider, clearReveal, consumeReveal, markRevealPending, placeItem, runUndo, useAppearance, useKeys, useMedia,
  type NavMode, type PaletteItem,
} from "@kit/components";
import { FixtureSwitcher, useFixture, type FixtureId } from "@kit/fixtures";
import { MotionRoot } from "@kit/motion";
import { hrefKeepingState, useRoute } from "./app/router";
import { searchFocus, useWorkspaceName } from "./app/session";
import { domainPaletteItems, useDataset, usePlaces } from "./domain";
import { demoAuth, isAuthPath, signIn, signOut, useSignedIn, authTo } from "./domain/auth";
import { registry } from "./domain/registry";
import { RootDialogs, SCREENS } from "./screens";
import { AuthApp } from "./screens/auth/AuthApp";

function Tools({ applies, onSignOut }: { applies: readonly FixtureId[]; onSignOut(): void }) {
  const a = useAppearance();
  const wide = useMedia("(min-width: 48rem)");
  const dark = a.theme === "dark";
  return (
    <>
      <IconButton glyph={dark ? "theme-light" : "theme-dark"} label={dark ? "Licht thema" : "Donker thema"} size="xl" onClick={() => a.setTheme(dark ? "light" : "dark")} />
      {wide ? <IconButton glyph="sign-out" label="Uitloggen" size="xl" onClick={onSignOut} /> : null}
      {import.meta.env.DEV ? <FixtureSwitcher locale="nl" applies={applies} /> : null}
    </>
  );
}

function Workspace({ path, go }: { path: string; go(to: string): void }) {
  const [fixture] = useFixture();
  const appearance = useAppearance();
  const workspace = useWorkspaceName();
  const [mode, setMode] = useState<NavMode>("open");
  const [palette, setPalette] = useState(false);
  const [help, setHelp] = useState(false);

  useDataset(fixture);
  const places = usePlaces();

  const key = SCREENS[path] ? path : "/";
  const screen = SCREENS[key];

  useEffect(() => {
    document.title = `${screen.title} · ${workspace}`;
  }, [screen.title, workspace]);

  useKeys({
    palette: () => setPalette(true),
    help: () => setHelp(true),
    undo: () => {
      runUndo();
    },
    search: () => {
      if (searchFocus.current) searchFocus.current();
      else setPalette(true);
    },
  });

  const items: PaletteItem[] = useMemo(
    () => [
      ...places.map((p) => placeItem(p, "Plekken", go)),
      ...domainPaletteItems(key, go),
      { id: "act-keys", label: "Sneltoetsen tonen", icon: "shortcuts", group: "Acties", keys: "?", run: () => setHelp(true) },
      { id: "act-theme", label: "Thema wisselen", icon: "theme-auto", group: "Acties", run: () => appearance.setTheme(appearance.theme === "dark" ? "light" : "dark") },
      { id: "act-signout", label: "Uitloggen", icon: "sign-out", group: "Acties", run: () => { signOut(); go(authTo("/inloggen")); } },
    ],
    [places, go, appearance, key],
  );

  const Screen = screen.component;

  return (
    <MotionRoot>
      <RegistryProvider registry={registry}>
        <TooltipProvider>
          <AppShell
            places={places}
            path={key}
            onNavigate={go}
            hrefFor={hrefKeepingState}
            brand={workspace}
            title={screen.title}
            routeKey={key}
            onMode={setMode}
            global={
              <>
                <IconButton glyph="search" label="Zoeken en opdrachten" keys="mod+k" size="xl" onClick={() => setPalette(true)} />
                <Tools applies={screen.applies} onSignOut={() => { signOut(); go(authTo("/inloggen")); }} />
              </>
            }
          >
            <Screen onKeys={() => setHelp(true)} />
          </AppShell>
          <RootDialogs go={go} />
          <CommandPalette open={palette} onOpenChange={setPalette} items={items} />
          <HelpSheet open={help} onOpenChange={setHelp} />
          <ConfirmHeavyHost />
          <Toaster aboveTabBar={mode === "tabbar"} />
        </TooltipProvider>
      </RegistryProvider>
    </MotionRoot>
  );
}

/** How long the success mark stays before the reveal: the check draws in 240ms, then a short read (D-277). */
const SUCCESS_MS = 400;

/**
 * The app: the workspace when signed in (the demo session by default), the auth screens when not, and between the two the one
 * choreographed entrance (D-272). While the success mark shows, the workspace is already mounted under the auth layout; the
 * reveal then moves the stage's tiles into the real band and removes the layout. A reload of a signed-in session mounts the
 * workspace alone: the reveal runs only after a sign-in made on this page.
 */
export function App() {
  const [path, go] = useRoute();
  const [fixture] = useFixture();
  const signedIn = useSignedIn();
  const [phase, setPhase] = useState<"idle" | "success" | "reveal">("idle");
  const [greeting, setGreeting] = useState<{ name: string } | null>(null);
  const frozen = useRef("/inloggen");
  useDataset(fixture);
  useEffect(() => clearReveal(), []);

  const onAuth = isAuthPath(path);
  if (onAuth && phase === "idle") frozen.current = path;

  // Guard: signed out leaves the app for the sign-in. The auth screens stay reachable when signed in (to try them, or to switch account).
  useEffect(() => {
    if (phase !== "idle") return;
    if (!signedIn && !onAuth) go(authTo("/inloggen"));
  }, [signedIn, onAuth, phase, go]);

  const onSignedIn = useCallback(
    (name: string) => {
      markRevealPending();
      signIn();
      setGreeting({ name });
      setPhase("success");
      go("/");
      window.setTimeout(() => setPhase((p) => (p === "success" && consumeReveal() ? "reveal" : "idle")), SUCCESS_MS);
    },
    [go],
  );
  const onDone = useCallback(() => {
    setPhase("idle");
    setGreeting(null);
  }, []);

  const overlay = phase !== "idle" || onAuth || !signedIn;
  const showWorkspace = phase !== "idle" || (signedIn && !onAuth);
  return (
    <MotionRoot>
      <RegistryProvider registry={registry}>
        <TooltipProvider>
          {showWorkspace ? (
            <div style={{ display: "contents" }} inert={overlay}>
              <Workspace path={path} go={go} />
            </div>
          ) : null}
          {overlay ? <AuthApp path={frozen.current} go={go} adapter={demoAuth} success={greeting} onSignedIn={onSignedIn} /> : null}
          <SignInReveal play={phase === "reveal"} onDone={onDone} />
        </TooltipProvider>
      </RegistryProvider>
    </MotionRoot>
  );
}
