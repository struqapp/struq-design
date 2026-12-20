// struq-ui native kit (React Native): Button.tsx
// Implements D-012 (one ink primary per place; a secondary has a hairline edge, a quiet button has none), D-063 (a control may look
// 32 tall while its hit area grows: 44pt on iOS, 48dp on Android), D-023 (the pressed ground resolves against the surface under the
// control) and D-141 (the dismiss twin of a confirm). A button is a label with an optional glyph in the icon slot; pressed state is a
// ground, never a transform that moves the layout.

import type { Ref } from "react";
import { Platform, Pressable, StyleSheet, Text } from "react-native";
import type { ViewRef } from "./a11y";
import { Icon } from "./glyphs";
import type { GlyphName } from "./meanings";
import { useStruqTheme, useSurface } from "./theme";
import { density, gap, lineWidth, radius, space } from "./tokens";

export const MIN_TARGET = Platform.OS === "android" ? density.androidMinTargetDp : density.coarseMinTarget;

export type ButtonProps = {
  label: string;
  glyph?: GlyphName;
  variant?: "primary" | "secondary" | "quiet";
  /** Danger ink for the label and glyph (D-217). */
  danger?: boolean;
  /** "lg" is the takeover's button (D-267): taller, so a thumb never misses. */
  size?: "md" | "lg";
  disabled?: boolean;
  onPress(): void;
  /** Receives the node, so a caller can move accessibility focus to it. */
  buttonRef?: Ref<ViewRef>;
  flex?: boolean;
};

export function Button({ label, glyph, variant = "secondary", danger, size = "md", disabled, onPress, buttonRef, flex }: ButtonProps) {
  const { c, d, text, ground } = useStruqTheme();
  const surface = useSurface();
  const minHeight = size === "lg" ? Math.max(MIN_TARGET, Math.round(d.control * 1.4)) : Math.max(MIN_TARGET, d.control);
  return (
    <Pressable
      ref={buttonRef}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight,
          paddingHorizontal: size === "lg" ? space[6] : space[4],
          backgroundColor: disabled ? (variant === "primary" ? c["muted-fill"] : "transparent") : variant === "primary" ? (pressed ? c["primary-press"] : c.primary) : pressed ? ground(surface, "press") : "transparent",
          borderColor: variant === "secondary" ? c["line-control"] : "transparent",
        },
        flex ? styles.flex : null,
      ]}
    >
      {glyph ? (
        <Icon
          glyph={glyph}
          size="md"
          color={disabled ? c["ink-disabled"] : variant === "primary" ? c["primary-on"] : danger ? c.danger : c.ink}
        />
      ) : null}
      <Text
        numberOfLines={1}
        style={text("strong", { color: disabled ? c["ink-disabled"] : variant === "primary" ? c["primary-on"] : danger ? c.danger : variant === "quiet" ? c["ink-muted"] : c.ink })}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export type IconButtonProps = {
  glyph: GlyphName;
  /** Required: an icon button has no visible word, so the name is what a screen reader says. */
  label: string;
  onPress(): void;
  disabled?: boolean;
};

export function IconButton({ glyph, label, onPress, disabled }: IconButtonProps) {
  const { c, ground } = useStruqTheme();
  const surface = useSurface();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      hitSlop={space[1]}
      style={({ pressed }) => [styles.icon, { minWidth: MIN_TARGET, minHeight: MIN_TARGET, backgroundColor: pressed ? ground(surface, "press") : "transparent" }]}
    >
      <Icon glyph={glyph} size="lg" color={disabled ? c["ink-disabled"] : c["ink-muted"]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: gap.control, borderRadius: radius.sm, borderWidth: lineWidth.hairline },
  icon: { alignItems: "center", justifyContent: "center", borderRadius: radius.sm },
  flex: { flex: 1 },
});
