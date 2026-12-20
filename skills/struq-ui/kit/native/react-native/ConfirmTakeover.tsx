// struq-ui native kit (React Native): ConfirmTakeover.tsx
// Implements D-267: a heavy decision (irreversible, outward or many items) gets its own full screen on top of D-126 and D-217 (the
// confirm ladder), D-185 (the hold button) and D-261 (the dismiss twin reads "Terug" when the verb is annuleren). The screen covers
// the whole app with the opaque floor (no glass, no blur) and centres one column at the reading measure: the action's glyph at 40 in
// danger ink, a title that names the consequence, one line on what goes with it and that it cannot be undone, up to three affected
// items plus a counted "en 9 meer", then the large heavy hold button (1000ms, linear fill, success haptic at completion) and the
// dismiss twin beside it, both in the thumb zone above the safe area. The dismiss twin has the first accessibility focus. The back
// button, the iOS two finger escape and the dismiss twin close it; nothing but a completed hold confirms. Reduced motion keeps a
// 120ms fade; otherwise the column rises 8 on the surface curve.
//
// Use it declaratively with <ConfirmTakeover visible ...>, or through `await confirmHeavy({ ... })` and one <ConfirmHeavyHost /> at
// the app root (the same promise API as the web kit).

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { Modal, StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { focusNode, type ViewRef } from "./a11y";
import { Button, MIN_TARGET } from "./Button";
import { copy, dismissLabel } from "./copy";
import { HoldButton } from "./HoldButton";
import { Icon } from "./glyphs";
import type { GlyphName } from "./meanings";
import { enter } from "./motion";
import { SurfaceProvider, rem, useStruqTheme } from "./theme";
import { gap, lineWidth, motion, shell, space } from "./tokens";

/** How many affected items the screen names before it counts the rest. */
export const TAKEOVER_ITEMS = 3;
const GLYPH = 40;

export type ConfirmHeavyOptions = {
  /** The action's glyph, shown at 40 in danger ink. Default "delete". */
  glyph?: GlyphName;
  /** Names the consequence with its object or count: "Project Website verwijderen?". At most 8 words. */
  title: string;
  /** What goes with it, one line. The kit adds "Dit kan niet ongedaan worden gemaakt." after it. */
  consequence: string;
  /** The names of what is affected. The takeover shows the first three. */
  items?: readonly string[];
  /** How many are affected in all, when `items` holds only the first few. Default `items.length`. */
  total?: number;
  /** The hold button's label, verb plus object: "Project verwijderen". The dismiss twin follows from it (D-261). */
  confirmLabel: string;
};

export type ConfirmTakeoverProps = ConfirmHeavyOptions & {
  visible: boolean;
  /** Called when the person goes back: the dismiss twin, the back button. */
  onDismiss(): void;
  /** Called once when the hold completes. The screen closes itself after it. */
  onConfirm(): void;
};

export function ConfirmTakeover({ visible, onDismiss, onConfirm, glyph = "delete", title, consequence, items = [], total, confirmLabel }: ConfirmTakeoverProps) {
  const { c, d, locale, reduceMotion, text } = useStruqTheme();
  const insets = useSafeAreaInsets();
  const t = copy[locale];
  const dismissRef = useRef<ViewRef>(null);
  const shown = items.slice(0, TAKEOVER_ITEMS);
  const more = Math.max(0, (total ?? items.length) - shown.length);
  const p = useSharedValue(0);

  useEffect(() => {
    if (!visible) {
      p.value = 0;
      return;
    }
    p.value = withTiming(1, reduceMotion ? enter.reduced : enter.surface);
    // The least destructive control first, never the hold button and never a close (D-267).
    const id = requestAnimationFrame(() => focusNode(dismissRef));
    return () => cancelAnimationFrame(id);
  }, [visible, reduceMotion, p]);

  const style = useAnimatedStyle(() => ({
    opacity: p.value,
    transform: reduceMotion ? [] : [{ translateY: (1 - p.value) * motion.distance.surface }],
  }));

  const hold = (
    <HoldButton
      level="heavy"
      size="lg"
      flex
      onConfirm={() => {
        onConfirm();
        onDismiss();
      }}
    >
      {confirmLabel}
    </HoldButton>
  );

  return (
    <Modal visible={visible} animationType="none" presentationStyle="fullScreen" statusBarTranslucent onRequestClose={onDismiss}>
      <SurfaceProvider surface="surface-floor">
        <Animated.View
          accessibilityViewIsModal
          onAccessibilityEscape={onDismiss}
          style={[styles.screen, { backgroundColor: c["surface-floor"], paddingTop: insets.top + space[4], paddingBottom: insets.bottom + space[4], paddingHorizontal: d.inset }, style]}
        >
          <View style={styles.main}>
            <View style={styles.column}>
              <Icon glyph={glyph} size="2xl" px={GLYPH} color={c.danger} />
              <Text accessibilityRole="header" style={[text("title"), styles.centre]}>{title}</Text>
              <Text style={[text("body", { color: c["ink-muted"] }), styles.centre]}>{`${consequence} ${t.cannotUndo}`}</Text>
              {shown.length ? (
                <View accessibilityLabel={t.affected} style={[styles.items, { borderColor: c.line }]}>
                  {shown.map((name, i) => (
                    <Text key={`${i}-${name}`} numberOfLines={1} style={[text("body"), styles.item, i > 0 ? { borderTopColor: c.line, borderTopWidth: lineWidth.hairline } : null]}>{name}</Text>
                  ))}
                  {more > 0 ? <Text style={[text("meta"), styles.item, { borderTopColor: c.line, borderTopWidth: lineWidth.hairline }]}>{t.andMore(more)}</Text> : null}
                </View>
              ) : null}
            </View>
          </View>
          <View style={[styles.actions, { minHeight: MIN_TARGET }]}>
            <Button buttonRef={dismissRef} variant="secondary" glyph="close" size="lg" label={dismissLabel(confirmLabel, locale)} onPress={onDismiss} />
            {hold}
          </View>
        </Animated.View>
      </SurfaceProvider>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// The promise API: await confirmHeavy({ ... })
// ---------------------------------------------------------------------------

type Pending = { options: ConfirmHeavyOptions; settle(ok: boolean): void };

let current: Pending | null = null;
let hosts = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const snapshot = () => current;

/** Asks for a heavy decision. Resolves true only when the hold completed. At most one asks at a time: a second ask settles the first with false. */
export function confirmHeavy(options: ConfirmHeavyOptions): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    if (hosts === 0) {
      console.error("confirmHeavy: mount <ConfirmHeavyHost /> once at the app root (D-267).");
      resolve(false);
      return;
    }
    current?.settle(false);
    const pending: Pending = {
      options,
      settle(ok) {
        if (current !== pending) return;
        current = null;
        emit();
        resolve(ok);
      },
    };
    current = pending;
    emit();
  });
}

