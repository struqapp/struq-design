// struq-ui native kit (React Native): ListRow.tsx
// Implements D-265 (one emphasis per row: only the primary cell is strong; the meta text, the status word and the time read at body or
// meta weight, the glyph carries the meaning), D-092 (a row is at least one row tall, from the density tokens, and the text beside the
// status never pushes the time), D-063 (a row on touch is at least 44pt on iOS, 48dp on Android), D-023 (the pressed ground resolves
// against the surface under the row), D-164 (a long press opens the row's context menu) and D-097 (never a silent cut: the primary
// ends in an ellipsis only after its line is spent). Rows use minHeight, never height, so Dynamic Type and font scale can grow them.

import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { MIN_TARGET } from "./Button";
import { StatusMark } from "./StatusMark";
import { useStruqTheme, useSurface } from "./theme";
import { gap, lineWidth, space } from "./tokens";

export type ListRowProps = {
  /** The one strong run of the row. */
  primary: string;
  /** Quiet context beside the primary: the owner, the customer, the project. */
  meta?: string;
  /** A registered meaning id: "done", "late", "needs-you". Drawn as the glyph plus its word at meta weight. */
  status?: string;
  /** The trailing time, already formatted ("5 min", "gisteren"). */
  time?: string;
  /** A leading element such as an avatar. */
  leading?: ReactNode;
  onPress?(): void;
  onLongPress?(): void;
  /** Draw the hairline under the row. Default true; the last row of a list turns it off. */
  separator?: boolean;
  selected?: boolean;
};

export function ListRow({ primary, meta, status, time, leading, onPress, onLongPress, separator = true, selected }: ListRowProps) {
  const { c, d, text, ground } = useStruqTheme();
  const surface = useSurface();
  const minHeight = Math.max(d.row, onPress ? MIN_TARGET : 0);
  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={!onPress && !onLongPress}
      style={({ pressed }) => [
        styles.row,
        { minHeight, backgroundColor: pressed ? ground(surface, "press") : selected ? ground(surface, "selected") : "transparent", borderBottomColor: c.line, borderBottomWidth: separator ? lineWidth.hairline : 0 },
      ]}
    >
      {leading ? <View style={styles.leading}>{leading}</View> : null}
      <View style={styles.text}>
        <Text style={[text("strong"), styles.primary]} numberOfLines={1}>{primary}</Text>
        {meta ? <Text style={[text("meta"), styles.meta]} numberOfLines={1}>{meta}</Text> : null}
      </View>
      {status ? <StatusMark meaning={status} variant="row" /> : null}
      {time ? <Text style={[text("meta"), styles.time]} numberOfLines={1}>{time}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: gap.row, paddingVertical: space[2] },
  leading: { flex: 0 },
  text: { flex: 1, flexDirection: "row", alignItems: "baseline", gap: gap.control, minWidth: 0 },
  primary: { flexShrink: 1 },
  meta: { flexShrink: 2 },
  time: { flex: 0, minWidth: space[10], textAlign: "right", fontVariant: ["tabular-nums"] },
});
