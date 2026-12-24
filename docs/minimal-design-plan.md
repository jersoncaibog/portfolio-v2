# Minimal design plan

Branch: `minimal`, from `main`. Status: **built, not committed**.

Items marked **?** are open and get filled in as we decide.

## Goal

A very simple, minimalist and clean portfolio. The reference sets the visual style only; the content and wording are Jerson's own.

## Style taken from the reference

- One narrow centred column (660px) on a near-white page
- Rounded, thin-bordered cards; sections inside a card split by hairlines
- Plain sans throughout (the reference's serif headings are not used)
- Black, white and grey
- Lots of space, few words, icons only for skills
- One solid button and one outlined button

## Content

What exists today: 46 projects (6 featured), 2 roles, 1 degree, 18 featured skills, 4 awards, GitHub graph.

| Section | Proposal | Status |
|---|---|---|
| Nav | None: the page is short. The theme toggle sits in the corner of the first card | Decided |
| Intro | Photo, name, title, one headline, two buttons | Decided |
| Projects | 6 featured projects as image cards, link to all 46 | Decided |
| GitHub activity | Contribution graph of the last year, half a year on phones; hover or tap shows a day. In its own card | Decided |
| Experience | Prostrive BV role and ESSU degree, five short lines each | Decided |
| Technologies | The 18 featured technologies as flat, thin-bordered rounded tiles with grey icons that turn brand colour on hover; name shown on hover, keyboard focus and tap | Decided |
| Skills | 9 engineering skills as small bordered labels; total across all projects shown inside the box on hover, keyboard focus and tap | Decided |
| Contact | Text links below the cards: email, GitHub, LinkedIn (no phone) | Decided |

### Headline

"Engineer. Strategist. Building software end to end."

### Main buttons

- Connect: dropdown with email, GitHub, LinkedIn, and resume (on request by email until there is a file)

## Design

| Decision | Proposal | Status |
|---|---|---|
| Theme | Light by default, dark through a toggle in the first card | Decided |
| Fonts | One sans everywhere; headings stand out by size and weight | Decided |
| Accent colour | None; brand colours appear only on skill hover | Proposed |
| Project display | Two-column image cards: screenshot, name, one line | Decided |
| Motion | Hover states; sections arrive with a blur fade, staggered on page load and then on scroll; all off for reduced motion | Decided |

## Pages

- Home
- All projects (`/projects`)
- Project detail (`/work/[slug]`)

## Decisions

- The GitHub contribution graph is left out of this version.
- Sans headings instead of the reference's condensed serif.
- No About section: too much text.
- Content blurs out progressively at the bottom edge of the screen, on every page.
