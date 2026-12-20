// struq-ui native kit (React Native): reveal.tsx
// Implements D-272 (the sign-in reveal is the one choreographed entrance in the app: the success mark draws, the form leaves to the
// end edge, the stage's tiles travel to their places in the real KPI band, the rest of the screen rises with the house stagger of
// 25ms capped at 8; at most 1200ms in all, transform and opacity only; any tap completes it at once; it plays once per sign in and
// never when the app starts already signed in; reduced motion replaces it with a 120ms crossfade) and D-024 (figures appear at
// their final values, nothing claims a change that did not happen).
//
// How the travel works without shared element transitions: the app screen is mounted under the auth screen. At 240ms every stage
// tile (`RevealSource id`) and every KPI tile of the app (`RevealTarget id`) with the same id is measured in window coordinates, and
// the stage tile is moved and scaled onto its target by one shared value, then handed over to the real tile by a short crossfade.
//
//   <SignInReveal signedIn={signedIn} auth={<SignInScreen ... />}>
//     <RevealRise index={0}><Header /></RevealRise>
//     <RevealTarget id="open"><KpiTile ... /></RevealTarget>
//     <RevealRise index={1}><Panel ... /></RevealRise>
//   </SignInReveal>
//
// Set `signedIn` when the sign in handler resolves. The screens show the success mark at the same moment, so the 240ms draw and the
// 240ms wait before the travel line up.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { I18nManager, Pressable, StyleSheet, View, useWindowDimensions, type StyleProp, type ViewStyle } from "react-native";
import Animated, { cancelAnimation, interpolate, useAnimatedStyle, useSharedValue, withDelay, withTiming, type SharedValue } from "react-native-reanimated";
import type { ViewRef } from "./a11y";
import { haptic } from "./haptics";
import { enter } from "./motion";
import { useStruqTheme } from "./theme";
import { motion, z } from "./tokens";

/** The milestones of the reveal in ms. The whole thing is done by `end`, under the 1200ms of D-272. */
export const REVEAL = { mark: 240, travelAt: 240, riseAt: 480, end: 1000 } as const;

export type RevealPhase = "auth" | "reveal" | "done";
type Rect = { x: number; y: number; width: number; height: number };
type RevealPlan = Record<string, { from: Rect; to: Rect }>;
type Kind = "source" | "target";

type RevealApi = {
  phase: RevealPhase;
  reduced: boolean;
  /** 0 to 1: the stage tiles travel onto the KPI band. */
  travel: SharedValue<number>;
  /** 0 to 1: the form leaves and the stage backdrop fades. */
  leave: SharedValue<number>;
  plan: RevealPlan;
  register(kind: Kind, id: string, ref: RefObject<ViewRef | null>): () => void;
};

const RevealContext = createContext<RevealApi | null>(null);

function measure(ref: RefObject<ViewRef | null>): Promise<Rect | null> {
  return new Promise((resolve) => {
    const node = ref.current;
    if (!node) {
      resolve(null);
      return;
    }
    node.measureInWindow((x, y, width, height) => resolve({ x, y, width, height }));
  });
}

function useRegister(kind: Kind, id: string, ref: RefObject<ViewRef | null>, api: RevealApi | null): void {
  const register = api?.register;
  useEffect(() => (register ? register(kind, id, ref) : undefined), [register, kind, id, ref]);
}

export type RevealSourceProps = {
  /** The id of the app tile this one travels to: the same string as that tile's `RevealTarget id`. */
  id: string;
  /** The opacity at rest (the faint ink of the stage). */
  rest?: number;
  children: ReactNode;
};

/** Wraps one tile of the auth stage. Outside a `SignInReveal` it only sets the resting opacity. */
export function RevealSource({ id, rest = 1, children }: RevealSourceProps) {
  const api = useContext(RevealContext);
  const ref = useRef<ViewRef>(null);
  useRegister("source", id, ref, api);
  const fallback = useSharedValue(0);
  const travel = api?.travel ?? fallback;
  const leave = api?.leave ?? fallback;
  const entry = api?.plan[id];
  const style = useAnimatedStyle(() => {
    if (!entry) return { opacity: rest * (1 - leave.value) };
    const p = travel.value;
    const dx = entry.to.x + entry.to.width / 2 - (entry.from.x + entry.from.width / 2);
    const dy = entry.to.y + entry.to.height / 2 - (entry.from.y + entry.from.height / 2);
    const scale = 1 + (entry.to.width / entry.from.width - 1) * p;
    return {
      opacity: interpolate(p, [0, 0.7, 1], [rest, 1, 0]),
      transform: [{ translateX: dx * p }, { translateY: dy * p }, { scale }],
    };
  }, [entry, rest]);
  return (
    <View ref={ref} collapsable={false} style={styles.lifted}>
      <Animated.View style={style}>{children}</Animated.View>
    </View>
  );
}

/** Wraps one real KPI tile of the app. While the stage tile with the same id travels to it, it waits invisible, then takes over. */
export function RevealTarget({ id, children }: { id: string; children: ReactNode }) {
  const api = useContext(RevealContext);
  const ref = useRef<ViewRef>(null);
  useRegister("target", id, ref, api);
  const fallback = useSharedValue(1);
  const travel = api?.travel ?? fallback;
  // Only a tile that has a stage tile travelling to it waits; the auth screen covers the app until the travel starts.
  const hold = !!api && api.phase === "reveal" && !api.reduced && !!api.plan[id];
  const style = useAnimatedStyle(() => {
    if (hold) return { opacity: interpolate(travel.value, [0.7, 1], [0, 1], "clamp") };
    return { opacity: 1 };
  }, [hold]);
  return (
    <View ref={ref} collapsable={false}>
      <Animated.View style={style}>{children}</Animated.View>
    </View>
  );
}

