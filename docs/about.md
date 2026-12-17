---
status: designed
sources: []
updated: 2026-12-09
---
# About Me (`/about/`): a guided walkthrough

> **Designed 2026-12-09, nothing built yet.** The owner's picks are below. Each chapter's
> animation is **his to design from scratch**, one chapter at a time. Build what he describes,
> and don't pitch finished concepts. First step: he picks a chapter and describes its
> animation.

## What it is

"About Me" is a nav group today (Portfolio, Resume) with no page of its own. `/about/` becomes
that page: who he is, told as six full-screen chapters the visitor steps through. The group's
label links to it, the way DeetsMusic's label links to `/deetsmusic/`, and its menu becomes
**About · Portfolio · Resume**.

- **Resume doesn't change.** `/resume/` stays word for word, so the never-reword rule in
  [CLAUDE.md](../CLAUDE.md) holds and the PDF isn't rebuilt. It's only one tab of the group.
- **Portfolio doesn't change.** Portfolio stays the recruiter's page for projects. About is
  the person, with the career story as one chapter.

## His picks (chat, 2026-12-09)

| Question | His pick |
| --- | --- |
| Who it's for | Both recruiters and visitors, **person first**. The career thesis is a chapter, not the frame. |
| Shape | Story sections with a section nav, **done as a guided walkthrough** (his idea) |
| Walkthrough style | **Chapters you step through** (not the sprite-narrated, choose-your-path version) |
| Animations | **One unique animation per chapter, each designed from scratch by him** |
| The map | **States only**, no split between go-lives and other trips, and never cities |

## The six chapters

Each chapter shows readable text plus one interactive piece. The content comes from his
Career Knowledge Base docs (two Claude Docs he keeps), filtered by "What stays off" below. Every
line ships as a `[ph]` draft in `about/strings.js` for him to rewrite.

| # | Chapter | What it says | Its animation |
| --- | --- | --- | --- |
| 1 | Hi, I'm Deets | Who he is, San Jose, why he moved back to California; the generalist path (teaching, a hedge fund summer, Enigma, Epic, building) | his design, TBD |
| 2 | New bricks | His thesis: at Epic he knew the Lego bricks and the manual better than almost anyone, steered customers toward what was doable, and couldn't build. He wants to make new bricks. | his design, TBD |
| 3 | Filling gaps | Three times he stepped into a gap: Enigma (9 officers down to 4, revived to ~150 weekly and 300+ at peak), the Microbiology team (3, grown to 9), TS Fun | his design, TBD |
| 4 | How I work | Data model first (the MedGemma lesson), high energy, excited by clever solutions | his design, TBD |
| 5 | On the road | 25 on-site trips across the 14 places below | his design, TBD |
| 6 | Off the clock | SOTD and Movies with **live** counts from `songs.json` / `movies.json` (514 songs, 330 films on 2026-12-08), music production, art and photography, games | his design, TBD |

### Chapter 5's places (his marks, 2026-12-09)

13 states plus D.C., one set with no go-live/visit split: Arkansas, California, Florida,
Illinois, Iowa, Maryland, Massachusetts, Missouri, New York, Oklahoma, Rhode Island, Texas,
Wisconsin, Washington, D.C.

The 25 trips include on-site visits besides go-lives. Home and Portfolio say "17+ go-lives".
Keep both numbers true and don't mix them up.

## How the walkthrough works

- **One page underneath.** All six chapters are in the HTML from the start, stacked, with
  `scroll-snap` between them. Crawlers, JS-off readers and skimmers get the whole story; the
  text is stamped from `strings.js` like every page ([tooling.md](tooling.md) §2a).
- **Stepping.** Next/Back, the arrow keys, swipe, scroll, and progress dots. Each chapter has a
  hash (`/about/#bricks`) so a link can land on it.
- **An animation plays when its chapter arrives**, and settles on a final frame that reads on
  its own.
- **Reduced motion** (`prefers-reduced-motion`) shows every chapter's final frame with no
  motion. Design each final frame to stand alone.
- **Only for those who open it.** Nothing starts on Home or any other page. That's the lesson
  of the retired first-run walk ([archive/onboarding.md](archive/onboarding.md)), which ran
  uninvited.
- **Resume and Portfolio are always one click away**, in the page bar.
- **Looks:** tokens only (`themes.css`, `skin.css`), no hex and no hardcoded geometry. Every
  animation must hold up in all 18 theme × skin combos. CSS, SVG or canvas, no libraries.

## How we build it

1. **One chapter at a time.** He describes the animation in whatever form works: beats, a
   reference, a sketch, a recording.
2. **A standalone prototype per chapter**, run in the dev server, before anything touches the
   site. Iterate until it's right in a couple of his looks.
3. **Into `/about/`.** Once all six are done, wire the page in, on the `about-me` branch:
   - the About link in every page's nav block (the pre-paint head scripts don't change, so the
     CSP hash in `_headers` stays);
   - `sitemap.xml`, `llms.txt`, Home's JSON-LD `relatedLink`;
   - a section in `styles/main.css`, `about/strings.js` with `[ph]` copy, stamping and the page
     inventory ([pages.md](pages.md)) via the pre-commit hook.
4. **His visual pass**, then his word to merge.

## What stays off the page

The knowledge base is private notes. None of these go on the public page (his call to change):

- Names of customers, hospitals and colleagues. A city plus a date would identify a hospital,
  which is why chapter 5 shows states.
- Patient-safety incidents and other customer-side incidents.
- Epic's internals: org structure, internal tools and ticket counts.
- Job-search details: contact email, targets, priorities, recruiter feedback.
- Startup ideas and unannounced projects.
- "I don't read most of the code." Say it as "I lead with the data model and verify strictly."
