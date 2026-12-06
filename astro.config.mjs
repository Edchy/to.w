import { defineConfig, envField } from "astro/config";
import netlify from "@astrojs/netlify";
import sitemap from "@astrojs/sitemap";

// Static site; only routes with `export const prerender = false` (the checkout API) run on demand.
// The Netlify adapter is for builds only: in dev its edge-function emulator fails to start
// (it passes Deno a flag the installed Deno rejects), and the dev server serves the API without it.
const isDev = process.argv.includes("dev");

// Not for search engines: the checkout's return pages and the tools.
const unlisted = ["/kassa/", "/penna/"];

export default defineConfig({
  site: "https://tovewatte.se",
  trailingSlash: "always",
  // Read where the checkout runs, each time it runs: never written into the built files.
  // SMTP_USER/SMTP_PASS: the Gmail address and its app password that the withdrawal page (/angra/) sends from.
  env: {
    schema: {
      STRIPE_SECRET_KEY: envField.string({ context: "server", access: "secret", optional: true }),
      SMTP_USER: envField.string({ context: "server", access: "secret", optional: true }),
      SMTP_PASS: envField.string({ context: "server", access: "secret", optional: true }),
    },
  },
  integrations: [sitemap({ filter: (page) => !unlisted.some((path) => new URL(page).pathname.startsWith(path)) })],
  // Addresses of the site before this one, so old links and search results still land somewhere.
  redirects: {
    "/kurser/": "/workshop/",
    "/kurser/tack/": "/workshop/",
    "/smycken/glimpse/": "/smycken/",
    "/v2/": "/",
  },
  adapter: isDev ? undefined : netlify(),
});
