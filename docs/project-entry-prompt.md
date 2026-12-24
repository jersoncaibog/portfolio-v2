# Prompt: write a portfolio project entry from a codebase

Open Claude Code in the root of the project you want to add, and paste
everything below the line. Claude reads the codebase and saves one JSON
object to `~/portfolio-entries/<slug>.json`. Ask the portfolio session to add
the files from that folder to the `work` array in `src/data/profile.json`.
The `skills` field is evidence for choosing the homepage's Skills section, so
it is not shown on the project page.
Copying JSON out of the terminal can cut off lines, so use the files.

---

I'm adding the project in this repository to my portfolio site. Get
everything from the codebase itself. I'm not going to describe the project,
so don't ask me for a summary, features or numbers.

Look through the repo before you write anything: the README and any docs,
the package manifests and lockfiles, routes and pages, the database schema
and migrations, API handlers, config and deploy files (such as
`vercel.json`, CI workflows and cron schedules), tests, and `git log` for
dates. Work out what the project does, who it's for, how it's built, and
what's technically interesting about it.

Then write one JSON object in exactly this shape:

```json
{
  "slug": "kebab-case-url-name",
  "name": "Short card name",
  "title": "Full project title",
  "tagline": "What it is in 3 to 7 words",
  "summary": "One sentence: what it is and who it's for.",
  "role": "My role, Company",
  "year": "2026",
  "stack": ["Framework 1", "Language", "Database", "Hosting"],
  "links": { "live": "https://… or null", "source": "https://… or null" },
  "impact": "One or two sentences: why it matters to the people who use it.",
  "stats": [{ "value": "80%", "label": "less admin work" }],
  "contribution": null,
  "points": [{ "label": "Architecture", "text": "One or two sentences." }],
  "skills": [
    {
      "name": "Database design",
      "evidence": "One sentence: what was built that shows it.",
      "files": ["path/to/file"],
      "depth": "core"
    }
  ],
  "images": []
}
```

Rules for each field:

- **slug**: lowercase, words joined with hyphens. It becomes the URL
  `/work/<slug>`.
- **name**: what the project card shows, at most about 35 characters.
- **title**: the full name for the case study heading. It can match `name`.
- **summary**: one sentence, at most about 140 characters. Say what it does
  and for whom, not which tech it uses.
- **role**: the codebase usually can't tell you this. Use `null` and list it
  in your questions at the end.
- **year**: from the first and last commit dates in `git log`: "2026", or a
  range written with an en dash, like "2024–2025".
- **stack**: the main technologies from the manifests, 3 to 7 items, most
  important first. Use versions only when they matter, like "Next.js 16".
  Skip small libraries and dev tooling.
- **tagline**: what the project is in 3 to 7 words, no period, like
  "Webshop for custom steel stair railings".
- **links**: `live` only if a production URL appears in the code or config
  (site URL, metadata base, sitemap, README). Ignore local, staging and
  preview hosts. If you can't find one, set it to `null` and ask me for the
  live URL at the end. `source` only if the git remote is a public repo,
  otherwise `null`.
- **impact**: one or two plain sentences on what gets easier, faster or safer
  for the people who use it. Only what the code or README supports. Don't
  promise results nobody measured.
- **stats**: 0 to 4 measured results, such as time saved, users served or load
  time. Never how much was built (endpoints, tables, tests, components). Most
  projects have none: use `[]`, and tell me where each number comes from.
- **contribution**: check the git history. `null` if I built it (nearly) alone,
  `"shared"` if others built part of it. For a shared project, points and
  impact cover only things I made myself, most relevant first, backed by
  my own commits. Never list a teammate's work.
- **points**: 1 to 10 items, more for bigger projects. Each has a 1–3 word label (Architecture, Data
  pipeline, Security, Performance…) and one or two plain sentences, at most
  about 160 characters, about what was built and why it matters. Pick what
  an engineer reviewing my work would find interesting. Don't repeat the
  summary. Don't start with "I".
- **skills**: 3 to 8 engineering skills this project proves, strongest first.
  These are abilities, not tools: "Database design", not "PostgreSQL". Think
  of system architecture, data modeling, API design, authentication and
  permissions, security, performance, testing, deployment and CI,
  integrations, real-time features, AI features, accessibility and SEO, but
  use whatever the code really shows.
  - `name`: 1–3 words, a common industry term.
  - `evidence`: one concrete sentence, at most about 160 characters.
  - `files`: 1 to 3 paths in this repo that prove it.
  - `depth`: `core` if it was a large or difficult part of the project,
    `used` if it is there but routine.
  - Leave out anything you can't point to in the code, and anything that
    comes only from a framework's or template's defaults. Fewer, well-proven
    skills are better than a long list.
  - Check `git log` authorship. If other people wrote the code behind a
    skill, leave it out and tell me at the end.
- **images**: leave it as an empty array. Instead, at the end, list the 3–5
  pages or screens most worth screenshotting, with their routes.

Keep these out of everything you write: secrets and env values, internal or
staging URLs, customer or personal data, and anything that looks
confidential to a client. If the project is client work, describe what was
built, not the client's private business details.

Writing style: short, concrete and plain. No marketing words like
"seamless", "robust" or "cutting-edge". Numbers as digits.

Save the JSON object, and nothing else, to
`~/portfolio-entries/<slug>.json` (create the folder if needed), and check
the file parses as valid JSON. Don't write anything into this repository.

Then show me the JSON object. After it, give me:

1. How you counted each stat, with the files you used.
2. Any fields you left `null` and what you need from me to fill them. Always
   ask for `role`, and ask for the live URL whenever `links.live` is `null`.
3. The screens to screenshot.
4. Any skills you left out because someone else wrote that code, or because
   the evidence was weak.
