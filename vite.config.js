import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { geminiMiddleware } from "./server/gemini.js";

import { handoutMiddleware } from "./server/handout.js";
import { readingMiddleware } from "./server/reading.js";

export default defineConfig(({ mode }) => {
  // Serve the private endpoint alongside the app in local dev and preview.
  const env = { ...loadEnv(mode, process.cwd(), ["GEMINI_", "NIMBLE_", "WEBROUTER_", "BLOB_"]), ...process.env };
  const install = (server) => { 
    server.middlewares.use(handoutMiddleware(env));
    server.middlewares.use(readingMiddleware(env));
    server.middlewares.use(geminiMiddleware(env));
  };
  return {
    plugins: [react(), { name: "gemini-navigation", configureServer: install, configurePreviewServer: install }],
    resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  };
});
