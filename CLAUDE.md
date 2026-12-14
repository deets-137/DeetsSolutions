# CLAUDE.md

Personal static site (deets.solutions). No build step — plain HTML/CSS/JS
served flat.

## Never

- **Never add a dependency.** No npm, bundlers, frameworks, or CDN scripts.
  One dev-only exception (his call, 2026-10-06): `wrangler` as a local
  devDependency, for the local server (`npm run dev` → `scripts/dev.js`).
  `package.json` and its lockfile are gitignored, so they never reach Pages.
  Nothing the browser loads may come from `node_modules`.
- **Never write a hex code or hardcoded geometry into a site rule.** Use the
  semantic tokens from `themes.css` (color) and `skin.css` (shape/type/motion).
  If the value has no token, add a role to the right tier. Every component
  must survive all 18 theme×skin combos. Game art carve-outs are the only
  exception (`--pk*`, `--mj*`, cities' fixed board palette).
- **Never edit a string that lacks a `[ph]` prefix.** Those are Aditya's
  words. See "Copy" below.
- **Never hand-edit `sotd/songs.json` or `movies/movies.json`.** Generated in
  the sibling [DeetsDiscordBot](https://github.com/deets-137/DeetsDiscordBot) repo — regenerate instead (docs/data.md).
- **Never reword `resume/index.html`.** It mirrors his master resume
  word-for-word, plain hyphens (no em dashes). Phone and email stay off the
  site. After any edit: `powershell -File scripts/build-resume-pdf.ps1`,
  commit both.
- **Never edit a vendored file without re-vendoring.** See "Games" below.
- **Never rename a theme or skin id without a `RETIRED` entry.** The id is a
  contract with every visitor's `localStorage`. Add old → new to `RETIRED` in
  `controls.js` **and** to the mirrored `R` map in every pre-paint head
  script (22 pages, `404.html` included), or everyone who picked that option
  silently loses it. Those scripts stay byte-identical, and any change to them
  means a new hash in `_headers`' CSP (its comment has the command). Full
  procedure: [architecture.md](docs/architecture.md), "Renaming a theme or
  skin id".

## Docs map

**Cold start: [docs/HANDOFF.md](docs/HANDOFF.md)** — where things stand
and **Next up**. When asked "what's next", answer from it. **It is a board,
not a log: replace, never append.** In the same commit as the work: starting
or parking work adds or changes one line; finishing it **deletes** its line
and appends one line (date, what, the commit's subject line) to the "Finished" list at the end
of [handoff-history.md](docs/archive/handoff-history.md). Never add a dated
entry to HANDOFF itself. docs-check enforces it (150 lines max, no dated entries, no SHIPPED /
MERGED / LIVE / DONE in Next up). The old log is
[docs/archive/handoff-history.md](docs/archive/handoff-history.md).

Start at [README.md](README.md). One line per doc, no status here: each
doc's status (`live`, `built`, `designed`, `project`, `parked`, `idea`,
`foundation`, `sop`, `archived`) is in its front matter, and where things stand is in
HANDOFF. **Lessons already paid for: [docs/LESSONS.md](docs/LESSONS.md).**

| Topic | Doc |
| --- | --- |
| Dev server, dev driver (curl a real tab), dev trace, mock controls, checks, debugging | **[tooling.md](docs/tooling.md)** |
| Every page side by side: nav tile, what holds its first frame, scripts, fetches, stamps (generated) | [pages.md](docs/pages.md) |
| Site structure, tokens, chrome, deploy + caching | [architecture.md](docs/architecture.md), [ui.md](docs/ui.md), [css-split.md](docs/css-split.md) |
| Porting DeetsMusic's UI (settings panel, pop motion, look schedule) | [ui-direction.md](docs/ui-direction.md) |
| **Anything game-related — read FIRST** | **[games.md](docs/games.md)** |
| **Designing a NEW game** | **[design-language.md](docs/design-language.md)** |
| Per-game | [cities.md](docs/cities.md), [mahjong.md](docs/mahjong.md), [poker.md](docs/poker.md) |
| Real-time games (DeetsDoom, parked) | [realtime.md](docs/realtime.md) |
| Retired work (DeetsTanks, the old skins, the first-run walk) and each doc's dated history (`<doc>-history.md`), kept for debugging | [docs/archive/](docs/archive/) |
| Bot brains + difficulty tiers | [bots.md](docs/bots.md) |
| DeetsBets (bets in cities and mahjong; an idea) | [bets.md](docs/bets.md) |
| Other tabs (Radio and League are retiring, not maintained) | [league.md](docs/league.md), [radio.md](docs/radio.md), [youtube.md](docs/youtube.md), [spotify.md](docs/spotify.md), [data.md](docs/data.md) |
| Accounts + game stats | [accounts.md](docs/accounts.md), [accounts-setup.md](docs/accounts-setup.md), [stats.md](docs/stats.md) |
| DeetsMusic page (`deetsmusic/`): status, installs, releases, boards | [support.md](docs/support.md) |
| DeetsBall's demo pages (`ball/`, `ball/draft/`): a demo, not the product | [ball.md](docs/ball.md) |
| DeetsMusic page's product pass (shipped 2026-10-06, archived) | [archive/deetsmusic-page-pass.md](docs/archive/deetsmusic-page-pass.md) |
| DeetsMusic web demo (`deetsmusic/demo/app/` is a build copy — never hand-edit) | DeetsMusic repo `docs/features/WEB-DEMO.md` |
| DeetsHealth demo (`deetshealth/demo/app/` is a build copy — never hand-edit) | DeetsHealth repo `docs/ops/PUBLIC-DEMO.md` §11; [architecture.md](docs/architecture.md) |
| A Status row for DeetsMusic's rooms worker | [rooms-status.md](docs/rooms-status.md) |
| **DeetsMusic Rooms on the site** (the Radio tab rebuilt) | **[rooms-web.md](docs/rooms-web.md)** |
| Cloudflare free-tier costs; SOTD × Bluesky; resume usage numbers | [free-tier.md](docs/free-tier.md), [bluesky.md](docs/bluesky.md), [usage-numbers.md](docs/usage-numbers.md) |

**Docs upkeep.** A new doc starts with front matter (`status`, `sources`,
`updated`). When you change a doc against its code, bump `updated`.
`node scripts/docs-check.js` must report 0 facts before a docs commit. Its
"stale?" warnings mean re-read the doc against the newer code.

**A live doc says what is true now; history goes to the archive as it is
replaced** (his call, 2026-12-13: history is for debugging and coming back).
- When a change replaces how something works or reverses a decision, move
  the replaced text **verbatim** to `docs/archive/<doc>-history.md` in the
  same commit, under `## YYYY-MM-DD: <what changed>`, ending with one line
  naming the commit or reason that replaced it. Append only; never edit what
  is there. A new history file starts with front matter (`status: archived`).
- The live doc keeps each decision as it stands, with "(his call, date)" and
  a one-line why. The debate, dead ends and "first we tried" go to the
  archive. No "uncommitted", "not merged", "on branch", "not published" or
  "UPDATE <date>" in a live doc: docs-check warns on them.
- A whole retired feature: its doc moves to `docs/archive/<name>.md` with a
  RETIRED note on top (like `tanks.md`).
- Where else a record goes: a rule learned the hard way that binds future
  work → [LESSONS.md](docs/LESSONS.md). What was done and why, his calls
  quoted → the commit message.

## CSS

Split by audience ([css-split.md](docs/css-split.md)). Put a new rule in the
narrowest file that needs it.

- `styles/chrome.css` — loaded FIRST by every page; carries the token
  `@import`s plus everything shared (frame, header/nav, settings menu,
  `.page-bar`, `.sotd__bar`, the `tb-` toolbar kit, toasts, focus ring,
  `.account-btn`, `.prose`).
- `styles/main.css` — one section per non-game tab. **No imports of its own**
  — never link it without chrome.
- Games never link `main.css`: `chrome.css` → `table.css` → `<game>/<game>.css`.
- `.page-bar` (Home, Resume, Portfolio and others) mirrors the journals' `.sotd__bar`
  geometry — keep the two in sync.
- **One card look.** Every card's fill, keyline, corner, shadow and blur come
  from one selector list in `chrome.css`, "Card material". Never write those
  properties into a card's own rule. A new kind of card is added to that list
  **and** to `main.css` §Ocean sand edges, or it has no fill under Ocean's
  Sand edges ([css-split.md](docs/css-split.md)).
- `_headers` (repo root) holds CSS/JS to `max-age=0, must-revalidate`,
  overriding Cloudflare Pages' 4-hour asset default. Without it a deploy
  serves fresh HTML against a stale stylesheet. Don't lengthen it without
  versioned asset URLs to go with it ([architecture.md](docs/architecture.md),
  "Local dev & deploy").

## Duplication: deliberate in journals, forbidden in games

- **Journals each carry their own toolbar/popover kit** — `sotd.js`,
  `movies.js`, `league/league.js`, `radio/radio.js` — and `ball/ball.js`
  (DeetsBall's demo copied it from `movies.js`). That keeps them
  self-contained, so a fix to that machinery in one **must be mirrored in the
  others**.
- **Games share `games/table.js`** and must not start another copy.
- `js/toast.js` is shared chrome like `controls.js` — one copy per page
  ([ui.md](docs/ui.md), "Toasts").

## Games

**Read the "Change radius" table in [games.md](docs/games.md) before editing
anything game-related.** Most mistakes here are correct code in the wrong
file: one level too low and it duplicates into the next game, one too high
and it changes a game nobody asked you to touch. When two games need the same
thing, **promote it, don't copy it** — the turn timer and the `--gseat`
accent were each written twice before being promoted, and a bug rode along in
the duplication.

- **Shared:** `games/table.js` (browser shell), `games/table-do.js` (the
  Durable Object base), `games/transport.js`, `games/colors.js`,
  `games/stage.js` (phase seams + waves), `games/seating.js` (the seating
  roll's board), `styles/table.css`.
- **Vendored VERBATIM** into each worker repo: `table-do.js`, `colors.js`, and
  that game's `engine.js` (+ `cities/board-data.js`). The mock and the worker
  must run byte-identical copies.
- Every `engine.js` is pure and DOM-free; `node <game>/engine.js` runs its
  self-checks.
- Shell-rendered nodes use the `gt-` prefix; a game's CSS must never restyle
  them. Seat colors are the shared `--gseat-0..5` contract, **not** part of a
  game's art carve-out.
- **A bot's brain lives in that game's `engine.js`** — never in a mock, never
  in a worker's `src/index.js`, so the two cannot drift. Difficulty is a
  per-bot **tier** from the engine's `BOT_TIER_LIST`, set by the host on
  `addBot`. Read [bots.md](docs/bots.md) before tuning anything.
- **Mocks do NOT model disconnects** (no grace window, no bot takeover, no
  reconnect), so rejoin behavior can only be tested live.

Per-game invariants worth knowing before you touch them:

- **Poker** (live on `../DeetsPoker`; the mock is `?mock` like every other
  game): money is integer
  cents, and every bet must split into the table's chip ladder (full all-ins
  excepted). Hole cards and the actor's options ride only `you`. A bot is
  always **host-added and never inherited** — the three `rejoin` modes decide
  what *leaving* costs, not who takes the seat. Poker's bot is also the one
  that may **not read the table**: unlike cities' and mahjong's, its own
  action would leak a peek, so it sees only its own hole cards and the board
  ([bots.md](docs/bots.md)). See [poker.md](docs/poker.md), "Stepping away".
- **Mahjong**: hidden info — hands, the drawn tile, and per-seat claim options
  ride only each connection's `you`. Tile art is per-VIEWER (localStorage,
  never on the wire); templates come from `scripts/build-mahjong-tiles.py`.
- **Cities**: art ships as geometric placeholders under
  `assets/sprites/cities/` until he draws it.

## Copy

Every user-facing string lives in that page's `strings.js` — never inline in
the page's JS. **Claude may only add `[ph]`-prefixed placeholders.** An
un-prefixed entry is Aditya's and is off-limits; section comments mark lines
he dictated in chat.

The text inside a `[data-s]` node in a page's HTML is a **stamped copy** of its
`strings.js` value, for crawlers that run no JS (`scripts/stamp-strings.js`,
[tooling.md](docs/tooling.md) §2a). Never edit it there: edit `strings.js`, and the
pre-commit hook restamps.

**One exception (his call, 2026-11-01): the DeetsMusic admin pages** (`deetsmusic/admin/`, the
owner-only screens, their strings in `deetsmusic/strings.js`). Claude writes their strings
plainly, with no `[ph]`. Only the owner reads them. He edits one when he wants to.

| Page | State of his pass |
| --- | --- |
| Radio | Done — handwritten throughout |
| Mahjong | Done — he cleared every remaining `[ph]` at once (chat, 2026-11-04); zero `[ph]` left |
| Cities | Done — he cleared every remaining `[ph]` at once (chat, 2026-10-28); zero `[ph]` left |
| Poker | Done — three passes (2026-08-03, 2026-08-04 ×2); zero `[ph]` left |
| DeetsMusic | Done — whole-page pass 2026-09-14 in chat (filter/sort included), the board-thread strings 2026-09-15 (thread page, comments, moderation menu), and the poll strings 2026-09-15. The product pass-1 block (Features, Demos, Requirements and trust; 2026-10-06) approved in chat the same day, alt texts included; the install row's *Download Directly* / *Windows Store* are his words (2026-12-02); zero `[ph]` left |
| DeetsBall demo (`ball/`) | No `[ph]` needed (his call, 2026-11-25): Claude writes `ball/strings.js` plainly |
| DeetsHealth demo (`deetshealth/demo/`) | Done — the drafts approved as written after his visual pass (chat, 2026-12-02); zero `[ph]` left |
| Settings panel (shared chrome) | Copy lives in the `S` table in `js/controls.js`, not a `strings.js`. Labels reused from DeetsMusic need no `[ph]` (his call, 2026-09-15); only new site-only wording does |

The blank album cover (`assets/sprites/radio/cover-blank.svg`) is his
hand-drawn sprite: keep the path, never redraw it.

## Backends

Sibling Cloudflare Worker repos, each deployed with `npx wrangler deploy`.

| Worker | Host | Notes |
| --- | --- | --- |
| [DeetsLeague](https://github.com/deets-137/DeetsLeague) | `api.deets.solutions` | Riot proxy behind a 100-req/2-min key |
| [DeetsRadio](https://github.com/deets-137/DeetsRadio) | `radio-api.deets.solutions` | one DO per listening room |
| DeetsCities | `cities-api.deets.solutions` | |
| DeetsMahjong | `mahjong-api.deets.solutions` | |
| DeetsAccounts | `id.deets.solutions` | private repo; sole owner of the D1 |
| DeetsPoker | `poker-api.deets.solutions` | private repo; secrets set 2026-08-03 (rotated across all five workers) |
| DeetsSupport | `support.deets.solutions` + `music-api.deets.solutions` | **worker live 2026-09-11, page shipped 2026-09-14** — [support.md](docs/support.md). Owner routes (`/admin/*`) need `SESSION_SECRET` (shared with DeetsAccounts) + `OWNER_UID`, both set. Two custom-domain routes on one worker: the boards' JSON API on `support.`, and DeetsMusic's host on `music-api.` (`/token`, `/signin`, `/update/` installers from R2). The page lives at `deets.solutions/deetsmusic/`, never on `support.` |
| DeetsBall (`worker/`) | `ball-api.deets.solutions` | **demo only**, live 2026-11-25: the draft demo's JS worker (`deetsball-draft`, two DOs; a room closes 1 h after it is made). Not the Rust backend DeetsBall's design calls for — [ball.md](docs/ball.md) |

- **All Riot traffic must flow through the worker's `riotFetch`** (call ledger
  + guardrails). Never call Riot or spend key budget from the browser.
  Champion/augment art comes from Data Dragon / Community Dragon directly.
- Wire protocols are contract: the live transport, the in-page mock, and the
  worker must keep speaking them verbatim.

## Workflow

**Visual verification is Aditya's.** After UI changes, confirm the page loads
cleanly (console, DOM counts), then hand off — he tests look-and-feel himself
at http://localhost:8787 (`.claude/launch.json` → `deets-site`). To drive a
page yourself, use the dev driver's curl API ([tooling.md](docs/tooling.md)),
not pasted harnesses in the Chrome tool. Don't drive
extended click-through sessions unless asked; if you do interact, restore any
localStorage state you changed (view/sort/filter) first.
