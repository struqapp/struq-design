// struq-ui native kit (React Native): motion.ts
// Implements D-070 (the house curves), D-071 (durations), D-076 (springs for the moment a finger lets go, clamped) and D-081
// (reduced motion: 120ms opacity fades stay, travel and scale go; the hold fill stays because it is information). Everything
// comes from the generated tokens; the beziers live once at module scope, as motion.md section 7 asks.
// Reanimated 4 defaults `reduceMotion` to System, which makes withTiming and withSpring jump to the target when the setting is
// on. The canon keeps its 120ms fades, so timings here pass ReduceMotion.Never and the components branch on the live setting.

import { Easing, ReduceMotion } from "react-native-reanimated";
import { motion } from "./tokens";

export const EASE = Easing.bezier(...motion.ease.standard.bezier);
export const HEAVY = Easing.bezier(...motion.ease.heavy.bezier);
export const ICON = Easing.bezier(...motion.ease.icon.bezier);

/** A timing config on the house curve. Pass `ease: LINEAR` only for a hold fill, which shows time (D-126). */
export function timing(duration: number, ease: typeof EASE | typeof Easing.linear = EASE) {
  return { duration, easing: ease, reduceMotion: ReduceMotion.Never } as const;
}

export const LINEAR = Easing.linear;

/** Enter and exit durations by weight of surface (motion.duration and motion.exit). */
export const enter = {
  micro: timing(motion.duration.micro),
  control: timing(motion.duration.control),
  surface: timing(motion.duration.surface),
  travel: timing(motion.duration.travel, HEAVY),
  reduced: timing(motion.reduced.fade),
} as const;

export const exit = {
  micro: timing(motion.exit.micro),
  control: timing(motion.exit.control),
  surface: timing(motion.exit.surface),
  travel: timing(motion.exit.travel, HEAVY),
} as const;

/**
 * Release springs, physics keys only (never a duration or a damping ratio). `overshootClamping` is the clamp every release needs
 * (motion.md section 9): the value never crosses the rest edge. The caller adds `velocity` in points per second.
 */
export const spring = {
  snap: { stiffness: motion.spring.snap.stiffness, damping: motion.spring.snap.damping, mass: motion.spring.snap.mass, overshootClamping: true, reduceMotion: ReduceMotion.Never },
  move: { stiffness: motion.spring.move.stiffness, damping: motion.spring.move.damping, mass: motion.spring.move.mass, overshootClamping: true, reduceMotion: ReduceMotion.Never },
  travel: { stiffness: motion.spring.travel.stiffness, damping: motion.spring.travel.damping, mass: motion.spring.travel.mass, overshootClamping: true, reduceMotion: ReduceMotion.Never },
} as const;
