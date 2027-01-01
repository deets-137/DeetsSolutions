---
status: archived
sources: []
updated: 2026-12-13
---
# Deets.Solutions — Handoff log, 2026-07 to 2026-12-13

> **Archived 2026-12-13.** HANDOFF.md as it stood when it was rebuilt as a short board
> (his call): every dated entry, verbatim. Only relative links were repointed. What was
> still open moved to the new [HANDOFF.md](../HANDOFF.md); Run it, Ship it and Known gotchas
> moved to [tooling.md](../tooling.md). Read this to find why something is the way it is.
>
> **"Finished", at the end, is kept from 2026-12-13 on:** one line per piece of finished
> work (date, what, the commit's subject line: its hash is not known yet), appended in the same commit that deletes its HANDOFF line.
> Newest at the bottom. Append only.

# Deets.Solutions — Handoff / Status

> Cold-start guide — read first. A hand-built static site on Cloudflare Pages (no build
> step, no dependencies) plus a ring of sibling Cloudflare Worker repos: journals, Radio,
> League, four live games, accounts, and the DeetsMusic support page.
>
> **Where things stand (2026-09-15):** the DeetsMusic UI port (steps 1–4, 6, 8), the
> DeetsMusic page, and **board threads — all four steps — are LIVE and visual-passed.**
> Threads are closed out bar a live test he runs at release. **2026-09-16 (branch
> `Musical-Perfection`, merged + LIVE, his copy and visual pass done):** DeetsMusic is its
> own nav tab left of Blog; its release notes are two-pane (headliners left, notes right),
> the newest release collapsible and remembered, earlier ones a row of cards; Home leads
> with a DeetsMusic card (icon, version, date). Design in [support.md](../support.md),
> "The page". **2026-10-23:** why `_headers` never showed is found (a zone setting, his to
> flip), and the PageSpeed + readability work waits on branch `site-quality` — top of
> [Next up](#next-up).

**What a "what's next?" should answer from:** the [Next up](#next-up) list below, top
down. When a session plans, finishes, or parks something, it updates this file in the same
commit. Designs live in the topic docs; this file only points at them.

Rules of the house: [CLAUDE.md](../../CLAUDE.md) (the Never list, copy, CSS, games). Structure:
[README.md](../../README.md). Deeper docs, by area:
[architecture.md](../architecture.md) · [ui.md](../ui.md) · [css-split.md](../css-split.md) ·
[ui-direction.md](../ui-direction.md) (the DeetsMusic UI port) · [support.md](../support.md)
(DeetsMusic page + DeetsSupport worker) · [accounts.md](../accounts.md) · [stats.md](../stats.md) ·
[data.md](../data.md) · [league.md](../league.md) · [radio.md](../radio.md) · [youtube.md](../youtube.md).
Games — **read [games.md](../games.md) first**: [design-language.md](../design-language.md) ·
[bots.md](../bots.md) · [realtime.md](../realtime.md) · [cities.md](../cities.md) ·
[mahjong.md](../mahjong.md) · [poker.md](../poker.md). Retired work: [archive/]().

---

## Run it

```bash
npm run dev
```

- `scripts/dev.js` (also `.claude/launch.json` → `deets-site`): wrangler behind a proxy on
  the first free port from 8787, plus the copy editor and the dev driver (curl
  `/__dev/*` drives a real tab). Several Deets apps run on this PC at once, so it probes
  rather than failing on a busy port. Everything about it: [tooling.md](../tooling.md).
- **Live mode against production workers only works from 8787 or 8788** — those are the
  dev origins in the workers' `ALLOWED_ORIGINS`. 8789 is fine for `?mock`.
- `?mock` on every game, Radio and `/deetsmusic/` runs the page against an in-page mock
  that speaks the worker's exact wire shapes.
- `node <game>/engine.js` runs a game engine's self-checks.
- Visual verification is Aditya's: check console + DOM counts, then hand off.

## Ship it

- **Site:** push to `master`; Cloudflare Pages deploys. `_headers` keeps CSS/JS at
  `max-age=0` (CLAUDE.md "CSS").
- **Workers:** `npx wrangler deploy` in the sibling repo. Deploys need his explicit ask.
  After any DeetsSupport deploy, smoke every mint-host route (support.md, "Decisions
  already made").
- **Resume:** `powershell -File scripts/build-resume-pdf.ps1`, commit both files.
- **Journals:** the `journal-refresh` skill; never hand-edit the JSONs.

---

## Next up

Newest plan first. Each entry: status, the doc that holds the design, the first step.

**2026-12-07 — DeetsMusic admin page organized (SHIPPED 2026-12-08: his review done, merged
to `master` and pushed).** For an operations lead: a one-look overview of four
area cards (Health, Growth, Features, Inbox: status, three tiles, Open), then the tabs in depth
in that order, with a new Features tab and Stats renamed All data. One sortable table with
share bars for Growth, Features and the Inbox. The Inbox is a list beside a reading pane, with
search and kept drafts. A `mock.js` bug that hung every mock thread read is fixed. Design:
[support.md](../support.md), "Organized for one look and depth".
- *Next:* nothing open. Check `/deetsmusic/admin/` live once Pages has deployed.

**2026-12-02 — DeetsHealth demo page (MERGED to `master` and pushed, so LIVE on Pages; his
visual pass done).** `/deetshealth/demo/`: the DeetsHealth console's shell build in
a frame (`app/` is a build copy from the DeetsHealth repo, `npm run shell:publish` there: never
hand-edit), a role picker standing in for a login, and Start over. Its `_headers` block carries
the console's own CSP, enforced. Words approved (zero `[ph]`); a DeetsHealth nav group (Demo)
after DeetsBall's on every page; in the sitemap. Design: DeetsHealth repo
`docs/ops/PUBLIC-DEMO.md` §11. Same branch: the site-wide CSP's missing space before
`https://www.youtube.com` (the browser dropped that source).
- *Next:* nothing open. The Portfolio's DeetsHealth card links it (`05ac782`).

**2026-11-25 — DeetsBall demo pages (MERGED: `re-dezine` into `master` at `92059f5` and
pushed 2026-11-25, so LIVE on Pages).** A DeetsBall nav group, `/ball/` (a team's players from a JSON snapshot)
and `/ball/draft/` (the Shotgun draft demo: a host screen for a TV, a GM page for phones). The
draft's worker is live at `ball-api.deets.solutions` (DeetsBall repo, `worker/`). **A demo
that breaks rules on purpose**, not the product: [ball.md](../ball.md).
- *Next:* his look at the pages, more design passes on them, and a draft on real phones.

**2026-11-25 — The phone header: DeetsHealth's pill row (MERGED: `re-dezine` into
`master` at `cf4ce11` and pushed 2026-11-25, so LIVE on Pages).** Below 56rem a second header row: the page pill (the page's
name ▾, the grouped page menu) and, at the right, the page's own nav (Resume and
Portfolio's section pill). No own nav: the page pill takes the row (his 1A). The row pins,
the wordmark row scrolls away (his 2A). Design: [ui.md](../ui.md), "The mobile nav menu: the
compact bar". Checked in the iOS simulator on Resume, Portfolio, SOTD, Cities.
- *Next:* his look on a real phone.
- *Found, not fixed:* SOTD and Movies' Sort/View/Filter toolbar never pinned on a phone. Its
  sticky is scoped to `.sotd__bar` (title + toolbar, ~99px), so it scrolls away with the
  title. Older than this change.

**2026-11-24 — Mahjong crash fixed, Home's nudge fixed, Poker out of the nav, skins trimmed
(MERGED: `re-dezine` fast-forwarded into `master` at `aeb89d7` and pushed 2026-11-24, so
LIVE on Pages, the whole re-dezine branch with it). Next: his look at the live site, then
the curated looks (theme + skin pairs).**
- *Mahjong `claims.ask` crash: FIXED.* Cause: every game page loads `games/table-mock.js`,
  which revived saved `?mock` tables from localStorage on load, live pages included, and
  drove their bots. A save from before the 2026-10-27 claim tiers has `claims` with no
  `ask`, so `botPending` threw. The mock now boots on first use only, and mahjong's
  `reviveGame` upgrades a pre-tier window (everyone asked, last tier). Reproduced and checked
  headless ([games.md](../games.md), the file list). Engine untouched, so no re-vendor.
- *Home's 41 px nudge: FIXED (both halves).* Only on a cold first visit. (a) The
  web fonts land past `font-display: fallback`'s 100 ms, and Spectral's line box is ~1.52 em
  to Georgia's ~1.14, so the swap reflowed the page (the nav moved 5–10 px). FIXED:
  metric-matched fallback faces (`styles/fonts.css`, "Fallback faces", generated by
  `scripts/build-font-fallbacks.py`) follow each face in `skin.css`'s stacks. (b) The 41 px
  itself: the SOTD hub is `hidden` until `songs.json` lands, the filled left column (1181 px
  at 1440) is taller than the right's natural 1107, and the columns share one height, so
  Portfolio's and Movies' rows stretch ~37 px each. FIXED by his pick (option 1 of 2; the
  other was letting the right column stop matching): the hub is an unseen skeleton at its
  final height until the data lands, and every part is a fixed size (calendar 6 rows,
  facts 6 one-line slots, chips one row; [architecture.md](../architecture.md), "Home").
  Checked: skeleton = filled height in all 6 skins at 1440/1100/820/390, a cold load shows
  no shift, and month changes no longer change the hub's height. Visible change: a short
  month's calendar carries a blank 6th row; long texts end in an ellipsis.
- *Skins trimmed to Press, Ocean and Cyber* (his call; the first step of consolidating the
  look system, curated theme + skin looks next). Vanilla, Glass and Metal are gone: their
  `skin.css` blocks, Glass's aurora layer, canvas dim and four Settings rows, Metal's
  per-theme metals and paints, and Vanilla's title underline. Saved picks go to their
  closest feel (Vanilla → Press, Glass → Ocean, Metal → Cyber) through `RETIRED` and the 18
  pre-paint scripts (new CSP hash). The removed code is verbatim in
  [archive/old-skins.md](old-skins.md), with how to bring one back. Checked: each
  retired pick migrates and heals its saved value, and 11 pages pass all 18 combos headless
  with no errors. **His call, open:** Glass's four row labels in `controls.js`'s `S` table
  are unused now, and `bgMotionHint` still says "Ocean, Glass, and Cyber" (his words); the
  balloon ride in `js/walkers.js` belonged to Glass; `resume/index.html`'s head still sets
  the inert `--title-underline: none` (left to spare a PDF rebuild).
- *Vibe menu flyouts stay on screen.* From the bottom-left dock the Skin list ran past the
  window's bottom. `fitFlyout` (controls.js) slides an open flyout up to fit and caps a
  taller one so it scrolls; the dock's caret now points right, where the flyout opens.
  Checked headless at 1440×900/650/420/240 and 1100×650/380.
- *DeetsPoker left the Games menu* (his call, no cost found): all 17 pages; `/poker/`
  is now an unlisted page like League (no glass), still linked from Portfolio and Profile,
  still in the sitemap ([ui.md](../ui.md), "The mobile nav menu").
- Stamps: `chrome.css`, `fonts.css`, `skin.css` → `?v=2026-11-24` on every page. The
  resume page's head and nav changed only, so its PDF was not rebuilt.

**2026-11-23 (evening) — Speed fixes, one at a time, and DeetsTanks retired (DONE on
`re-dezine`, uncommitted at time of writing; goes out with its merge).** He asked to work
through the optimizations piece by piece, with the context before each fix.
- *Fix 1, Home's 128 px jump*: the DeetsMusic card shows from the first frame with its
  version line held open; Home's CLS 0.52 → 0.004 headless ([support.md](../support.md)).
- *Fix 2, Poker's stamps*: `table.css` and `poker.css` now carry `?v=`.
- *Cache setting FLIPPED*: the zone's Browser Cache TTL is now "Respect Existing Headers"
  (`cf`, 2026-11-23; see Known gotchas). The live CSS answers `max-age=0, must-revalidate`.
- *DeetsTanks RETIRED* (his call: nobody was playing it): the game, its designer, art,
  build scripts, OG image and the designer-only "classic sea" are deleted; the Portfolio
  card is gone; `/tanks/*` 301s to `/`. Its doc moved to
  [archive/tanks.md](tanks.md), which names the restore commit (`7da1351`).
  [realtime.md](../realtime.md) stays, parked, as DeetsDoom's design.
- *Next*: the remaining open items below (the 41 px right-column nudge on Home, Poker's
  slow load on the live site, the Mahjong `claims.ask` crash), then his merge.

**2026-11-23 — re-dezine: the wide layout and the recruiter Portfolio (BUILT, branch
`re-dezine` pushed, 8 commits on master, NOT merged; his visual review done as he went, he
called it a day 2026-11-23).** First step next time: his merge into master (and a deploy),
or more touches. Design: architecture.md, "The wide layout" and "Portfolio"; why things
are the way they are: LESSONS.md, "Page transitions".
- *Portfolio*: his name in the bar with a split Resume | download pill, GitHub and LinkedIn;
  his pitch as the bar's second tier; the three flagship cards (`.feature`, never
  `.project`) leading the page with no heading; zero `[ph]` left on the site.
- *Wide layout* (82rem and up): DeetsHealth's console shell. The sticky "Deets Solutions"
  title, the nav as a glass panel (Home, DeetsMusic, Games, Blog, About Me) with
  Portfolio's and Resume's section lists nested in it, the solid accent glass sliding
  between pages under still text ("Heavy" glide), and Sign in + Vibe in a dock at the
  bottom left. Resume and the DeetsMusic page keep their old widths for now.
- *Shared page bar*: the bar's second tier (`.page-bar__lede`) on Home, Portfolio, Resume,
  DeetsMusic and the 404.
- *Fixed on the way*: page transitions (opt-in inline in every `<head>`, 13 of 13 glided
  in his Edge), fonts `font-display: fallback` + `/assets/fonts/*` immutable for a year,
  `main.css` and `account.js` stamped on every page.
- *Open*: (1) whole-page layout shifts on arrival (Portfolio 0.99, DeetsMusic 0.68, Resume
  0.68, Home 0.52, Radio 0.2). The trace's before/after boxes show the cause: the shift's
  "before" frame has NO stylesheet applied (body at the browser's default 8 px margin,
  though `chrome.css` sets `* { margin: 0 }`), and on Resume `main.css` lands a step later
  still. So in his Edge a page can lay out before its render-blocking stylesheets arrive,
  the same root cause as the opt-in miss. He sees no flash on any of those pages (asked
  2026-11-23), so that layout likely never reaches the screen. Low priority. If it
  matters later, check whether it reproduces on :8788 (no dev scripts) and on the live
  site. Home's real 128 px push-down (the DeetsMusic card filling in above the SOTD hub)
  is FIXED: the card shows from the first frame, Home's CLS 0.52 → 0.004 headless. What
  is left there is a 41 px nudge in the right column: the Portfolio card's "projects and
  counting" link and the Movies card both move down, so something above them grows late
  (cause not checked yet). (2) The game tables inside the
  grid are unchecked. (3) `display: contents` on the header may cost the banner landmark
  in older screen readers. (4) His visual pass across theme × skin beyond his own
  Ocean × Black-Red. (5) The DeetsMusic page is held at
  its old width in the wide layout until he revisits its design (main.css,
  `.site-main[data-dm]`, `--content-max-base`); Resume keeps its own reading width there
  too, with open space to its right for later.
- *Dev tooling built here*: the dev trace (`scripts/dev-trace.js`, tooling.md §3c). It
  logs every page change, transition outcome, frames, shifts, fonts, loading and CPU, read
  with `curl /__dev/trace?summary=1`. The Glide picker (`scripts/dev-glide.js`, §3d) tries
  motion curves live. The page inventory (`scripts/page-inventory.js` → pages.md) is
  generated, checked by docs-check and regenerated on commit. The driver now closes its
  stream on `pagehide`, so dev pages can enter the back/forward cache.

**2026-11-23 — Bugs the dev trace caught on the way (OPEN, not re-dezine's).**
- *Mahjong*: `Uncaught TypeError: Cannot read properties of undefined (reading 'some')` at
  `mahjong/engine.js:1179` (`botPending`: `g.claims.ask.some`). It fired on loading
  `/mahjong/` (no `?mock`) in his browser. Likely a table whose `claims` has no `ask`, maybe
  a saved mock table from an older shape. Unconfirmed. First step: reproduce, then guard,
  or find what writes `claims` without `ask`. mahjong.md.
- *Poker*: click to page took 866 ms (others about 100 ms), and `poker/poker.css` (197 KB,
  no `?v=` stamp) took 374 ms as a render-blocking sheet. Measured on the dev server, which
  sends CSS `no-store`, so it may be dev-only. First step: the same trace on the live site,
  then decide whether to split or trim the sheet. Note `poker.css` is 54 KB on disk, so
  the trace's 197 KB is suspect. Both sheets are now STAMPED (`table.css?v=2026-10-28`,
  `poker.css?v=2026-08-05`, on `re-dezine`). poker.md.
- *Unstamped `main.css`* (FIXED on `re-dezine`): League, Movies, Profile, Radio and SOTD
  loaded `main.css` with no `?v=`, so a deploy could pair new HTML with a 4-hour-old sheet.
  The new page inventory ([pages.md](../pages.md)) showed it on its first run.
- *DeetsMusic demo*: 150 to 180 dropped frames in its first 1.5 s. Expected: it loads the
  whole app build. No action unless he sees it.

**2026-11-22 — Resume + Portfolio revamp (LIVE, master b894182).** The resume mirrors his
new General resume (three Epic roles, DeetsHealth/DeetsMusic/Deets.Solutions projects, Enigma
at UCLA, Skills as four groups; two-page PDF). Both pages use DeetsHealth's sticky section nav
(`.section-nav`, `js/section-nav.js`; architecture.md, "Resume" and "Portfolio"). Cool Stuff is
now **Portfolio** at `/portfolio/` (`/cool-stuff/` 301s via `_redirects`), led by Live &
Demo-able; statuses per his pass (only DeetsHealth and DeetsPics say building). Nav: DeetsRadio
under DeetsMusic, Utilities gone (League has no nav link). **Left:** his look across the other
theme × skin combos (only Ocean × Black-Red was captured); the home card still says "Cool Stuff
I Did" with its intro line (his call, for now); DeetsHealth's GitHub description is stale (his
edit on GitHub); LinkedIn Post Inspector on `/portfolio/` to refresh its preview.

**2026-11-19 — DeetsBets: bets in cities and mahjong (IDEA, nothing built).** Two routes:
player vs. table ("next roll is a 5, one wood on it") and player vs. player, open or secret
("John steals from Jane", Deets vs. Shaun, winner takes both stakes). His decisions are in
[bets.md](../bets.md): the module runs inside each game's DO, staked cities cards stay in the
hand, mahjong pays in betting points only. Found and fixed on the way (LIVE, cities worker
`13ff14cb`): with betting on, cities' `over` view sent every spectator's device token to
everyone. Next: he writes the cities payout table (left blank on purpose), then `games/bets.js`.

**2026-11-19 — Games: a table no longer sits frozen until a reload, and a connection log
(LIVE 2026-11-19: site on `master` d3eb1fb; workers deployed, cities `c44bcfc6`, mahjong
`12eb7824`, poker `f5d2b5ed`; a live join's log line seen in `wrangler tail`).** Two players in a 5-seat cities game (timer off) saw it stop at the end of a turn,
almost every time, until they reloaded; a reload once made him "Deets 2". Cause not proven.
`games/transport.js` never checked its pings' answers, so a socket that died without closing
looked open forever. Now no answer in 10 s, or a rejoin with no snapshot in 15 s, counts as a
drop; coming back to the tab or back online checks at once; each rejoin sends `why`, and the
console prints `[deets-table]` lines. `games/table-do.js` gained `trace()`
([games.md](../games.md), "Connection log"), and the three workers' `wrangler.jsonc` turn on
Workers Logs (edited locally, uncommitted). Tested: a virtual-clock test of the transport
(17 checks; the old file fails the silent-socket one), and the cities worker run locally
with the new `table-do.js`, every log line seen. Next: after the next freeze, read the
cities worker's Logs (or the players' `[deets-table]` console lines) to find the cause.

**2026-11-19 — Games: a Fullscreen pill (LIVE on `master` 2026-11-19; his visual pass
owed).** One pill in the shared toolbar (`games/table.js`, `fullscreenPill`), so
all four games have it. It is the browser's F11 as a button: the whole page goes fullscreen,
and the layout is unchanged. Icon toolbars (cities, mahjong) show two arrows to the corners
that fly out and come back pointing in; poker and tanks show the words. The labels are his,
"Fullscreen" / "Minimize". No pill where the browser has no fullscreen (iPhone Safari).
**Parked for his design: a fit-to-screen layout in fullscreen.** Today every game sits in
the 68rem column, sized by width, so on a big monitor fullscreen leaves wide empty sides.
Rough scope: a shared part (an `html:fullscreen` hook in `table.css` that hides the site
header and lifts the width cap, about half a session), then one pass per game in its own CSS:
cities and poker medium (board or felt
sized to the height, panels beside it), mahjong the largest (four hands, the wall and the
claim panel all scale together). About 3 to 5 sessions, plus his visual pass on each.

**2026-11-09 — DeetsMusic admin: *Needs a look* folds, with a dot for new flags (built on
`master`, pushed; page-only).** The list folds and stays as he left it, and a yellow dot
marks flags this browser has not shown him ([support.md](../support.md), "The dashboard"). He
approved it 2026-11-09.

**2026-11-04 — Mahjong: the break's panel, redraw fix and failsafe (LIVE: site on `master`, worker
`5ccd3ad` deployed as `55dc5ef5`).** The prompt sits on a claim-style panel and can no longer go
undrawn when the animation clock lags. After 5 s any seated player can roll for an idle dealer,
enforced in the engine ([mahjong.md](../mahjong.md), "The opening"). The mahjong worker now defers
code updates (`code_update_strategy`, `max_delay` 86400): a running table moves to new code when
it next hibernates, sockets intact, and resets only if busy for 24 h. Next: confirm in a real game
that the failsafe shows and a table rides a deploy without dropping; if it does, add the same
setting to the other table workers.

**2026-11-04 — Mahjong: the claim panel's bar (LIVE: site on `master`, no worker change; he
tested it).** The panel opens when the tile
lands, a bar fills for 10 s where the names go, then the names rise in. A window waiting only on
bots shows no panel, and the panel fades in and out ([mahjong.md](../mahjong.md), "Claim window").
Not yet tried: two or more names, a tier restart, a seat passing mid-bar, reduced motion.

