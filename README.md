# Portfolio — Devang Saklani

Personal portfolio site for Devang Saklani, a software engineer. All content (about, experience,
projects and writing) lives in Markdown files in this repo, and the site builds fully static.

🔗 Live: [saklani.dev](https://saklani.dev)

## Stack

- [Astro](https://astro.build/) — static site framework
- [TypeScript](https://www.typescriptlang.org/)
- [Tailwind CSS v4](https://tailwindcss.com/) (theme lives in `src/css/global.css`)
- [PostHog](https://posthog.com/) — product analytics
- [Motion](https://motion.dev/) — animation library

## Getting started

Requires **Node.js 22.x, 22.23.4 or newer** (see `.nvmrc`) and [pnpm](https://pnpm.io/).

```sh
# 1. install pnpm if you don't have it
npm install -g pnpm

# 2. install dependencies
pnpm install

# 3. create your local env file (see "Environment variables" below)
cp .env.example .env

# 4. start the dev server at http://localhost:4321
pnpm dev
```

## Environment variables

None are required to build. `.env.example` lists the PostHog and site URL variables, but those
values are currently hardcoded (in `src/components/Posthog.astro` and `astro.config.mjs`).

## Commands

All commands are run from the project root:

| Command        | Action                                         |
| :------------- | :--------------------------------------------- |
| `pnpm dev`     | Start the local dev server at `localhost:4321` |
| `pnpm build`   | Build the production site to `./dist/`         |
| `pnpm preview` | Preview the production build locally           |
| `pnpm test`    | Check the 404 tic-tac-toe AI can't be beaten   |
| `pnpm astro …` | Run Astro CLI commands (`astro check`, etc.)   |

## Project structure

```text
public/            static assets (fonts, favicons, OG images, robots.txt)
src/
├── assets/        images processed by Astro
├── components/    reusable UI (Project, Job, Blog, DitherBg, HoverPreview, Posthog)
├── content/       all site content as Markdown (see "Content" below)
├── css/           global styles + Tailwind theme
├── icons/         inline SVG icon components
├── layouts/       Layout.astro — the shared HTML shell + <head> metadata
├── pages/         routes — index.astro (home) and 404.astro
├── sections/      page sections (Header, About, Experience, Projects, Writing, Footer, Game)
└── content.config.ts  frontmatter schemas for the content collections
```

## Content

Everything lives in `src/content/`:

| Path                    | What                                                                                        |
| :---------------------- | :------------------------------------------------------------------------------------------ |
| `home.md`               | name, subtitle, description and social links (frontmatter); body is the About text          |
| `experience/NN-name.md` | one job per file: `title`, `role`, `period`, `link`, `tech`; body is the description        |
| `projects/NN-name.md`   | one project per file: `title`, `link`, `tech`, `image`, `imageAlt`; body is the description |
| `writing/NN-name.md`    | one post per file: `title`, `year`, `link`, `image`, `imageAlt`                             |

Entries are ordered by filename, so the `NN-` prefix sets the order. Images sit next to the
Markdown and are referenced relatively (`image: ./call-assist.webp`); Astro optimizes them.
Frontmatter is validated by the schemas in `src/content.config.ts`, so a typo fails the build.

### Hover previews

Links in the About text show a preview card on hover or keyboard focus. Use the Markdown link
title:

```md
[Simple](https://simple.dev/ "Text shown in the card")
[Devang Saklani](https://example.com "/previews/devang.jpg | Optional caption")
```

A title that starts with an image path shows the image (put files in `public/previews/`).

## Color modes

The sun/moon button steps through dark, dark with color, light, and light with color. The choice is saved as
`theme` in localStorage and set on `<html>` as `data-theme` plus `data-color`. The wave colors
(`--c1` to `--c3`) and the hover color (`--accent`) are in `src/css/global.css`.

## Easter egg

The clock in the footer (and a link on the 404 page) opens a full-window shooter: the open-source
DOOM engine (Chocolate Doom, compiled to WebAssembly) running [Freedoom](https://freedoom.github.io). 🎮

- `src/pages/doom.astro` is the game page: loader, engine start-up, touch controls. `Game.astro` opens it.
- `game/pack.mjs` cuts `game/freedoom1.wad.gz` into one file per level, so levels download as they're reached.
  Astro runs it automatically; the output (`public/doom/levels/`) isn't committed.
- To serve original DOOM, put a `doom1.wad` or `doom.wad` you're licensed to distribute in `game/` and build.
  `*.wad` is gitignored: those files are copyrighted.
- `public/doom/source/` holds the engine's patch, build script and licenses, as the GPL requires.
