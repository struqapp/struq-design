// struq-ui native kit (React Native): AuthLayout.tsx
// Implements D-271 (two layouts. Split: the stage on the start side at about 55 percent, the form column on the end side, the form at
// most 22rem wide and centred on the raised surface. Full: the form centred at 24rem on the floor with the stage behind it at faint
// contrast. Below lg the split becomes one column with a compact stage strip on top; on a phone the form fills the screen, stays
// above the keyboard and puts its primary button in the thumb zone) and D-272 (the stage sits OUTSIDE every scroll view, because a
// scroll view clips the tiles that travel out of it in the reveal; the form column leaves to the end edge, the backdrops fade).
//
// Keyboard: a KeyboardAvoidingView with behavior "padding" on both platforms (React Native draws edge to edge on Android from 0.81,
// so the window no longer resizes by itself), a ScrollView with `keyboardShouldPersistTaps="handled"` and an interactive dismiss on iOS,
// and the footer outside the scroll view so it rides on top of the keyboard. An app that wants the exact keyboard animation can swap
// the KeyboardAvoidingView for KeyboardAvoidingView of react-native-keyboard-controller; the rest of this file stays.

import { useEffect, useState, type ReactNode } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AuthStage, type AuthBrand, type AuthStageState } from "./AuthStage";
import { RevealLeave } from "./reveal";
import { SurfaceProvider, rem, useStruqTheme } from "./theme";
import { breakpoint, gap, radius, space, z } from "./tokens";

export type AuthMode = "split" | "full";

export type AuthLayoutProps = {
  brand: AuthBrand;
  stageState?: AuthStageState;
  /** "split" (default) or "full"; below lg both are one column with the stage strip. */
  mode?: AuthMode;
  /** Left out on the success state, which carries its own words. */
  title?: string;
  lead?: string;
  /** The account level failure banner, above the fields. */
  banner?: ReactNode;
  /** The fields. */
  children?: ReactNode;
  /** The primary button. On a phone it is pinned in the thumb zone above the keyboard. */
  footer?: ReactNode;
  /** The quieter links under the form: "Wachtwoord vergeten?", "Maak er een". */
  below?: ReactNode;
  /** Holds the showcase while the form is being filled. Default: while the software keyboard is up. */
  paused?: boolean;
};

const COLUMN = rem("22rem");
const FULL = rem("24rem");
const STRIP = 144;

/** True while the software keyboard is up: the best signal a native screen has that a field has focus. */
export function useKeyboardVisible(): boolean {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow", () => setVisible(true));
    const hide = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide", () => setVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return visible;
}

export function AuthLayout({ brand, stageState = "idle", mode = "split", title, lead, banner, children, footer, below, paused }: AuthLayoutProps) {
  const { c, d, text } = useStruqTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardVisible();
  const wide = width >= rem(breakpoint.lg);
  const hold = paused ?? keyboard;
  const inset = Math.max(d.inset, space[4]);

  const head = title ? (
    <View style={styles.head}>
      <Text accessibilityRole="header" style={text("title")}>{title}</Text>
      {lead ? <LeadText>{lead}</LeadText> : null}
    </View>
  ) : null;

  if (!wide) {
    return (
      <View style={styles.root}>
        <RevealLeave style={StyleSheet.absoluteFill}>
          <View style={{ height: insets.top + STRIP, backgroundColor: c["surface-floor"] }} />
          <View style={{ flex: 1, backgroundColor: c["surface-0"] }} />
        </RevealLeave>
        <View style={[styles.strip, { paddingTop: insets.top }]}>
          <AuthStage brand={brand} state={stageState} compact paused={hold} />
        </View>
        <KeyboardAvoidingView style={styles.root} behavior="padding">
          <RevealLeave slide style={styles.root}>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
              contentContainerStyle={{ padding: inset, gap: gap.section, flexGrow: 1 }}
              showsVerticalScrollIndicator={false}
            >
              {head}
              {banner}
              <View style={styles.fields}>{children}</View>
              {below}
            </ScrollView>
            {footer ? <View style={[styles.thumb, { paddingHorizontal: inset, paddingBottom: keyboard ? space[3] : Math.max(insets.bottom, space[3]) }]}>{footer}</View> : null}
          </RevealLeave>
        </KeyboardAvoidingView>
      </View>
    );
  }

  const form = (
    <View style={[styles.form, { maxWidth: mode === "full" ? FULL : COLUMN }]}>
      {head}
      {banner}
      <View style={styles.fields}>{children}</View>
      {footer}
      {below}
    </View>
  );

  if (mode === "full") {
    return (
      <View style={styles.root}>
        <RevealLeave style={StyleSheet.absoluteFill}>
          <View style={[styles.root, { backgroundColor: c["surface-floor"] }]} />
        </RevealLeave>
        <View style={[StyleSheet.absoluteFill, styles.behind]} pointerEvents="box-none">
          <AuthStage brand={brand} state={stageState} paused={hold} />
        </View>
        <KeyboardAvoidingView style={styles.root} behavior="padding">
          <RevealLeave slide style={styles.root}>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.centre}>
              <SurfaceProvider surface="surface-1">
                <View style={[styles.card, { backgroundColor: c["surface-1"], padding: space[6], maxWidth: FULL + 2 * space[6], width: "100%" }]}>{form}</View>
              </SurfaceProvider>
            </ScrollView>
          </RevealLeave>
        </KeyboardAvoidingView>
      </View>
    );
  }

  return (
    <View style={[styles.root, styles.row]}>
      <View style={styles.stage}>
        <AuthStage brand={brand} state={stageState} paused={hold} />
      </View>
      <View style={styles.column}>
        <RevealLeave style={StyleSheet.absoluteFill}>
          <View style={[styles.root, { backgroundColor: c["surface-1"] }]} />
        </RevealLeave>
        <KeyboardAvoidingView style={styles.root} behavior="padding">
          <RevealLeave slide style={styles.root}>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.centre, { padding: space[8] }]}>
              <SurfaceProvider surface="surface-1">{form}</SurfaceProvider>
            </ScrollView>
          </RevealLeave>
        </KeyboardAvoidingView>
      </View>
    </View>
  );
}

function LeadText({ children }: { children: string }) {
  const { c, text } = useStruqTheme();
  return <Text style={text("body", { color: c["ink-muted"] })}>{children}</Text>;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  row: { flexDirection: "row" },
  strip: { zIndex: z.sticky },
  stage: { flex: 55, zIndex: z.sticky },
  column: { flex: 45 },
  behind: { opacity: 0.5, zIndex: z.base },
  centre: { flexGrow: 1, alignItems: "center", justifyContent: "center", padding: space[6] },
  card: { borderRadius: radius.md },
  form: { width: "100%", gap: gap.section },
  fields: { gap: gap.panel },
  head: { gap: gap.control },
  thumb: { paddingTop: space[3], gap: gap.control },
});