**2026-11-04 — Mahjong: All Terminals + the Blue deck (LIVE: site on `master`, worker `c588176`
deployed as `6fc9029d`).** All Terminals is a limit hand (only 1s and 9s). Blue is a third tile
deck and is site-only ([mahjong.md](../mahjong.md), "Art"). **Blue is the default deck for a few
days: he'll revisit,** and going back is one word in `mahjong.js` (`deckPref`). Every `[ph]` in
mahjong is cleared. Next: his look at it live.

**2026-10-30 — DeetsMusic admin: the Health tab (LIVE: committed on `master` and published
2026-10-30; no worker change).** The Apple calls table read 0 % everywhere: the page read health
for the current week, and a week's reports arrive during the week after. Health is now its own
tab on the newest week with reports (the 7 weeks before it read too), with a ✓ line, the Apple
calls per group (installs, successful calls at least, error chips), the log as bars, and week by
week; the overview gained an Apple Music calls tile; weeks read as dates. Strings approved
("No ph needed for this session"). Also `scripts/dev.js`: the local sign-in checks the cookie's
signature ([support.md](../support.md), "The Health tab"). Next: his look at live data.

**2026-10-30 — DeetsMusic forum archive, edits and local testing (LIVE 2026-10-30: the D1
migration ran, worker version `0dfc4b0d` deployed with the Setup.exe byte ranges, this site's
`master` fast-forwarded to `f36fc01` and published; DeetsSupport `master` = `f08916b`; the
rollback target was `dec25899`, the D1 bookmark before the migration
`000037aa-00000000-00005114-ad3718faa05256ee725634a3a947ad70`).** A deleted
post is copied whole into D1 `archived_posts` with its delete, kept for good; the admin page's
**History** tab (tiles, a 12-month chart, the deleted posts in DeetsLeague's match row); a
deleted post's link shows it as *Closed*; the owner menu on a post's own page; Edit for any
post (marked *Edited by Aditya*) and for his own replies; a signed-in poster's account id kept
(the privacy page says so now); and a local worker with a local owner sign-in for testing
([support.md](../support.md), "The archive", "Local testing", "Editing posts"). Checked after
the deploy: `/health`, `/token`'s health, `/config`, the boards, the feed and its signature,
a whole 1.2.1 package (200), a middle byte range (206) on a package and a Setup.exe, the owner
routes (403 with no cookie), a public post's read (no uid in it). Next: his look at the live
History tab, a closed post's page and the privacy page. Designed, not built: "Deets posts"
(polls and suggestions every install receives) and "Pictures on posts", in "The forum page".

**2026-10-28 — Cities to mahjong's standard (site `bdd6679` on `gamerz-unite`, pushed and
fast-forwarded to master, so LIVE on Pages; his look passed in the mock).** Step 1, the toolbar: cities opts into the shell's
`iconToolbar` and `openButton` ([cities.md](../cities.md), "Toolbar pills"); he checked it
works. Step 2, the stage: mahjong's seams + wave were promoted to `games/stage.js` (mahjong
now runs on it, checked lobby → seating → play in the mock), and cities' lobby is one card at
the game's full height that melts into the panels at Start, the board rippling out from the
centre ([games.md](../games.md), "The stage"; [cities.md](../cities.md), "The stage"). Also: a stale
`grantChips` in cities' mock broke betting tables (fixed), and he cleared every `[ph]` in
`cities/strings.js`. Step 3, the opening: cities now opens on mahjong's seating roll
(highest first, only ties re-roll; `game.order` is the turn order), the pads fly into the
player strips, and the board is laid out tile by tile, then tokens, harbours, the robber,
before the first placement ([cities.md](../cities.md), "The opening"). The seating board,
staging and morph were promoted to `games/seating.js`, and mahjong runs on it.
**DeetsCities worker:** engine re-vendored and `src/index.js` updated (`2e8f3df` on its
`gamerz-unite`, pushed, master fast-forwarded) and **DEPLOYED 2026-10-28** (version
`54d0cc94`; peek smoke-tested). Live cities now opens on the seating roll; a real live game
through it is his to try. Next: the next piece of mahjong's standard.

