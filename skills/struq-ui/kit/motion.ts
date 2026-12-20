// struq-ui kit: motion.ts
// Implements D-070 (one house curve), D-071 (durations), D-072 (exits at 0.7x), D-074 (distances and scales),
// D-075 (still first frame, stagger on a first visit), D-076 (springs for gesture release), D-079 (still chrome, the
// body rises 6px), D-081 (reduced motion), D-172 (toast and page body timings), D-180 (changed mark).
// This is the only file in the kit that writes a duration or an easing into motion/react props; everything else
// imports a preset from here. Values come from generated/tokens.ts and never from a literal. See references/motion.md.

import { createElement, useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { MotionConfig, type Transition, type Variants } from "motion/react";
import { motion as t } from "./generated/tokens";

type Bezier = [number, number, number, number];
// tokens.ts ease tuples are readonly, so spread them (motion.md section 7).
const bezier = (a: readonly number[]): Bezier => [a[0], a[1], a[2], a[3]];

export const ease: Bezier = bezier(t.ease.standard.bezier);
export const easeHeavy: Bezier = bezier(t.ease.heavy.bezier);
export const easeIcon: Bezier = bezier(t.ease.icon.bezier);

/** The same curves as CSS timing functions, built from the tokens, for the Web Animations API (the sign-in reveal, D-272). */
export const cssEase = {
  standard: `cubic-bezier(${ease.join(", ")})`,
  heavy: `cubic-bezier(${easeHeavy.join(", ")})`,
} as const;

/** Enter transitions: the tier is picked by what moves (D-071). Travel is the only one on the heavy curve. */
export const transitions = {
  instant: { duration: 0 },
  hover: { duration: t.durationSec.hover, ease },
  micro: { duration: t.durationSec.micro, ease },
  control: { duration: t.durationSec.control, ease },
  surface: { duration: t.durationSec.surface, ease },
  travel: { duration: t.durationSec.travel, ease: easeHeavy },
  /** Reduced motion: an opacity crossfade only (D-081). */
  reduced: { duration: t.reduced.fadeSec, ease },
} as const satisfies Record<string, Transition>;

/** Exit transitions at 0.7x, for things that leave the screen only (D-072). */
export const exits = {
  micro: { duration: t.exitSec.micro, ease },
  control: { duration: t.exitSec.control, ease },
  surface: { duration: t.exitSec.surface, ease },
  travel: { duration: t.exitSec.travel, ease: easeHeavy },
} as const satisfies Record<string, Transition>;

/** A linear fill is the one other curve: it draws elapsed time (D-070, D-126). */
export const linear = { ease: "linear" } as const;

/**
 * The three gesture springs (D-076). Physics keys only: never pass a duration or a damping ratio. restDelta is the
 * visibility threshold, so the sub-pixel tail does not keep the frame loop alive. motion has no clamp option, so a
 * release clamps the rendered value (see Sheet).
 */
export const springs = {
  snap: { type: "spring", stiffness: t.spring.snap.stiffness, damping: t.spring.snap.damping, mass: t.spring.snap.mass, restDelta: t.springVisibilityThreshold },
  move: { type: "spring", stiffness: t.spring.move.stiffness, damping: t.spring.move.damping, mass: t.spring.move.mass, restDelta: t.springVisibilityThreshold },
  travel: { type: "spring", stiffness: t.spring.travel.stiffness, damping: t.spring.travel.damping, mass: t.spring.travel.mass, restDelta: t.springVisibilityThreshold },
} as const satisfies Record<string, Transition>;

const { distance, scale } = t;

/**
 * Variants for AnimatePresence. Use as variants={variants.menu} initial="hidden" animate="visible" exit="exit".
 * Every preset is opacity plus one translate and one scale, never a rotate (D-077).
 */
export const variants = {
  /** Dialog, palette, generic surface: 240 in, 170 out, 8px rise, scale 0.98 (D-071, D-074). */
  surface: {
    hidden: { opacity: 0, y: distance.surface, scale: scale.surface },
    visible: { opacity: 1, y: 0, scale: 1, transition: transitions.surface },
    exit: { opacity: 0, scale: scale.surface, transition: exits.surface },
  },
  /** Menu, popover, select: 120 in, 80 out, 4px toward the trigger, scale 0.97 (D-071, D-074). */
  menu: {
    hidden: { opacity: 0, y: -distance.chip, scale: scale.menu },
    visible: { opacity: 1, y: 0, scale: 1, transition: transitions.micro },
    exit: { opacity: 0, scale: scale.menu, transition: exits.micro },
  },
  /** Tooltip: opacity only, 120 in, 80 out. Inside the 300ms skip window it opens at 0ms (D-073). */
  tooltip: {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: transitions.micro },
    instant: { opacity: 1, transition: transitions.instant },
    exit: { opacity: 0, transition: exits.micro },
  },
  /** Toast: 16px rise and scale 0.98 at surface duration, exit at 170 (D-172). */
  toast: {
    hidden: { opacity: 0, y: distance.panel, scale: scale.surface },
    visible: { opacity: 1, y: 0, scale: 1, transition: transitions.surface },
    exit: { opacity: 0, scale: scale.surface, transition: exits.surface },
  },
  /** Page body: the shell and header never move; only the body rises 6px under still chrome, entering at the surface duration (D-079, D-226). */
  pageBody: {
    hidden: { opacity: 0, y: distance.row },
    visible: { opacity: 1, y: 0, transition: transitions.surface },
    exit: { opacity: 0, transition: exits.micro },
  },
  /** Scrim: opacity only, on surface timing. A sheet scrim follows its drag instead (D-162). */
  scrim: {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: transitions.surface },
    exit: { opacity: 0, transition: exits.surface },
  },
  /** Sheet: slides from 100% to 0 at surface timing; the drag release uses the move spring (D-162). */
  sheet: {
    hidden: { y: "100%" },
    visible: { y: 0, transition: transitions.surface },
    exit: { y: "100%", transition: exits.surface },
  },
  /** Fold: the one sanctioned height channel, plus opacity, the same time both ways (D-072, D-077). */
  fold: {
    closed: { height: 0, opacity: 0, transition: transitions.control },
    open: { height: "auto", opacity: 1, transition: transitions.control },
  },
  /** Changed mark: the selected ground fades in at micro, holds, fades out at travel (D-180). */
  changed: {
    idle: { opacity: 0, transition: exits.travel },
    marked: { opacity: 1, transition: transitions.micro },
  },
} as const satisfies Record<string, Variants>;

