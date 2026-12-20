// The fake auth adapter and the session (D-271). The screens in screens/auth take the AuthAdapter below and know no provider:
// replace `demoAuth` with an adapter over Clerk, Supabase Auth, Auth0 or your own API (references/auth.md has the Clerk one).
// The app is signed in by default with a demo session, so every other route behaves as it always did. Signing out sets a flag in
// localStorage; signing in clears it. `?state=` picks what the fake network answers: normal, wrong, locked, offline or sending.
import { readFixture, type FixtureId } from "@kit/fixtures";
import { store } from "../app/session";

// ---- The session: signed in unless the person signed out ----

const KEY = "app-session";
const readOut = (): boolean => {
  try {
    return window.localStorage.getItem(KEY) === "out";
  } catch {
    return false;
  }
};
const signedOut = store(readOut());
export const useSignedIn = (): boolean => !signedOut.use();
export const isSignedIn = (): boolean => !signedOut.get();

export function signOut(): void {
  try {
    window.localStorage.setItem(KEY, "out");
  } catch {
    /* storage blocked: the session lasts until reload */
  }
  signedOut.set(true);
}

export function signIn(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* nothing to clear */
  }
  signedOut.set(false);
}

// ---- The flow: the address the person typed, carried from screen to screen ----

type Flow = { address: string; back: string };
const flowStore = store<Flow>({ address: "", back: "/inloggen" });
export const useFlow = (): Flow => flowStore.use();
export const setFlow = (patch: Partial<Flow>): void => flowStore.set({ ...flowStore.get(), ...patch });

// ---- The fake network ----

export type AuthState = "normal" | "wrong" | "locked" | "offline" | "sending";
const NAMES: readonly AuthState[] = ["normal", "wrong", "locked", "offline", "sending"];

/** `?state=wrong|locked|offline|sending` by name, or the shared fixture ids: loading, unreachable, unauthorised, rejected. */
export function authState(fixture: FixtureId = readFixture()): AuthState {
  const raw = new URLSearchParams(window.location.search).get("state");
  if (raw && (NAMES as readonly string[]).includes(raw)) return raw as AuthState;
  return fixture === "loading" ? "sending" : fixture === "unreachable" ? "offline" : fixture === "unauthorised" ? "locked" : fixture === "rejected" ? "wrong" : "normal";
}

export type AuthFailure = { ok: false; reason: "wrong" | "locked" | "offline" | "too-many" | "expired"; minutes?: number };
export type AuthResult = { ok: true; name: string } | AuthFailure;

/** What the screens need from an auth provider, as async handlers. Every method resolves with a result; none throws. */
export type AuthAdapter = {
  signIn(input: { address: string; password: string }): Promise<AuthResult>;
  signUp(input: { name: string; address: string; password: string }): Promise<{ ok: true } | AuthFailure>;
  forgot(input: { address: string }): Promise<{ ok: true } | AuthFailure>;
  magicLink(input: { address: string }): Promise<{ ok: true } | AuthFailure>;
  verifyCode(input: { code: string }): Promise<AuthResult>;
  resend(): Promise<{ ok: true } | AuthFailure>;
  sso(provider: "google" | "microsoft" | "apple"): Promise<AuthResult>;
  passkey(): Promise<AuthResult>;
};

const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));
const NAME = "Sanne";
export const DEMO_PASSWORD = "demo";
export const DEMO_CODE = "123456";

/** The demo: any address with the password "demo", or the code 123456. Delays are realistic so the pending states are seen. */
export const demoAuth: AuthAdapter = {
  async signIn({ password }) {
    await wait(600);
    const s = authState();
    if (s === "offline") return { ok: false, reason: "offline" };
    if (s === "locked") return { ok: false, reason: "locked", minutes: 4 };
    if (s === "wrong" || password !== DEMO_PASSWORD) return { ok: false, reason: "wrong" };
    return { ok: true, name: NAME };
  },
  async signUp() {
    await wait(900);
    return authState() === "offline" ? { ok: false, reason: "offline" } : { ok: true };
  },
  async forgot() {
    await wait(650);
    return authState() === "offline" ? { ok: false, reason: "offline" } : { ok: true };
  },
  async magicLink() {
    await wait(650);
    return authState() === "offline" ? { ok: false, reason: "offline" } : { ok: true };
  },
  async verifyCode({ code }) {
    await wait(600);
    const s = authState();
    if (s === "offline") return { ok: false, reason: "offline" };
    if (s === "locked") return { ok: false, reason: "locked", minutes: 4 };
    return s === "wrong" || code !== DEMO_CODE ? { ok: false, reason: "wrong" } : { ok: true, name: NAME };
  },
  async resend() {
    await wait(450);
    return authState() === "offline" ? { ok: false, reason: "offline" } : { ok: true };
  },
  async sso() {
    await wait(800);
    return authState() === "offline" ? { ok: false, reason: "offline" } : { ok: true, name: NAME };
  },
  async passkey() {
    await wait(700);
    return authState() === "offline" ? { ok: false, reason: "offline" } : { ok: true, name: NAME };
  },
};

export const AUTH_PATHS = ["/inloggen", "/aanmelden", "/wachtwoord", "/controleer-mail", "/code"] as const;
export const isAuthPath = (path: string): boolean => (AUTH_PATHS as readonly string[]).includes(path);

/** The parameters that belong to the auth flow and survive a move between its screens. */
export function authTo(path: (typeof AUTH_PATHS)[number]): string {
  const here = new URLSearchParams(window.location.search);
  const keep = new URLSearchParams();
  for (const k of ["layout", "stage"]) {
    const v = here.get(k);
    if (v) keep.set(k, v);
  }
  const q = keep.toString();
  return q ? `${path}?${q}` : path;
}
