// struq-ui kit: components/auth/AuthField.tsx
// Implements D-274: the `field` variant of the auth stage. Contour lines of a slow noise field, like a topographic map, in faint
// ink with one contour in the accent. Lines clear of the wordmark and the promise (they fade to nothing within 16px of them). Lines only: no gradient, glow, bloom or blur. It drifts at most 4px per second, renders at
// most 30 frames per second with the pixel ratio capped at 1.5, stops while the tab is hidden or the stage is off screen, draws
// one still frame under reduced motion and falls back to a static SVG when WebGL2 is missing. It answers the form: the accent
// contour firms when the address is valid and the field comes to rest when the form is sent.
// Raw WebGL2, one lazy-loaded file, no dependency: the first load never carries it. Colours are read from the tokens and
// read again when the theme changes.

import { useEffect, useRef, useState } from "react";
import { useReducedMotionSafe } from "../../motion";
import type { StageAnswer } from "./AuthStage";

const FRAME_MS = 1000 / 30;
const DPR_CAP = 1.5;
/** The drift of the whole field in CSS px per second, and the slow change of the field itself (units of the field per second). */
const DRIFT_PX = 2.4;
const EVOLVE = 0.0012;
/** The size of a feature of the field in CSS px, and the number of contour levels across the field. */
const SCALE_PX = 640;
const LEVELS = 20;
const STILL_T = 36;

const VERT = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform float uFirm;
uniform float uScale;
uniform float uLevels;
uniform float uDrift;
uniform float uEvolve;
uniform vec3 uMinor;
uniform vec3 uIndex;
uniform vec3 uAccent;
uniform vec4 uName;
uniform vec4 uPromise;
out vec4 o;