**2026-10-27 — DeetsMusic admin dashboard (LIVE: branch `audio-assists` merged to master and
published 2026-10-27; no worker change).** The admin page became an overview (headline tiles, a
*Needs a look* flag list) plus Growth / Inbox / Releases / Settings tabs, all drawn from today's
worker responses ([support.md](../support.md), "The dashboard"). Strings approved. Next: his look
at live data on deets.solutions, and his edit of the flag thresholds (still drafts, `FLAG` in
`deetsmusic/admin/admin.js`).

**2026-10-27 — Mahjong claim window: tiers, the reveal, the eye (LIVE: merged to master
on both repos with `end-jong`, worker deployed 2026-10-27, version `484e2361`).** His calls: the window asks
win/pung/kong seats first and the chow seat only after they all pass; it waits with no
deadline (no auto-pass); non-claimants see who's deciding only after 5 s; the panel sits
centered on the felt (top-aligned when narrow), with a hold-to-fade eye in its corner
([mahjong.md](../mahjong.md), "Claim windows" and "Claim window"). The engine's state and
the wire gained `ask` / `tier` (`claims.tier` in the view; `waiting` is the asked tier).
Checked: engine 101/101 (the bot ladder check now runs 24 matches; at 6 its margin
rode on RNG order), worker `vendor.mjs --check` + payload 86/86, and on the headless mock:
the panel centered on the felt (wide) and at its top (900 px), the eye's fade, the 5 s
reveal naming a held bot, tier 2 reaching me after a bot's pass, a 40 s soak with no page
errors. Not checked: two humans in one window, and a real game since the deploy. One
new `[ph]` string (`claimPeek`, the eye's label). The shut eye is my drawing of his open
one; his to redraw. A table that had a claim window open at the deploy holds an
old-shape `g.claims` (no `ask`) and won't resolve it; a new game clears it.

**2026-10-27 — The gate says Rejoin / Sit down / Spectate (live on Poker and Mahjong).** Peek
now knows the asker (token header + session cookie) and answers `mine` and `adoptable`
([games.md](../games.md), "Identity and rejoin"). Re-vendored and pushed: DeetsPoker
`master`, deployed 2026-10-27 (version `cbcac442`); DeetsMahjong went out with the
`end-jong` merge (version `484e2361`), and the site's gate with it. **DeetsCities caught up
2026-10-28:** live Cities couldn't open a table (its old `table-do.js` answered the credentialed
peek without `Access-Control-Allow-Credentials`, so browsers dropped it). Re-vendored on
DeetsCities `gamerz-unite` (c404b3a, pushed, not yet merged to its `master`), payload check
157/157, deployed (version `c6da57fc`); live preflight and create verified.

