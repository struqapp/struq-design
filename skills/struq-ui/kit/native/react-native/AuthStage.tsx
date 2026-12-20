// struq-ui native kit (React Native): AuthStage.tsx
// Implements D-271 (the stage is the product itself: the app's own KPI tiles and smooth sparks from fixture data in faint ink, one
// accent curve, the app name in the display role and one line of promise; never a stock photo, a gradient, glass or blur; the stage
// answers the form without looping: the accent curve extends a step when the address is valid and settles when the form is sent),
// D-273 (it composes in once, the curve draws over 1200ms, then it stays still: no ambient loop, no parallax, no shake) and D-274
// (three variants. `product` is the default and the only one whose tiles travel in the reveal. `showcase` is a slideshow of at most
// three slides that advances every 7 seconds with a hairline progress line and a "1 van 3" count, crossfades in 440ms, pauses while
// a field has focus and while the app is in the background, and never advances on its own under reduced motion. `field` is, on
// native, a still drawing of contour lines in faint ink with one accent line, never a shader). Reduced motion (D-081): the curve does
// not draw, it fades in at its resting reach in 120ms.

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { AppState, Image, StyleSheet, Text, View, type ImageSourcePropType, type LayoutChangeEvent } from "react-native";
import Animated, { FadeIn, FadeOut, ReduceMotion, cancelAnimation, interpolate, useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import Svg, { Circle, Path } from "react-native-svg";
import { IconButton } from "./Button";
import { authCopy } from "./authCopy";
import { monotonePath } from "./curve";
import type { GlyphName } from "./meanings";
import { KpiTile } from "./KpiTile";
import { EASE, HEAVY, LINEAR, enter } from "./motion";
import { RevealLeave, RevealSource } from "./reveal";
import { useStruqTheme } from "./theme";
import { lineWidth, motion, radius, space } from "./tokens";

export type AuthStageVariant = "product" | "showcase" | "field";
/** What the form has told the stage so far: nothing, a valid address, or sent. */
export type AuthStageState = "idle" | "valid" | "sent";

/** One of the app's own tiles, from fixture data. `label` is at most two words (D-221); a spark needs three values or more. */
export type AuthStageTile = {
  /** Names the tile in the reveal: the app's KPI tile inside `<RevealTarget id>` is where this one travels to. */
  id: string;
  label: string;
  glyph: GlyphName;
  value: string;
  spark?: readonly number[];
  caption?: string;
};

/** One slide of the showcase: a product still (`image`) or a composition of tiles, a title of at most eight words and one line. */
export type AuthSlide = {
  id: string;
  title: string;
  line: string;
  image?: ImageSourcePropType;
  tiles?: readonly AuthStageTile[];
};

/** What the screens share about the app: its name, its promise and what the stage shows. */
export type AuthBrand = {
  appName: string;
  /** One line, at the bottom of the stage. */
  promise: string;
  variant?: AuthStageVariant;
  tiles: readonly AuthStageTile[];
  slides?: readonly AuthSlide[];
};

/** The ink of the stage: the app's own tiles, faint. */
export const STAGE_FAINT = 0.5;
export const SLIDE_SECONDS = 7;
const MAX_SLIDES = 3;

export type AuthStageProps = {
  brand: AuthBrand;
  state?: AuthStageState;
  /** The strip on top of a phone form (about 128pt) instead of the full stage. */
  compact?: boolean;
  /** A field has focus: the showcase waits. */
  paused?: boolean;
};

export function AuthStage({ brand, state = "idle", compact = false, paused = false }: AuthStageProps) {
  const { c } = useStruqTheme();
  const variant = brand.variant ?? "product";
  return (
    <View
      style={[styles.stage, compact ? styles.compact : styles.full, { backgroundColor: c["surface-floor"] }]}
      // The product and field stages are decoration. The showcase carries words, so a screen reader keeps them.
      importantForAccessibility={variant === "showcase" ? "auto" : "no-hide-descendants"}
      accessibilityElementsHidden={variant !== "showcase"}
    >
      <RevealLeave style={StyleSheet.absoluteFill}>
        <View style={[StyleSheet.absoluteFill, { backgroundColor: c["surface-floor"] }]} />
      </RevealLeave>
      {variant === "showcase" ? <ShowcaseStage brand={brand} state={state} compact={compact} paused={paused} /> : variant === "field" ? <FieldStage brand={brand} state={state} compact={compact} /> : <ProductStage brand={brand} state={state} compact={compact} />}
    </View>
  );
}

// ---------------------------------------------------------------------------
// The accent curve: one, draws once, answers the form
// ---------------------------------------------------------------------------

// The resting anchors of the curve on a unit box, the same on all three native kits.
const ANCHORS = [
  [0.0, 0.82], [0.12, 0.72], [0.24, 0.76], [0.36, 0.54], [0.48, 0.58], [0.6, 0.36], [0.72, 0.4], [0.84, 0.22], [1.0, 0.1],
] as const;

const REACH: Record<AuthStageState, number> = { idle: 0.62, valid: 0.82, sent: 1 };

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

function AccentCurve({ state, width, height }: { state: AuthStageState; width: number; height: number }) {
  const { c, reduceMotion } = useStruqTheme();
  const reach = useSharedValue(reduceMotion ? REACH[state] : 0);
  const shown = useSharedValue(reduceMotion ? 0 : 1);
  const first = useRef(true);
  const pad = 4;
  const pts = ANCHORS.map(([x, y]) => ({ x: pad + x * Math.max(1, width - 2 * pad), y: pad + y * Math.max(1, height - 2 * pad) }));
  const d = monotonePath(pts);
  let length = 0;
  for (let i = 1; i < pts.length; i += 1) length += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  length *= 1.05;
  const end = pts[pts.length - 1];

  useEffect(() => {
    if (reduceMotion) {
      // No draw: the curve fades in at its resting reach.
      cancelAnimation(reach);
      reach.value = REACH[state];
      if (first.current) {
        shown.value = 0;
        shown.value = withTiming(1, enter.reduced);
      }
      first.current = false;
      return;
    }
    // The first draw takes the whole 1200ms on the standard curve, every later step is a 440ms move on the heavy one.
    const opening = first.current;
    first.current = false;
    reach.value = withTiming(REACH[state], { duration: opening ? motion.duration.loop - 200 : motion.duration.travel, easing: opening ? EASE : HEAVY, reduceMotion: ReduceMotion.Never });
  }, [state, reduceMotion, reach, shown]);

  const lineProps = useAnimatedProps(() => ({ strokeDashoffset: length * (1 - reach.value) }));
  const tipProps = useAnimatedProps(() => ({ opacity: interpolate(reach.value, [0.97, 1], [0, 1], "clamp") }));
  const fade = useAnimatedStyle(() => ({ opacity: shown.value }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, fade]} pointerEvents="none">
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <AnimatedPath d={d} fill="none" stroke={c.accent} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={[length, length]} animatedProps={lineProps} />
        <AnimatedCircle cx={end.x} cy={end.y} r={3} fill={c.accent} animatedProps={tipProps} />
      </Svg>
    </Animated.View>
  );
}

