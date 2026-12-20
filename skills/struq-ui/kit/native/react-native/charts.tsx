// struq-ui native kit (React Native): charts.tsx
// Implements D-160 and D-266 (a spark draws a monotone cubic curve, Fritsch and Carlson, so it never shows a peak or a dip that is
// not in the data; the point shows only at the end) and the meter of D-264 (it declares which way is good: "down" is a ceiling and
// warns at the warn line and turns danger at the limit, "up" is a floor that never turns danger, "none" is neutral).
// The curve is curve.ts, a copy of the web file. Both are drawn in the canon's tokens: chart-1 for the line, a wash of washAlpha
// fading to nothing, muted-fill for the meter track.

import { useId, useState } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from "react-native-svg";
import { monotonePath } from "./curve";
import { useStruqTheme } from "./theme";
import { chart, lineWidth, radius, space } from "./tokens";

export type MeterGood = "down" | "up" | "none";

export type MeterProps = {
  value: number;
  limit: number;
  /** The warn line. A ceiling warns at 80 percent of the limit unless told; a floor warns only when given. */
  warnAt?: number;
  good?: MeterGood;
  label: string;
};

export function Meter({ value, limit, warnAt, good = "down", label }: MeterProps) {
  const { c } = useStruqTheme();
  const f = Math.min(1, Math.max(0, value / limit));
  const line = good === "down" ? (warnAt ?? limit * 0.8) : good === "up" ? warnAt : undefined;
  const state = good === "down" ? (value >= limit ? "danger" : line !== undefined && value >= line ? "warn" : "ok") : good === "up" ? (line !== undefined && value <= line ? "warn" : "ok") : "ok";
  const fill = state === "danger" ? c.danger : state === "warn" ? c.warn : c["ink-muted"];
  const [w, setW] = useState(0);
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: limit, now: value }}
      onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}
      style={[styles.track, { backgroundColor: c["muted-fill"] }]}
    >
      <View style={{ width: w * f, height: "100%", backgroundColor: fill }} />
      {line === undefined ? null : <View style={[styles.tick, { left: Math.min(1, Math.max(0, line / limit)) * w, backgroundColor: c.ink }]} />}
    </View>
  );
}

export type SparkProps = {
  /** The recent values, oldest first. Fewer than three draw nothing. */
  values: readonly number[];
  /** Names the line for assistive tech. Without it the line is hidden from them; the figure beside it says the number. */
  label?: string;
  height?: number;
};

export function Spark({ values, label, height = space[8] - space[1] }: SparkProps) {
  const { c } = useStruqTheme();
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [w, setW] = useState(0);
  const pts = values.filter((v) => Number.isFinite(v));
  const pad = space[1];
  const lo = Math.min(...pts);
  const hi = Math.max(...pts);
  const X = (i: number) => pad + (i / Math.max(1, pts.length - 1)) * Math.max(1, w - 2 * pad);
  const Y = (v: number) => (hi === lo ? height / 2 : height - pad - ((v - lo) / (hi - lo)) * (height - 2 * pad));
  const d = monotonePath(pts.map((v, i) => ({ x: X(i), y: Y(v) })));
  const last = pts.length - 1;
  return (
    <View
      onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}
      style={{ height, width: "100%" }}
      accessible={label ? true : false}
      accessibilityRole={label ? "image" : undefined}
      accessibilityLabel={label}
      importantForAccessibility={label ? "yes" : "no-hide-descendants"}
    >
      {w > 0 && pts.length >= 3 ? (
        <Svg width={w} height={height} viewBox={`0 0 ${w} ${height}`}>
          <Defs>
            <LinearGradient id={`${id}wash`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={c["chart-1"]} stopOpacity={chart.washAlpha} />
              <Stop offset="1" stopColor={c["chart-1"]} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d={`${d} L${X(last).toFixed(1)} ${height} L${X(0).toFixed(1)} ${height} Z`} fill={`url(#${id}wash)`} />
          <Path d={d} fill="none" stroke={c["chart-1"]} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx={X(last)} cy={Y(pts[last] ?? 0)} r={2.5} fill={c["chart-1"]} />
        </Svg>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { width: "100%", height: space[2], borderRadius: radius.pill, overflow: "hidden", minWidth: space[12] },
  tick: { position: "absolute", top: 0, bottom: 0, width: lineWidth.focus },
});