/** Mount once inside the theme and safe area providers. It draws the takeover for every confirmHeavy() ask. */
export function ConfirmHeavyHost() {
  const pending = useSyncExternalStore(subscribe, snapshot, snapshot);
  const last = useRef(pending);
  // A layout effect, so a screen that asks on mount (its own effect runs after this one) finds the host already registered.
  useLayoutEffect(() => {
    hosts += 1;
    return () => {
      hosts -= 1;
      // The host is gone while an ask is open: nobody can answer it, so it settles as false.
      if (hosts === 0) current?.settle(false);
    };
  }, []);
  if (pending) last.current = pending;
  const options = pending?.options ?? last.current?.options;
  return (
    <ConfirmTakeover
      visible={pending !== null}
      title={options?.title ?? ""}
      consequence={options?.consequence ?? ""}
      items={options?.items}
      total={options?.total}
      glyph={options?.glyph}
      confirmLabel={options?.confirmLabel ?? ""}
      onDismiss={() => pending?.settle(false)}
      onConfirm={() => pending?.settle(true)}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  main: { flex: 1, alignItems: "center", justifyContent: "center" },
  column: { width: "100%", maxWidth: rem(shell.column), alignItems: "center", gap: space[4] },
  centre: { textAlign: "center" },
  items: { alignSelf: "stretch", marginTop: space[2], borderTopWidth: lineWidth.hairline, borderBottomWidth: lineWidth.hairline },
  item: { paddingVertical: space[2] },
  actions: { flexDirection: "row", alignItems: "stretch", justifyContent: "center", gap: gap.control, width: "100%", maxWidth: rem(shell.column), alignSelf: "center" },
});
