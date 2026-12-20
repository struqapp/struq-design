// Runs the kit's proof specs against the built gallery, as fast as the machine allows.
//   npm run proof          the full matrix (every route, fixture, width and theme)
//   npm run proof:quick    a smoke pass: normal, loading and stale at 360 and 1280, both themes
//   extra arguments pass through to Playwright, for example: npm run proof -- --grep "layout shift"
// Each Chrome worker needs roughly 0.7 GB. The worker count is free memory minus a 2 GB margin, divided by that,
// capped at half the CPU cores and at least 1, so a busy machine runs one browser and an idle one runs many.
// CANON_WORKERS overrides it.
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync } from "node:fs";
import os from "node:os";
import { fileURLToPath } from "node:url";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const args = process.argv.slice(2);
const quick = args.includes("--quick");
const passThrough = args.filter((a) => a !== "--quick");

const freeGb = os.freemem() / 2 ** 30;
const auto = Math.max(1, Math.min(Math.floor(os.cpus().length / 2), Math.floor((freeGb - 2) / 0.7)));
const workers = Number(process.env.CANON_WORKERS ?? auto);

mkdirSync(here("../.tmp-e2e"), { recursive: true });
for (const spec of ["canon-proof.spec.ts", "canon-touch.spec.ts"]) copyFileSync(here(`../../../skills/struq-ui/kit/${spec}`), here(`../.tmp-e2e/${spec}`));

// The specs are app-neutral templates; the gallery's screens and labels live in proof.routes.json (CANON_ROUTES_FILE).
const env = { ...process.env, CANON_WORKERS: String(workers), CANON_ROUTES_FILE: here("proof.routes.json") };
if (quick) {
  env.CANON_FIXTURES ??= "normal,loading,stale";
  env.CANON_WIDTHS ??= "360,1280";
}

console.log(`proof: ${quick ? "quick" : "full"} run, ${workers} worker${workers === 1 ? "" : "s"} (${freeGb.toFixed(1)} GB free)`);
// Node runs the CLIs directly, with no shell between, so arguments such as a --grep with "|" arrive intact.
const build = spawnSync(process.execPath, [here("../node_modules/vite/bin/vite.js"), "build"], { stdio: "inherit", cwd: here("..") });
if (build.status !== 0) process.exit(build.status ?? 1);
const run = spawnSync(process.execPath, [here("../node_modules/@playwright/test/cli.js"), "test", ...passThrough], { stdio: "inherit", cwd: here(".."), env });
process.exit(run.status ?? 1);
