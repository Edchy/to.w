import { defineConfig } from "astro/config";
import netlify from "@astrojs/netlify";

// Static site; only routes with `export const prerender = false` (the checkout API) run on demand.
export default defineConfig({
  trailingSlash: "always",
  adapter: netlify(),
});
