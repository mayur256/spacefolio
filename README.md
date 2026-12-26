# spacefolio

The portfolio of Mayur Upadhayay, Technical Architect. A one-page site set in a small universe: the skills are a solar system you can explore, and the camera moves through space as you scroll.

Built with [Astro](https://astro.build), React Three Fiber and Tailwind CSS.

## What's on the page

- **Hero** with an animated name, a rotating role line and a living star rendered in a custom GLSL shader.
- **About** with count-up figures and a marquee of tools.
- **Skills as a solar system.** Each planet is a skill group, with a moon for every tool. Hover or tap a planet (or pick a group from the list) and the camera flies to it. Esc or "Back to the whole system" returns.
- **Work**: open-source projects with tilt and spotlight cards and case-note dialogs. GitHub star counts are read at build time.
- **Experience** timeline that fills in as you scroll, with education and certifications.
- **Approach**: how I work and what I'm exploring.
- **Contact** links, plus an optional form (see below).

## How it's put together

- `src/data/portfolio.ts` holds every word on the site. Roles have an optional `org` field; fill it in to show a company name.
- `src/pages/index.astro` is the page. Astro renders the sections to static HTML at build time, so the content is there for search engines and for visitors without JavaScript.
- `src/components/universe/` is the 3D scene. `UniverseIsland.tsx` is a small `client:only` island that checks for WebGL, picks a quality level, and loads three.js and the scene in their own chunk once the page is idle.
- `src/components/SkillExplorer.tsx` is the list beside the planets. It hydrates when it scrolls into view.
- `src/lib/universe-store.ts` is one zustand store shared by both islands and by `src/scripts/site.ts`, which tracks the section in view (that drives the camera), reveals content on scroll, and handles the header, dialogs and pointer effects.

## Performance and accessibility

- The page ships about 50 KB of JavaScript (gzipped) up front. three.js and the scene (about 215 KB gzipped) load after the page is idle.
- Weak or software GPUs, low-memory devices and Save-Data get a lighter scene: fewer stars, no nebula or moons, no antialiasing, pixel ratio 1. A performance monitor drops the resolution further if frames slow down.
- Without WebGL, or if the scene fails or the GPU context is lost, the painted CSS sky shows instead and the skills list still works.
- With `prefers-reduced-motion`, the scene renders only on change, orbits stop, the camera cuts instead of gliding, and page animations, the marquee and pointer effects are off.
- Skip link, landmarks, visible focus, keyboard-operable skill list and dialogs, labelled icon links, and the 3D canvas hidden from screen readers.

## SEO

Title, description, canonical link, Open Graph and Twitter cards (`public/og.png`), Person JSON-LD, `sitemap-index.xml`, `robots.txt`, a web manifest and icons, and a 404 page.

The site address comes from `PUBLIC_SITE_URL`, or on Vercel from the production domain. Set `PUBLIC_SITE_URL` once there's a custom domain.

## Getting started

```bash
pnpm install
pnpm dev       # http://localhost:4321
pnpm build     # output for Vercel in .vercel/output
pnpm preview
pnpm check     # type check
```

Environment variables are listed in `.env.example`. All are optional:

- `PUBLIC_SITE_URL`: the public address, for canonical links and the sitemap.
- `GITHUB_API_TOKEN`: raises the GitHub API limit for star counts at build time.
- `PUBLIC_FORMSPARK_URL`: a form endpoint. When set, the contact section shows a form that posts to it.

## Deploying

Import the repository on Vercel with the Astro framework preset. No settings are needed.

## Adding server code later

Every page is prerendered by default. To add a server route, such as an API endpoint or a contact form handler, create it under `src/pages` and opt it out of prerendering:

```ts
// src/pages/api/hello.ts
import type { APIRoute } from "astro";

export const prerender = false;

export const GET: APIRoute = () => Response.json({ ok: true });
```

That route then runs as a Vercel function while the rest of the site stays static.