**2026-10-27 — Save every hand (designed, not built).** A table only reports at game
over, so nights that break up early are lost: D1 holds one real group game (Oct 8). Each
settled hand gets a `hands` + `hand_seats` row, feeding an unofficial weekly tracker
matched by name. Design and the mahjong-first rollout: [stats.md](../stats.md), "Saving
every hand". First step (`end-jong` is merged): the DeetsAccounts migration and
`/ingest/hand`.

**2026-10-27 — Mahjong end of hand (LIVE: merged to master on both repos, worker
deployed 2026-10-27 with the claim tiers).** His two asks:
- **No clock between hands.** The settlement waits on the host's Next hand, so the table
  can chat. `nextHand` is now a host verb: a new optional `HOST_VERBS` hook in the shared
  `games/table-do.js` (and `hostVerbs` in `table-mock.js`). Everyone else sees
  "Waiting on {name} to deal." (two new `[ph]` strings). `deadlineFor` returns null on
  `handOver` in the mock and the worker, and `handOverAt` is gone from the view.
- **The winning hand in order:** dragons, winds, then the suits, a rule, the pair, a rule,
  the flowers ([mahjong.md](../mahjong.md), "The winning hand's layout"). The engine's
  summary now carries `arrangement`, the split that actually scored.

Checked: engine 83/83, the worker's `vendor.mjs --check` and payload check (86/86) pass.
On the mock (headless), the panel waits with no deadline and lays out several real wins
in order (a wind pair, a concealed kong, flowers). Not checked: a hand with dragon or
wind pungs, a non-host's view (the mock has one connection), and live.
Shipped with the page and worker together. **Cities', poker's and ships' workers now drift further from `table-do.js`**:
re-vendor at their next deploy. `nextHandAuto` in `mahjong/strings.js` is his string and
is no longer used: his call to delete it.

Same branch, also 2026-10-27:
- **End hand pills (dev only).** On a `?mock` page the local dev server adds **End hand:
  Draw** and **End hand: Win** beside Edit copy (and `curl /__dev/endhand?as=draw|win`).
  Win hands a random seat a random hand that clears the table minimum: honors weighted
  in, some sets melded, the odd kong, 0-3 flowers. It goes through the mock's new `rig`
  hook ([tooling.md](../tooling.md)), so the engine scores it for real. Both checked on the
  mock.
- **Scoring answers mid-play.** The guide was rebuilt with the board on every broadcast,
  so a bot's move between press and release ate the click (on Scoring and on the guide's
  sections). The guide now has its own layer over the board and rebuilds only when its
  content changes. The Scoring pill is one node kept across renders. Checked: 5
  broadcasts while open, 0 rebuilds.
- **No flicker on resize.** The hand-over and game-over panels replayed their fade on
  every resize step; they now fade in once.
- **Every hand, one row each** ([mahjong.md](../mahjong.md), "Every hand, one row each"):
  all four hands revealed, winner on top then play order, payments on the rows, each
  hand on one line at a shared scale, and the seat boxes glide off the board into
  the rows. Engine: `hands` on the hand-over (never in `results`) and `arrangePartial`
  (engine 87/87; re-vendored, payload check 86/86). Checked on the mock at 1440 and
  820 px wide, a win and a draw, the glide stepped at 0.15× speed. Not checked: the
  glide on the stacked phone board, and a game-over arriving straight from a hand.

**2026-10-26 — SHIPPED: `maw-polish` merged into `master` and pushed; the mahjong worker
deployed (64b2feac, its master 2e6a492).** His visual pass is done, same day.
- **Seat rows:** they hold one height through Add Bot and Confirm in every skin.
- **The open button:** a + / sit button in the bar replaces mahjong's gate. Enter twice
  presses it; the click spins it, then the table unfurls and the lobby waves in
  ([mahjong.md](../mahjong.md), "The open button").
- **The seating roll:** the pads tumble for 0.5 s and the result rests 1 s.
- **The opening:** the pads morph into the seat boxes, and the wall builds in two
  pinwheel layers. The break's Roll then sits on the felt, and the deal goes 4-4-4-1
  ("The opening").
- **The dealer's clock:** it pauses for those beats (`Engine.openingBonusMs`).
- **Fixes on the way:** `table-do.js` now stamps the deadline before it broadcasts. Held
  messages no longer skew the clock. The deal no longer strands the drawn tile.

New `skin.css` tokens moved the skin and chrome stamps to 2026-10-26. Other games keep the
gate until they opt into `openButton`. **Cities', poker's and ships' workers carry the old
`table-do.js`**: re-vendor at their next deploy (their `--check` will flag the drift).
Next: the seating-to-play flow as he plays it live; the tie-reroll burst
([mahjong.md](../mahjong.md), "Seating roll timing") if it bothers him.

**2026-10-26 — SHIPPED: mahjong tile flights + headless dev tooling, `tile-flights`
fast-forwarded into `master` (0914315) and pushed. His visual pass is done (looks good,
same day).** Discards,
draws, flowers and claimed tiles now play one at a time: lift, glide to the tile's own
slot, settle, a beat, then the next draw, all inside the 700 ms bot step. Origins keep
their tile and destinations hold a hidden slot until the landing; counts, log lines and
the claim dock follow it. My moves never wait, and the rack slides. His calls from the
contact sheet: a perfectly neat pond, no sound. Design: [mahjong.md](../mahjong.md), "Tile
flights"; motion tokens `--tile-*` in skin.css. Site-only (no engine or worker change).
Checked on the mock (frames stepped, real-time runs at the live pace, engine 80/80); not
checked by me: a claim's flight, flowers, the drag discard and the narrow layout.
Site-only, so Pages is the whole deploy. The merge also carried the other session's
dev-driver commit (db45aac) and the **headless tooling** (2026-10-26): `/__dev/open` runs
a tab in a headless Edge (never hidden, never throttled; `shot`, `slow`, `perf`), the
driver's page half split into `scripts/dev-driver/` parts with per-game hooks, and
`node scripts/dev-run.js turn|flight|soak|smooth`, one-call recipes
([tooling.md](../tooling.md) §3, §3a, §3b). A dev server started before that commit must
be restarted: it still reads the removed `scripts/dev-driver.js`. The recipes would make
the four unchecked cases above quick to cover: claim, flower, drag, narrow (`w=` on `open`).

**2026-10-25 — SHIPPED: `maw-jawng` merged to `master` (758dc33) and the worker deployed.**
The site's whole branch is live (Pages): the narrow-width work, Beginner chick, one stage,
seams and waves below, plus the dev driver (tooling.md). `deets-mahjong` deployed from the
worker's `maw-jawng` (384ec06, version `1c02e608`) after re-vendoring `table-do.js` (the
seat/player name split; the earlier "uncommitted" re-vendor had not survived);
`vendor.mjs --check` clean, engine 80/80, live peek 200. The worker repo's `master` is
fast-forwarded to it too (384ec06, pushed). Next session: his polish pass on the seams
and waves.

**2026-10-25 — Mahjong phase seams + nested waves (branch `maw-jawng`).** Every phase fills
one stage, so a phase change now moves only the dividers: ghosts of the old panels dissolve
over the new layout, a panel spanning an old divider fills it in, shadows crossfade under
the tiles. The pieces inside then arrive in nested waves (panels, seats from the dealer,
tiles), and so do each new hand's wall and the deal at the break. Per-skin `--wave-span`
plus the skin's own `--boot-*` arrival (mahjong.md, "One stage for every phase" and
"Waves"). DONE and committed on `maw-jawng`, stepped frame by frame on Press and Ocean
with the dev driver (four phase changes, the deal; footprint, overflow and end-state
checked). OPEN: his full-speed feel pass at localhost:8787; the narrow layouts (<64rem)
not yet stepped; a second hand's wall build not stepped (same trigger as the deal).

**2026-10-25 — Seat name and player name split (shared table, all games).** Standing up
mid-game left a bot holding your name, so rejoining as yourself got "name taken". Now a
player name is unique among live connections and a seat name among seats; neither blocks the
other, and a seat whose occupant joined under another name shows "Seat (Player)" via the
view's `player` + the shell's `seatLabel` (games.md, "Identity and rejoin"). DONE in
`games/table-do.js`, `table-mock.js`, `table.js`, tanks' roster; mock-tested. Re-vendored to
`../DeetsMahjong` and DEPLOYED 2026-10-25 (see the entry above). OPEN: DeetsCities (on `accounts`), DeetsPoker
and DeetsShips run table-do copies several revisions behind, so they need a full catch-up
re-vendor (archive, away seats, `timerBonus` come along), not a one-file copy.

