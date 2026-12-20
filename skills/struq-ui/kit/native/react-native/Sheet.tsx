// struq-ui native kit (React Native): Sheet.tsx
// Implements D-162 and D-183 (a bottom sheet with detents: medium and large, dismissed at the smaller of 96 points and 25 percent of its
// height or released at 0.5 points per ms; slop 8 for touch; an upward overdrag is a rubber band at 0.22 capped at 48; the scrim follows
// the drag; the release uses the move spring with its value clamped so it never overshoots; the body extends 48 below the screen edge so
// a clamped or rubber banded sheet never shows a gap; a dirty sheet asks before it closes and a tap outside does not dismiss it; a
// visible Close button and a grabber with a 44 (48 on Android) hit height), D-070 (enter at the surface duration, exit at 0.7x),
// D-167 (a `threshold` tick when the drag crosses the dismiss point, a second when it crosses back; none on open, snap or rest) and
// D-040 (the sheet is a float: one surface step, a hairline, no shadow). Dragging starts on the grabber and the header only, so the
// body scrolls freely. A screen reader uses the Close button, the "dismiss" action on the grabber, or the iOS escape gesture.
// Focus returns to what opened the sheet through `returnFocusTo`.

import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Alert, Modal, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { GestureDetector, GestureHandlerRootView, usePanGesture } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { focusNode, type ViewRef } from "./a11y";
import { IconButton } from "./Button";
import { copy } from "./copy";
import { haptic } from "./haptics";
import { enter, exit, spring } from "./motion";
import { SurfaceProvider, rem, useStruqTheme } from "./theme";
import { gap, gesture, lineWidth, radius, shell, space, z } from "./tokens";

export type SheetDetent = "medium" | "large";
const FRACTION: Record<SheetDetent, number> = { medium: 0.5, large: 0.9 };
const g = gesture.sheet;

export type SheetProps = {
  open: boolean;
  onOpenChange(open: boolean): void;
  title: string;
  /** One line under the title. Optional. */
  description?: string;
  /** The heights the sheet rests at, smallest first. Default medium and large: drag up to grow, drag down to shrink, then dismiss. */
  detents?: readonly SheetDetent[];
  /** Unsaved edits: every way of closing asks first (D-162). */
  dirty?: boolean;
  children: ReactNode;
  /** The sheet's one primary and its siblings, pinned under the body. */
  footer?: ReactNode;
  /** The node that opened the sheet. It gets screen reader focus back when the sheet closes. */
  returnFocusTo?: RefObject<ViewRef | null>;
};

