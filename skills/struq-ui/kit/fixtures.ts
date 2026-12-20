// struq-ui kit: fixtures.ts
// Implements D-017 (named state fixtures for every screen, a dev switcher, ?state= as the deep link, the choice kept
// in sessionStorage, excluded from production) and D-099 (switching fixtures must not shift layout beyond the
// loading to loaded transition). See references/culture.md section 6.
// D-223: the nine ids; a screen declares which apply and the rest show "Niet van toepassing". Stale modifies loaded: the
// data is shown with an old reading time.
// A fixture is typed data plus network behaviour. This file owns the ids, the switch and the frozen clock; an app
// owns the data per id. A new figure needs a value in every fixture, including `no-reading` (D-015).

import { createElement, useCallback, useSyncExternalStore, type ReactElement } from "react";
import { isDev } from "./env";
import type { Words } from "./meanings";

export const FIXTURE_IDS = ["normal", "stress", "empty", "loading", "stale", "unreachable", "unauthorised", "rejected", "no-reading"] as const;
export type FixtureId = (typeof FIXTURE_IDS)[number];

/** What the fake network does for a fixture. A number is the status code a request answers with. */
export type FixtureNetwork = "ok" | "never" | "offline" | 401 | 403 | 422;

export interface FixtureMeta {
  id: FixtureId;
  label: Words;
  network: FixtureNetwork;
}

export const fixtureMeta: Record<FixtureId, FixtureMeta> = {
  normal: { id: "normal", label: { nl: "Normale dag", en: "Normal day" }, network: "ok" },
  stress: { id: "stress", label: { nl: "Drukte", en: "Stress" }, network: "ok" },
  empty: { id: "empty", label: { nl: "Leeg", en: "Empty" }, network: "ok" },
  loading: { id: "loading", label: { nl: "Laden", en: "Loading" }, network: "never" },
  stale: { id: "stale", label: { nl: "Verouderd", en: "Stale" }, network: "ok" },
  unreachable: { id: "unreachable", label: { nl: "Geen verbinding", en: "Offline" }, network: "offline" },
  unauthorised: { id: "unauthorised", label: { nl: "Geen toegang", en: "No access" }, network: 401 },
  rejected: { id: "rejected", label: { nl: "Geweigerd", en: "Rejected" }, network: 422 },
  "no-reading": { id: "no-reading", label: { nl: "Geen meting", en: "No reading" }, network: "ok" },
};

/** Time is frozen so relative times never flake. Pass it to makeFormat({ now }). */
export const FIXTURE_NOW = new Date("2026-12-19T12:00:00Z");
export const fixtureNow = () => FIXTURE_NOW;

const STORAGE_KEY = "struq-fixture";
const EVENT = "struq-fixture-change";
const DEFAULT: FixtureId = "normal";

const parse = (raw: string | null): FixtureId | null => {
  if (!raw) return null;
  return (FIXTURE_IDS as readonly string[]).includes(raw) ? (raw as FixtureId) : null;
};

/** The current fixture: ?state= wins, then sessionStorage, then the default. */
export function readFixture(): FixtureId {
  if (typeof window === "undefined") return DEFAULT;
  const fromUrl = parse(new URLSearchParams(window.location.search).get("state"));
  if (fromUrl) return fromUrl;
  try {
    return parse(window.sessionStorage.getItem(STORAGE_KEY)) ?? DEFAULT;
  } catch {
    return DEFAULT;
  }
}

function writeFixture(id: FixtureId) {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, id);
  } catch {
    /* storage blocked: the URL still carries the choice */
  }
  const url = new URL(window.location.href);
  url.searchParams.set("state", id);
  window.history.replaceState(null, "", url);
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("popstate", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("popstate", onChange);
  };
}

/** Reads ?state= and sessionStorage. Returns the fixture and a setter that updates both. */
export function useFixture(): [FixtureId, (id: FixtureId) => void] {
  const id = useSyncExternalStore(subscribe, readFixture, () => DEFAULT);
  const set = useCallback((next: FixtureId) => writeFixture(next), []);
  return [id, set];
}

/**
 * Dev-only segmented control for the fixtures. Renders nothing in a production build. Place it in a dev bar or a
 * corner HUD; it has a fixed width per option so switching never moves its neighbours.
 */
export function FixtureSwitcher({ locale = "nl", applies }: { locale?: "nl" | "en"; applies?: readonly FixtureId[] } = {}): ReactElement | null {
  const [current, set] = useFixture();
  if (!isDev) return null;
  const na = applies ? !applies.includes(current) : false;
  return createElement(
    "div",
    { className: "fixture-switcher", role: "group", "aria-label": locale === "nl" ? "Toestand" : "State", "data-dev-only": "" },
    createElement("span", { key: "na", className: "t-meta fixture-na", role: "status", "data-on": na ? "" : undefined }, na ? (locale === "nl" ? "Niet van toepassing" : "Not applicable") : ""),
    FIXTURE_IDS.map((id) =>
      createElement(
        "button",
        {
          key: id,
          type: "button",
          className: "fixture-option ctl",
          "aria-pressed": current === id,
          "data-na": applies && !applies.includes(id) ? "" : undefined,
          "data-state-id": id,
          onClick: () => set(id),
        },
        fixtureMeta[id].label[locale],
      ),
    ),
  );
}

/**
 * The fixture a screen actually renders: the chosen one when the screen declares it, otherwise "normal" (D-223). The
 * switcher shows "Niet van toepassing" while a fixture is skipped, and the proof spec does not run it.
 */
export function useScreenFixture(applies: readonly FixtureId[]): FixtureId {
  const [id] = useFixture();
  return applies.includes(id) ? id : "normal";
}