**2026-10-24 — Mahjong at narrow widths (branch `maw-jawng`).** Headless audit 375–1920:
no sideways scroll anywhere. FIXED: from ~1010px down to 56rem the fixed-size felt covered
the right seat; below 64rem the bento now stacks (board, rack, then dice/wall | players |
log), and `fitLog` (`games/table.js`) drops its lock when the log sits under the board
(mahjong.md, "Page layout"). OPEN: (1) below 56rem a phone can type a code, sit, and only
then get "needs a wider screen", holding a live seat that never turns bot; with the timer Off
the table waits forever. Shared shell, so every game has it. (2) The phone/narrow layout
itself: next, in chat with him: what's optional, what wraps, what folds into collapsibles.
UPDATE 2026-10-25 (merged to `master` and live, worker deployed — see the top entry): mahjong's minimum width lifted (`narrowOk`);
icon toolbar (`iconToolbar`: link / cog / door, DeetsMusicWindows' glyph + motion standard);
"Art" deck pill; the rack merges into your seat zone below 64rem; the narrow lobby sheds its
side tiles; faan cap row removed (fixed 13); mock stand-in players (`standIns`); and the
**Beginner chick** (mahjong.md, "Decisions"). Worker PORTED, DEPLOYED 2026-10-25 (committed + pushed
on `../DeetsMahjong`'s own `maw-jawng` branch, cut from `master` 2026-10-25): engine + table-do re-vendored (table-do brings
cities' inert `deadlineBonusMs`), `setBeginner` / view `beginner` / `createGame(seated)`
`beginners`; smoke-tested against a local `wrangler dev`. Ship order: commit the worker,
`npx wrangler deploy`, then deploy the site — the live page's chick would error before it.
UPDATE 2026-10-25 (later, uncommitted): every phase now fills one stage size (`--mjstageh`), so
lobby → seating → play no longer resizes; seating drops the hand panel and Roll moves onto your
own pad (mahjong.md, "Page layout"). Below 64rem the dice/players/log row is gone: a bar
above the board carries tiles left + round and four seat boxes (dealer leftmost, color + points),
and the narrow stage shrank 1100 → 818px. The bar ends in a Log dropdown (label `logPill` "Log", approved);
seat boxes drop "pts" and the bar drops the round line as it narrows. At 375px the seat boxes are
only ~24px wide, so they wait for the phone pass. Below 48rem the board now stacks: felt on top
(shrunk to fit), then every seat as a row, you first (mahjong.md, "Page layout"). Still open for
the phone chat: stacked heights don't match the stage, and the rack tiles are tiny at 375–390px. The seating prompt strings `seatingYou` / `seatingWaiting`
are now unused, so he decides whether they go. Next: his look at it on 8787, then the narrow layout talk.
UPDATE 2026-10-25 (committed on `maw-jawng`, not pushed): the icon toolbar gained Close Table
(power → check on arming), Stand up (arrow rises out, floor line bends into the check mid-game)
and Sit down (line over a down arrow; also "Take over for:"); his look approved. Ship note: bump
the `?v=` stamps (chrome.css, skin.css via its @import) when this merges.

**2026-10-24 — Phone + half-width pass, round 1: SHIPPED.** No page scrolls sideways at
375–1440px now (headless audit, every page). Fixed: the About Me menu hanging past the window
from 56rem to ~70rem (right-anchored there, `chrome.css`); page titles wrap below 41rem; the
desktop sign-in pill leaking into the narrow header (a later base rule out-ranked the hide);
phone gutters 2rem → 1rem; Movies fits three posters at 41–56rem. Desktop screenshots at
1100/1280/1440 unchanged.

**2026-10-24 — Mobile nav carries every tab, grouped like desktop: SHIPPED.**
`buildNavMenu()` in `controls.js` (ui.md, "The mobile nav menu"). DeetsRadio and League stay
desktop-only (`data-nav-desktop`): he is retiring both and not maintaining them.
Resume fixed for phones the same day (role rows wrap, dates drop under the role; CSS only, so
no PDF rebuild). **Next:** a real phone play-through of the three games (only their lobbies
were seen); `npm run dev` now works on the Mac (wrangler installed locally, gitignored).

**2026-10-23 — New first-visit looks: Lilac × Press (light), Black & Red × Ocean (dark).**
His call; SHIPPED with the two entries below (branch `site-quality` merged to `master` and
pushed the same day). The pre-paint script on all 19 pages, `LOOK_PAIRS` in `controls.js` and
the CSP hash in `_headers` all changed together.

**2026-10-23 — DeetsTanks hidden; the first-run walk off (his calls).** DeetsTanks is out of
every page's Games menu and the sitemap; `/tanks/` still loads by URL, and Cool Stuff's tanks
card still has its "Play ↗" link. To bring it back, restore the menu line on each page (git
history of this commit). The walk is off until his revamp the following week: its two hooks are
out of the working tree, `js/walk.js` stays on disk, and [onboarding.md](onboarding.md) has the
lines to put back. (Retired for good 2026-12-08; see the 2026-09-24 entry.)

**2026-10-23 — PageSpeed fixes and DeetsMusic's readability + cover wave: SHIPPED** (branch
`site-quality`, merged to `master` and pushed on his ask the same day). From his desktop PageSpeed run (Performance
91, Accessibility 96, Best Practices 96, SEO 92). Built:
- **Readability:** the app's 2026-10-14 text paints (Lilac, Green, Sepia, Moonlight inks; Black-Red's
  siren `#FF4D45`) in `palette.css` / `themes.css`. The flagged `--subtext` chips now read 5.4–9.3:1.
