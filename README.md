# Deets.Solutions

**Status:** live at [deets.solutions](https://deets.solutions) · **Platform:** static site on Cloudflare Pages — no framework, no build step, no dependencies

My personal website — a hand-built static site. Plain HTML/CSS/JS: no
framework, no build step, no runtime dependencies. It doubles as a hub
for recruiters (portfolio + resume) and for friends (the journals).

The home page is that hub: a header bar with name and
Resume / GitHub / LinkedIn links over live section cards that show each
tab's count and latest entry.

## The tabs

- **SOTD** — a Song-of-the-Day journal, scraped from a Discord channel by
  [DeetsDiscordBot](https://github.com/deets-137/DeetsDiscordBot) and rendered as a sortable, filterable,
  searchable card grid with album art and 30-second previews.
- **Movies** — my Letterboxd film log: posters, star ratings, likes,
  rewatches, and reviews, with the same controls. Rewatches can be grouped
  per film or fanned out one card per sitting.
- **DeetsMusic** — the page for DeetsMusic, my music app: downloads and
  release notes, a web demo, and feedback boards, backed by the
  DeetsSupport worker. See [docs/support.md](docs/support.md).
- **DeetsRadio** — shared listening rooms: one person plays, everyone
  hears it in sync, with a queue, chat, and browsing the rest of the site
  while the room keeps playing. Live against a Cloudflare Worker; `?mock`
  is the dev opt-out. Retiring, not maintained: DeetsMusic Rooms is set to
  replace it ([docs/rooms-web.md](docs/rooms-web.md)). See [docs/radio.md](docs/radio.md).
- **League** — live League of Legends stats for me and friends, served by
  the [DeetsLeague](https://github.com/deets-137/DeetsLeague) Cloudflare Worker (Riot API proxy +
  match database); champion and augment art comes from Riot's public CDNs.
  Retiring, not maintained, and out of the nav (linked from Portfolio).
- **DeetsBall demo** — a team's players, and a Shotgun draft demo (a host
  screen for a TV, a GM page for phones). A demo, not the product. See
  [docs/ball.md](docs/ball.md).
- **DeetsHealth demo** — the DeetsHealth console's shell build in a frame,
  with a role picker standing in for a login. `deetshealth/demo/app/` is a
  build copy from the DeetsHealth repo.
- **DeetsCities** — a real-time hex-settlement board game in the spirit of
  the classic (no trademarks anywhere), 3–6 players around a shared table
  plus spectators. Live multiplayer against a Cloudflare Worker;
  `cities/?mock` still runs the real rules engine in-page against bot
  seats as a dev tool. Desktop only. See
  [docs/cities.md](docs/cities.md).
- **DeetsMahjong** — Hong Kong mahjong, locked to four seats, with
  seating dice, a wall-break roll, claim windows, and HK half-spread
  faan scoring. Live multiplayer against a Cloudflare Worker;
  `mahjong/?mock` still runs the real rules engine in-page against bot
  seats as a dev tool. See [docs/mahjong.md](docs/mahjong.md).
- **DeetsPoker** — no-limit Texas hold'em as a cash game, 2–12 seats:
  fixed buy-in, real chip denominations at the betting line, side pots,
  busts and re-buys, sit-outs that keep your stack on the felt, and
  host-added bots in three difficulty tiers. Live multiplayer against a
  Cloudflare Worker; `poker/?mock` runs the same rules engine in-page as
  a dev tool. Out of the Games menu; linked from Portfolio and Profile.
  See [docs/poker.md](docs/poker.md).
- **Portfolio** — a portfolio of projects, hand-written cards.
- **Resume** — the resume rendered in the site's design system, with a
  downloadable two-page PDF that is printed from the page itself.

## Appearance

Every page has a two-axis appearance system, picked from the Vibe menu in the
header and remembered per visitor:

- **Theme** (color): Lilac, Green, Sepia, Moonlight, Black & Yellow, Black & Red
- **Skin** (shape, type, motion): Press, Ocean, Cyber

Any theme pairs with any skin — 18 combinations, driven entirely by CSS
tokens. Nothing in the site's styles hardcodes a color or a geometry value.

First visits (no saved choice) follow the OS light/dark preference on both
axes, landing on Lilac × Press in light or Black & Red × Ocean in dark.

## Structure

```
index.html            home hub (hero bar + live section cards via js/home.js)
sotd/                 Song of the Day (page + generated songs.json)
movies/               Movie log (page + generated movies.json)
deetsmusic/           DeetsMusic page, its admin screens, and the web demo
                      (demo/app/ is a build copy; talks to DeetsSupport)
ball/                 DeetsBall demo pages (talks to the DeetsBall demo worker)
deetshealth/          DeetsHealth demo (demo/app/ is a build copy)
radio/                DeetsRadio listening rooms (talks to the DeetsRadio worker)
league/               League of Legends stats (talks to the DeetsLeague worker)
games/                the shared game foundation (table shell, transport,
                      seat colors, the worker's DO base) — docs/games.md
cities/               DeetsCities board game (talks to the DeetsCities worker)
mahjong/              DeetsMahjong (talks to the DeetsMahjong worker)
poker/                DeetsPoker (worker in the sibling ../DeetsPoker repo)
profile/              your account's home — name + color (docs/accounts.md)
auth/                 sign-in landing pad (talks to the DeetsAccounts worker)
privacy/              privacy policy (the OAuth consent screen links here)
portfolio/            project portfolio
resume/               resume page + downloadable PDF (generated, see below)
styles/               token tiers (palette → themes → skin), then
                      chrome.css (shared, every page) + main.css (per-tab)
                      + table.css (games) — docs/css-split.md
js/controls.js        settings menu
js/account.js         sign-in chrome + the profile state (docs/accounts.md)
js/toast.js           shared toast host (docs/ui.md, "Toasts")
assets/fonts/         bundled faces (SIL OFL)
docs/                 tech docs (see below); docs/archive/ holds retired work
                      and each doc's history
scripts/              dev server and dev driver, docs check, string stamps,
                      resume PDF rebuild, and more (docs/tooling.md)
```

The journal data (`songs.json`, `movies.json`) is generated by tools in the
[DeetsDiscordBot](https://github.com/deets-137/DeetsDiscordBot) repo and committed here; the site is served
completely flat.

`resume/index.html` is the resume's source of truth — its print stylesheet
is the PDF layout. After editing the resume content, run
`powershell -File scripts/build-resume-pdf.ps1` to stamp the updated-on
date and regenerate `resume/AdityaSundaram_Resume.pdf` (headless Edge),
then commit both. Movie posters come from [TMDB](https://www.themoviedb.org/)
(URLs only — this site uses the TMDB API but is not endorsed or certified
by TMDB).

## Docs

Start at [docs/HANDOFF.md](docs/HANDOFF.md) for where things stand. The
full map of docs by topic is in [CLAUDE.md](CLAUDE.md), "Docs map". The
main ones:

- [docs/tooling.md](docs/tooling.md) — the dev server, the dev driver,
  checks, and debugging.
- [docs/architecture.md](docs/architecture.md) — the theme×skin token
  system, page/card anatomy, the toolbar kit, and per-tab details.
- [docs/ui.md](docs/ui.md) — the Vibe appearance picker and interactive chrome.
- [docs/data.md](docs/data.md) — how the journal JSONs are generated and
  refreshed (DeetsDiscordBot, Letterboxd exports, TMDB posters).
- [docs/league.md](docs/league.md) — the League tab: worker architecture,
  data model, rate-limit guardrails, and what the Riot API can and can't
  reveal.
- [docs/support.md](docs/support.md) — the DeetsMusic page and its
  DeetsSupport worker: downloads, release notes, boards, the admin screens.
- [docs/ball.md](docs/ball.md) — DeetsBall's demo pages: a team's players,
  and the Shotgun draft demo (host screen + GM phone page). A demo, not
  the product.
- [docs/games.md](docs/games.md) — the shared game foundation: wire
  protocol, the table shell, the Durable Object base, and how to add a
  game. Read this first for anything game-related.
- [docs/bots.md](docs/bots.md) — how the games play themselves: where a
  bot's brain lives, the `botAct` contract, each game's decision order
  and scoring, the difficulty tiers, and how they were measured.
- [docs/bets.md](docs/bets.md) — DeetsBets: bets against the engine and
  private side bets between players, for cities and mahjong.
- [docs/cities.md](docs/cities.md) — the DeetsCities board game: rules
  engine, board data, wire protocol, the bento layout, the identity /
  disconnect-grace / rejoin rules, and what's still unbuilt.
- [docs/mahjong.md](docs/mahjong.md) — DeetsMahjong: the HK rules
  engine, faan table, claim windows, hidden-info wire protocol, the
  identity / disconnect-grace / rejoin rules, and what's still unbuilt.
- [docs/poker.md](docs/poker.md) — DeetsPoker: the hold'em engine, the
  chip ladder, the Winnings ledger, stepping away (sit-out, the ante to
  return, the three re-join modes), and the phase-2 worker's to-do list.
- [docs/stats.md](docs/stats.md) — game stats (accounts phase 2):
  standings, what each engine already counts and what it doesn't, the
  results pipeline and D1 schema. **Live since 2026-07-29** — the schema,
  `/ingest`, `/me/stats`, and `/me/export` all ship in DeetsAccounts.

## Run locally

```
npm run dev
```

`scripts/dev.js` runs `wrangler pages dev` (the one dev-only dependency)
behind a small proxy on the first free port from 8787, and prints the
address. `?mock` on a game, Radio or the DeetsMusic page runs it against an
in-page mock of its worker. Details: [docs/tooling.md](docs/tooling.md).

## Deploy

Cloudflare Pages, wired to this repo — push and it deploys.

`_headers` at the root sets `max-age=0, must-revalidate` on each directory
that holds CSS or JS (one rule per directory), overriding Pages' four-hour default so a deploy can't pair fresh HTML
with a stale stylesheet in a returning visitor's browser.

## License

[MIT](LICENSE). Fonts under `assets/fonts/` carry their own licenses — see
[assets/fonts/NOTICE.txt](assets/fonts/NOTICE.txt).
