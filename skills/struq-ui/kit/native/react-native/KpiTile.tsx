// struq-ui native kit (React Native): KpiTile.tsx
// Implements D-151, D-152, D-260 and D-264 (a tile is the label with the metric's entity glyph, one tabular figure with its delta
// beside it, ONE visual slot that is a meter or a smooth spark, and one caption line), D-178 (a metric past its warn line shows
// its status glyph, never colour alone), D-015 (an unknown value is "Geen meting" with a broken ring, never a zero), D-152 (a delta
// is an arrow plus text against a named basis), D-221 (the label is at most two words) and D-248 (quiet at rest: the basis is said
// once). The figure arrives formatted, so the app's number format and locale stay in one place.

import { Pressable, StyleSheet, Text, View } from "react-native";
import { Meter, Spark, type MeterGood } from "./charts";
import { Icon } from "./glyphs";
import type { GlyphName } from "./meanings";
import { StatusMark } from "./StatusMark";
import { useStruqTheme } from "./theme";
import { copy } from "./copy";
import { gap, iconSize, space, type } from "./tokens";

export type KpiDelta = {
  /** The text with its sign: "+3,0%", "+ € 14.200". */
  text: string;
  direction: "up" | "down" | "flat";
  /** Whether this direction is good for this metric. null: neutral (no tone). */
  good: boolean | null;
  /** The named basis: "vs vorig uur". It is read aloud even when the band names one shared basis. */
  basis?: string;
};

export type KpiTileProps = {
  /** At most 2 words. */
  label: string;
  /** The metric's entity glyph from the registry: the same one the nav and the palette use for it (D-259). */
  glyph: GlyphName;
  /** The figure, already formatted. null is an unknown value. */
  value: string | null;
  delta?: KpiDelta;
  /** One visual: a meter against a limit ("27 van 30") or a spark of recent values. Never both. */
  meter?: { value: number; limit: number; warnAt?: number; good?: MeterGood };
  spark?: readonly number[];
  sparkLabel?: string;
  caption?: string;
  /** The metric is past its warn line ("warn") or its critical line ("danger"). */
  status?: "warn" | "danger";
  /** Evidence behind the number: makes the tile a doorway. */
  onPress?(): void;
};

const STATUS_MEANING = { warn: "over-warn", danger: "over-limit" } as const;

export function KpiTile({ label, glyph, value, delta, meter, spark, sparkLabel, caption, status, onPress }: KpiTileProps) {
  const { c, text, locale } = useStruqTheme();
  if (__DEV__ && meter && spark) throw new Error(`KpiTile "${label}": one visual per tile, a meter or a spark (D-260).`);
  if (__DEV__ && label.trim().split(/\s+/).length > 2) throw new Error(`KpiTile label "${label}" exceeds 2 words (D-140).`);
  const unknown = value === null;
  const deltaInk = delta?.good == null ? c["ink-muted"] : delta.good ? c.ok : c.danger;
  const arrow: GlyphName = delta?.direction === "up" ? "arrow-up" : delta?.direction === "down" ? "arrow-down" : "chevron-right";
  const body = (
    <View style={styles.tile}>
      <View style={styles.label}>
        <View style={styles.slot}>
          <Icon glyph={glyph} size="sm" color={c["ink-muted"]} />
        </View>
        <Text style={[text("meta"), styles.shrink]} numberOfLines={1}>{label}</Text>
        {status ? <StatusMark meaning={STATUS_MEANING[status]} showWord={false} size="sm" /> : null}
        {onPress ? <View style={styles.end}><Icon glyph="chevron-right" size="sm" color={c["ink-faint"]} /></View> : null}
      </View>
      <View style={styles.figureRow}>
        <Text style={text("figure")} numberOfLines={1} accessibilityLabel={unknown ? copy[locale].noReading : `${label} ${value}`}>
          {unknown ? "\u2009" : value}
        </Text>
        <View style={styles.delta}>
          {unknown ? (
            <StatusMark meaning="unknown" size="sm" variant="row" />
          ) : delta ? (
            <>
              <Icon glyph={arrow} size="sm" color={deltaInk} />
              <Text style={text("meta", { color: deltaInk })} numberOfLines={1}>{delta.text}</Text>
              {delta.basis ? <Text style={text("meta", { color: c["ink-faint"] })} numberOfLines={1}>{delta.basis}</Text> : null}
            </>
          ) : null}
        </View>
      </View>
      <View style={styles.visual}>
        {unknown ? null : spark ? <Spark values={spark} label={sparkLabel} /> : meter ? <Meter value={meter.value} limit={meter.limit} warnAt={meter.warnAt} good={meter.good} label={label} /> : null}
      </View>
      <Text style={text("meta")} numberOfLines={1}>{caption ?? ""}</Text>
    </View>
  );
  return onPress ? (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}>{body}</Pressable>
  ) : (
    body
  );
}

const styles = StyleSheet.create({
  tile: { paddingVertical: space[3], paddingHorizontal: space[4], gap: space[2], minWidth: 0 },
  label: { flexDirection: "row", alignItems: "center", gap: gap.tight, minWidth: 0 },
  slot: { width: iconSize.sm, height: iconSize.sm },
  shrink: { flexShrink: 1 },
  end: { marginStart: "auto" },
  figureRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", columnGap: space[2], minWidth: 0 },
  delta: { flexDirection: "row", alignItems: "center", gap: gap.tight, flexShrink: 1, minHeight: type.meta.line },
  visual: { height: space[8], justifyContent: "center", minWidth: 0 },
});
