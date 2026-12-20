// REPLACE WITH YOUR DOMAIN. The app's settings, kept in memory and in localStorage ("app-settings"), read through useSettings() and
// changed through updateSettings(). A real app swaps the body of these functions for calls to its server and keeps the signatures:
// a change that cannot be saved says so (updateSettings returns false) and the row tells it on its description line (D-239, D-268).
// The workspace name lives in app/session.ts because the sidebar shows it; theme, density and reduced motion live in the kit's
// appearance helpers (useAppearance), which store them under the keys theme-boot.js reads before paint.

import { useSyncExternalStore } from "react";

export type Language = "nl" | "en";
export type NotifyKey = "dueMail" | "assignedMail" | "weekMail" | "appNew" | "appMention";

export type Settings = {
  language: Language;
  /** An IANA zone, one of ZONES. Every time the app writes (app/fmt.ts) is in this zone. */
  timezone: string;
  notify: Record<NotifyKey, boolean>;
  quiet: { on: boolean; from: string; to: string };
  /** The address of the server the app talks to. */
  baseUrl: string;
  /** The key the server gave, or null when there is none. */
  apiKey: string | null;
};

export const ZONES: readonly { id: string; label: string }[] = [
  { id: "Europe/Amsterdam", label: "Amsterdam" },
  { id: "Europe/London", label: "Londen" },
  { id: "America/New_York", label: "New York" },
  { id: "Asia/Singapore", label: "Singapore" },
];

/** The hours quiet time may start and end at. */
export const QUIET_FROM = ["20:00", "21:00", "22:00", "23:00"] as const;
export const QUIET_TO = ["06:00", "07:00", "08:00", "09:00"] as const;

const KEY = "app-settings";

const DEFAULTS: Settings = {
  language: "nl",
  timezone: "Europe/Amsterdam",
  notify: { dueMail: true, assignedMail: true, weekMail: false, appNew: true, appMention: true },
  quiet: { on: false, from: "22:00", to: "07:00" },
  baseUrl: "https://api.voorbeeld.nl/v1",
  apiKey: "dk_demo_4f2a91c0b7e3",
};

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
/** The value when it is one of the allowed ones, else the default: a stored value from an older version or a hand edit never reaches the screen. */
const oneOf = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T => (allowed as readonly unknown[]).includes(v) ? (v as T) : fallback;
const text = (v: unknown, fallback: string): string => (typeof v === "string" && v.trim() ? v : fallback);
const flag = (v: unknown, fallback: boolean): boolean => (typeof v === "boolean" ? v : fallback);

/**
 * Turns whatever was stored into settings the screen can trust, field by field: a field with the wrong type or a value that is not
 * allowed falls back to its own default and leaves the others alone. A key the person removed (null) stays removed.
 */
export function sanitizeSettings(raw: unknown): Settings {
  if (!isRecord(raw)) return DEFAULTS;
  const notify = isRecord(raw.notify) ? raw.notify : {};
  const quiet = isRecord(raw.quiet) ? raw.quiet : {};
  return {
    language: oneOf(raw.language, ["nl", "en"], DEFAULTS.language),
    timezone: oneOf(raw.timezone, ZONES.map((z) => z.id), DEFAULTS.timezone),
    notify: {
      dueMail: flag(notify.dueMail, DEFAULTS.notify.dueMail),
      assignedMail: flag(notify.assignedMail, DEFAULTS.notify.assignedMail),
      weekMail: flag(notify.weekMail, DEFAULTS.notify.weekMail),
      appNew: flag(notify.appNew, DEFAULTS.notify.appNew),
      appMention: flag(notify.appMention, DEFAULTS.notify.appMention),
    },
    quiet: { on: flag(quiet.on, DEFAULTS.quiet.on), from: oneOf(quiet.from, QUIET_FROM, DEFAULTS.quiet.from), to: oneOf(quiet.to, QUIET_TO, DEFAULTS.quiet.to) },
    baseUrl: text(raw.baseUrl, DEFAULTS.baseUrl),
    apiKey: raw.apiKey === null ? null : text(raw.apiKey, DEFAULTS.apiKey ?? ""),
  };
}

function read(): Settings {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? sanitizeSettings(JSON.parse(raw)) : DEFAULTS;
  } catch {
    return DEFAULTS;
  }
}

let current: Settings = read();
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

const applyLanguage = (s: Settings) => {
  if (typeof document !== "undefined") document.documentElement.lang = s.language;
};
applyLanguage(current);

/** The settings now, for code that is not a component (app/fmt.ts). */
export const getSettings = (): Settings => current;
/** Calls back after every change. Returns the way to stop. */
export const subscribeSettings = subscribe;

export const useSettings = (): Settings => useSyncExternalStore(subscribe, () => current, () => current);

/**
 * Changes settings and keeps them. The change always applies on screen; the result says whether it was also kept for the next
 * visit, so a row can tell the person when it was not (storage full or blocked).
 */
export function updateSettings(patch: Partial<Settings>): boolean {
  current = { ...current, ...patch };
  applyLanguage(current);
  listeners.forEach((l) => l());
  try {
    window.localStorage.setItem(KEY, JSON.stringify(current));
    return true;
  } catch {
    return false;
  }
}

/** A fresh key, as the server would hand out: "dk_" and twelve hex digits. */
export function newKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return `dk_${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}`;
}

/** A key as a settings row shows it: only the end, the rest hidden. */
export const maskKey = (key: string): string => `dk_${"\u2022".repeat(8)}${key.slice(-4)}`;

export type TestResult = { ok: boolean; text: string };

/**
 * Asks the server whether the key and the address work. The sample server answers after a short wait: it wants a key and an https
 * address, and says which one is missing. A real app calls its own health endpoint here.
 */
export async function testConnection(s: Pick<Settings, "baseUrl" | "apiKey">): Promise<TestResult> {
  await new Promise((r) => setTimeout(r, 700));
  if (!s.apiKey) return { ok: false, text: "Geen sleutel ingesteld" };
  if (!s.baseUrl.startsWith("https://")) return { ok: false, text: "De server wil een https-adres" };
  return { ok: true, text: "Verbinding werkt, 84 ms" };
}
