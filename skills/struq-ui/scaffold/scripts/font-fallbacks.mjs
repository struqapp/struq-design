// The app's font setup is the kit's own script, run from the app root. Run: npm run fonts. The output (src/fonts.css and
// public/fonts) is committed; see kit/scripts/font-fallbacks.mjs for what it writes (D-094, D-246, D-256).
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const kit = existsSync(here("../src/kit")) ? here("../src/kit") : here("../../kit");
const run = spawnSync(process.execPath, [`${kit}/scripts/font-fallbacks.mjs`, ...process.argv.slice(2)], { stdio: "inherit", cwd: here("..") });
process.exit(run.status ?? 1);
