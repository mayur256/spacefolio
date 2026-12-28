# spacefolio

The portfolio of Mayur Upadhayay, Technical Architect, drawn as a live system map. The whole site is an architecture diagram: you are the client, I'm the gateway, my projects and career are services, and my skills are the shared platform underneath. Simulated requests flow along the edges, and every node opens an inspector.

Built with [Astro](https://astro.build) and Tailwind CSS. The map is server-rendered HTML and SVG with about 4 KB of TypeScript (gzipped) on top; no framework runs in the browser.

## What's on the page

- **Hero + system map.** 13 nodes and 18 edges. Hover or focus a node to trace its connections; select it to open the inspector, which shows what it is, what it calls and what calls it, and lets you walk the graph from there. A trace log under the map prints each simulated request.
- **About** as a README, with the headline figures as service-level tiles.
- **Skills** as seven platform layers, each listing the services that depend on it.
- **Work** as a service catalog: each open-source project with its highlights, stack, dependencies and GitHub stars (read at build time).
- **Experience** as a release history, with education and certifications as build info.
- **Approach** as architecture decision records, and what I'm exploring as draft RFCs.
- **Contact** as a terminal, plus an optional form (see below).

## How it's put together

- `src/data/portfolio.ts` holds every word on the site. Roles have an optional `org` field; fill it in to show a company name.
- `src/data/system.ts` defines the map: the nodes, their positions in the wide (left-to-right) and narrow (top-to-bottom) layouts, the edges with a note on each, and the curve maths shared by the page and the traffic script.
- `src/components/map/SystemMap.astro` renders the map (HTML nodes over one SVG per layout) and the inspector dialog. CSS picks the layout for the screen.
- `src/scripts/system-map.ts` runs the tracing, the inspector and the simulated traffic. `src/scripts/site.ts` handles the nav, reveal on scroll, counters, the header and the contact form.

## Light and dark

The site follows the visitor's system setting, and the sun and moon button in the header switches it, remembered for later visits. Every colour is a token in `src/styles/global.css` with a light and a dark value (`light-dark()`), so a new colour goes in one place.

## Performance and accessibility

- The stylesheet is inlined into the HTML, and the two Latin font files are preloaded, so the first paint waits on one request. The first screen rises into place without fading, so the largest text counts as painted right away, and the map's traffic starts only once the page has loaded and the browser is idle.

- About 4 KB of JavaScript (gzipped). The traffic runs on one `requestAnimationFrame` loop that stops when the map is off screen or the tab is hidden, and slows down on Save-Data or low-core devices.
- A Pause traffic button sits above the map, and the choice is remembered. With `prefers-reduced-motion`, traffic starts paused and page animations are off.
- Without JavaScript the map still renders, and every node is a link to its section on the page.
- Nodes are real links in reading order, so the map works from the keyboard. The inspector is a modal dialog that returns focus to the node that opened it. Skip link, landmarks, visible focus and forced-colors support are included.

## SEO

Title, description, canonical link, Open Graph and Twitter cards (`public/og.png`), Person JSON-LD, `sitemap-index.xml`, `robots.txt`, a web manifest and icons, and a 404 page.

The site address is `https://mayur.fullstackendeavours.in`, set in `astro.config.mjs`. Set `PUBLIC_SITE_URL` to override it.

## Getting started

```bash
pnpm install
pnpm dev       # http://localhost:4321
pnpm build     # static output in dist/
pnpm preview
pnpm check     # type check
```

Environment variables are listed in `.env.example`. All are optional:

- `PUBLIC_SITE_URL`: the public address, for canonical links and the sitemap.
- `GITHUB_API_TOKEN`: raises the GitHub API limit for star counts at build time.
- `PUBLIC_FORMSPARK_URL`: a form endpoint. When set, the contact section shows a form that posts to it.

## Deploying

The site runs on Cloudflare Workers as static assets, from the `theme/system-map` branch. `wrangler.jsonc` holds the setup: the Worker name, the `dist/` folder, the custom 404 page and the `mayur.fullstackendeavours.in` custom domain. `public/_headers` adds security headers and long caching for hashed assets.

Workers Builds, connected to this repository, uses:

- Build command: `pnpm run build`
- Deploy command: `npx wrangler deploy`
- Production branch: `theme/system-map`

To deploy by hand: `pnpm build && npx wrangler deploy`.

If a push doesn't start a build, check that the Worker shows as connected to the repository under Settings > Build.

## Adding server code later

Every page is static today. To add a server route, such as an API endpoint or a contact form handler, run `pnpm astro add cloudflare`, then create the route under `src/pages` and opt it out of prerendering:

```ts
// src/pages/api/hello.ts
import type { APIRoute } from "astro";

export const prerender = false;

export const GET: APIRoute = () => Response.json({ ok: true });
```
