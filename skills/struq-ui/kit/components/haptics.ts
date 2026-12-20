// struq-ui kit: components/haptics.ts
// Implements D-167. None on ordinary taps or navigation; one per action, throttled 50ms, always paired with a visual,
// a user toggle, and none where the platform has no support. On the web only threshold, success and error vibrate,
// on Android Chrome only (no iOS support). Patterns come from tokens.ts.

import { haptics } from "../generated/tokens";

export type WebHaptic = "threshold" | "success" | "error";

const KEY = "struq-haptics";
let last = 0;

export function setHapticsEnabled(on: boolean): void {
  try {
    window.localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* storage blocked */
  }
}

export function hapticsEnabled(): boolean {
  try {
    return window.localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

export function haptic(kind: WebHaptic): void {
  if (typeof navigator === "undefined" || !("vibrate" in navigator) || !hapticsEnabled()) return;
  const now = performance.now();
  if (now - last < haptics.throttleMs) return;
  last = now;
  const pattern = haptics.events[kind].web;
  if (pattern) navigator.vibrate([...pattern]);
}
