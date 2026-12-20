// struq-ui kit: scripts/native-icons.mjs
// Implements D-110 and D-187 for native: the same @struq/icons drawings, exported as vectors, so SwiftUI and Compose use the
// glyphs the web uses (D-270). It reads the neutral SVGs of the package (every part in currentColor, a base group and an
// optional accent group) and writes three things:
//   ios/StruqIcons.xcassets   an Xcode asset catalog: one imageset per glyph, the SVG with "Preserve Vector Data" and the
//                            template rendering intent, so foregroundStyle tints it. With --split, also one imageset per part
//                            (base and accent), the two template layers of D-187.
//   android/res/drawable     one VectorDrawable per glyph (struq_<name>.xml), strokes in black so a tint colours it, and named
//                            groups "base" and "accent" for the two tones. With --split, also struq_<name>_base.xml and
//                            struq_<name>_accent.xml, which Compose needs to tint the accent layer on its own.
//   react-native/glyph-data.ts   the shapes as plain data, which glyphs.tsx of the React Native kit draws with react-native-svg
//                            (Metro cannot import an SVG file without a transformer, data needs none).
// Usage:
//   node skill/kit/scripts/native-icons.mjs --glyphs delete,timer,check --out ./native-icons [--split]
//   node skill/kit/scripts/native-icons.mjs --all --only rn --rn-file skill/kit/native/react-native/glyph-data.ts
//   node skill/kit/scripts/native-icons.mjs --list            (print the glyph names the package has)
// Options: --src <dir of neutral svgs> (default: found in node_modules/@struq/icons/dist/svg/neutral, here or in a parent,
// or in gallery/), --only ios,android,rn (default all three), --prefix struq (the name prefix of assets and drawables).
// The status shapes the package lacks (needs-you, waiting, working, paused, live, unknown) are drawn in code by each native kit.

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);

// ---------------------------------------------------------------------------------------------------------------------
// Source
// ---------------------------------------------------------------------------------------------------------------------

function findSource() {
  const given = opt("--src");
  if (given) return resolve(given);
  const tails = [join("node_modules", "@struq", "icons", "dist", "svg", "neutral"), join("gallery", "node_modules", "@struq", "icons", "dist", "svg", "neutral")];
  let dir = process.cwd();
  for (let i = 0; i < 6; i += 1) {
    for (const t of tails) if (existsSync(join(dir, t))) return join(dir, t);
    const up = dirname(dir);
    if (up === dir) break;
    dir = up;
  }
  return null;
}

const src = findSource();
if (!src) {
  console.error("native-icons: no neutral SVG folder found. Install @struq/icons or pass --src <dir>.");
  process.exit(2);
}
const available = readdirSync(src).filter((f) => f.endsWith(".svg")).map((f) => f.slice(0, -4)).sort();

if (flag("--list")) {
  console.log(available.join(", "));
  process.exit(0);
}

const names = flag("--all") ? available : (opt("--glyphs", "") || "").split(",").map((s) => s.trim()).filter(Boolean);
if (!names.length) {
  console.error("native-icons: give --glyphs a,b,c or --all (or --list to see the names).");
  process.exit(2);
}
const missing = names.filter((n) => !available.includes(n));
if (missing.length) {
  console.error(`native-icons: not in the package: ${missing.join(", ")}`);
  process.exit(2);
}

const only = (opt("--only", "ios,android,rn") || "").split(",");
const prefix = opt("--prefix", "struq");
const out = resolve(opt("--out", "native-icons"));
const split = flag("--split");

// ---------------------------------------------------------------------------------------------------------------------
// Parse: every shape inside a base or accent group, nested animation groups flattened
// ---------------------------------------------------------------------------------------------------------------------

const SHAPES = new Set(["path", "line", "circle", "rect"]);

function attrsOf(text) {
  const a = {};
  for (const m of text.matchAll(/([A-Za-z][\w:-]*)="([^"]*)"/g)) a[m[1]] = m[2];
  return a;
}