function Curve({ state }: { state: AuthStageState }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" onLayout={(e: LayoutChangeEvent) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {size.w > 0 ? <AccentCurve state={state} width={size.w} height={size.h} /> : null}
    </View>
  );
}

// ---------------------------------------------------------------------------
// product
// ---------------------------------------------------------------------------

function StageTile({ tile }: { tile: AuthStageTile }) {
  const { c } = useStruqTheme();
  return (
    <RevealSource id={tile.id} rest={STAGE_FAINT}>
      <View style={[styles.tile, { backgroundColor: c["surface-1"] }]}>
        <KpiTile label={tile.label} glyph={tile.glyph} value={tile.value} spark={tile.spark} caption={tile.caption} />
      </View>
    </RevealSource>
  );
}

function ProductStage({ brand, state, compact }: { brand: AuthBrand; state: AuthStageState; compact: boolean }) {
  const { c, text } = useStruqTheme();
  const tiles = brand.tiles.slice(0, compact ? 2 : 4);
  if (compact) {
    return (
      <View style={styles.strip}>
        <Curve state={state} />
        <Text style={text("heading")} numberOfLines={1}>{brand.appName}</Text>
        <View style={styles.stripTiles}>
          {tiles.map((t) => (
            <View key={t.id} style={styles.stripTile}>
              <StageTile tile={t} />
            </View>
          ))}
        </View>
      </View>
    );
  }
  return (
    <View style={styles.wide}>
      <RevealLeave>
        <Text style={text("display")} numberOfLines={1}>{brand.appName}</Text>
      </RevealLeave>
      <View style={styles.grid}>
        {tiles.map((t) => (
          <View key={t.id} style={styles.cell}>
            <StageTile tile={t} />
          </View>
        ))}
      </View>
      <Curve state={state} />
      <RevealLeave>
        <Text style={text("body", { color: c["ink-muted"] })}>{brand.promise}</Text>
      </RevealLeave>
    </View>
  );
}

