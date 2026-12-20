// struq-ui kit: env.ts
// One place that knows whether the app runs in development (D-011 limits and D-013 registry throw only there).
// Vite sets import.meta.env.DEV; other bundlers fall back to NODE_ENV.

type ViteEnv = { DEV?: boolean };

function detect(): boolean {
  const viteEnv = (import.meta as unknown as { env?: ViteEnv }).env;
  if (viteEnv && typeof viteEnv.DEV === "boolean") return viteEnv.DEV;
  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  return proc?.env?.NODE_ENV !== "production";
}

export const isDev: boolean = detect();
