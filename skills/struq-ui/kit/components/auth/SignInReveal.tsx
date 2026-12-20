// struq-ui kit: components/auth/SignInReveal.tsx
// Implements D-272. Mount it where the dashboard and the auth overlay meet (the app root). While `play` is true it runs the
// reveal (reveal.ts) over whatever is on screen: the auth layout on top, the dashboard under it. It calls `onDone` once, when the
// last beat has played or when a key, click or tap completes it at once. Reduced motion (the OS or the app switch) swaps the beats
// for one 120ms crossfade. The reveal never plays on a reload: the caller sets `play` only in the render that follows a sign-in.

import { useEffect, useRef } from "react";
import { useReducedMotionSafe } from "../../motion";
import { playSignInReveal } from "./reveal";

export type SignInRevealProps = {
  play: boolean;
  onDone(): void;
  /** Where a stage tile lands: by default the [data-kpi] cell of the dashboard's tile band with the same id. */
  target?(id: string): HTMLElement | null;
};

export function SignInReveal({ play, onDone, target }: SignInRevealProps) {
  const reduced = useReducedMotionSafe();
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (!play) return;
    const handle = playSignInReveal({ reduced, target, onDone: () => done.current() });
    return () => handle.abort();
  }, [play, reduced, target]);
  return null;
}
