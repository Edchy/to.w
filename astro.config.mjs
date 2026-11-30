import { defineConfig } from "astro/config";
import netlify from "@astrojs/netlify";

// Static site; only routes with `export const prerender = false` (the checkout API) run on demand.
// The Netlify adapter is for builds only: in dev its edge-function emulator fails to start
// (it passes Deno a flag the installed Deno rejects), and the dev server serves the API without it.
const isDev = process.argv.includes("dev");

export default defineConfig({
  trailingSlash: "always",
  adapter: isDev ? undefined : netlify(),
});
