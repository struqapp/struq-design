// struq-ui kit: components/auth/AuthStage.tsx
// Implements D-271, D-273, D-274 and D-277. The brand stage of an auth screen, in three variants:
//   product   (default) a composed still of the app itself: its own KPI tiles (the one with a spark as the hero at about twice its
//             size, anchored to the start edge and bleeding past it; the others smaller on a stepped diagonal toward the form), two
//             faint curves and one accent curve clear of the tiles, the app's wordmark small and the promise in the display role.
//             Values are ink, everything else muted; as the tiles travel in the reveal their real tones arrive. The only variant
//             whose tiles travel into the dashboard (SignInReveal reads data-stage-tile).
//   showcase  a calm slideshow of at most three slides built from the same tiles (D-274).
//   field     minimal WebGL contour lines, one lazy-loaded component (AuthField.tsx).
// The stage answers the form without looping: the accent curve draws once over --dur-stage, extends a step when the address is
// valid and, when the form is sent, meets the form's edge. No gradient, glass, blur, photo or illustration. Still after the entrance.

import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { monotonePath, type CurvePoint } from "../../curve";
import { isDev } from "../../env";
import { useReducedMotionSafe } from "../../motion";
import { IconButton } from "../IconButton";
import { KpiBand, type KpiCell } from "../KpiBand";
import { useLocale } from "../util";
import { authCopy } from "./copy";
import { stageCurves, stageTiles } from "./stageData";

export type StageVariant = "product" | "showcase" | "field";
/** What the form tells the stage: nothing yet, a valid address, or the form is sent. */
export type StageAnswer = "idle" | "valid" | "sent";

export type AuthSlide = {
  id: string;
  /** At most 8 words. */
  title: string;
  /** One line. */
  line: string;
  /** A product still or a kit composition. Decorative: it is hidden from assistive tech. */
  art: ReactNode;
};

export type AuthStageProps = {
  variant?: StageVariant;
  /** The app name, set as the small wordmark. */
  appName: string;
  /** One line of promise at the bottom of the stage, in the display role. */
  promise: string;
  /** Product and showcase: up to 4 tiles; give the real band cells so the tiles that travel (and the slides) never contradict the dashboard. */
  tiles?: readonly KpiCell[];
  /** Showcase: up to 3 slides. Default: three built from `tiles`. */
  slides?: readonly AuthSlide[];
  /** The stage answers the form. */
  answer?: StageAnswer;
  /** Product: the natural width in px of one tile, so it matches the tile in the dashboard band exactly. Default: an estimate from the window. */
  tileWidth?: number;
  className?: string;
};

const AuthField = lazy(() => import("./AuthField"));

/** The width of a tile in a four-tile band beside the sidebar and the canvas inset, the same sum the shell makes (it cannot know an inspector pane: pass `tileWidth` once the real band is mounted). */
export function estimateTileWidth(): number {
  const w = window.innerWidth;
  const cols = w < 768 ? 2 : 4;
  const side = w < 768 ? 0 : w < 1024 ? 56 : 240;
  const inset = Math.min(64, Math.max(24, w * 0.05));
  return Math.round(Math.min(384, Math.max(140, (w - side - inset * 2) / cols)));
}

const pairs = (flat: readonly number[]): CurvePoint[] => {
  const out: CurvePoint[] = [];
  for (let i = 0; i < flat.length; i += 2) out.push({ x: flat[i], y: flat[i + 1] });
  return out;
};

const ANSWER_F: Record<StageAnswer, number> = { idle: 0.6, valid: 0.8, sent: 1 };

/** Two faint curves and the one accent curve, drawn in the stage's own pixels so a stroke is the same weight in every direction. */
function Curves({ answer, full }: { answer: StageAnswer; full: boolean }) {
  const ref = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setSize((s) => (s.w === el.clientWidth && s.h === el.clientHeight ? s : { w: el.clientWidth, h: el.clientHeight }));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const fit = (flat: readonly number[]): CurvePoint[] => pairs(flat).map((p) => ({ x: (p.x / 1000) * size.w, y: (p.y / 400) * size.h }));
  const style = { "--f": ANSWER_F[answer] } as CSSProperties;
  const points = full ? stageCurves.accentFull : stageCurves.accent;
  const ready = size.w > 0 && size.h >= 24;
  const accent = ready ? monotonePath(fit(points)) : "";
  return (
    <div className="auth-curves" aria-hidden="true" data-answer={answer} style={style}>
      <svg ref={ref}>
        {ready ? (
          <>
            {stageCurves.ink.map((c, i) => (
              <path key={i} className="auth-curve-ink" d={monotonePath(fit(c))} />
            ))}
            <path className="auth-curve-accent" d={accent} pathLength={1} />
          </>
        ) : null}
      </svg>
      {accent ? <span className="auth-curve-head" style={{ offsetPath: `path("${accent}")` }} /> : null}
    </div>
  );
}

