#!/usr/bin/env node
// struq-ui kit: canon-check.selftest.mjs
// Proves the `unsafe-danger` rule (D-217, D-267, D-275) with failing and clean samples: node canon-check.selftest.mjs
// The counts in the message come from the sample names (fail-*, clean-*), so adding a sample never leaves the wording wrong.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const check = fileURLToPath(new URL("./canon-check.mjs", import.meta.url));
const dir = mkdtempSync(join(tmpdir(), "canon-selftest-"));

const samples = {
  // Fails: a danger action that declares neither heavy nor safe.
  "fail-bare.tsx": [`import type { Action } from "@kit/components";`, `export const del: Action<Item> = { id: "del", label: "Item verwijderen", glyph: "delete", danger: true, run: (t) => remove(t) };`],
  // Fails: a nested `safe:` (a toast's own option) is not the action's own key, so it hides nothing.
  "fail-nested.tsx": [`import type { Action } from "@kit/components";`, `export const del: Action<Item> = { id: "del", label: "Item verwijderen", glyph: "delete", danger: true, notice: { safe: "undo", heavy: false }, run: (t) => remove(t) };`],
  // Clean: heavy, safe undo and safe hold each declare how the action is safe.
  "clean-heavy.tsx": [`import type { Action } from "@kit/components";`, `export const a: Action<Item> = { id: "a", label: "Item verwijderen", glyph: "delete", danger: true, heavy: (t) => ({ title: "Weg?", consequence: "Weg.", confirmLabel: "Verwijderen" }), run: (t) => remove(t) };`],
  "clean-undo.tsx": [`import type { Action } from "@kit/components";`, `export const a: Action<Item> = { id: "a", label: "Item verwijderen", glyph: "delete", danger: true, safe: "undo", run: (t) => ({ message: "Weg", undo: () => put(t) }) };`],
  "clean-hold.tsx": [`import type { Action } from "@kit/components";`, `export const a: Action<Item> = { id: "a", label: "Item verwijderen", glyph: "delete", danger: true, safe: "hold", run: (t) => remove(t) };`],
  // Clean: the kit's own type line, a toast whose nested action button has a run, and a menu item in a file with no Action.
  "clean-type.ts": [`export interface Action<T> { danger?: boolean; heavy?(t: readonly T[]): unknown; safe?: "undo" | "hold"; run(t: readonly T[]): void; }`],
  "clean-toast.tsx": [`import type { Action } from "@kit/components";`, `const toast = { reason: "failure", danger: true, action: { label: "Opnieuw", run: retry } };`],
  // Clean: a hand-written menu item whose run hands over to runAction, which routes a danger action through the takeover itself.
  "clean-delegate.tsx": [`import { runAction, type Action } from "@kit/components";`, `export const item = { id: "del", label: "Item verwijderen", glyph: "delete", danger: true, run: () => runAction(del, [row]) };`],
  "clean-menu.tsx": [`export const items = [{ id: "del", label: "Weg", glyph: "delete", danger: true, run: () => undefined }];`],
};
for (const [name, lines] of Object.entries(samples)) writeFileSync(join(dir, name), lines.join("\n") + "\n");

const out = spawnSync(process.execPath, [check, dir, "--json"], { encoding: "utf8" });
rmSync(dir, { recursive: true, force: true });
let findings;
try {
  const j = JSON.parse(out.stdout);
  findings = j.failing;
} catch {
  console.error("canon-check.selftest: could not read the check's JSON output\n" + out.stdout + out.stderr);
  process.exit(1);
}
const hits = findings.filter((f) => f.rule === "unsafe-danger").map((f) => f.file.split(/[\\/]/).pop());
const names = Object.keys(samples);
const failing = names.filter((n) => n.startsWith("fail-")).sort();
const clean = names.filter((n) => n.startsWith("clean-"));
const ok = JSON.stringify([...hits].sort()) === JSON.stringify(failing);
console.log(ok ? `canon-check.selftest: unsafe-danger flags the ${failing.length} failing samples and passes the ${clean.length} clean ones` : `canon-check.selftest: FAILED, flagged ${JSON.stringify(hits)}, expected ${JSON.stringify(failing)}`);
process.exit(ok ? 0 : 1);
