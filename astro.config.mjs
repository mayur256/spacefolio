// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";

// The public address of the site, used for canonical links, the sitemap and
// social previews. Override it with PUBLIC_SITE_URL, for example on a
// preview deployment.
const site =
  process.env.PUBLIC_SITE_URL || "https://mayur.fullstackendeavours.in";

// The site is fully static: `astro build` writes plain files to dist/, and
// Cloudflare serves them as Workers static assets (see wrangler.jsonc). No
// adapter is needed. To add a server route later (an API endpoint or a form
// handler), run `pnpm astro add cloudflare` and mark that route with
// `export const prerender = false;`.
export default defineConfig({
  site,
  output: "static",
  // Inline the stylesheet into the HTML, so the first paint waits on one
  // request instead of two.
  build: { inlineStylesheets: "always" },
  integrations: [sitemap({ filter: (page) => !page.includes("/404") })],
  vite: {
    plugins: [tailwindcss()],
  },
});
