# AGENTS.md

Project instructions for Codex. **`CLAUDE.md` remains the source of truth for
the site's detailed rules.** Keep this file concise; update it when Codex needs
a project-level reminder, and don't copy the full technical docs here.

## Start here

- Read [docs/HANDOFF.md](docs/HANDOFF.md) first for current status and **Next
  up**. It is a board, not a log: in the same commit as the work, starting or
  parking a task adds or changes one line, and finishing it deletes its line
  and appends one line to the "Finished" list in
  `docs/archive/handoff-history.md`. Never append a dated entry to HANDOFF;
  `node scripts/docs-check.js` enforces this.
- A live doc says what is true now. When a change replaces how something
  works, move the replaced text verbatim to `docs/archive/<doc>-history.md`
  in the same commit (CLAUDE.md, "Docs upkeep").
- Read [CLAUDE.md](CLAUDE.md) for the full rules of the house: copy, CSS,
  generated data, resume, games, deployment, and workflow.
- Read [docs/LESSONS.md](docs/LESSONS.md) before making changes; it records
  mistakes and fixes already paid for.
- Read the topic doc before changing that area. For games, read
  [docs/games.md](docs/games.md) first and follow its change-radius table.
  For local development and verification, use [docs/tooling.md](docs/tooling.md).

## Rules to keep in view

- Don't add dependencies, frameworks, build steps, or third-party/CDN
  scripts; nothing the browser loads may come from `node_modules`. The
  existing local-only `wrangler` dev dependency is an explicit exception;
  see `CLAUDE.md`.
- Use the semantic color, shape, type, and motion tokens. Preserve support
  across the site's theme and skin combinations; follow the game-art
  exceptions in `CLAUDE.md`.
- Don't change user-facing copy without a `[ph]` prefix, except for the
  documented DeetsMusic admin and DeetsBall demo exceptions.
- Don't hand-edit generated journal JSON, reword the resume, or edit vendored
  files without following the regeneration, resume-build, or re-vendoring
  procedures in `CLAUDE.md` and the relevant docs.
- Treat theme and skin IDs as persisted contracts. Follow the retirement and
  migration procedure before renaming one.
- Keep mocks, live transports, workers, and wire protocols aligned. In games,
  promote shared behavior to the right shared layer instead of copying it.
- Visual verification is Aditya's. After UI changes, check for load errors and
  DOM issues using the documented tooling, then hand off for his visual pass.
- Worker deploys require Aditya's explicit ask. Site changes deploy through
  the documented push workflow.

## Working tree

Don't overwrite or discard existing user changes. Keep each task's changes
scoped to the requested files, and report repo-document contradictions to
Aditya instead of silently choosing one source.
