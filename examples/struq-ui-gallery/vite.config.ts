// struq-ui gallery: vite.config.ts
// The kit lives outside this app (../../skills/struq-ui/kit), so two things are wired here: bare imports from kit files are
// re-resolved against this app's node_modules, and theme-boot.js is inlined into index.html before first paint (D-022).

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";

const root = fileURLToPath(new URL(".", import.meta.url));
const kit = fileURLToPath(new URL("../../skills/struq-ui/kit", import.meta.url));

function kitResolve(): Plugin {
  return {
    name: "kit-resolve",
    enforce: "pre",
    async resolveId(source, importer, options) {
      if (!importer || !importer.replaceAll("\\", "/").startsWith(kit.replaceAll("\\", "/"))) return null;
      if (source.startsWith(".") || source.startsWith("/") || /^[a-zA-Z]:/.test(source)) return null;
      return this.resolve(source, `${root}index.html`, { ...options, skipSelf: true });
    },
  };
}

function inlineThemeBoot(): Plugin {
  return {
    name: "inline-theme-boot",
    transformIndexHtml: {
      order: "pre",
      handler: (html) => html.replace("<!--theme-boot-->", () => `<script>${readFileSync(`${kit}/theme-boot.js`, "utf8")}</script>`),
    },
  };
}

export default defineConfig({
  plugins: [kitResolve(), inlineThemeBoot(), react(), tailwindcss()],
  resolve: { alias: { "@kit": kit } },
  server: { fs: { allow: [root, kit, `${kit}/..`] } },
});
