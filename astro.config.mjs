// @ts-check
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import vercel from "@astrojs/vercel";
import tailwindcss from "@tailwindcss/vite";

// The public address of the site, used for canonical links, the sitemap and
// social previews. Set PUBLIC_SITE_URL once there's a custom domain; on Vercel
// it falls back to the project's production address.
const site =
  process.env.PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:4321");

// Pages are prerendered to static HTML by default. To add a server route
// later (an API endpoint, a form handler or an Action), create it under
// src/pages and put `export const prerender = false;` at the top. The Vercel
// adapter then deploys just that route as a Vercel function.
export default defineConfig({
  site,
  output: "static",
  adapter: vercel(),
  integrations: [
    react(),
    sitemap({ filter: (page) => !page.includes("/404") }),
  ],
  vite: {
    plugins: [tailwindcss()],
    ssr: {
      // three's examples ship as untranspiled ESM; bundle them for SSR.
      noExternal: ["three"],
    },
  },
});
