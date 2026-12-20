// struq-ui native kit (React Native): StatusMark.tsx
// Implements D-029 (a glyph in a solid tone plus the word, never colour alone), D-013 (screens read meanings from the registry),
// D-014 (healthy is quiet: only the screen reader word is drawn), D-092 (the glyph sits in a reserved slot, so a late swap never
// shifts a neighbour) and D-265 (inside a list row the word reads as meta at 400 in its tone; the glyph carries the meaning).

import { StyleSheet, Text, View } from "react-native";
import { Icon, type IconSizeName } from "./glyphs";
import type { Tone } from "./meanings";
import { useStruqTheme, type Palette } from "./theme";
import { gap, iconSize } from "./tokens";

/** The ink of a tone: the solid triad colour of the scheme. Neutral is the muted ink, muted is the faint ink (kit.css data-tone). */
export function toneColor(c: Palette, tone: Tone): string {
  switch (tone) {
    case "ok":
      return c.ok;
    case "warn":
      return c.warn;
    case "danger":
      return c.danger;
    case "info":
      return c.info;
    case "accent":
      return c.accent;
    case "muted":
      return c["ink-faint"];
    default:
      return c["ink-muted"];
  }
}

export type StatusMarkProps = {
  /** A registered meaning id: "done", "late", "needs-you". */
  meaning: string;
  /** Show the word beside the glyph. When false the word moves into the accessible name (D-029). */
  showWord?: boolean;
  size?: IconSizeName;
  /** "row" draws the word as meta at 400 (D-265); "label" as the label role. */
  variant?: "label" | "row";
};

export function StatusMark({ meaning, showWord = true, size = "md", variant = "label" }: StatusMarkProps) {
  const { c, locale, registry, text } = useStruqTheme();
  const m = registry.get(meaning);
  const slot = iconSize[size];
  if (m.quiet) {
    return <View accessible accessibilityLabel={m.sr[locale]} style={{ width: slot, height: slot }} />;
  }
  const ink = toneColor(c, m.tone);
  const word = m.word[locale];
  return (
    <View style={styles.mark} accessible accessibilityLabel={showWord ? word : m.sr[locale]}>
      <View style={{ width: slot, height: slot }}>
        <Icon glyph={m.glyph} size={size} color={ink} />
      </View>
      {showWord ? <Text style={text(variant === "row" ? "meta" : "label", { color: ink })} numberOfLines={1}>{word}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  mark: { flexDirection: "row", alignItems: "center", gap: gap.tight },
});