/** { base: Shape[], accent: Shape[] } where Shape is { t, a } with the SVG attributes of that element. */
function parse(svg) {
  const parts = { base: [], accent: [] };
  const stack = [];
  let part = null;
  for (const m of svg.matchAll(/<(\/?)([a-zA-Z]+)([^>]*?)(\/?)>/g)) {
    const [, closing, tag, body, selfClose] = m;
    if (tag === "svg") continue;
    if (tag === "g") {
      if (closing) {
        const was = stack.pop();
        if (was && was.top) part = null;
        continue;
      }
      const dp = attrsOf(body)["data-part"];
      const top = !part && (dp === "base" || dp === "accent");
      if (top) part = dp;
      if (!selfClose) stack.push({ top });
      continue;
    }
    if (closing || !part || !SHAPES.has(tag)) continue;
    const a = attrsOf(body);
    delete a.stroke;
    delete a["data-anim"];
    parts[part].push({ t: tag, a });
  }
  return parts;
}

// ---------------------------------------------------------------------------------------------------------------------
// Writers
// ---------------------------------------------------------------------------------------------------------------------

const write = (path, text) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
};
const num = (v) => Number(v);
const fmt = (n) => String(Math.round(n * 1000) / 1000);

/** One SVG element as SVG path data, so a VectorDrawable (which has only paths) can draw it. */
function toPathData({ t, a }) {
  if (t === "path") return a.d;
  if (t === "line") return `M${a.x1} ${a.y1}L${a.x2} ${a.y2}`;
  if (t === "circle") {
    const cx = num(a.cx);
    const cy = num(a.cy);
    const r = num(a.r);
    return `M${fmt(cx - r)} ${fmt(cy)}a${fmt(r)} ${fmt(r)} 0 1 0 ${fmt(2 * r)} 0a${fmt(r)} ${fmt(r)} 0 1 0 ${fmt(-2 * r)} 0Z`;
  }
  const x = num(a.x);
  const y = num(a.y);
  const w = num(a.width);
  const h = num(a.height);
  const rx = Math.min(num(a.rx ?? 0), w / 2);
  const ry = Math.min(num(a.ry ?? a.rx ?? 0), h / 2);
  if (!rx && !ry) return `M${fmt(x)} ${fmt(y)}H${fmt(x + w)}V${fmt(y + h)}H${fmt(x)}Z`;
  return `M${fmt(x + rx)} ${fmt(y)}H${fmt(x + w - rx)}A${fmt(rx)} ${fmt(ry)} 0 0 1 ${fmt(x + w)} ${fmt(y + ry)}V${fmt(y + h - ry)}A${fmt(rx)} ${fmt(ry)} 0 0 1 ${fmt(x + w - rx)} ${fmt(y + h)}H${fmt(x + rx)}A${fmt(rx)} ${fmt(ry)} 0 0 1 ${fmt(x)} ${fmt(y + h - ry)}V${fmt(y + ry)}A${fmt(rx)} ${fmt(ry)} 0 0 1 ${fmt(x + rx)} ${fmt(y)}Z`;
}

const attrString = (a) => Object.entries(a).map(([k, v]) => `${k}="${v}"`).join(" ");

