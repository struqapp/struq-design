// The app's proof run: the kit's canon-proof spec against the built app (vite preview). Started by scripts/proof.mjs, which
// sets the worker count from free memory. Default import: Node loads this config as native ESM.
import pw from "@playwright/test";

const { defineConfig } = pw;

const port = Number(process.env.CANON_PORT ?? 5210);
process.env.CANON_BASE_URL ??= `http://localhost:${port}`;

export default defineConfig({
  testDir: "e2e",
  testMatch: /canon-(proof|touch)\.spec\.ts$/,
  outputDir: "test-results",
  fullyParallel: true,
  workers: Number(process.env.CANON_WORKERS ?? 1),
  // One retry absorbs a cold-start timing blip; a real defect fails twice.
  retries: 1,
  reporter: [["line"]],
  use: { channel: "chrome" },
  webServer: {
    command: `npx vite preview --port ${port} --strictPort --bypass-lock`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
