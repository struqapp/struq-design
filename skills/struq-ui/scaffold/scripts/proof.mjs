// The app's proof run: the kit's canon-proof spec against the built app (vite preview).
//   npm run proof          the full matrix (every route, fixture, width and theme)
//   npm run proof:quick    a smoke pass: normal, loading and stale at 360 and 1280, both themes
//   extra arguments pass through to Playwright, for example: npm run proof -- --grep "layout shift"
// The spec is an app-neutral template; this app's screens live in proof.routes.json (CANON_ROUTES_FILE). A created app
// keeps its own copy of the spec in e2e/ (create.mjs puts it there); in the canon repo the spec is read from ../kit.
// Each Chrome worker needs roughly 0.7 GB. The worker count is free memory minus a 2 GB margin, divided by that, capped at
// half the CPU cores and at least 1, so a busy machine runs one browser and an idle one runs many. CANON_WORKERS overrides it.
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import { fileURLToPath } from "node:url";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const args = process.argv.slice(2);
const quick = args.includes("--quick");
const passThrough = args.filter((a) => a !== "--quick");

const freeGb = os.freemem() / 2 ** 30;
const auto = Math.max(1, Math.min(Math.floor(os.cpus().length / 2), Math.floor((freeGb - 2) / 0.7)));
const workers = Number(process.env.CANON_WORKERS ?? auto);

const created = existsSync(here("../src/kit"));
mkdirSync(here("../e2e"), { recursive: true });
if (!created) for (const spec of ["canon-proof.spec.ts", "canon-touch.spec.ts"]) copyFileSync(here(`../../kit/${spec}`), here(`../e2e/${spec}`));
// The app is an ES module and @playwright/test is CommonJS: the specs run as CommonJS so their named imports resolve.
if (!existsSync(here("../e2e/package.json"))) writeFileSync(here("../e2e/package.json"), "{\"type\":\"commonjs\"}\n");

const env = { ...process.env, CANON_WORKERS: String(workers), CANON_ROUTES_FILE: here("../proof.routes.json") };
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
