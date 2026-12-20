// The gallery's font setup is the kit's own script, run from the gallery root (D-094, D-246). Run: npm run fonts.
// The output (src/fonts.css and public/fonts) is committed; see skill/kit/scripts/font-fallbacks.mjs for what it writes.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const run = spawnSync(process.execPath, [here("../../../skills/struq-ui/kit/scripts/font-fallbacks.mjs"), ...process.argv.slice(2)], { stdio: "inherit", cwd: here("..") });
process.exit(run.status ?? 1);
