// @ts-check
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import vercel from "@astrojs/vercel";
import tailwindcss from "@tailwindcss/vite";

// Pages are prerendered to static HTML by default. To add a server route
// later (an API endpoint, a form handler or an Action), create it under
// src/pages and put `export const prerender = false;` at the top. The Vercel
// adapter then deploys just that route as a Vercel function.
export default defineConfig({
  output: "static",
  adapter: vercel(),
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
    ssr: {
      // three's examples ship as untranspiled ESM; bundle them for SSR.
      noExternal: ["three"],
    },
  },
});