// Distance in CSS px from a point to a rectangle (x0 y0 x1 y1, top-left origin); 0 inside.
float boxDist(vec2 p, vec4 r) {
  vec2 d = max(vec2(r.x - p.x, r.y - p.y), vec2(p.x - r.z, p.y - r.w));
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

float h(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float n3(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(h(i), h(i + vec3(1, 0, 0)), f.x), mix(h(i + vec3(0, 1, 0)), h(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(h(i + vec3(0, 0, 1)), h(i + vec3(1, 0, 1)), f.x), mix(h(i + vec3(0, 1, 1)), h(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
float fbm(vec3 p) {
  mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
  float a = 0.5;
  float s = 0.0;
  for (int i = 0; i < 3; i++) {
    s += a * n3(p);
    p.xy = r * p.xy * 2.03;
    p.z *= 1.7;
    a *= 0.42;
  }
  return s;
}

void main() {
  vec2 px = gl_FragCoord.xy / uDpr;
  vec2 p = px / uScale + vec2(uTime * uDrift / uScale, uTime * uDrift * 0.45 / uScale);
  float f = fbm(vec3(p, uTime * uEvolve));
  float lv = f * uLevels;
  float g = max(fwidth(lv), 0.0001);
  float dist = abs(fract(lv - 0.5) - 0.5) / g;
  float idx = floor(lv + 0.5);
  float index = step(mod(idx, 5.0), 0.5);
  float accent = step(abs(idx - 10.0), 0.5);
  float half_px = (mix(0.38, 0.55, index) + accent * mix(0.15, 0.4, uFirm)) * uDpr;
  float line = 1.0 - smoothstep(half_px - 0.35, half_px + 0.55, dist);
  // Every line is the strong line colour: the index lines (every fifth) at 0.7, the minor lines at 0.45. The accent contour is as it was.
  vec3 col = mix(uMinor, uIndex, index);
  col = mix(col, uAccent, accent);
  float alpha = mix(0.45, 0.7, index);
  alpha = mix(alpha, mix(0.8, 1.0, uFirm), accent);
  // Clear of the wordmark and the promise: the lines fade to nothing within 16px of either.
  vec2 top = vec2(px.x, uRes.y / uDpr - px.y);
  float clear = smoothstep(0.0, 16.0, min(boxDist(top, uName), boxDist(top, uPromise)));
  alpha *= clear;
  float a = line * alpha;
  o = vec4(col * a, a);
}`;

type Rgb = [number, number, number];

let probe: CanvasRenderingContext2D | null = null;
/** Any CSS colour to 0..1 rgb, through a one pixel canvas, so a token may be a hex, an rgb() or a colour-mix(). */
function cssRgb(value: string, fallback: Rgb): Rgb {
  if (!value) return fallback;
  probe ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!probe) return fallback;
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = "black";
  probe.fillStyle = value;
  probe.fillRect(0, 0, 1, 1);
  const d = probe.getImageData(0, 0, 1, 1).data;
  return [d[0] / 255, d[1] / 255, d[2] / 255];
}

function readTokens(): { minor: Rgb; index: Rgb; accent: Rgb } {
  const cs = getComputedStyle(document.documentElement);
  const get = (name: string) => cs.getPropertyValue(name).trim();
  return {
    minor: cssRgb(get("--line-strong"), [0.6, 0.6, 0.6]),
    index: cssRgb(get("--line-strong"), [0.6, 0.6, 0.6]),
    accent: cssRgb(get("--accent"), [0.6, 0.3, 0.15]),
  };
}

function compile(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const s = gl.createShader(type);
  if (!s) throw new Error("no shader");
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
  return s;
}

/** Static contour-like lines, for a browser without WebGL2: parallel flowing curves, one in the accent. Lines only. */
function FieldFallback() {
  const lines = Array.from({ length: 22 }, (_, i) => {
    const pts: string[] = [];
    for (let k = 0; k <= 48; k++) {
      const x = (k / 48) * 1000;
      const y = 40 + i * 20 + 34 * Math.sin(k / 48 * 5.2 + i * 0.16) + 22 * Math.sin(k / 48 * 11 - i * 0.1) * (0.4 + i / 40);
      pts.push(`${k === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(" ");
  });
  return (
    <svg className="auth-field-fallback" viewBox="0 0 1000 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {lines.map((d, i) => (
        <path key={i} d={d} className={i === 11 ? "auth-curve-accent-static" : i % 5 === 0 ? "auth-curve-index" : "auth-curve-ink"} />
      ))}
    </svg>
  );
}

export default function AuthField({ answer }: { answer: StageAnswer }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);
  const reduced = useReducedMotionSafe();
  const answerRef = useRef<StageAnswer>(answer);
  const poke = useRef<(() => void) | null>(null);

  useEffect(() => {
    answerRef.current = answer;
    poke.current?.();
  }, [answer]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const gl = el.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "low-power" });
    if (!gl) {
      setFallback(true);
      return;
    }
    let program: WebGLProgram;
    try {
      program = gl.createProgram() as WebGLProgram;
      gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
      gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("link");
    } catch {
      setFallback(true);
      return;
    }
    gl.useProgram(program);
    const u = (n: string) => gl.getUniformLocation(program, n);
    const loc = { res: u("uRes"), dpr: u("uDpr"), time: u("uTime"), firm: u("uFirm"), scale: u("uScale"), levels: u("uLevels"), drift: u("uDrift"), evolve: u("uEvolve"), minor: u("uMinor"), index: u("uIndex"), accent: u("uAccent"), name: u("uName"), promise: u("uPromise") };
    gl.uniform1f(loc.scale, SCALE_PX);
    gl.uniform1f(loc.levels, LEVELS);
    gl.uniform1f(loc.drift, DRIFT_PX);
    gl.uniform1f(loc.evolve, EVOLVE);
    gl.clearColor(0, 0, 0, 0);

    let tokens = readTokens();
    let dpr = 1;
    let time = reduced ? STILL_T : 0;
    let firm = 0;
    let rest = 0;
    let last = 0;
    let raf = 0;
    let onScreen = true;
    let ready = false;
    // The wordmark and the promise, in CSS px from the canvas's top-left, padded by 8px.
    let rects: [number[], number[]] = [[-1e5, -1e5, -1e5, -1e5], [-1e5, -1e5, -1e5, -1e5]];
    const readRects = () => {
      const box = el.getBoundingClientRect();
      const root = el.closest("[data-stage-box]");
      const of = (sel: string) => {
        const r = root?.querySelector<HTMLElement>(sel)?.getBoundingClientRect();
        return r ? [r.left - box.left - 8, r.top - box.top - 8, r.right - box.left + 8, r.bottom - box.top + 8] : [-1e5, -1e5, -1e5, -1e5];
      };
      rects = [of("[data-stage-name]"), of("[data-stage-promise]")];
    };

    const size = () => {
      dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
      const w = Math.max(1, Math.round(el.clientWidth * dpr));
      const h = Math.max(1, Math.round(el.clientHeight * dpr));
      if (el.width !== w || el.height !== h) {
        el.width = w;
        el.height = h;
      }
      gl.viewport(0, 0, w, h);
      readRects();
    };

    const draw = () => {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(loc.res, el.width, el.height);
      gl.uniform1f(loc.dpr, dpr);
      gl.uniform1f(loc.time, time);
      gl.uniform1f(loc.firm, firm);
      gl.uniform3fv(loc.minor, tokens.minor);
      gl.uniform3fv(loc.index, tokens.index);
      gl.uniform3fv(loc.accent, tokens.accent);
      gl.uniform4fv(loc.name, rects[0]);
      gl.uniform4fv(loc.promise, rects[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!ready) {
        ready = true;
        el.dataset.ready = "";
      }
    };

    const targets = () => ({ firm: answerRef.current === "idle" ? 0 : 1, rest: answerRef.current === "sent" ? 1 : 0 });

    const tick = (now: number) => {
      raf = 0;
      if (document.hidden || !onScreen) return;
      if (now - last < FRAME_MS - 1) {
        raf = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.1, last ? (now - last) / 1000 : 0);
      last = now;
      const goal = targets();
      // Ease toward the form's answer: the contour firms in about half a second, the drift settles in about a second.
      firm += (goal.firm - firm) * Math.min(1, dt * 5);
      rest += (goal.rest - rest) * Math.min(1, dt * 3);
      time += dt * (1 - rest);
      draw();
      const settled = Math.abs(goal.firm - firm) < 0.002 && rest > 0.995;
      if (settled) {
        firm = goal.firm;
        rest = 1;
        draw();
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (reduced) {
        firm = targets().firm;
        draw();
        return;
      }
      if (!raf && !document.hidden && onScreen) {
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    };
    poke.current = start;

    size();
    draw();
    start();
    void document.fonts?.ready.then(() => {
      readRects();
      draw();
    });

    const ro = new ResizeObserver(() => {
      size();
      draw();
    });
    ro.observe(el);
    const io = new IntersectionObserver((entries) => {
      onScreen = entries[entries.length - 1]?.isIntersecting ?? true;
      if (onScreen) start();
    });
    io.observe(el);
    const vis = () => {
      if (!document.hidden) start();
    };
    document.addEventListener("visibilitychange", vis);
    const retheme = () => {
      tokens = readTokens();
      draw();
    };
    const mo = new MutationObserver(retheme);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    mql.addEventListener("change", retheme);
    const lost = (e: Event) => {
      e.preventDefault();
      setFallback(true);
    };
    el.addEventListener("webglcontextlost", lost);

    return () => {
      poke.current = null;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      mql.removeEventListener("change", retheme);
      document.removeEventListener("visibilitychange", vis);
      el.removeEventListener("webglcontextlost", lost);
    };
  }, [reduced]);

  return fallback ? <FieldFallback /> : <canvas ref={canvas} className="auth-field" aria-hidden="true" />;
}
