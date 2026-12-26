# spacefolio

The portfolio of Mayur Upadhayay, Technical Architect, in the **quantum field** theme. The page sits on a live wave field, and everything on it starts in superposition: ghosted, offset copies of itself that collapse into one crisp state when you scroll to them or hover them.

Built with [Astro](https://astro.build), Tailwind CSS and a small hand-written WebGL shader (no 3D library on the page).

## What's on the page

- **The field.** A lattice of dots behind the page. Each dot's size is the probability density of a wavefunction made of a few interfering waves, its colour is the phase, and it wobbles along the phase. Your pointer "measures" the field: near it the interference collapses into one still, warm wave packet. A click or tap sends a measurement ripple.
- **A story told by the field.** Each section has its own state, and the field eases between them as you scroll: a rich superposition behind the hero, a standing orbital pattern behind the skills, double-slit fringes behind the work, calm long waves behind the experience, and a single definite state of concentric rings at the contact section.
- **Hero** with a name whose letters collapse into place, and a role line that sits in a superposition of every role before one is "measured", over and over.
- **About** with count-up figures shown as measured values.
- **Skills as energy levels.** Each skill group is a level, with a dot for each tool, and the levels crowd together as the energy rises, like a real spectrum. Open a level to see the tools.
- **Work**: open-source projects as cards that converge out of two ghost outlines, with a phase ring and spotlight on hover, and case-note dialogs. GitHub star counts are read at build time.
- **Experience** as a worldline that fills in as you scroll, each role a measured event.
- **Approach**: how I work, and open questions I'm exploring.
- **Contact** links, plus an optional form (see below).

## How it's put together

- `src/data/portfolio.ts` holds every word on the site. Roles have an optional `org` field; fill it in to show a company name.
- `src/pages/index.astro` is the page. Astro renders every section to static HTML at build time, so the content is there for search engines and for visitors without JavaScript.
- `src/lib/field/` is the wave field: `shader.ts` is the GLSL, and `index.ts` runs it with plain WebGL and holds one state per section (`fieldStates`). It loads in its own small chunk once the page is idle.
- `src/components/quantum/` has the superposition pieces: `Superposed.astro` (ghosted headings), `StateCard.astro` (cards with ghost outlines and a phase ring) and `Eyebrow.astro` (section labels in ket notation).
- `src/scripts/site.ts` tracks the section in view (that drives the field), collapses things as they're observed, and runs the roles, energy levels, counters, header, dialogs and pointer effects.

## Performance and accessibility

- The page ships about 4 KB of JavaScript (gzipped), plus about 4 KB for the field once the page is idle. No React or three.js loads on the page.
- The whole field is one full-screen shader pass. Weak or software GPUs, low-memory devices and Save-Data get a lighter tier: no glow layer, pixel ratio 1 and 30 frames a second. On any device the resolution drops further if frames run slow, and the field pauses while the tab is hidden.
- Without WebGL, or if the GPU context is lost, a CSS interference pattern shows instead and everything else works.
- With `prefers-reduced-motion`, the field draws one still frame per section, nothing starts in superposition, and page animations and pointer effects are off.
- Skip link, landmarks, visible focus, keyboard-operable energy levels and dialogs, labelled icon links, ghost copies hidden from screen readers, and the canvas hidden from them too.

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