/** The wordmark: a 24px mark and the name in the strong role. The promise owns the display role on the stage (the form title owns it in its column). */
function StageText({ appName, promise }: { appName: string; promise: string }) {
  return (
    <>
      <p className="auth-wordmark" data-stage-name="">
        <span className="auth-wordmark-mark" aria-hidden="true" />
        <span className="t-strong">{appName}</span>
      </p>
      <p className="auth-stage-promise t-display" data-stage-promise="">{promise}</p>
    </>
  );
}

/**
 * One tile of the composition: the real KpiBand in tiles layout with a single cell, so it is the dashboard's own tile. Two copies are
 * stacked: the toned one (the dashboard's real tones) underneath, the ink one on top (values in ink, the rest muted). In the reveal
 * the ink copy and the hairline fade over the last 200ms of travel, so the tones arrive as the tile lands.
 */
function StageTile({ cell, index }: { cell: KpiCell; index: number }) {
  return (
    <div className="auth-stage-tile" data-stage-tile={cell.id} style={{ "--i": index } as CSSProperties}>
      <KpiBand layout="tiles" label={cell.label} cells={[cell]} basis="" />
      <div className="auth-tile-ink" data-tile-ink="" aria-hidden="true">
        <KpiBand layout="tiles" label={cell.label} cells={[cell]} basis="" />
      </div>
      <span className="auth-tile-line" data-tile-line="" aria-hidden="true" />
    </div>
  );
}

/** Tag every drawn spark line so its stroke draws once with the stage (D-273). */
function useSparkDraw(ref: { current: HTMLElement | null }) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const tag = () => root.querySelectorAll<SVGPathElement>(".chart-line:not([data-draw])").forEach((p) => {
      p.setAttribute("pathLength", "1");
      p.setAttribute("data-draw", "");
    });
    tag();
    const mo = new MutationObserver(tag);
    mo.observe(root, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, [ref]);
}

/** The scales of the composed still (D-277): the hero about twice its size, the others close to their own. */
const HERO_SCALE = 2.2;
const REST_SCALES = [1.2, 1.1, 1.0];
const TILE_PAD = 16;

