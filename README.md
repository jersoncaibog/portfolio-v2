# Jerson Caibog — Portfolio

Personal portfolio site: profile, skills, experience and 46 projects with case studies.

**Live:** [jersoncaibog.vercel.app](https://jersoncaibog.vercel.app)

## Stack

- [Next.js 16](https://nextjs.org) (App Router, static pages plus one chat route) with React 19 and TypeScript
- Tailwind CSS v4, with design tokens in `src/app/globals.css`
- Geist and Geist Mono via `next/font`
- [simple-icons](https://simpleicons.org) for the skill logos
- Hosted on Vercel, deployed on every push to `main`

## Pages

| Route | What it shows |
|---|---|
| `/` | Hero, about, skills, experience and education, and the featured projects |
| `/projects` | Every project, sortable by relevance or date (`?sort=date`) |
| `/work/<slug>` | Case study: links, image gallery, role, stack, the result and what was built |

## Editing content

All content lives in one file: [`src/data/profile.json`](src/data/profile.json). The pages read it through [`src/lib/profile.ts`](src/lib/profile.ts), which also defines the `Work` type.

### Projects

Each entry in `work` becomes a card, a row in `/projects` and a case study page. The fields are:

- `slug`, `name`, `title`, `tagline` (a few words, shown on cards), `summary`, `role`, `year`, `org`
- `stack`: the full stack on the case study. The projects list shows the logos of its first items.
- `links`: `live`, `source`, and optionally `admin` and a `document` (label and href, for example a PDF)
- `impact`: why it matters to the people who use it. `stats`: `{ value, label }` measured results only, not counts of what was built. `points`: `{ label, text }` highlights. `contribution`: `"shared"` for team projects, where points list only my own work.
- `images`: `{ src, alt, caption? }`. The first image is the thumbnail.
- `featured: true` puts a project on the homepage. Without any, the first 6 are shown.

The order of the `work` array is the relevance order. It drives the `/projects` list, the homepage cards and the "Next project" link. Date sorting puts the newest year first and keeps that order within a year.

`org` is the badge next to the year: `Prostrive BV`, `ESSU`, `Freelance` or `Personal project`. Freelance entries leave the client's name out.

### Images

Put project images in `public/work/<slug>/` as WebP (at most 1920px wide) and list them in the project's `images`. When replacing an image under the same file name, clear `.next/cache/images` so the dev server stops serving the old one.

### Adding a project from another codebase

[`docs/project-entry-prompt.md`](docs/project-entry-prompt.md) is a prompt for a Claude session opened in the project's own repository. It reads the codebase and saves a ready-made `work` entry to `~/portfolio-entries/<slug>.json`, which can then be added to `profile.json`.

## ATLAS

The icon at the bottom right opens ATLAS: a 3D character visitors can ask about Jerson. They type a question and ATLAS says the answer out loud, with captions while it speaks ([`src/lib/voice-session.ts`](src/lib/voice-session.ts)). Speaking uses [Kokoro 82M](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) with the voice "Heart" (Apache 2.0), run on the server in [`src/app/api/voice/route.ts`](src/app/api/voice/route.ts). [`scripts/get-voice.mjs`](scripts/get-voice.mjs) fetches its files (92 MB, not in git) before each build and dev start. If the voice is unavailable, the browser's own voice is used. The answers come from Claude Haiku 5.5 through [`src/app/api/chat/route.ts`](src/app/api/chat/route.ts), which knows only what is in `profile.json` (without the phone number and references). The instructions are in [`src/lib/atlas-prompt.ts`](src/lib/atlas-prompt.ts). It has no tools and no link to the real ATLAS.

It needs an `ANTHROPIC_API_KEY`. The monthly cap is set on that key's workspace, not in the code:

1. In the Claude Console, create a workspace for this site only.
2. Under Spend limits, set that workspace's monthly spend limit to $10.
3. Create an API key in that workspace. Add it to `.env.local` and to the Vercel project's environment variables.

When the cap is reached, or without a key, ATLAS points visitors to email. Each visitor can ask 30 questions per 10 minutes.

On a visitor's first page load, ATLAS pops up with a spoken welcome that Claude Sonnet 5.6 writes on the spot ([`src/app/api/welcome/route.ts`](src/app/api/welcome/route.ts)), then shrinks into its button. After that it only shows itself for 5 seconds, without speaking. Clicking it keeps it open. The welcome uses the same key and monthly cap as the answers. Browsers that block sound until the first click get it as text first, and it is spoken on that click.

What ATLAS says without Claude, such as when it is busy, is in [`src/lib/voice-lines.ts`](src/lib/voice-lines.ts), and so is the first sentence of the welcome. These lines are recorded in `public/voice/`, so they play at once. After changing one, run `node --experimental-strip-types scripts/record-lines.mjs` with the dev server on.

## Development

```bash
npm install
npm run dev     # http://localhost:3000
npm run lint
npm run build   # production build; every page is prerendered
```

The homepage's GitHub section reads the public contribution calendar from the GitHub profile and refreshes it daily. It needs no token. Private work is counted only while "Include private contributions on my profile" is on in GitHub. If GitHub can't be read, the section is left out. The number of repositories is not public, so it is set by hand in `profile.json` (`githubRepositories`).

This project uses Next.js 16, which has breaking changes from earlier versions. See [`AGENTS.md`](AGENTS.md) and the bundled docs in `node_modules/next/dist/docs/` before changing framework code.