export function Sheet({ open, onOpenChange, title, description, detents = ["medium", "large"], dirty, children, footer, returnFocusTo }: SheetProps) {
  const { c, locale, reduceMotion, text } = useStruqTheme();
  const t = copy[locale];
  const insets = useSafeAreaInsets();
  const win = useWindowDimensions();
  const [mounted, setMounted] = useState(open);

  // One frame of geometry: the sheet is as tall as its tallest detent, plus the 48 that hides a rubber band.
  const heights = detents.map((d) => Math.round(win.height * FRACTION[d]));
  const tallest = Math.max(...heights);
  const rests = heights.map((h) => tallest - h); // translateY at each detent's rest, largest detent is 0
  const lowest = Math.max(...rests); // the smallest detent
  const lowestHeight = tallest - lowest;
  const offscreen = tallest + g.overdragMax;
  const dismissAt = lowest + Math.min(g.dismissDistance, g.dismissFraction * lowestHeight);

  const y = useSharedValue(offscreen);
  const start = useSharedValue(0);
  const crossed = useSharedValue(false);
  const scrim = useSharedValue(0);

  const latest = useRef({ onOpenChange, dirty, rests, offscreen, lowest });
  latest.current = { onOpenChange, dirty, rests, offscreen, lowest };

  const requestClose = useCallback(() => {
    if (latest.current.dirty) {
      Alert.alert(t.discardCause, undefined, [
        { text: t.keepEditing, style: "cancel" },
        { text: t.discard, style: "destructive", onPress: () => latest.current.onOpenChange(false) },
      ]);
      return;
    }
    latest.current.onOpenChange(false);
  }, [t]);

  const unmount = useCallback(() => {
    setMounted(false);
    if (returnFocusTo) requestAnimationFrame(() => focusNode(returnFocusTo));
  }, [returnFocusTo]);

  useEffect(() => {
    if (open) {
      setMounted(true);
      y.value = offscreen;
      y.value = withTiming(rests[0] ?? 0, reduceMotion ? enter.reduced : enter.surface);
      scrim.value = withTiming(1, reduceMotion ? enter.reduced : enter.surface);
    } else if (mounted) {
      // Exit at 0.7x of the enter (D-070): the exit finishes before the modal unmounts.
      scrim.value = withTiming(0, reduceMotion ? enter.reduced : exit.surface);
      y.value = withTiming(offscreen, reduceMotion ? enter.reduced : exit.surface, (done) => {
        "worklet";
        if (done) scheduleOnRN(unmount);
      });
    }
    // The geometry is read when the open state changes; a rotation while open re-measures on the next open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const pan = usePanGesture({
    activeOffsetY: [-g.slopTouch, g.slopTouch],
    onActivate: () => {
      "worklet";
      start.value = y.value;
      crossed.value = false;
    },
    onUpdate: (e) => {
      "worklet";
      const target = start.value + e.translationY;
      // Above the tallest rest the sheet is on a rubber band: 0.22 of the pull, at most 48.
      y.value = target < 0 ? -Math.min(g.overdragMax, -target * g.rubberBand) : target;
      const past = y.value >= dismissAt;
      if (past !== crossed.value) {
        crossed.value = past;
        scheduleOnRN(haptic, "threshold");
      }
      scrim.value = Math.max(0, 1 - Math.max(0, y.value - lowest) / lowestHeight);
    },
    onDeactivate: (e) => {
      "worklet";
      const fast = e.velocityY >= g.dismissVelocityPxMs * 1000;
      const farDown = y.value >= dismissAt;
      const atLowest = start.value >= lowest - 1;
      if (farDown || (fast && atLowest)) {
        // Dismiss. A dirty sheet springs back and asks instead.
        scheduleOnRN(requestClose);
        y.value = withSpring(dirty ? start.value : offscreen, { ...spring.move, velocity: e.velocityY });
        scrim.value = withTiming(dirty ? 1 : 0, exit.surface);
        return;
      }
      // Otherwise settle on the detent the release is heading for.
      const projected = y.value + e.velocityY * 0.1;
      let target = rests[0] ?? 0;
      for (const r of rests) if (Math.abs(r - projected) < Math.abs(target - projected)) target = r;
      y.value = withSpring(target, { ...spring.move, velocity: e.velocityY });
      scrim.value = withTiming(1, enter.control);
    },
  });

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }], opacity: reduceMotion ? scrim.value : 1 }));
  const scrimStyle = useAnimatedStyle(() => ({ opacity: scrim.value }));

  if (!mounted) return null;
  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={requestClose}>
      <GestureHandlerRootView style={styles.root}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim }, scrimStyle]}>
          {/* Tap outside dismisses, unless the sheet holds unsaved input (D-162). */}
          <Pressable accessibilityLabel={t.close} accessibilityRole="button" style={StyleSheet.absoluteFill} onPress={dirty ? undefined : requestClose} />
        </Animated.View>
        <SurfaceProvider surface="surface-float">
          <Animated.View
            accessibilityViewIsModal
            onAccessibilityEscape={requestClose}
            style={[
              styles.sheet,
              { height: tallest + g.overdragMax, maxWidth: rem(shell.sheetMaxWidth), backgroundColor: c["surface-float"], borderColor: c.line, zIndex: z.sheet },
              sheetStyle,
            ]}
          >
            <GestureDetector gesture={pan}>
              <View>
                <View
                  accessible
                  accessibilityLabel={t.grabber}
                  accessibilityActions={[{ name: "dismiss", label: t.close }]}
                  onAccessibilityAction={requestClose}
                  style={[styles.grabber, { minHeight: Platform.OS === "android" ? g.grabberHitAndroid : g.grabberHit }]}
                >
                  <View style={[styles.bar, { backgroundColor: c["line-strong"] }]} />
                </View>
                <View style={styles.header}>
                  <View style={styles.titles}>
                    <Text accessibilityRole="header" style={text("heading")} numberOfLines={2}>{title}</Text>
                    {description ? <Text style={text("meta")} numberOfLines={2}>{description}</Text> : null}
                  </View>
                  <IconButton glyph="close" label={t.close} onPress={requestClose} />
                </View>
              </View>
            </GestureDetector>
            <View style={[styles.body, { paddingBottom: footer ? 0 : insets.bottom + g.overdragMax }]}>{children}</View>
            {footer ? <View style={[styles.footer, { paddingBottom: insets.bottom + g.overdragMax }]}>{footer}</View> : null}
          </Animated.View>
        </SurfaceProvider>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end", alignItems: "center" },
  sheet: { position: "absolute", bottom: -gesture.sheet.overdragMax, width: "100%", borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, borderWidth: lineWidth.hairline, borderBottomWidth: 0, overflow: "hidden" },
  grabber: { alignItems: "center", justifyContent: "center" },
  bar: { width: space[10], height: space[1], borderRadius: radius.pill },
  header: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: gap.control, paddingHorizontal: space[4], paddingBottom: space[2] },
  titles: { flex: 1, gap: gap.tight, paddingTop: space[1] },
  body: { flex: 1, paddingHorizontal: space[4] },
  footer: { paddingHorizontal: space[4], paddingTop: space[3], borderTopWidth: lineWidth.hairline, flexDirection: "row", justifyContent: "flex-end", gap: gap.control },
});