- **Covers:** `js/covers.js` (new shared chrome): covers fetched at the size drawn, as WebP
  (`srcset`; home, SOTD, Movies), and the app's hold-then-diagonal-wave reveal (cap 1.5 s,
  `--reveal-cap` / `--reveal-span` in `skin.css`) on the home strips, the calendar and both
  journal grids. The home hero never waits (it is the page's largest picture) and is fetched
  first; `songs.json` is preloaded in the home `<head>`.
- **Layout shift (0.112 → 0 locally):** each home strip holds an invisible ghost card from the first paint.
- **Stylesheets:** every head preloads `chrome.css`'s four imports (same `?v=`), so they no
  longer download one after another. All CSS/JS stamps went to 2026-10-23.
- **SEO:** `robots.txt`, `sitemap.xml`, and a real `404.html` (all `[ph]` copy) — before it,
  every unknown path, `robots.txt` included, served the home page with a 200.
- **AI and search discoverability (2026-11-09):** nothing a visitor
  sees. `rel="canonical"` on all 15 indexable pages; a `Person` + `WebSite` + `ProfilePage`
  JSON-LD block in the home `<head>` (Aditya Sundaram = Deets = deets-137, `sameAs` GitHub and
  LinkedIn) and a `SoftwareApplication` one on `/deetsmusic/`; `rel="me"` on the home and
  resume profile links; a root `llms.txt`. A new public page needs its canonical line and an
  `llms.txt` line, beside its sitemap line. The home description and the Person block's
  `jobTitle` say "Senior Technical Solutions Engineer", as the resume does (his call; "Senior"
  added 2026-11-22 with the resume update). **Live in
  Cloudflare, not in this repo:** a zone redirect rule (`www_to_apex`, phase
  `http_request_dynamic_redirect`) sends `www.deets.solutions` to the apex with a 301, path
  and query kept; read it with `cf rulesets account-rulesets phases get
  http_request_dynamic_redirect -z deets.solutions`. His LinkedIn and
  GitHub profiles both link `deets.solutions` (GitHub's set 2026-11-09). He reruns the
  discoverability check on 2026-11-10; search indexes take days to weeks to catch up.
  **Stamped strings:** `/deetsmusic/` and its demo now carry their `strings.js` text in the
  HTML for crawlers that run no JS (`scripts/stamp-strings.js`, [tooling.md](../tooling.md) §2a).
  A pre-commit hook (`.githooks/`, `core.hooksPath` set on his PC) keeps it current, so
  nobody runs it by hand. Release notes, boards and polls stay JS-only: they are live data.
  The same hook runs `scripts/stamp-crawl.js`: Cool Stuff's JSON-LD project list (from its
  cards) and `sitemap.xml`'s `<lastmod>` dates. **Off the repo:** Bing Webmaster Tools is
  verified by a DNS-only CNAME (`71d4…c74d` → `verify.bing.com`; do not delete it); the 16
  public GitHub repos that had no homepage now point at the site. He turned on Crawler
  Hints (dashboard, Caching > Configuration; the `cf` CLI has no command for it) and connected
  Google Search Console the same day. Nothing is open here; a rerun of the searches is worth
  it from late November, once the indexes have recrawled.
- **`_headers`: the cause found** (zone Browser Cache TTL at 4 h; see its comment), the
  songs.json double header fixed, and security headers added: HSTS, X-Frame-Options, nosniff,
  COOP, and a **report-only** CSP (clean on every page locally).
- **A11y:** the strip's "GitHub ↗" links are named with their project (aria-labelledby, no new words).
- **Walkers:** the frame cycle is a transform now (GPU), not a background-position repaint.
- **DeetsAccounts:** `GET /me` answers a signed-out visitor `200 null`, not 401 (the console
  error). Deployed 2026-10-23 (below).

DeetsAccounts 479562a is pushed and DEPLOYED (version b0a16ad5, 2026-10-23); `/me` answers
signed-out visitors `200 null`, checked live. **Left, his:** set the zone's Browser Cache TTL to
"Respect Existing Headers" (dashboard) so CSS/JS get `max-age=0`; the 404 page's three `[ph]`
lines. **Before the CSP can be enforced:** Cloudflare's bot-detection script is injected inline
into every page with per-request values, so it will report on every load. Enforcing needs that
detection off for the zone, or a nonce. Not run: the resume PDF rebuild (only its `<head>` changed).

**2026-10-20 — Metal, the sixth skin: SHIPPED** (his OK, with DeetsMusic 0.31.0). Ported from the
app: the paints (`palette.css`), the light and shade roles and each theme's metal and floor
(`themes.css`, "Metal"; Sepia turns brass), and `[data-skin="metal"]` in `skin.css` (the app draws
its grain in a canvas; here a static SVG noise, white and black streaks over the theme's metal).
Picker row and Bahnschrift warm-up in `controls.js`. The CSS/JS `?v=` stamps went to 2026-10-20 on
every page but the resume (its PDF rule). 6 × 6 = 36 combos now. Left: the DeetsMusic page's
feature card still says "6 themes × 4 skins / 24 looks" (his words, no `[ph]`).

**2026-10-14 — DeetsMusic admin page: LIVE.** `deetsmusic/admin/`, owner only (gated on
`GET /admin/me`, `noindex`): DeetsMusic's anonymous usage counts (installs per day / week /
month, the version mix, setting shares, a two-setting cross-check, every health metric). Owner
mode on `/deetsmusic/` shows an **Admin** button in the page bar; moderation stays inline. His
strings (approved 2026-10-14). The worker routes and the D1 tables went live the same day
(DeetsSupport `src/usage.js`). The numbers fill once an app release that sends them ships.
[support.md](../support.md) › "The admin page". Note: 18 pages now carry the pre-paint script, and
CLAUDE.md and architecture.md still say 15.

**2026-10-14 — DeetsMusic Rooms replaces the Radio tab: DESIGNED, his calls made, site page
not built.** The Radio tab becomes the DeetsMusic app's own cards in a browser, on the
DeetsMusicRooms worker, so a friend on a Mac can join an app room. YouTube, the Match Desk and
the crew panel go; the site-shell stays; the name is "DeetsMusic Rooms". The app side is built
in the DeetsMusic repo (`docs/features/WebRooms.md` §10). Design for this repo:
**[rooms-web.md](../rooms-web.md)**. **First step:** his two forks (§4: how the two looks share one
page; his entry field). This replaces the 2026-09-16 "PARKED" entry below.

**2026-10-12 — Link previews on every section.** DeetsMusic + its demo SHIPPED first (his
copy, LinkedIn Post Inspector confirmed by him). Then home, Cool Stuff, resume, Movies, League,
Radio and the four games got the same set: description, Open Graph/Twitter tags, and a
1200×630 `summary_large_image` card in `assets/og/`. All cards come from one builder,
`scripts/build-og-cards.py` (screenshot window + emblem tile + Deets and Happy + a pixel
flourish); `node scripts/capture-og-shots.js` re-shoots the pages from production in headless
Edge, playing the games on `?mock` with bots. SOTD keeps its own nightly `build-sotd-og.py`.
After rebuilding a card, bump its `?v=`. Profile and the two privacy pages have no card (not
worth sharing). If he hands over his own DeetsMusic screenshot, add it as that card's `shot`.

**2026-10-11 — Ocean's album light on the site: PUSHED (855f413); his visual pass done.** The app's neon crests
+ stronger glow, a Settings › Album light slider (default 80), and Ocean's edges now default
Soft. [deetsmusic-page-pass.md](deetsmusic-page-pass.md) §7f. Owed: the weak-machine
check and the slider hint's `[ph]`. **Then the same day:** Settings › Card opacity (the
app's row, default 60%), pushed (d13a3ff); his visual pass owed (the nested home-card tiles
stack a touch darker).

