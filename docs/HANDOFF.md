---
status: sop
sources: []
updated: 2026-12-26
---
# Deets.Solutions — Handoff

> **A board, not a log.** It says where things stand now, what's next, and what waits on
> him. Rewrite it; never append a dated entry. When work finishes, **delete its line** and
> append one line (date, what, the commit's subject line) to "Finished" at the end of
> [archive/handoff-history.md](archive/handoff-history.md). When work starts or parks, add or
> change one line here in the same commit. `node scripts/docs-check.js` fails if this file
> passes 150 lines, or if a Next up line says SHIPPED, MERGED, LIVE or DONE. The same file
> holds the old log (2026-07 to 2026-12-13).

## Now

The static site uses Cloudflare Pages and separate Workers. It includes the journals,
DeetsMusic and its admin, Cities, Mahjong, unlisted Poker, Portfolio, Resume and the
DeetsHealth demo. See Parked for retired projects.

Rules of the house: [CLAUDE.md](../CLAUDE.md). Run, ship, gotchas: [tooling.md](tooling.md)
§1, §7, §8. Lessons already paid for: [LESSONS.md](LESSONS.md).

## Next up

Top first. One line each: what, the first step, the doc.

- **DeetsParty rooms.** Confirm player identity across tabs and room privacy with Aditya, then build the anonymous lobby. [Room flow](ideas/party-room.md)

- **DeetsParty polish.** Review the player and host screens with Aditya. Start with Dev · Simulate full game in the [playground](http://localhost:8787/party-dev/). [party.md](party.md)

- **DeetsParty.** Revamp and harden the game rules. Start with scoring, ties, bet limits and payouts, then extend the engine checks. [party.md](party.md)

- **Music Publishing, Owners and counts.** Set up the first browser, pin its public key in the app and Worker, then migrate D1 before the Worker rollout. See [support](support.md#signed-announcements).

0. **Fit each page to the wide layout (82rem+).** Home is built (content grows into the
   space; the shared `.shelf`). Next, his pick: the DeetsMusic page (still on its old width),
   then the games' side panels. First step: his look at Home. [architecture.md](architecture.md),
   "Home"
1. **Catch the Cities and Poker workers up on `games/table-do.js`.** Both run copies
   several revisions behind (archive, away seats, `timerBonus`, the `HOST_VERBS` hook).
   First step: check DeetsCities' `master` has `c404b3a` (the gate fix, pushed on its
   `gamerz-unite`), then a full re-vendor at each worker's next deploy. [games.md](games.md)
2. **Save every hand.** First step: the DeetsAccounts migration and `/ingest/hand`,
   mahjong first. [stats.md](stats.md), "Saving every hand"
3. **Find why a table froze until a reload.** The connection log is in. First step: after
   the next freeze, read the Cities worker's Logs or the players' `[deets-table]` console
   lines. Also confirm the three workers' `wrangler.jsonc` Workers Logs edits were
   committed. [games.md](games.md), "Connection log"
4. **Deferred code updates for every table worker.** Mahjong's worker has them. First
   step: see a real mahjong table ride a deploy, then add `code_update_strategy` to the
   others. [mahjong.md](mahjong.md)
5. **Curated looks (theme + skin pairs).** The next step after the skins were cut to
   three. First step: a draft of the pairs for him. [ui.md](ui.md)
6. **UI port steps 5 and 7.** Step 5: one shared synchronous `js/prepaint.js` instead of
   the 22 inline pre-paint scripts (mind the `RETIRED` / `R` rule and the CSP hash).
   Step 7: the arrow-key pass. [ui-direction.md](ui-direction.md)
7. **SOTD and Movies' toolbar never pins on a phone.** Its sticky is scoped to
   `.sotd__bar` (title + toolbar), so it scrolls away with the title.
   [architecture.md](architecture.md), "Page bar"
8. **A phone can take a game seat it can't play.** Below 56rem it can type a code and sit,
   then gets "needs a wider screen" while holding a seat that never turns bot. Shared
   shell. First step: check it still happens. [games.md](games.md)
9. **Poker's slow first load.** 866 ms on the dev server, maybe dev-only. First step: the
   same trace on the live site. [poker.md](poker.md)
10. **The games on a real phone.** A play-through of all three, then the mahjong phone
    layout with him (stacked heights, tiny rack tiles at 375–390px). [mahjong.md](mahjong.md)
11. **DeetsMusic page follow-ons:** help before "report", health routes on the other
    workers, split `POST_RL` if the boards get busy. [support.md](support.md)
12. **Enforce the CSP.** Blocked: Cloudflare's bot-detection script is injected inline
    with per-request values. Needs that detection off for the zone, or a nonce.
    [architecture.md](architecture.md), "Security headers and CSP"

13. **[About Me walkthrough](about.md).** Aditya picks a chapter and describes its animation before the first standalone prototype.

Low priority: whole-page layout shifts on arrival in Edge (he sees no flash); the header's
`display: contents` may cost the banner landmark in older screen readers; the game tables
inside the wide layout are unchecked.

## Waiting on him

**Looks**
- [ ] Home on a wide screen (2026-12-14): bigger posters, the project cards filling Cool
      Stuff, the 72px icon; and the DeetsMusic releases row's scrollbar, now themed.
- [ ] One card look (2026-12-14): the DeetsMusic page's boxes, Profile
      and the DeetsHealth demo's box now follow the skin. On Ocean they lose their 1px line;
      on Press they take its stronger outline.
- [ ] Settings without Ocean's four rows (2026-12-14): three rows and Reset. Ocean is
      fixed at cards 95, album light 80, soft edges.
- [ ] The phone header (the pill row) on a real phone.
- [ ] The Fullscreen pill, and Ocean's nested home tiles (cards at 95% over a 95% card
      stack darker).
- [ ] Resume and Portfolio across theme × skin (only Ocean × Black & Red was seen).
- [ ] Mahjong's Blue deck as the default ("for a few days", 2026-11-04; one word in
      `mahjong.js`, `deckPref`).

