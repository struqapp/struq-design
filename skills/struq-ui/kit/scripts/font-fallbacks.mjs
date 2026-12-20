#!/usr/bin/env node
// struq-ui kit: scripts/font-fallbacks.mjs
// Generates an app's font setup (D-094, D-246): copies the two latin variable files of Onest and JetBrains Mono out of the
// @fontsource-variable packages into the app's public folder, so they have a stable URL to preload, and writes the app's
// fonts.css with
//   - the two webfont faces, font-display: optional (a face that is not ready at first paint is not swapped in later, so
//     nothing can shift; with the preload below it is normally ready), and
//   - one local fallback face per webfont, adjusted to the webfont's metrics (size-adjust, ascent-override,
//     descent-override, line-gap-override) from the published font metrics (@capsizecss/metrics), so the fallback lays out
//     the text almost exactly like the webfont would.
// The family names are the ones tokens.json puts in --font-ui and --font-mono ("Onest Variable", "Onest Fallback",
// "JetBrains Mono Variable", "JetBrains Mono Fallback"), so the kit's tokens.css already points at them: the app writes no
// font variable of its own.
//
// Install in the app (the script resolves them from the folder you run it in):
//   npm i @fontsource-variable/onest @fontsource-variable/jetbrains-mono
//   npm i -D @capsizecss/metrics
// Run from the app root, once, and commit the output (the numbers are generated, never hand-tuned):
//   node src/kit/scripts/font-fallbacks.mjs
// Options:
//   --css <file>     where to write the stylesheet        (default src/fonts.css)
//   --public <dir>   where to copy the two woff2 files    (default public/fonts)
//   --url <path>     the URL prefix those files are served from (default /fonts)
// Then import fonts.css in your CSS entry after tokens.css, and preload the two files in index.html (the script prints the
// two <link> lines).

import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";

const root = process.cwd();
const require = createRequire(join(root, "package.json"));
const argv = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};
const cssOut = resolve(root, opt("css", "src/fonts.css"));
const publicDir = resolve(root, opt("public", "public/fonts"));
const urlBase = opt("url", "/fonts").replace(/\/$/, "");

const need = (what, how) => {
  console.error(`font-fallbacks: ${what}\n  ${how}`);
  process.exit(1);
};
const load = (name) => {
  try {
    const m = require(`@capsizecss/metrics/${name}`);
    return m.default ?? m;
  } catch {
    return need(`cannot load the font metrics "${name}" from @capsizecss/metrics`, "Run: npm i -D @capsizecss/metrics");
  }
};
const packageDir = (pkg) => {
  try {
    return dirname(require.resolve(`${pkg}/package.json`));
  } catch {
    return need(`the package ${pkg} is not installed`, `Run: npm i ${pkg}`);
  }
};

const faces = [
  {
    family: "Onest Variable",
    fallback: "Onest Fallback",
    pkg: "@fontsource-variable/onest",
    file: "onest-latin-wght-normal.woff2",
    web: load("onest"),
    local: load("arial"),
    sources: ["Arial", "Helvetica", "Liberation Sans"],
  },
  {
    family: "JetBrains Mono Variable",
    fallback: "JetBrains Mono Fallback",
    pkg: "@fontsource-variable/jetbrains-mono",
    file: "jetbrains-mono-latin-wght-normal.woff2",
    web: load("jetBrainsMono"),
    local: load("courierNew"),
    sources: ["Courier New", "Liberation Mono"],
  },
];

const pct = (n) => `${(n * 100).toFixed(3)}%`;
const avg = (m) => m.xWidthAvg / m.unitsPerEm;
mkdirSync(publicDir, { recursive: true });

const blocks = [];
for (const f of faces) {
  const dir = packageDir(f.pkg);
  copyFileSync(join(dir, "files", f.file), join(publicDir, f.file));
  // The unicode-range and weight axis of the latin subset, read from the package's own stylesheet.
  const css = readFileSync(join(dir, "wght.css"), "utf8");
  const block = css.split("/* ").find((b) => b.startsWith(f.file.replace(".woff2", "")));
  const range = block?.match(/unicode-range:\s*([^;]+);/)?.[1];
  const weight = block?.match(/font-weight:\s*([^;]+);/)?.[1];
  if (!range || !weight) need(`no unicode-range or weight for ${f.file} in ${f.pkg}/wght.css`, "The package layout changed; update this script's parser.");
  blocks.push(`@font-face {
  font-family: "${f.family}";
  font-style: normal;
  font-display: optional;
  font-weight: ${weight};
  src: url("${urlBase}/${f.file}") format("woff2-variations");
  unicode-range: ${range};
}`);
  const size = avg(f.web) / avg(f.local);
  const per = (v) => Math.abs(v) / (f.web.unitsPerEm * size);
  blocks.push(`@font-face {
  font-family: "${f.fallback}";
  src: ${f.sources.map((s) => `local("${s}")`).join(", ")};
  size-adjust: ${pct(size)};
  ascent-override: ${pct(per(f.web.ascent))};
  descent-override: ${pct(per(f.web.descent))};
  line-gap-override: ${pct(per(f.web.lineGap))};
}`);
}

const out = `/* Generated by kit/scripts/font-fallbacks.mjs. Do not edit. Webfont faces (optional) and metric-matched local fallbacks. */\n${blocks.join("\n\n")}\n`;
mkdirSync(dirname(cssOut), { recursive: true });
writeFileSync(cssOut, out);
console.log(`wrote ${cssOut}\ncopied ${faces.map((f) => f.file).join(", ")} to ${publicDir}\n\nPreload them in index.html <head>:`);
for (const f of faces) console.log(`<link rel="preload" href="${urlBase}/${f.file}" as="font" type="font/woff2" crossorigin />`);