// ---------------------------------------------------------------------------
// field: a still drawing of contour lines, one in the accent
// ---------------------------------------------------------------------------

function FieldStage({ brand, state, compact }: { brand: AuthBrand; state: AuthStageState; compact: boolean }) {
  const { c, text } = useStruqTheme();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const lines = 6;
  const accentAt = 3;
  const paths = size.w > 0 ? Array.from({ length: lines }, (_, i) => {
    const base = (i + 1) / (lines + 1);
    const pts = Array.from({ length: 9 }, (_, k) => {
      const x = k / 8;
      const y = base + 0.07 * Math.sin(x * 5.2 + i * 0.9) + 0.035 * Math.sin(x * 11 + i * 1.7);
      return { x: x * size.w, y: Math.min(0.98, Math.max(0.02, y)) * size.h };
    });
    return monotonePath(pts);
  }) : [];
  return (
    <View style={compact ? styles.strip : styles.wide} onLayout={(e: LayoutChangeEvent) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {size.w > 0 ? (
        <Svg width={size.w} height={size.h} style={StyleSheet.absoluteFill} pointerEvents="none">
          {paths.map((d, i) => (i === accentAt ? null : <Path key={i} d={d} fill="none" stroke={c["ink-faint"]} strokeOpacity={0.35} strokeWidth={1} />))}
          <Path d={paths[accentAt] ?? ""} fill="none" stroke={c.accent} strokeOpacity={state === "idle" ? 0.55 : 1} strokeWidth={1.5} strokeLinecap="round" />
        </Svg>
      ) : null}
      <RevealLeave>
        <Text style={text(compact ? "heading" : "display")} numberOfLines={1}>{brand.appName}</Text>
      </RevealLeave>
      {compact ? null : (
        <RevealLeave style={styles.promise}>
          <Text style={text("body", { color: c["ink-muted"] })}>{brand.promise}</Text>
        </RevealLeave>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// showcase: a calm slideshow
// ---------------------------------------------------------------------------

function ShowcaseStage({ brand, compact, paused }: { brand: AuthBrand; state: AuthStageState; compact: boolean; paused: boolean }) {
  const { c, text, locale, reduceMotion } = useStruqTheme();
  const t = authCopy[locale];
  const slides = (brand.slides ?? []).slice(0, MAX_SLIDES);
  const count = slides.length;
  const [index, setIndex] = useState(0);
  const [active, setActive] = useState(AppState.currentState === "active");
  const [trackW, setTrackW] = useState(0);
  const p = useSharedValue(0);
  const slide = slides[index % Math.max(1, count)];
  const id = useId();

  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => setActive(s === "active"));
    return () => sub.remove();
  }, []);

  const next = useCallback(() => {
    p.value = 0;
    setIndex((i) => (i + 1) % Math.max(1, count));
  }, [count, p]);

  // The timer is the progress line itself: it fills over 7 seconds, then the slide advances. Pausing freezes it where it is.
  const running = !reduceMotion && !paused && active && count > 1;
  useEffect(() => {
    if (!running) {
      cancelAnimation(p);
      return;
    }
    p.value = withTiming(1, { duration: SLIDE_SECONDS * 1000 * (1 - p.value), easing: LINEAR, reduceMotion: ReduceMotion.Never }, (finished) => {
      "worklet";
      if (finished) scheduleOnRN(next);
    });
    return () => cancelAnimation(p);
  }, [running, index, next, p]);

  const fill = useAnimatedStyle(() => ({ width: trackW * p.value }));
  const fadeMs = reduceMotion ? motion.reduced.fade : motion.duration.travel;
  if (__DEV__) {
    for (const s of slides) {
      if (s.title.trim().split(/\s+/).length > 8) throw new Error(`AuthSlide "${s.title}": the title is over 8 words (D-274).`);
    }
  }
  if (!slide) return null;
  return (
    <View style={compact ? styles.showStrip : styles.wide} accessibilityLabel={t.slideshow}>
      <RevealLeave>
        <Text style={text(compact ? "heading" : "display")} numberOfLines={1}>{brand.appName}</Text>
      </RevealLeave>
      <View style={styles.slideArea}>
        <Animated.View key={`${id}${slide.id}`} entering={FadeIn.duration(fadeMs)} exiting={FadeOut.duration(fadeMs)} style={StyleSheet.absoluteFill}>
          <SlideBody slide={slide} compact={compact} />
        </Animated.View>
      </View>
      <View style={styles.slideFoot}>
        <View style={[styles.track, { backgroundColor: c.line }]} onLayout={(e: LayoutChangeEvent) => setTrackW(e.nativeEvent.layout.width)}>
          <Animated.View style={[styles.trackFill, { backgroundColor: c.ink }, fill]} />
        </View>
        <Text style={text("meta", { color: c["ink-faint"] })} accessibilityLiveRegion="polite">{t.slideCount(index + 1, count)}</Text>
        {count > 1 ? <IconButton glyph="chevron-right" label={t.nextSlide} onPress={next} /> : null}
      </View>
    </View>
  );
}

function SlideBody({ slide, compact }: { slide: AuthSlide; compact: boolean }) {
  const { c, text } = useStruqTheme();
  return (
    <View style={styles.slideBody}>
      {slide.image && !compact ? <Image source={slide.image} resizeMode="cover" style={[styles.still, { backgroundColor: c["surface-2"] }]} accessibilityIgnoresInvertColors /> : null}
      {slide.tiles && !compact ? (
        <View style={styles.grid}>
          {slide.tiles.slice(0, 2).map((t) => (
            <View key={t.id} style={styles.cell}>
              <View style={[styles.tile, { backgroundColor: c["surface-1"] }]}>
                <KpiTile label={t.label} glyph={t.glyph} value={t.value} spark={t.spark} caption={t.caption} />
              </View>
            </View>
          ))}
        </View>
      ) : null}
      <Text accessibilityRole="header" style={text(compact ? "heading" : "title")} numberOfLines={compact ? 1 : 3}>{slide.title}</Text>
      <Text style={text("body", { color: c["ink-muted"] })} numberOfLines={compact ? 1 : 3}>{slide.line}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { overflow: "visible" },
  compact: { height: 144, justifyContent: "flex-end" },
  full: { flex: 1 },
  strip: { height: 144, paddingHorizontal: space[4], paddingTop: space[3], paddingBottom: space[3], gap: space[2], justifyContent: "space-between" },
  stripTiles: { flexDirection: "row", gap: space[2] },
  stripTile: { flex: 1, minWidth: 0 },
  wide: { flex: 1, padding: space[8], justifyContent: "space-between", gap: space[6] },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space[3] },
  cell: { flexBasis: "47%", flexGrow: 1, minWidth: 0 },
  tile: { borderRadius: radius.md, overflow: "hidden" },
  promise: { position: "absolute", left: space[8], right: space[8], bottom: space[8] },
  showStrip: { height: 144, paddingHorizontal: space[4], paddingTop: space[3], paddingBottom: space[2], justifyContent: "space-between" },
  slideArea: { flex: 1, minHeight: 0, marginVertical: space[2] },
  slideBody: { flex: 1, gap: space[2], justifyContent: "flex-end" },
  still: { flex: 1, borderRadius: radius.md },
  slideFoot: { flexDirection: "row", alignItems: "center", gap: space[3] },
  track: { flex: 1, height: lineWidth.hairline },
  trackFill: { height: lineWidth.hairline },
});
