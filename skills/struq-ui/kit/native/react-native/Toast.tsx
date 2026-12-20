// struq-ui native kit (React Native): Toast.tsx
// Implements D-144 (a toast shows for three reasons only: undo for an action that just ran, a result that happened out of view, a
// failure; saving shows nothing unless it fails) and D-161 (life 4000ms, 10000ms with an action, a failure that needs a decision
// stays until closed; a close button on every action and error toast; paused while a finger is down; bottom centre above the tab bar
// with offset 16, width min(24rem, screen minus 32); announced politely, focus never moves into a toast; swipe away at 56 points or
// 0.3 points per ms). D-172: it enters with a 16 rise and scale 0.98 over the surface duration and leaves over 170ms; reduced motion
// is a 120ms fade. Native shows ONE toast at a time (maxVisibleNative, D-161); the rest wait their turn. `maxVisible` raises it
// where an app wants the web's three. The only doors in are the three notify functions. Every toast action must also exist
// elsewhere (the row, the trash, a shake), because a time-limited action that lives only in a toast breaks WCAG 2.2.1.

import { useEffect, useRef, useSyncExternalStore } from "react";
import { AccessibilityInfo, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { GestureDetector, GestureHandlerRootView, usePanGesture } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { Button, IconButton } from "./Button";
import { copy } from "./copy";
import { Icon } from "./glyphs";
import { enter, exit, spring } from "./motion";
import type { GlyphName } from "./meanings";
import { rem, useStruqTheme } from "./theme";
import { gap, gesture, lineWidth, motion, radius, shell, space, toast as toastTokens, z } from "./tokens";

type Reason = "undo" | "result" | "failure";
type Action = { label: string; run(): void; glyph: GlyphName };
type Item = { id: number; reason: Reason; message: string; glyph: GlyphName; danger: boolean; action?: Action; life: number };

// ---------------------------------------------------------------------------
// The store and the three doors
// ---------------------------------------------------------------------------

let items: readonly Item[] = [];
let nextId = 1;
let keepOpen = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const snapshot = () => items;

function push(i: Omit<Item, "id">): number {
  const id = nextId++;
  items = [...items, { ...i, id }];
  emit();
  return id;
}

function remove(id: number): void {
  const next = items.filter((i) => i.id !== id);
  if (next.length === items.length) return;
  items = next;
  emit();
}

/** The setting "Meldingen open houden": turns auto-dismiss off (WCAG 2.2.1). The app persists it. */
export function setKeepNotificationsOpen(on: boolean): void {
  keepOpen = on;
}

const lifeOf = (withAction: boolean) => (withAction ? toastTokens.lifeAction : toastTokens.life);

/** The only three doors into the toast host (D-144). Anything else is inline: the panel, the field, the row. */
export const notify = {
  dismiss: remove,
  /** Undo for an action that just ran. 10000ms. The action also exists in the row or the trash. */
  undo(message: string, undo: () => void, locale: "nl" | "en" = "nl") {
    return push({ reason: "undo", message, glyph: "done", danger: false, action: { label: copy[locale].undo, run: undo, glyph: "undo" }, life: lifeOf(true) });
  },
  /** A result that happened out of view. 4000ms, 10000ms with an action. */
  result(message: string, opts?: { action?: { label: string; run(): void; glyph?: GlyphName } }) {
    const a = opts?.action;
    return push({ reason: "result", message, glyph: "done", danger: false, action: a ? { label: a.label, run: a.run, glyph: a.glyph ?? "chevron-right" } : undefined, life: lifeOf(!!a) });
  },
  /** A failure. With `decision` it stays until closed. */
  failure(message: string, opts?: { retry?: () => void; decision?: boolean; locale?: "nl" | "en" }) {
    const t = copy[opts?.locale ?? "nl"];
    return push({
      reason: "failure",
      message,
      glyph: "error",
      danger: true,
      action: opts?.retry ? { label: t.retry, run: opts.retry, glyph: "retry" } : undefined,
      life: opts?.decision ? Number.POSITIVE_INFINITY : lifeOf(!!opts?.retry),
    });
  },
};

// ---------------------------------------------------------------------------
// The card
// ---------------------------------------------------------------------------

function Card({ item }: { item: Item }) {
  const { c, locale, reduceMotion, text } = useStruqTheme();
  const t = copy[locale];
  const p = useSharedValue(0);
  const dy = useSharedValue(0);
  const closing = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const left = useRef(item.life);
  const started = useRef(0);
  const finite = Number.isFinite(item.life) && !keepOpen;
  const closable = !!item.action || item.reason === "failure" || !finite;

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    clearTimeout(timer.current);
    p.value = withTiming(0, reduceMotion ? enter.reduced : exit.surface, (done) => {
      "worklet";
      if (done) scheduleOnRN(remove, item.id);
    });
  };

  const resume = () => {
    if (!finite || closing.current) return;
    started.current = Date.now();
    clearTimeout(timer.current);
    timer.current = setTimeout(close, Math.max(0, left.current));
  };
  const pause = () => {
    if (!finite || timer.current === undefined) return;
    clearTimeout(timer.current);
    timer.current = undefined;
    left.current -= Date.now() - started.current;
  };

  useEffect(() => {
    p.value = withTiming(1, reduceMotion ? enter.reduced : enter.surface);
    AccessibilityInfo.announceForAccessibility(item.message);
    resume();
    return () => clearTimeout(timer.current);
    // The card is created once per toast; its life starts when it is shown.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pan = usePanGesture({
    activeOffsetY: [-gesture.sheet.slopTouch, gesture.sheet.slopTouch],
    onUpdate: (e) => {
      "worklet";
      dy.value = Math.max(0, e.translationY);
    },
    onDeactivate: (e) => {
      "worklet";
      if (e.translationY >= toastTokens.swipeDistance || e.velocityY >= toastTokens.swipeVelocityPxMs * 1000) {
        scheduleOnRN(remove, item.id);
      } else {
        dy.value = withSpring(0, { ...spring.move, velocity: e.velocityY });
      }
    },
  });

  const style = useAnimatedStyle(() => ({
    opacity: p.value,
    transform: reduceMotion ? [{ translateY: dy.value }] : [{ translateY: (1 - p.value) * motion.distance.panel + dy.value }, { scale: 1 - (1 - motion.scale.surface) * (1 - p.value) }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        accessibilityLiveRegion="polite"
        onTouchStart={pause}
        onTouchEnd={resume}
        onTouchCancel={resume}
        style={[styles.card, { backgroundColor: c["surface-float"], borderColor: c.line }, style]}
      >
        <Icon glyph={item.glyph} size="lg" color={item.danger ? c.danger : c["ink-muted"]} />
        <Text style={[text("body"), styles.message]}>{item.message}</Text>
        {item.action ? (
          <Button
            variant="quiet"
            glyph={item.action.glyph}
            label={item.action.label}
            onPress={() => {
              item.action?.run();
              close();
            }}
          />
        ) : null}
        {closable ? <IconButton glyph="close" label={t.close} onPress={close} /> : null}
      </Animated.View>
    </GestureDetector>
  );
}

// ---------------------------------------------------------------------------
// The host
// ---------------------------------------------------------------------------

export type ToastHostProps = {
  /** Lift the stack above the bottom tab bar. */
  aboveTabBar?: boolean;
  /** Native shows one toast at a time (D-161); raise it to 3 for the web's behaviour. */
  maxVisible?: number;
};

/** Mount once at the app root, inside the theme and safe area providers. */
export function ToastHost({ aboveTabBar, maxVisible = toastTokens.maxVisibleNative }: ToastHostProps) {
  const list = useSyncExternalStore(subscribe, snapshot, snapshot);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const shown = list.slice(0, maxVisible);
  return (
    <GestureHandlerRootView pointerEvents="box-none" style={[styles.host, { bottom: insets.bottom + toastTokens.offset + (aboveTabBar ? shell.tabbar : 0), zIndex: z.toast }]}>
      <View pointerEvents="box-none" style={[styles.stack, { width: Math.min(rem(toastTokens.width), width - 2 * toastTokens.offset) }]}>
        {shown.map((item) => (
          <Card key={item.id} item={item} />
        ))}
      </View>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  host: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  stack: { gap: gap.control },
  card: { flexDirection: "row", alignItems: "center", gap: gap.control, paddingVertical: space[2], paddingLeft: space[4], paddingRight: space[2], borderRadius: radius.md, borderWidth: lineWidth.hairline },
  message: { flex: 1, flexShrink: 1 },
});