/** How long a changed mark holds before it fades out (D-180). */
export const changedHoldMs: number = t.changedHold;

/**
 * List item with stagger (D-075). Only the first visit of a route in a session staggers: 25ms per item, capped at 8
 * (the 8th and later share the last delay). A cached repaint, a refetch or a batch update never does.
 */
export function listItem(index: number, first: boolean) {
  return {
    initial: first ? { opacity: 0, y: distance.chip } : false,
    animate: { opacity: 1, y: 0 },
    transition: { ...transitions.control, delay: first ? Math.min(index, t.stagger.cap - 1) * t.stagger.stepSec : 0 },
    exit: { opacity: 0, transition: exits.control },
  } as const;
}

const seen = new Set<string>();

/**
 * True on the first visit of a route key in this session (D-075). The key joins the seen set after the longest
 * stagger has played, never during render, so a re-render mid-stagger does not cancel it.
 */
export function useFirstVisit(key: string): boolean {
  const first = useRef<boolean>(!seen.has(key));
  useEffect(() => {
    const done = t.stagger.cap * t.stagger.step + t.duration.control;
    const id = window.setTimeout(() => seen.add(key), done);
    return () => window.clearTimeout(id);
  }, [key]);
  return first.current;
}

// Reduced motion: the OS setting or the in-app switch (data-motion="reduced" on <html>). MotionConfig "user" reads
// only the OS, so the hook also watches the attribute (D-081).

const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReduced(onChange: () => void): () => void {
  const mql = window.matchMedia(REDUCE_QUERY);
  mql.addEventListener("change", onChange);
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
  return () => {
    mql.removeEventListener("change", onChange);
    mo.disconnect();
  };
}

const forcedReduced = () => document.documentElement.getAttribute("data-motion") === "reduced";
const osReduced = () => window.matchMedia(REDUCE_QUERY).matches;

/** True when motion must be removed: the OS asks, or the app switch is on. State stays visible; travel goes. */
export function useReducedMotionSafe(): boolean {
  return useSyncExternalStore(
    subscribeReduced,
    () => forcedReduced() || osReduced(),
    () => false,
  );
}

/** True only when the in-app switch forces reduced motion. */
function useForcedReduced(): boolean {
  return useSyncExternalStore(subscribeReduced, forcedReduced, () => false);
}

/**
 * Wrap the app once. reducedMotion "user" follows the OS and drops transform and layout animation while keeping
 * opacity (D-081); the in-app switch upgrades it to "always". Default transition is the surface tier.
 */
export function MotionRoot({ children }: { children: ReactNode }) {
  const forced = useForcedReduced();
  return createElement(MotionConfig, { reducedMotion: forced ? "always" : "user", transition: transitions.surface, children });
}