/** The rest of the app rising after the tiles: opacity and 16 up, `index` steps of 25ms behind the first, capped at 8 steps. */
export function RevealRise({ index = 0, children, style }: { index?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const api = useContext(RevealContext);
  const phase = api?.phase ?? "done";
  const reduced = api?.reduced ?? false;
  const rise = useSharedValue(phase === "reveal" && !reduced ? 0 : 1);
  useEffect(() => {
    if (phase === "reveal" && !reduced) {
      rise.value = 0;
      rise.value = withDelay(REVEAL.riseAt + Math.min(index, motion.stagger.cap) * motion.stagger.step, withTiming(1, enter.surface));
      return;
    }
    cancelAnimation(rise);
    rise.value = 1;
  }, [phase, reduced, index, rise]);
  const animated = useAnimatedStyle(() => ({ opacity: rise.value, transform: [{ translateY: (1 - rise.value) * motion.distance.panel }] }));
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

/** The part of the auth screen that goes: with `slide` it leaves to the end edge and fades (the form), without it only fades (the backdrop). */
export function RevealLeave({ slide, children, style }: { slide?: boolean; children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const api = useContext(RevealContext);
  const { width } = useWindowDimensions();
  const fallback = useSharedValue(0);
  const leave = api?.leave ?? fallback;
  const dir = I18nManager.isRTL ? -1 : 1;
  const animated = useAnimatedStyle(() => ({
    opacity: 1 - leave.value,
    transform: slide ? [{ translateX: dir * leave.value * width * 0.5 }] : [],
  }));
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

export type SignInRevealProps = {
  /** True once the person is signed in. If it is already true when this mounts, nothing plays (a reload of a signed in session). */
  signedIn: boolean;
  /** The auth screens. They are removed when the reveal is done. */
  auth: ReactNode;
  /** The app's first screen, mounted under the auth screen from the moment `signedIn` turns true. */
  children: ReactNode;
  onRevealed?(): void;
};

export function SignInReveal({ signedIn, auth, children, onRevealed }: SignInRevealProps) {
  const { reduceMotion } = useStruqTheme();
  const [phase, setPhase] = useState<RevealPhase>(signedIn ? "done" : "auth");
  const [plan, setPlan] = useState<RevealPlan>({});
  const travel = useSharedValue(0);
  const leave = useSharedValue(0);
  const fade = useSharedValue(1);
  const sources = useRef(new Map<string, RefObject<ViewRef | null>>());
  const targets = useRef(new Map<string, RefObject<ViewRef | null>>());
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const run = useRef(0);
  const done = useRef(onRevealed);
  done.current = onRevealed;

  const clear = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  const finish = useCallback(() => {
    run.current += 1;
    clear();
    cancelAnimation(travel);
    cancelAnimation(leave);
    cancelAnimation(fade);
    travel.value = 1;
    leave.value = 1;
    setPlan({});
    setPhase("done");
    done.current?.();
  }, [clear, travel, leave, fade]);

  const go = useCallback(
    async (id: number) => {
      const next: RevealPlan = {};
      for (const [key, from] of sources.current) {
        const target = targets.current.get(key);
        if (!target) continue;
        const [a, b] = await Promise.all([measure(from), measure(target)]);
        if (a && b && a.width > 0 && b.width > 0) next[key] = { from: a, to: b };
      }
      if (id !== run.current) return;
      setPlan(next);
      travel.value = withTiming(1, enter.travel);
      leave.value = withTiming(1, enter.surface);
    },
    [travel, leave],
  );

  useEffect(() => {
    if (signedIn && phase === "auth") {
      run.current += 1;
      const id = run.current;
      travel.value = 0;
      leave.value = 0;
      fade.value = 1;
      haptic("success");
      setPhase("reveal");
      if (reduceMotion) {
        fade.value = withTiming(0, enter.reduced);
        timers.current.push(setTimeout(finish, motion.reduced.fade + 20));
      } else {
        timers.current.push(setTimeout(() => void go(id), REVEAL.travelAt), setTimeout(finish, REVEAL.end));
      }
    } else if (!signedIn && phase !== "auth") {
      run.current += 1;
      clear();
      setPlan({});
      setPhase("auth");
    }
    // The reveal runs on the signedIn edge only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn]);

  useEffect(() => () => clear(), [clear]);

  const register = useCallback((kind: Kind, id: string, ref: RefObject<ViewRef | null>) => {
    const map = kind === "source" ? sources.current : targets.current;
    map.set(id, ref);
    return () => {
      if (map.get(id) === ref) map.delete(id);
    };
  }, []);

  const api = useMemo<RevealApi>(() => ({ phase, reduced: reduceMotion, travel, leave, plan, register }), [phase, reduceMotion, travel, leave, plan, register]);
  const overlay = useAnimatedStyle(() => ({ opacity: fade.value }));

  return (
    <RevealContext.Provider value={api}>
      <View style={styles.root}>
        {phase !== "auth" ? <View style={styles.root}>{children}</View> : null}
        {phase !== "done" ? (
          <Animated.View style={[StyleSheet.absoluteFill, overlay]} pointerEvents={phase === "reveal" ? "box-none" : "auto"}>
            {auth}
            {phase === "reveal" ? <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={finish} /> : null}
          </Animated.View>
        ) : null}
      </View>
    </RevealContext.Provider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  lifted: { zIndex: z.sticky },
});