function ProductStage({ appName, promise, tiles = stageTiles, answer, tileWidth, full }: Required<Pick<AuthStageProps, "appName" | "promise" | "answer">> & Pick<AuthStageProps, "tiles" | "tileWidth"> & { full: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const cells = tiles.slice(0, 4);
  if (isDev && tiles.length > 4) throw new Error("AuthStage: the product stage composes at most 4 tiles");
  useSparkDraw(box);
  const design = useRef(0);

  // Compose the tiles in the space between the wordmark and the promise: a still, measured before the first paint.
  useLayoutEffect(() => {
    const b = box.current;
    const l = layer.current;
    if (!b || !l) return;
    const place = () => {
      const els = Array.from(l.children) as HTMLElement[];
      if (!els.length || getComputedStyle(l).display === "none") return;
      const name = b.querySelector<HTMLElement>("[data-stage-name]");
      const prom = b.querySelector<HTMLElement>("[data-stage-promise]");
      if (!name || !prom) return;
      const W = b.clientWidth;
      const H = b.clientHeight;
      const pad = parseFloat(getComputedStyle(b).paddingInlineStart) || 48;
      // The tiles are laid out at `tileWidth` (the dashboard's real width) once known; until then at an estimate. They are composed at the
      // design width (the last estimate) and scaled by design / w0, so a later `tileWidth` changes the layout inside a tile, never its size.
      if (tileWidth === undefined || !design.current) design.current = estimateTileWidth();
      const w0 = tileWidth ?? design.current;
      const f = design.current / w0;
      els.forEach((el) => (el.style.inlineSize = `${w0}px`));
      const h = els.map((el) => el.offsetHeight * f);
      const wv = design.current;
      const top = name.offsetTop + name.offsetHeight + 40;
      const promTop = prom.offsetTop;
      const heroI = Math.max(0, cells.findIndex((c) => c.spark));
      const rest = cells.map((_, i) => i).filter((i) => i !== heroI);

      type Spot = { x: number; y: number; s: number; z: number };
      let tilesEnd = 0;
      const set = (spots: (Spot | undefined)[], y0: number) => {
        spots.forEach((p, i) => {
          if (!p) return;
          els[i].style.translate = `${Math.round(p.x)}px ${Math.round(y0 + p.y)}px`;
          els[i].style.scale = (p.s * f).toFixed(4);
          els[i].style.zIndex = String(p.z);
          tilesEnd = Math.max(tilesEnd, y0 + p.y + h[i] * p.s);
        });
      };

      if (full && W >= 1000 && els.length > 1) {
        // Full screen: the form card sits in the middle, so the tiles flank it, two on each side, all fully in view.
        const gap = 16;
        const side = (W - 448) / 2;
        const sf = Math.max(0.6, Math.min(1.5, (side - pad - gap) / wv, (H - 320 - gap) / (2 * Math.max(...h))));
        const ch = 2 * Math.max(...h) * sf + gap;
        const yy = Math.max(top, (H - ch) / 2 - 24);
        const spots: Spot[] = els.map((_, i) => {
          const left = i < 2;
          return { x: left ? (side - wv * sf) / 2 : W - side + (side - wv * sf) / 2, y: (i % 2) * (Math.max(...h) * sf + gap), s: sf, z: 1 };
        });
        set(spots, yy);
        b.dataset.tileScale = sf.toFixed(3);
      } else {
        // The composed still: hero to the start edge (bleeding past it, but never into its own text), the rest on a stepped diagonal.
        const compose = (k: number) => {
          const sh = HERO_SCALE * k;
          const hw = wv * sh;
          const hh = h[heroI] * sh;
          const bleed = Math.max(0, Math.min(0.18 * hw, TILE_PAD * sh - 20));
          const ov = Math.max(0, Math.min(24, TILE_PAD * sh - 4));
          const step = 40 * k;
          const gap = 8 * k;
          const spots: (Spot | undefined)[] = new Array(els.length);
          let y = 0;
          let right = hw - bleed;
          rest.forEach((i, j) => {
            const s = (REST_SCALES[j] ?? 1) * k;
            const x = hw - bleed - ov + j * step;
            spots[i] = { x, y, s, z: 2 + j };
            y += h[i] * s + gap;
            right = Math.max(right, x + wv * s);
          });
          const stackH = Math.max(0, y - gap);
          const compH = Math.max(hh, stackH);
          spots[heroI] = { x: -bleed, y: (compH - hh) / 2, s: sh, z: 1 };
          return { spots, w: right, h: compH };
        };
        const regionH = Math.max(120, promTop - 128 - top);
        const c1 = compose(1);
        let k = Math.max(0.5, Math.min(1, (W - 24) / c1.w, regionH / c1.h));
        let c = compose(k);
        k = Math.max(0.5, Math.min(k, k * Math.min(1, (W - 24) / c.w, regionH / c.h)));
        c = compose(k);
        set(c.spots, top + (regionH - c.h) / 2);
        b.dataset.tileScale = k.toFixed(3);
      }
      // The curves live between the tiles and the promise, 32px clear of both.
      const curvesTop = tilesEnd + 32;
      b.style.setProperty("--curves-top", `${Math.round(curvesTop)}px`);
      b.style.setProperty("--curves-h", `${Math.max(0, Math.round(promTop - 32 - curvesTop))}px`);
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(b);
    return () => ro.disconnect();
  }, [tileWidth, cells.length, full]);

  return (
    <div className="auth-stage-inner" ref={box} data-stage-box="">
      <Curves answer={answer} full={full} />
      <div className="auth-stage-tiles" ref={layer}>
        {cells.map((c, i) => <StageTile key={c.id} cell={c} index={i} />)}
      </div>
      <StageText appName={appName} promise={promise} />
    </div>
  );
}

/** Three calm default slides built from the app's own tiles (the `tiles` prop), so a slide never claims a figure the dashboard contradicts. */
function defaultSlides(cells: readonly KpiCell[]): AuthSlide[] {
  const pick = (...idx: number[]) => idx.map((i) => cells[i % cells.length]).filter((c, n, all) => all.indexOf(c) === n);
  const art = (list: KpiCell[]) => (
    <div className="auth-slide-tiles" data-count={list.length}>
      {list.map((cell) => (
        <div key={cell.id} className="auth-slide-tile">
          <KpiBand layout="tiles" label={cell.label} cells={[cell]} basis="" />
        </div>
      ))}
    </div>
  );
  const spark = Math.max(0, cells.findIndex((c) => c.spark));
  return [
    { id: "glance", title: "Eén blik op wat telt", line: "Cijfers, status en wat jouw aandacht vraagt, op één scherm.", art: art(pick(0, spark)) },
    { id: "first", title: "Wat wacht, staat bovenaan", line: "Wat jou nodig heeft komt eerst, de rest blijft rustig.", art: art(pick(1, 3)) },
    { id: "room", title: "Rust in de planning", line: "Zie waar ruimte is voordat het krap wordt.", art: art(pick(3, 0)) },
  ];
}

const SLIDE_MS = 7000;

function ShowcaseStage({ appName, slides, tiles }: { appName: string; slides?: readonly AuthSlide[]; tiles: readonly KpiCell[] }) {
  const locale = useLocale();
  const t = authCopy[locale];
  const list = (slides ?? defaultSlides(tiles)).slice(0, 3);
  if (isDev && slides && slides.length > 3) throw new Error("AuthStage: the showcase has at most 3 slides");
  const reduced = useReducedMotionSafe();
  const [index, setIndex] = useState(0);
  const [hover, setHover] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [manual, setManual] = useState(false);
  const paused = hover || focused || hidden || manual || reduced;
  const root = useRef<HTMLDivElement>(null);

  // Pause while any field has focus and while the tab is hidden (D-274).
  useEffect(() => {
    const layout = root.current?.closest("[data-auth-layout]") ?? document;
    const fieldFocus = () => setFocused(!!document.activeElement?.closest("input, textarea, select, [contenteditable]") && !!layout.contains(document.activeElement));
    const vis = () => setHidden(document.hidden);
    layout.addEventListener("focusin", fieldFocus);
    layout.addEventListener("focusout", () => window.setTimeout(fieldFocus, 0));
    document.addEventListener("visibilitychange", vis);
    return () => {
      layout.removeEventListener("focusin", fieldFocus);
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);

  // Advance every 7 seconds while not paused. A pause keeps the time already shown, the next slide restarts the line.
  const [lap, setLap] = useState(0);
  useEffect(() => {
    if (paused || list.length < 2) return;
    const id = window.setTimeout(() => {
      setIndex((i) => (i + 1) % list.length);
      setLap((n) => n + 1);
    }, SLIDE_MS);
    return () => window.clearTimeout(id);
  }, [paused, index, lap, list.length]);

  return (
    <div className="auth-stage-inner auth-showcase" ref={root} data-stage-box="" onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}>
      <p className="auth-wordmark" data-stage-name="">
        <span className="auth-wordmark-mark" aria-hidden="true" />
        <span className="t-strong">{appName}</span>
      </p>
      <div className="auth-slides" aria-roledescription="carousel" aria-label={appName}>
        {list.map((s, i) => (
          <div key={s.id} className="auth-slide" data-active={i === index ? "" : undefined} aria-hidden={i === index ? undefined : true} inert={i === index ? undefined : true} role="group" aria-label={`${t.stageSlide} ${t.stageCount(i + 1, list.length)}`}>
            <div className="auth-slide-art" aria-hidden="true">{s.art}</div>
            <div className="auth-slide-text">
              <p className="t-display auth-slide-title" data-stage-promise="">{s.title}</p>
              <p className="t-body auth-slide-line">{s.line}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="auth-slides-foot">
        <span className="auth-progress" aria-hidden="true">
          <span key={`${index}-${lap}`} className="auth-progress-fill" data-paused={paused ? "" : undefined} />
        </span>
        <span className="t-meta t-num auth-count" aria-live="off">{t.stageCount(index + 1, list.length)}</span>
        {list.length > 1 ? (
          <IconButton glyph={manual || reduced ? "play" : "pause"} label={manual || reduced ? t.stagePlay : t.stagePause} size="md" pressed={manual} onClick={() => setManual((m) => !m)} />
        ) : null}
      </div>
    </div>
  );
}

function FieldStage({ appName, promise, answer }: { appName: string; promise: string; answer: StageAnswer }) {
  return (
    <div className="auth-stage-inner" data-stage-box="">
      <Suspense fallback={null}>
        <AuthField answer={answer} />
      </Suspense>
      <StageText appName={appName} promise={promise} />
    </div>
  );
}

/**
 * The stage of an auth screen. It is decorative: the whole thing is hidden from assistive tech except the showcase's pause
 * control, so the form is the only thing a screen reader meets.
 */
export function AuthStage({ variant = "product", appName, promise, tiles, slides, answer = "idle", tileWidth, className }: AuthStageProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);
  useLayoutEffect(() => setFull(ref.current?.closest<HTMLElement>("[data-auth-layout]")?.dataset.variant === "full"), []);
  return (
    <div ref={ref} className={["auth-stage", className].filter(Boolean).join(" ")} data-auth-stage={variant} data-answer={answer} aria-hidden={variant === "showcase" ? undefined : true}>
      {variant === "showcase" ? <ShowcaseStage appName={appName} slides={slides} tiles={tiles ?? stageTiles} /> : variant === "field" ? <FieldStage appName={appName} promise={promise} answer={answer} /> : <ProductStage appName={appName} promise={promise} tiles={tiles} answer={answer} tileWidth={tileWidth} full={full} />}
    </div>
  );
}
