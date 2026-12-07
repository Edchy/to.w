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
  // Astro 7's default ("jsx") drops the space between inline elements on separate lines; the pages
  // were written with it, so keep Astro 6's compression.
  compressHTML: true,
  // Read where the checkout runs, each time it runs: never written into the built files.
  // RESEND_API_KEY: the withdrawal page (/angra/) sends its e-mails through Resend, from tovewatte.se.
  env: {
    schema: {
      STRIPE_SECRET_KEY: envField.string({ context: "server", access: "secret", optional: true }),
      RESEND_API_KEY: envField.string({ context: "server", access: "secret", optional: true }),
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