**2026-10-06 — The DeetsMusic page's product pass, and the site's Ocean: SHIPPED (pushed to master).**
Two reviews by another AI agent (a page review and a market read) were checked against the app;
the verdicts, his decisions and the forks he settled (§2a) are in
**[deetsmusic-page-pass.md](deetsmusic-page-pass.md)**. **Pass 1:** a tagline under the bar, a
Features box (six tiles 3 + 3, then the "Only in DeetsMusic" pair centered, all one size), Demos
(three screenshots that follow the visitor's own theme × skin: 72 WebPs in
`assets/deetsmusic/shots/`, four skins, Vanilla shows Press), and a Requirements and trust box
(no VirusTotal), all before Release notes. His desk test and copy pass done the same day, alt
texts included: zero `[ph]` on the page. Re-shoot the pictures when the app's look changes
(§3c, "Re-shooting"). **The Ocean:** the app's swell plus a glow from today's SOTD cover,
stronger than the app's (§7e). Every page's `chrome.css` / `controls.js` went to
`?v=2026-10-06b` (`_headers` still doesn't apply). **Open:** a radio-shell and weak-machine check of
the sea (§7e). **Also his:** Download Directly and Windows Store side by side in the install box
(2026-12-02; "no Microsoft Store" is superseded, page-pass §3); a tip jar before the
Reddit launch post, not now (§6.9); the page is partly a portfolio piece but the product leads.

**2026-09-24 — A first-visit onboarding flow for recruiters and new visitors: an idea. The home WALK built for it is RETIRED (2026-12-08, his call: not needed anymore).**
The walk (Deets and Happy leading a first visitor round the home page, ported from DeetsMusic's)
never went live. Its code is out of the site and kept, with its design doc, in
[archive/onboarding.md](onboarding.md) and `archive/walk.js`. `/?tour` just opens the
home page. The open questions below are still open. Aditya is linking the site from job applications (Website, Portfolio and Other URL fields), and a
cold visitor doesn't get what he's built. The home page opens on SOTD, Movies and a nav of 20+
entries, and the pages render with JavaScript, so a link preview or a quick look shows little.
While choosing between `/deetsmusic/` and `/deetsmusic/demo/` for an application, neither felt
self-explanatory: the demo drops you into a player with no framing, and the product page doesn't
lead with "what this is, what I built, why it's impressive." **Goal:** someone arriving from a
resume link understands the headline projects (DeetsMusic, the agent harness, MCP server, games)
and where to click within about 30 seconds. **Open questions:** a "Start here" / recruiter path
on the home page vs. a dedicated landing URL to put on applications; a short framing header on
`/deetsmusic/demo/`; whether the portfolio page should become the front door (2026-11-22: Cool
Stuff is now Portfolio at `/portfolio/`, led by a Live & Demo-able section). **First step:**
walk the site cold from each URL he's used on applications and list where a visitor gets lost.
All copy is his words, so draft structure with `[ph]` strings only.

**2026-09-21 — The DeetsMusic web demo (`/deetsmusic/demo/`): BUILT on branch `demo-time`.**
The real DeetsMusic UI in an iframe with mock songs; the design and the build live in the
DeetsMusic repo (`docs/features/WEB-DEMO.md`). Here: `deetsmusic/demo/` (page, `demo.js`,
`strings.js` — all his words, zero `[ph]`), `app/` (the build — never hand-edit; the DeetsMusic
repo's `npm run demo:publish` replaces it), and one `.dmd-*` block in `main.css`. The app's look
reaches its own box only. **Left:** merge `demo-time` into `master` to go live, and a link to
the demo from the DeetsMusic page if he wants one.

**2026-09-17 — A Status row for DeetsMusic's rooms worker: site side BUILT, one gate left.**
The worker is live (`rooms.deets.solutions`, its own private repo DeetsMusicRooms). The page now
carries the third row: markup under the installer row, a mock branch that serves it healthy in
every mode but `empty`, and `statusSubject_rooms` in his words (zero `[ph]`). Design:
**[rooms-status.md](../rooms-status.md)**. **Left:** the D1 insert in §2a against `deets-support` —
until it runs the row reads "Not monitored". After it, the row appears on the next five-minute
tick and fills its strip over six hours.

**2026-09-16 — DeetsRadio moves onto the DeetsMusic rooms worker: PARKED, and not by this repo.**
DeetsMusic built the rooms worker on 2026-09-17 and decided the same day that **the site is out
of scope** for it (`../DeetsMusic/docs/integrations/ROOMS.md` §13): the Radio tab keeps its own worker and its
own name, and the app owes it no protocol compatibility. If this site ever wants the Radio tab on
that worker, it starts from ROOMS.md as it stands and is this repo's session to run — the five
old differences (rooms that live on when empty, free-form names, preview listeners, YouTube
entries, a browser host) are all still open, and the first two are settled the other way in the
app's design.

**2026-10-23: CAUSE FOUND** — the file does apply; the zone's Browser Cache TTL (4 h) raises
every CSS/JS Cache-Control to 14400, and the songs.json double header is two of the file's own
rules joining. The fix is a dashboard setting (entry above; the `_headers` comment has it all).
The history below is kept for the record.

**⚠ 2026-09-15 — `_headers` has never applied: ON THE DOCKET, first thing next session.**
Found while checking the board-threads deploy, and it is a site-wide bug, not a DeetsMusic
one. Every stylesheet and script on deets.solutions serves Pages' `max-age=14400`, not the
`max-age=0` that file specifies — so **a returning visitor can hold four-hour-old CSS/JS,
and the 2026-08-08 theme-rename class of breakage can still happen.** Apparently true since
the file was written, which means that August fix never took.

The full evidence and the checklist live in the **`_headers` comment itself**; the short
version:
- The original `/*.css` and `/*.js` rules ARE invalid syntax (a Pages pattern takes a
  trailing splat), but rewriting them per directory changed nothing.
- A probe settled it: a custom header added beside the Cache-Control on `/js/*` never
  reached `/js/controls.js` either, so the rules **are not applied at all**, rather than
  applied and overridden on Cache-Control alone.
- One reading does not fit and is the thread to pull first: `/sotd/songs.json` DOES come
  back with the rule, while `/sotd/sotd.js` beside it does not.

**First step:** check the Pages project's build-output directory in the dashboard. If it is
not the repo root, `_headers` is never picked up, which fits every observation. Then a
zone-level Cache Rule. To see the result at all — a rule that never matches is silent:

```bash
curl -sI https://deets.solutions/styles/main.css | grep -i cache-control
```

`max-age=0` is it working; `max-age=14400` is it still being ignored. Until then, assume a
deploy reaches returning visitors up to four hours late, and if a change would BREAK against
the old pair, stamp that page's assets `?v=<date>` by hand — `deetsmusic/index.html` does,
and is deliberately the only page that does.

**2026-09-15 — DeetsMusic board threads: LIVE (all four steps), visual-passed.**
Design: **[support.md "Threads"](../support.md)**. Clicking a Suggestions or Known issues card
opens `#p=<pid>`, a read-only thread; signed-in accounts comment on it under their profile
name and colour; the owner's right-click menu moderates a row. Commits: this repo `a9252cd`,
`3b3f6d5`, `a6cfe59`, `f9773fd`; `../DeetsSupport` `c30c52a`, `dd1128c`, `5a32a35`,
`1df8c86`. Both repos pushed; worker version `024addde`; both migrations run.

Both questions the plan left open were settled by what the code already said, and both are
written up in support.md: the commenter's **name rides the request** (DeetsAccounts' session
payload is `{u, e, iat}` — no name — and it proves nothing either way), and a comment is a
**widened `replies` row**, not a new table (one thread, one chronology, one hidden flag, and
the intake breaker already counts `replies`).

**Copy pass DONE 2026-09-15** (support.md, "Threads" → "Copy"): 17 strings, zero `[ph]`.
Four of the drafts were his own lines said twice, and were collapsed into the originals.

**Visual pass DONE 2026-09-15** — his, in chat: "looks fine".

**What is left: one live test, parked until he releases.** Real sign-in, a real comment and
real moderation have only ever run against the mock, because the `ds_sess` cookie never
reaches localhost. **He runs it himself in the coming days, if and when he officially
releases the page** — not a task to pick up unasked.

Rerunning the visual pass at http://localhost:8787/deetsmusic/?mock: you are signed in AND
the owner there; **signing out in the page** is the one local way to see what a stranger is
sent (no hidden rows, no comment box). The six public posts seed one case each:

   | Card | What it is for |
   |---|---|
   | A lyrics card | a short thread with one row hidden |
   | Last.fm scrobbling | members, then his answer last |
   | A mini player | the long one: eight rows, a **blocked** account, a name and a comment that wrap |
   | The queue forgets its order | the only public thread with a **reporter** row — the one place "Poster" shows |
   | Library sync stalls | a single comment |
   | HomePod volume jumps | **nothing** — where "No replies yet" shows |

The two private posts still open by code (`#t=`), so both views sit side by side.

**Shipped 2026-09-15, in this order:** both migrations (`pid` backfilled onto 3 posts, the
`replies` columns and `blocked` added), `npx wrangler deploy`, the mint-host smoke (every
`music-api` route 200, `/token` still 403 without the UA), then the site. Verified live:
`GET /posts` carries `pid` and **no `code`**, a hidden post's pid 404s exactly as a
nonsense one does, `/p/<pid>` leaks no `code`/`meta`/`source`, a comment without a cookie
is 401 and without an Origin 403, both `/admin/` routes 403 to a stranger, and a vote by
`pid` round-tripped +1/−1 back to 0.

✅ **The `code` leak is closed.** Every code that sat on a public board between 2026-09-11
and today should still be treated as known.

**Then — the next step for threads, proposed not built:** a **thread's size on its card**.
A board card gives no sign a thread exists, so every click is a gamble. Written up in
[support.md "Next step"](../support.md), with the thing that has to change alongside it: none
of the three reply paths drops the board's 60 s edge cache today, which only becomes a bug
once a card carries a count. His call on whether it earns the space.

**2026-09-16 — POLLS: LIVE.** Design (and what the
build added to it): **[support.md "Polls"](../support.md)**. Worker routes, the page, the
mock and `migrations/2026-09-15-polls.sql` are all written and check out — the mock's
poll routes pass 29 assertions and every worker SQL statement was run against real
SQLite. Shipped in the documented order on 2026-09-16: the migration on the remote D1 (three
tables, four indexes), then `npx wrangler deploy` (version `42d0c431`), with the site
already pushed. **What has NOT happened is a real poll** — nobody has cast a vote on the
live boards yet, and a signed-in vote can only be tested live, like comments before it. **His visual and copy passes are DONE** (2026-09-15: cards instead of bars, four
in view then a sideways scroll, most votes first, a Vote button so picking is local,
the controls grouped vote / contribute / manage, one control scale — and every
string approved, zero `[ph]`). Both repos are committed and pushed.

The design this was built from:
**[support.md "Polls"](../support.md)**. A commenter puts a poll under their comment or
instead of one; people add options and vote; bars animate; a board card shows a thread HAS
one, beside the comment count. A poll hangs off a comment rather than being its own kind of
row, so it inherits the identity, the moderation and the hidden flag threads already
settled — and because a vote carries a uid, **a poll can be an honest ballot where ▲
deliberately is not**. The comment count on a card is still unbuilt; the poll's own flag is, and it
is deliberately a flag and not a tally, which is what keeps votes out of the board cache.
**The five questions it opened are settled and built** (2026-09-15, that doc's "Settled"): anyone may
add an option, counts show before you vote, one-or-several is chosen at creation, and a
poll closes when its thread reaches `fixed` / `wontfix` / `closed` — no cron. Open options
buy a new obligation: a hidden flag per option and an owner-only route to set it, built
with the feature rather than after it.

**2026-09-15 — site UI port: steps 5 and 7 open.** Design: **[ui-direction.md](../ui-direction.md)**.
- Step 5, the look schedule: he chose **one shared synchronous `js/prepaint.js`** over the
  inline pre-paint head scripts. Mind the `RETIRED` / `R` map rule in CLAUDE.md.
- Step 7, the arrow-key pass.
- Three `[ph]` strings in the `S` table of `js/controls.js` await his wording: the sun/moon
  labels and the "Animate look changes" hint.

**DeetsMusic page — follow-ons** ([support.md "Open"](../support.md)):
- Apple in status: needs his read of the D.7 terms.
- Help before "report".
- Health routes on the other workers (only the mint and this site have one).
- `POST_RL` is shared by posts, replies, votes and closes; split it if the boards get busy.
- The in-app report form, redactor and My reports are DeetsMusic-repo work (its HANDOFF).

---

## Parked and unmerged

Last recorded state, from session memory — **verify against git before acting.**

| Item | State | Doc / where |
|---|---|---|
| **DeetsShips** | Site branch deleted unmerged (his call, 2026-12-13); last commit `922f106`, recoverable by hash while GitHub keeps it. Worker still deployed at `ships-api.deets.solutions` (private repo). | `docs/ships.md` at `922f106` |
| **King of the Coop** | Scaffold on branch `King-Of-The-Coop` (2026-07-22). Waiting on his hand-edit of `docs/coop-mechanics.csv` and his answers on the Farmer, techs and objectives. Never invent mechanics. | `docs/coop.md` on the branch; prototype in `../KingOfTheCoop` |
| **`deets-imperium` branch** | Last commit 2026-08-21 (a SOTD refresh). Purpose unrecorded — ask him. | — |
| **Radio seek armor r3** | Unverified since 2026-07-16; his two-browser test is the gate. YouTube Data API key parked (null). | [youtube.md "Sync armor"](../youtube.md) |
| **Cities** | Disconnect-rejoin not verified live; robber-UI chat queued. | [cities.md](../cities.md) |
| **Poker** | Top-up rebuy not built. | [poker.md](../poker.md) |
| **Accounts stats** | Outbox sweep and Elo not built; bot tier isn't on results rows yet (goes with Elo). | [stats.md](../stats.md) |
| **Tanks** | RETIRED 2026-11-23 (removed from the site; restore from `7da1351`). Doom is design-only. | [archive/tanks.md](tanks.md), [realtime.md](../realtime.md) |
| **Mahjong** | Bots draw ~51% of hands (needs real shanten counting). | [bots.md](../bots.md) |

---

## Known gotchas

- **Registry writes from a Claude desktop session are not real.** The app is an MSIX
  package, so `HKCU\Software\Classes` writes from its shells land in a private hive
  (DeetsMusic HANDOFF, 2026-09-13). Anything that must reach the real registry runs from
  his own terminal.
- **Two sessions push in parallel.** Fetch and check each repo against origin before
  building, especially the worker repos.
- **The `ds_sess` cookie never reaches localhost.** Owner and signed-in paths are only
  real on deets.solutions; `?mock` fakes them.
- **Mocks don't model disconnects** — rejoin behavior is only testable live.
- **A same-document hash navigation doesn't reload.** Use `location.reload()` when testing
  a page in the browser pane.
- **The zone's Browser Cache TTL is "Respect Existing Headers" (FIXED 2026-11-23, via
  `cf`).** From 2026-10-23 to then it sat at 4 h and overrode `_headers`' `max-age=0`, so
  CSS/JS could reach returning visitors 4 h late. Now the live CSS answers
  `max-age=0, must-revalidate`. Check: `cf zones settings get browser_cache_ttl -z
  deets.solutions` must say `"value": 0`. The `?v=` stamps (architecture.md, "Token stamps")
  are now a second guard, not the only one: keep bumping them on what you change.
- **A URL matching two `_headers` rules gets both rules' headers, joined.** To replace
  one, detach it first with `! Header-Name` (the feeds do).
- **A re-vendor can strip live features.** Check what the deployed workers carry before
  re-vendoring `games/table-do.js` while a games branch sits unmerged.

---

## Finished

One line each: date, what, and the commit's subject line (find it with `git log --grep`). Newest at the bottom.

- 2026-12-13 — Remote branches cleaned up: 29 deleted, DeetsShips unmerged (last commit `922f106`); origin holds only `master`. No commit (a git operation).
- 2026-12-13 — AGENTS.md (Codex instructions) brought onto `master` from the local `re-dezine`. `de50f0d`
- 2026-12-13 — `_headers` revalidates `/deetshealth/*`. `54d6ee1`
- 2026-12-13 — Docs pass: each doc's history to `archive/<doc>-history.md`, every doc checked against the code. `b523792`
- 2026-12-13 — HANDOFF rebuilt as a board, with docs-check fact 8. `adace2e`
- 2026-12-14 — How history reaches the archive: replaced text moves verbatim to `archive/<doc>-history.md`, this Finished list, docs-check warning 9. "Docs: history moves to the archive as it is replaced"
- 2026-12-14 — Home fills the wide layout; a shared `.shelf` for scrolling card rows. "Home: content grows into the wide layout; a shared .shelf"
- 2026-12-14 — One card look: card material in a single `chrome.css` list that follows the skin. "One card look: card material in a single list that follows the skin"
- 2026-12-14 — Ocean's four Settings rows retired, with Sand edges and the slider row; unused Ocean and Glass strings deleted (his call). "Settings: retire Ocean's rows, Sand edges and the slider row"
- 2026-12-14 — DeetsRadio and League pages retired (his call): pages, CSS, nav item, CSP hosts; `/radio/` → `/deetsmusic/`, `/league/` → `/portfolio/`; the Apple token stays for Rooms. "Retire the DeetsRadio and League pages"
- 2026-12-14 — DeetsLeague and DeetsRadio workers taken down: D1s exported (counts checked), then workers, D1s and the CACHE KV deleted. "Docs: the League and Radio workers are taken down"
- 2026-12-14 — DeetsRadio and DeetsLeague repos: READMEs marked archived, made public, archived; Portfolio cards moved to Tools & systems with GitHub links. "Portfolio: the retired workers as public archives"
- 2026-12-14 — Portfolio: DeetsRadio and DeetsLeague cards reworded as archived (his approval of the drafts); the pre-commit hook switched on in this checkout. "Portfolio: DeetsRadio and DeetsLeague cards read as archived"
- 2026-12-19 — Added the admin pages, legacy Worker compatibility and public usage disclosure. "DeetsMusic: add Publishing, Owners and usage metrics to the site"
- 2026-12-25 — Added a preview and private playlist creator for Deets’ 2026 picks. "SOTD: create a private Apple Music playlist from the journal"
- 2026-12-26 — Retired the DeetsBall site demo and archived its room code before removing the Worker. "Retire the DeetsBall demo and archive its draft Worker"
- 2026-12-26 — Updated the local race display and phone bets. "Show DeetsParty chip totals and animate the ten-column track"
- 2026-12-26 — Kept bets visible during simulated challenges. "Slide DeetsParty challenges inside a fixed race layout"
- 2026-12-26 — Simplified the host heading and moved controls beside final position totals. "Show DeetsParty round bets beside the lanes and clear them on payout"
- 2026-12-26 — Shortened the round meters and added chip standings. "Show DeetsParty player and team chip leaders"
- 2026-12-26 — Added timed math and simulated answer delivery. "Run a 30-second DeetsParty math challenge with live standings"
- 2026-12-26 — Grouped math standings by team and automated challenge starts. "Start DeetsParty challenges when everyone locks or skips"
- 2026-12-26 — Timed the score and results screens and changed tie awards. "Advance DeetsParty races automatically and award ties the lower place"
- 2026-12-26 — Set the four-round order and rescaled race bonuses. "Run DeetsParty through Math, Trivia, Memory and Art once"
- 2026-12-26 — Varied math answer ranks and recorded the self-paced trivia plan. "Randomize DeetsParty math distractors independently of button order"
- 2026-12-26 — Added the Tamil film pull, self-paced team quiz and host timeline. "Run DeetsParty Tamil trivia with a shared 120-second clock"
- 2026-12-26 — Added early finishes and release years beside film titles. "Let DeetsParty developers end challenges and skip waits"
- 2026-12-26 — Built the three Memory games and fetch animation. "Run DeetsParty Memory with timed phone recall and Deets and Happy playing fetch"
- 2026-12-26 — Added touch drawing and team voting in round four. "Run DeetsParty Art with a shared prompt and live gallery votes"
- 2026-12-26 — Grouped simultaneous drawings into four-team ballots and lowered Deets in fetch. "Run sequential DeetsParty votes with five-second breaks"
- 2026-12-26 — Added the team reveal, full standings and personal game stats. "Celebrate DeetsParty winners after the final payout"
- 2026-12-26 — Automated every seat with five-second stages. "Preview a full DeetsParty game from the dev controls"
- 2026-12-26 — Revised announcements, prompts and feedback across all four rounds. "Give DeetsParty direct player prompts and concise host announcements"
- 2026-12-26 — Reserved /party/ for rooms. "Move the DeetsParty playground to /party-dev/"
- 2026-12-29 — Kept journal rows and toolbar menus within the phone screen. "Fit SOTD and Movies rows and menus to mobile screens"
- 2026-12-29 — Kept both journal toolbars in reach while scrolling. "Pin the SOTD and Movies phone toolbars and enlarge touch targets"
- 2026-12-29 — Added the approved indicator to expandable journal rows. "Show expansion chevrons in SOTD and Movies Line view"
- 2026-12-29 — Built the local drawing game with optional teams, anonymous voting and host pacing. "Make individual drawing the default DeetsParty playground"
- 2026-12-29 — Added early submission and a host count. "Let DeetsParty artists submit their drawings early"
- 2026-12-29 — Isolated the phone viewport, with site navigation, sizing and rotation. "Preview the DeetsParty player inside the mobile site"
- 2026-12-29 — Added a desktop host preview, compact phone join panel and roster-driven counts. "Count DeetsParty joins in separate host and player previews"
- 2026-12-29 — Added the host TV view with a browser-tab fallback. "Show DeetsParty drawing in fullscreen with or without native support"
- 2026-12-29 — Added side-by-side TV testing, stable host controls and team stacks without kicking. "Preview the TV layout beside the phone and group DeetsParty players by team"
- 2026-12-29 — Simplified the lobby heading and team labels, then queued room wiring. "Make drawing the default DeetsParty playground with host and phone previews"
- 2026-12-29 — Added live anonymous rooms, host roster locking, QR join and tab takeover. "Connect DeetsParty to the live room Worker and share lobby controls"
- 2026-12-29 — Added automatic teams, bounded lobby fades and drawing through results. "Run the DeetsParty drawing round across connected players"
- 2026-12-30 — Balanced sets, updated timers and fetch, and added live tallies, artist reveals and animated team scores on TV and phones. "Update DeetsParty drawing rounds, live voting and artist reveals"
- 2026-12-30 — Built the placeholder trivia board, quizmaster phone and playground transition. "Run team trivia after Drawing in DeetsParty"
- 2026-12-30 — Rehearsed both games locally at 8, 37 and 80 players. "Reuse DeetsParty galleries and preserve drawings across reconnects"
- 2026-12-30 — Configured owner bindings and deployed the trivia Worker from d554332. "Hand off the live DeetsParty controller for physical testing"
- 2026-12-30 — Grouped Join and Host and removed the playground link. "Simplify the live DeetsParty entry panel"
- 2026-12-30 — Enabled three-person playtesting with peer votes. "Allow small DeetsParty rooms to start Drawing"
- 2026-12-31 — Adopted the snowy skyline for host and phone in rooms and the playground. "Make City at Midnight the DeetsParty default"
- 2026-12-31 — Verified partial and bonus awards through the quizmaster phone and local Worker. "Allow custom trivia awards from the quizmaster phone"
- 2026-12-31 — Imported 20 drawing prompts and 25 trivia tiles for rooms and the public playground. "Load the NYE drawing and trivia decks in DeetsParty"
- 2027-01-01 — Added owner Drawing controls, a two-player game picker, exit recovery and shared team scores. "Host DeetsParty from a phone and carry team scores between games"
- 2027-01-01 — Matched lobby control sizes, added inline confirmation and completed both game orders. "Continue from Jeopardy to Drawing and keep cumulative standings"
- 2027-01-01 — Reduced sketch upload traffic and tested 80 simultaneous artists. "Send incremental DeetsParty drawing drafts"
- 2027-01-01 — Verified lossless gallery preloading and draft recovery for 80 players. "Decode and preload DeetsParty voting galleries"
