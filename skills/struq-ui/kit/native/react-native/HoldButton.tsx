// struq-ui native kit (React Native): HoldButton.tsx
// Implements D-126 (the confirm ladder: medium holds 600ms, heavy 1000ms; the fill is linear because it shows time; an early release
// drains over 200ms on the house curve; a plain activation by a screen reader, as VoiceOver and TalkBack send it, never needs a hold;
// completion fires the success haptic; on Android the hold scales with the system long press timeout) and D-185 (a hold button shows
// its verb label plus a hold glyph in the icon slot; a plain tap fills 20 percent, drains, and shows the hint "Houd ingedrukt").
// D-217: it rests as a secondary button with danger ink; the danger fill grows only while held. Under reduced motion the fill stays,
// it is information (D-173). The fill is a translateX of a shared value, so it runs on the UI thread. D-267: a heavy hold lives on
// the confirm takeover in the large size.
//
// Screen readers: without `onFallback` the button asks twice by itself, like AskTwiceButton (D-218): the first activation arms it for
// 3 seconds and the label becomes "Bevestigen", the second runs `onConfirm`. Pass `onFallback` to open your own verb confirm instead.

import { useCallback, useEffect, useRef, useState, type Ref } from "react";
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import Animated, { ReduceMotion, cancelAnimation, useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { useScreenReader, type ViewRef } from "./a11y";
import { MIN_TARGET } from "./Button";
import { copy } from "./copy";
import { Icon } from "./glyphs";
import { haptic } from "./haptics";
import { EASE, LINEAR, enter, timing } from "./motion";
import { mix, useStruqTheme, useSurface } from "./theme";
import { gap, lineWidth, motion, radius, space, z } from "./tokens";

export type HoldLevel = "medium" | "heavy";

export type HoldButtonProps = {
  /** medium holds 600ms, heavy holds 1000ms. */
  level?: HoldLevel;
  /** Verb plus object: "Klus verwijderen". */
  children: string;
  onConfirm(): void;
  /** A screen reader activates without a hold (WCAG 2.5.1). Optional, see above. */
  onFallback?(): void;
  variant?: "danger" | "secondary";
  /** "lg" is the takeover's button (D-267). */
  size?: "md" | "lg";
  /** The system long press timeout over its default 400ms. Android scales both holds by it; the app reads it from the platform. */
  holdScale?: number;
  disabled?: boolean;
  buttonRef?: Ref<ViewRef>;
  flex?: boolean;
};

const FILL_ON_TAP = 0.2;

export function HoldButton({ level = "medium", children, onConfirm, onFallback, variant = "danger", size = "md", holdScale = 1, disabled, buttonRef, flex }: HoldButtonProps) {
  const { c, d, locale, text, ground } = useStruqTheme();
  const surface = useSurface();
  const t = copy[locale];
  const screenReader = useScreenReader();
  const ms = (level === "heavy" ? motion.hold.heavy : motion.hold.medium) * holdScale;
  const p = useSharedValue(0);
  const [w, setW] = useState(0);
  const [hint, setHint] = useState(false);
  const [armed, setArmed] = useState(false);
  const holding = useRef(false);
  /** The hold in progress. A completion that arrives for any other id is stale and does nothing. */
  const holdId = useRef(0);
  /** The handler captured when the hold started, so a hold begun for one ask never confirms the next one. */
  const heldConfirm = useRef<(() => void) | null>(null);
  const downAt = useRef(0);
  const hintTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const armTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const latest = useRef({ onConfirm, onFallback });
  latest.current = { onConfirm, onFallback };

  useEffect(
    () => () => {
      holding.current = false;
      holdId.current += 1;
      heldConfirm.current = null;
      cancelAnimation(p);
      clearTimeout(hintTimer.current);
      clearTimeout(armTimer.current);
    },
    [p],
  );

  const drain = useCallback(() => {
    p.value = withTiming(0, timing(motion.hold.drain, EASE));
  }, [p]);

  const complete = useCallback(
    (id: number) => {
      // The animation can finish on the UI thread a moment before the finger lifts. Only the live hold may complete.
      if (id !== holdId.current || !holding.current) return;
      const confirm = heldConfirm.current;
      holding.current = false;
      heldConfirm.current = null;
      haptic("success");
      confirm?.();
      drain();
    },
    [drain],
  );

  const activate = useCallback(() => {
    if (latest.current.onFallback) {
      latest.current.onFallback();
      return;
    }
    if (!armed) {
      setArmed(true);
      clearTimeout(armTimer.current);
      armTimer.current = setTimeout(() => setArmed(false), motion.askTwice);
      return;
    }
    clearTimeout(armTimer.current);
    setArmed(false);
    haptic("success");
    latest.current.onConfirm();
  }, [armed]);

  const start = () => {
    if (holding.current || disabled || screenReader) return;
    holding.current = true;
    holdId.current += 1;
    const id = holdId.current;
    heldConfirm.current = latest.current.onConfirm;
    downAt.current = Date.now();
    const from = p.value;
    cancelAnimation(p);
    p.value = withTiming(1, { duration: ms * (1 - from), easing: LINEAR, reduceMotion: ReduceMotion.Never }, (finished) => {
      "worklet";
      if (finished) scheduleOnRN(complete, id);
    });
  };

  const stop = () => {
    if (!holding.current) return;
    holding.current = false;
    holdId.current += 1;
    heldConfirm.current = null;
    cancelAnimation(p);
    if (Date.now() - downAt.current >= motion.tooltip.skip) {
      drain();
      return;
    }
    // A plain tap: fill 20 percent, drain, and say how it works (D-185).
    p.value = withSequence(withTiming(FILL_ON_TAP, enter.micro), withTiming(0, timing(motion.hold.drain, EASE)));
    setHint(true);
    clearTimeout(hintTimer.current);
    hintTimer.current = setTimeout(() => setHint(false), motion.hold.heavy + motion.hold.drain);
  };

  const ink = variant === "danger" || armed ? c.danger : c.ink;
  const fillColour = variant === "danger" || armed ? mix(c.danger, c[surface], 0.26) : ground(surface, "press");
  const fill = useAnimatedStyle(() => ({ transform: [{ translateX: (p.value - 1) * w }] }));
  const minHeight = size === "lg" ? Math.max(MIN_TARGET, Math.round(d.control * 1.4)) : Math.max(MIN_TARGET, d.control);

  return (
    <View style={[styles.wrap, flex ? styles.flex : null]}>
      {hint ? (
        <View pointerEvents="none" style={[styles.hint, { bottom: minHeight + space[2], backgroundColor: c["surface-float"], borderColor: c.line, zIndex: z.tooltip }]}>
          <Text style={text("meta", { color: c.ink })}>{t.holdHint}</Text>
        </View>
      ) : null}
      <Pressable
        ref={buttonRef}
        accessibilityRole="button"
        accessibilityLabel={armed ? t.confirmVerb : children}
        accessibilityHint={t.holdHint}
        accessibilityState={{ disabled: !!disabled }}
        accessibilityActions={[{ name: "activate", label: children }]}
        onAccessibilityAction={() => activate()}
        disabled={disabled}
        onPressIn={start}
        onPressOut={stop}
        onPress={() => {
          // A screen reader's double tap arrives as a press with no hold.
          if (screenReader) activate();
        }}
        onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}
        style={[styles.button, { minHeight, paddingHorizontal: size === "lg" ? space[6] : space[4], borderColor: c["line-control"] }]}
      >
        <Animated.View pointerEvents="none" style={[styles.fill, { backgroundColor: fillColour }, fill]} />
        <Icon glyph="timer" size="md" color={disabled ? c["ink-disabled"] : ink} />
        <Text numberOfLines={1} style={text("strong", { color: disabled ? c["ink-disabled"] : ink })}>{armed ? t.confirmVerb : children}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "relative" },
  flex: { flex: 1 },
  button: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: gap.control, borderRadius: radius.sm, borderWidth: lineWidth.hairline, overflow: "hidden" },
  fill: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  hint: { position: "absolute", alignSelf: "center", paddingHorizontal: space[3], paddingVertical: space[1], borderRadius: radius.sm, borderWidth: lineWidth.hairline },
});