/** The SVG for an asset catalog: strokes in black (a template image is tinted by its alpha), only the given parts. */
function iosSvg(parts, which) {
  const body = which
    .map((p) => `<g data-part="${p}">${parts[p].map((s) => `<${s.t} ${attrString(s.a)}/>`).join("")}</g>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>\n`;
}

function imageset(name, svgFile) {
  return JSON.stringify(
    { images: [{ filename: svgFile, idiom: "universal" }], info: { author: "xcode", version: 1 }, properties: { "preserves-vector-representation": true, "template-rendering-intent": "template" } },
    null,
    2,
  ) + "\n";
}

function androidXml(parts, which = ["base", "accent"]) {
  const group = (p) => {
    if (!parts[p].length) return "";
    const paths = parts[p]
      .map(
        (s) =>
          `        <path\n            android:pathData="${toPathData(s)}"\n            android:strokeColor="@android:color/black"\n            android:strokeWidth="2"\n            android:strokeLineCap="round"\n            android:strokeLineJoin="round" />`,
      )
      .join("\n");
    return `    <group android:name="${p}">\n${paths}\n    </group>\n`;
  };
  return `<?xml version="1.0" encoding="utf-8"?>\n<vector xmlns:android="http://schemas.android.com/apk/res/android"\n    android:width="24dp"\n    android:height="24dp"\n    android:viewportWidth="24"\n    android:viewportHeight="24">\n${which.map(group).join("")}</vector>\n`;
}

const parsed = Object.fromEntries(names.map((n) => [n, parse(readFileSync(join(src, `${n}.svg`), "utf8"))]));
const wrote = { ios: 0, android: 0, rn: 0 };

if (only.includes("ios")) {
  const root = join(out, "ios", "StruqIcons.xcassets");
  write(join(root, "Contents.json"), JSON.stringify({ info: { author: "xcode", version: 1 } }, null, 2) + "\n");
  for (const n of names) {
    const p = parsed[n];
    const emit = (asset, which) => {
      const dir = join(root, `${asset}.imageset`);
      write(join(dir, `${asset}.svg`), iosSvg(p, which));
      write(join(dir, "Contents.json"), imageset(asset, `${asset}.svg`));
      wrote.ios += 1;
    };
    emit(`${prefix}-${n}`, ["base", "accent"].filter((k) => p[k].length));
    if (split) {
      emit(`${prefix}-${n}-base`, ["base"]);
      if (p.accent.length) emit(`${prefix}-${n}-accent`, ["accent"]);
    }
  }
}

if (only.includes("android")) {
  for (const n of names) {
    write(join(out, "android", "res", "drawable", `${prefix}_${n.replace(/-/g, "_")}.xml`), androidXml(parsed[n]));
    wrote.android += 1;
    if (split) {
      const base = `${prefix}_${n.replace(/-/g, "_")}`;
      write(join(out, "android", "res", "drawable", `${base}_base.xml`), androidXml(parsed[n], ["base"]));
      wrote.android += 1;
      if (parsed[n].accent.length) {
        write(join(out, "android", "res", "drawable", `${base}_accent.xml`), androidXml(parsed[n], ["accent"]));
        wrote.android += 1;
      }
    }
  }
}

if (only.includes("rn")) {
  const file = opt("--rn-file") ? resolve(opt("--rn-file")) : join(out, "react-native", "glyph-data.ts");
  const rows = names.map((n) => {
    const p = parsed[n];
    const shapes = (list) => `[${list.map((s) => `{ t: "${s.t}", a: { ${Object.entries(s.a).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join(", ")} } }`).join(", ")}]`;
    return `  ${JSON.stringify(n)}: { base: ${shapes(p.base)}, accent: ${shapes(p.accent)} },`;
  });
  write(
    file,
    `// Generated by scripts/native-icons.mjs from the neutral SVGs of the icon package. Do not edit; run the script again with the
// glyph names your app uses. 24 grid, stroke 2, round caps and joins. A glyph has a base part and, for a two-tone icon, an accent part.
// The status shapes the package lacks are drawn in code by glyphs.tsx.

export type GlyphShape = { t: "path" | "line" | "circle" | "rect"; a: Record<string, string> };
export type GlyphParts = { base: readonly GlyphShape[]; accent: readonly GlyphShape[] };

export const glyphData: Record<string, GlyphParts> = {
${rows.join("\n")}
};
`,
  );
  wrote.rn = names.length;
}

console.log(`native-icons: ${names.length} glyphs from ${src}`);
console.log(`  ios files: ${wrote.ios}, android drawables: ${wrote.android}, rn glyphs: ${wrote.rn}, out: ${out}`);
