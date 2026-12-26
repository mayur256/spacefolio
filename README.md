# spacefolio

A 3D portfolio where skills orbit as planets. Built with [Astro](https://astro.build), React Three Fiber and Tailwind CSS.

## How it's put together

- `src/pages/index.astro` is the page. Astro renders it to static HTML at build time.
- The 3D universe (`src/components/three/`) is a React island loaded with `client:only="react"`, since it needs WebGL in the browser.
- The hero text (`src/components/HeroSection.tsx`) is rendered to HTML at build time and hydrated with `client:load` for its animation and the scroll tracking.
- Both islands share one zustand store (`src/store/universeStore.ts`), so scrolling moves the camera and switches the scene.
- Text and skills live in `content/portfolio.json`.

## Getting started

```bash
pnpm install
pnpm dev       # http://localhost:4321
pnpm build     # output for Vercel in .vercel/output
pnpm preview
pnpm check     # type check
```

## Adding server code later

The site deploys with the `@astrojs/vercel` adapter, and every page is prerendered by default. To add a server route, such as an API endpoint or a contact form handler, create it under `src/pages` and opt it out of prerendering:

```ts
// src/pages/api/hello.ts
import type { APIRoute } from "astro";

export const prerender = false;

export const GET: APIRoute = () => Response.json({ ok: true });
```

That route then runs as a Vercel function while the rest of the site stays static. Astro Actions work the same way. Anything larger, like auth or a database, can live as its own service that the site calls.

Public environment variables must start with `PUBLIC_` (see `.env.example`).
