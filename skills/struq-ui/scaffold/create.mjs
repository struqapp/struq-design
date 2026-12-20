#!/usr/bin/env node
// struq-ui scaffold: create.mjs
// Makes a new app from the scaffold: a Vite, React, TypeScript and Tailwind app with the kit copied into src/kit, the
// desktop shell wired (list with inspector, right-click menus, keys, palette, undo), four sample screens on a sample
// "Taken" and "Projecten" domain, and the proof setup. The new app builds with no edits.
//
//   node <skill>/scaffold/create.mjs <target-dir> --name "<App name>"
//
// The target must not exist or must be empty. The app name is the workspace name shown at the top of the sidebar, the page
// title and the package name.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const kitDir = path.resolve(here, "../kit");

const args = process.argv.slice(2);
const nameAt = args.indexOf("--name");
const name = nameAt >= 0 ? args[nameAt + 1] : undefined;
const target = args.find((a, i) => !a.startsWith("--") && i !== nameAt + 1);

if (!target || !name) {
  console.error('usage: node create.mjs <target-dir> --name "<App name>"');
  process.exit(2);
}
const dest = path.resolve(process.cwd(), target);
if (existsSync(dest) && readdirSync(dest).length > 0) {
  console.error(`create: ${dest} is not empty`);
  process.exit(1);
}

const slug = name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "app";
const skip = new Set(["node_modules", "dist", "e2e", "test-results", ".tmp-e2e", "package-lock.json", "preview.log", "create.mjs"]);

mkdirSync(dest, { recursive: true });
cpSync(here, dest, { recursive: true, filter: (src) => !skip.has(path.basename(src)) });
// kit/native holds the React Native, SwiftUI and Compose kits: they are not web code and need react-native types, so a web app does not get them.
const nativeDir = path.join(kitDir, "native");
cpSync(kitDir, path.join(dest, "src/kit"), { recursive: true, filter: (src) => path.basename(src) !== "node_modules" && path.resolve(src) !== nativeDir });

// The specs belong in e2e/, where the proof run and playwright.config.ts look for them.
mkdirSync(path.join(dest, "e2e"), { recursive: true });
for (const spec of ["canon-proof.spec.ts", "canon-touch.spec.ts"]) cpSync(path.join(kitDir, spec), path.join(dest, "e2e", spec));
// The app is an ES module and @playwright/test is CommonJS: the specs run as CommonJS so their named imports resolve.
writeFileSync(path.join(dest, "e2e", "package.json"), "{\"type\":\"commonjs\"}\n");

const edit = (file, fn) => {
  const p = path.join(dest, file);
  writeFileSync(p, fn(readFileSync(p, "utf8")));
};
const must = (text, from, to) => {
  if (!text.includes(from)) throw new Error(`create: expected "${from}" in the scaffold`);
  return text.replaceAll(from, to);
};

// The kit sits in the app now: one path moves from ../kit to ./src/kit.
edit("vite.config.ts", (t) => must(t, 'new URL("../kit", import.meta.url)', 'new URL("./src/kit", import.meta.url)'));
edit("tsconfig.json", (t) => {
  let out = must(t, '"@kit/*": ["../kit/*"]', '"@kit/*": ["./src/kit/*"]');
  out = must(out, '"include": ["src", "vite.config.ts", "../kit/**/*.ts", "../kit/**/*.tsx"]', '"include": ["src", "vite.config.ts"]');
  return must(out, '"exclude": ["../kit/node_modules", "../kit/native"]', '"exclude": ["src/kit/node_modules"]');
});
edit("package.json", (t) => {
  const pkg = JSON.parse(t);
  pkg.name = slug;
  for (const [k, v] of Object.entries(pkg.scripts)) pkg.scripts[k] = v.replaceAll("../kit/", "src/kit/");
  pkg.scripts.check = "node src/kit/canon-check.mjs src";
  return `${JSON.stringify(pkg, null, 2)}\n`;
});
edit("index.html", (t) => must(t, "<title>App</title>", `<title>${name.replace(/</g, "&lt;")}</title>`));
edit("src/app/session.ts", (t) => must(t, '"Mijn app"', JSON.stringify(name)));

console.log(`Created ${name} in ${dest}\n`);
console.log("Next:");
console.log(`  1. cd ${path.relative(process.cwd(), dest) || "."}`);
console.log("  2. npm install");
console.log("  3. npm run dev");
console.log("\nThen read SCAFFOLD.md: it names the one folder (src/domain) to replace with your own domain.");
