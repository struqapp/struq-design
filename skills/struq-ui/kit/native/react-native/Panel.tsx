// struq-ui native kit (React Native): Panel.tsx
// Implements D-229 (box only what has bounds: a module is surface-1 on the canvas with card radius 12, the inset as padding, no
// hairline and no shadow; a section has no box, its heading row sits straight on the canvas), D-259 (the header carries the section's
// entity glyph, bare, in the title's own ink), D-260 (a panel that summarises another screen links to it from its header, "Open Taken",
// with a chevron; navigation, not an action), D-140 (the title is at most 8 words) and D-011 (at glance depth: header, body). The
// panel marks its surface, so every ground and knock-out inside resolves against it (D-023).

import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Icon } from "./glyphs";
import type { GlyphName } from "./meanings";
import { SurfaceProvider, useStruqTheme } from "./theme";
import { gap, iconSize, radius, space } from "./tokens";

export type PanelLink = { label: string; onPress(): void };

export type PanelProps = {
  title: string;
  /** The section's entity glyph from the registry (D-259). */
  glyph: GlyphName;
  count?: number;
  /** One quiet phrase beside the title that every figure inside shares, such as the comparison basis. */
  meta?: string;
  link?: PanelLink;
  /** "module" (default) is a surface-1 card; "section" has no box. */
  frame?: "module" | "section";
  children?: ReactNode;
};

export function Panel({ title, glyph, count, meta, link, frame = "module", children }: PanelProps) {
  const { c, d, text } = useStruqTheme();
  if (__DEV__ && title.trim().split(/\s+/).length > 8) throw new Error(`Panel "${title}": the title is over 8 words (D-140).`);
  const module = frame === "module";
  return (
    <SurfaceProvider surface={module ? "surface-1" : "surface-0"}>
      <View style={[module ? { backgroundColor: c["surface-1"], borderRadius: radius.md, padding: d.inset } : null, styles.panel]}>
        <View style={styles.head}>
          <View style={styles.titleRow}>
            <View style={styles.glyph}>
              <Icon glyph={glyph} size="lg" color={c.ink} />
            </View>
            <Text accessibilityRole="header" style={[text("heading"), styles.title]} numberOfLines={1}>{title}</Text>
            {count !== undefined ? <Text style={text("meta")}>{count}</Text> : null}
            {meta ? <Text style={[text("meta", { color: c["ink-faint"] }), styles.title]} numberOfLines={1}>{meta}</Text> : null}
          </View>
          {link ? (
            <Pressable accessibilityRole="link" accessibilityLabel={link.label} onPress={link.onPress} hitSlop={space[2]} style={styles.link}>
              <Text style={text("meta", { color: c["ink-muted"] })}>{link.label}</Text>
              <Icon glyph="chevron-right" size="sm" color={c["ink-muted"]} />
            </Pressable>
          ) : null}
        </View>
        {children ? <View style={styles.body}>{children}</View> : null}
      </View>
    </SurfaceProvider>
  );
}

const styles = StyleSheet.create({
  panel: { minWidth: 0 },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: gap.control },
  titleRow: { flexDirection: "row", alignItems: "center", gap: gap.control, flexShrink: 1, minWidth: 0 },
  glyph: { width: iconSize.lg, height: iconSize.lg },
  title: { flexShrink: 1 },
  link: { flexDirection: "row", alignItems: "center", gap: gap.tight },
  body: { marginTop: gap.control },
});
