// struq-ui native kit (React Native): haptics.ts
// Implements D-167: none on ordinary taps or navigation, one per action, throttled 50ms, always paired with a visual, a user
// toggle, none on iPad. Screens never call a generator directly; they call haptic(kind). The mapping per platform is the one in
// platforms.md section 7 and in tokens.ts (haptics.events). Persist the toggle where the app keeps its settings and call
// setHapticsEnabled at start; this file holds it in memory only.

import * as Haptics from "expo-haptics";
import { Platform } from "react-native";
import { haptics } from "./tokens";

export type HapticKind = "select" | "toggle" | "threshold" | "lift" | "drop" | "success" | "warning" | "error";

let enabled = true;
let last = 0;

export function setHapticsEnabled(on: boolean): void {
  enabled = on;
}

export function hapticsEnabled(): boolean {
  return enabled;
}

export function haptic(kind: HapticKind): void {
  const now = Date.now();
  if (!enabled || now - last < haptics.throttleMs) return;
  if (Platform.OS === "ios" && Platform.isPad) return;
  last = now;
  if (Platform.OS === "ios") {
    if (kind === "select") {
      void Haptics.selectionAsync();
      return;
    }
    if (kind === "success" || kind === "warning" || kind === "error") {
      const type = kind === "success" ? Haptics.NotificationFeedbackType.Success : kind === "warning" ? Haptics.NotificationFeedbackType.Warning : Haptics.NotificationFeedbackType.Error;
      void Haptics.notificationAsync(type);
      return;
    }
    void Haptics.impactAsync(kind === "toggle" || kind === "drop" ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium);
    return;
  }
  if (Platform.OS !== "android" || kind === "warning") return;
  // The Expo list has no Gesture_Threshold_Activate, so threshold uses Segment_Tick (platforms.md section 7).
  const A = Haptics.AndroidHaptics;
  const map = { select: A.Segment_Tick, toggle: A.Toggle_On, threshold: A.Segment_Tick, lift: A.Long_Press, drop: A.Gesture_End, success: A.Confirm, error: A.Reject } as const;
  void Haptics.performAndroidHapticsAsync(map[kind]);
}