**Words** (Claude only adds `[ph]`)
- [ ] `cities/strings.js` `gameClockLabel`: the one `[ph]` left in Cities.
- [ ] Unused strings to keep or delete: mahjong's `nextHandAuto`, `seatingYou`, `seatingWaiting`.
- [ ] The home card still titled "Cool Stuff I Did" (his call, for now).

**Decisions**
- [ ] Rooms: his two forks, [rooms-web.md](rooms-web.md) §4.
- [ ] DeetsBets: the Cities payout table ([bets.md](bets.md)).
- [ ] The DeetsMusic admin's flag thresholds, still drafts (`deetsmusic/admin/flags.js`).
- [ ] A thread's size on its board card: worth the space? ([support.md](support.md))
- [ ] Apple in the status row: needs his read of the D.7 terms.
- [ ] The DeetsShips worker is still deployed at `ships-api.deets.solutions`: keep or take down.

**Art:** the shut eye on mahjong's claim panel is Claude's drawing of his open one.

**Off the repo:** DeetsHealth's GitHub description is stale; LinkedIn Post Inspector on
`/portfolio/`. After the League/Radio takedown (2026-12-14): deactivate the Riot API key at
developer.riotgames.com, and delete the parked YouTube Data API key in the Google Cloud
console. Keep the Apple MusicKit key and the "DeetsRadio Token Re-sign" task: Rooms reuses the
token, which expired 2026-12-10 and needs a re-sign before Rooms ships.

**Live tests, when he releases:** a real signed-in comment and moderation, a real poll vote,
and Cities' disconnect and rejoin.

**Small leftovers:** the balloon ride in `js/walkers.js` was Glass's; `resume/index.html`
still sets the inert `--title-underline: none` (clear it at the next PDF rebuild).

## Parked

- **DeetsBall demo** — retired. The host and phone code and draft Worker are [archived](archive/ball.md).

- **Fit-to-screen fullscreen layout** — for his design; about 3 to 5 sessions.
- **DeetsBets** — an idea, nothing built. [bets.md](bets.md)
- **A recruiter path / onboarding** — an idea; the home walk built for it is retired.
  [archive/onboarding.md](archive/onboarding.md)
- **Poker top-up rebuy** — not built. [poker.md](poker.md)
- **Stats:** the outbox sweep and Elo (bot tier on results rows goes with Elo). [stats.md](stats.md)
- **Mahjong bots draw ~51% of hands** — needs real shanten counting. [bots.md](bots.md)
- **Cities:** the robber UI chat is queued. [cities.md](cities.md)
- **DeetsDoom** — design only. [realtime.md](realtime.md). DeetsTanks is retired (restore
  from `7da1351`; [archive/tanks.md](archive/tanks.md)).
- **DeetsShips** — never merged; the branch was deleted 2026-12-13 (last commit `922f106`).
- **King of the Coop** — was on branch `King-Of-The-Coop`, now gone from origin with no hash
  recorded; prototype in `../KingOfTheCoop`. Waits on his mechanics and answers.
- **DeetsRadio and League** — retired 2026-12-14, pages and workers (restore the pages from
  `359055c`; D1 exports in `~/Documents/GitHub/DeetsWorkerExports/`;
  [archive/radio.md](archive/radio.md), [archive/league.md](archive/league.md)).
