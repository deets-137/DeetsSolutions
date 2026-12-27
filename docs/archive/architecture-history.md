---
status: archived
sources: []
updated: 2026-12-13
---
# Architecture — history

Moved verbatim out of [architecture.md](../architecture.md) on 2026-12-13: the dated
stories, his calls in narrative form, and passages the code has since overtaken. The live
doc describes the site as it is now. Kept for debugging and for coming back to. Relative
links were repointed from `docs/` to this folder; the words are unchanged.

## Renaming a theme or skin id: the two renames

The 2026-08-08 rename (Fairy → Lilac, Glade → Green, Hornet → Black & Yellow,
Viper → Black & Red, CyberStorm → Retro-Future) did 1–3 but not the two-phase
dance, and briefly rendered unstyled for anyone holding a cached stylesheet.
That is what prompted `_headers`.

The 2026-09-17 rename (Retro-Future → Cyber, with DeetsMusic) closed the window in
one deploy instead: every page's `chrome.css` and `controls.js` link, and
`chrome.css`'s four `@import`s, carry `?v=2026-09-17`. New HTML therefore asks
for stylesheet URLs no browser has cached, since `_headers` still does nothing.
Saved `retro-future` ids migrate through `RETIRED` and each page's pre-paint map.
Bump the stamp on the next change to a token sheet.

## Token stamps, as written on 2026-10-23

`_headers` does apply (2026-10-23); its
`max-age=0` is raised to four hours by the zone's Browser Cache TTL until that
is set to "Respect Existing Headers", so the stamps are what keep a deploy fresh.

(The setting was flipped on 2026-11-23: HANDOFF.md, "Known gotchas".)

## Sprite walkers: the rides, as first written

`js/walkers.js` (pages opt in by including it; every page but Resume does)
spawns one walker soon after load and then keeps the gap between strolls
under 30 seconds: Deets alone, Happy alone (who may pause for a sit), or
the pair with Happy trailing. On skins with a ride, some strolls become the
pair riding it instead — Ocean's rowboat along the bottom, Glass's hot-air
balloon drifting across at altitude.

## The wide layout: origin

Built 2026-11-23 (branch `re-dezine`).

## Home: the side stack, before the DeetsMusic card

the SOTD hub (hero, stat chips, cover calendar, liner notes) on the left
and a side stack of two `.home-card` sections — Cool Stuff and Movies —
on the right (single column under 60rem).

## DeetsRadio entry, as written before 2026-12-13

Shared listening rooms — everyone in a room hears the same music on one
synchronized clock. Full design in [radio.md](../radio.md) (room protocol,
countdown-synced starts, Apple/Spotify plans); currently **phase 1**: the
whole UI runs against an in-page mock transport (`radio/transport-mock.js`,
real protocol + transport rules, fake catalog, no audio). Three cards —
Search · Queue · History — under a now-playing transport strip; the bar
carries a League-style station combobox. Two page-specific rules: **all
user-facing copy lives in `radio/strings.js`** and is handwritten by Aditya
(`[ph]`-prefixed entries are unshipped placeholders — never write copy
inline), and the blank album cover is the hand-drawn sprite at
`assets/sprites/radio/cover-blank.svg` (keep the path, replace the art).

## DeetsCities entry, as written in phase 1

A real-time hex-settlement board game (no trademarks — resources/pieces
are generic in code, named in `cities/strings.js`). Full design in
[cities.md](../cities.md); currently **phase 1**, mock-playable at
`cities/?mock`. Anatomy mirrors radio: a `.sotd__bar` table-code combobox,
a stable **bento** (board · dice · players · log · role tiles), and the
same transport interface — but the rules live in `cities/engine.js`, a
**pure, DOM-free module** (`applyAction(game, action, ctx) → {game,
events}`) that the in-page mock (`transport-mock.js`, phantom seats that
also auto-play and answer trades) runs directly, and that the Phase-2
worker will vendor verbatim. Page-specific rules: **copy lives in
`cities/strings.js`** under the `[ph]` convention (a first pass adopted
DeetsRadio's approved wording where it maps, room→table); the **board and
cards are a token carve-out** (a fixed game palette that ignores
theme/skin, like League's champion art), while every other surface stays
on the token system and must survive all 30 combos; and the bento obeys a
**no-reflow rule** — the log is JS-locked to a constant height and scrolls
internally, the trade panel floats full-height over the board rather than
pushing tiles, and the play area's build/trade tray opens in-panel. Tab is
**not** `data-nav-core` and is **desktop-only** below 56rem.

## DeetsMahjong entry, as written in phase 1

Hong Kong mahjong, locked to four seats. Full design in
[mahjong.md](../mahjong.md); currently **phase 1**, mock-playable at
`mahjong/?mock` against host-added bots. Built on the DeetsCities
playbook wholesale: the same bar/bento anatomy (table · dice · players ·
log · rack tiles, plus the claim window docked where cities' trade hub
sits), the same transport interface, and a **pure, DOM-free
`mahjong/engine.js`** the deployed worker (`../DeetsMahjong`,
`mahjong-api.deets.solutions`) vendors verbatim alongside the shared
`games/table-do.js` and `games/colors.js`. Both games now sit on ONE
foundation — the table shell, transport, seat colors, DO base and their
CSS all live in `games/` + `styles/table.css`
([docs/games.md](../games.md)). What's new versus cities is **hidden information**:
hands, the drawn tile, and per-seat claim options ride only each
connection's `you`; the transport (mock today, worker later) builds
per-seat views and masks claim acks. Page-specific rules: **copy lives
in `mahjong/strings.js`** under the `[ph]` convention (everything is
still `[ph]` — Aditya's pass pending); the **tile faces, backs, dice,
and felt are the token carve-out** (`--mj*` literals; hand-drawn sprites
swap in at `assets/sprites/mahjong/{deck}/tile-{id}.png` + `back.png`,
two host-picked decks — `numeral/`, `traditional/`);
the bento keeps cities' no-reflow spirit. Tab is **not** `data-nav-core`
and is **desktop-only** below 56rem.

## Portfolio: how the page got its shape

Named "Cool Stuff I Did" at `/cool-stuff/` until
2026-11-22 (his call): the old URL 301s here (`_redirects`), and the home
card keeps the old title and its intro line for now (his call).

Since 2026-11-23 the page is the link he gives recruiters. Its bar holds his
name, a split Resume | download pill (`.split-cta`: two links, each with its own
hover; the icon's gate animation is `js/download-gate.js` plus main.css's
"Download gate"), and the GitHub and LinkedIn pills. Under them, on the bar's
own panel, is the pitch in two tiers (`.cool__lede`): a headline with the role
(`.cool__headline`), then a quieter line with the proof (`.cool__support`).
Then, above the sectioned list and outside the section
nav, with no heading (his call: they are the page's gems, not a section), the
three flagships he chose (`.cool__featured`): DeetsMusic for Windows (product
and API skills), DeetsHealth (healthtech, AI agent and API skills) and
Deets.Solutions (WebSockets and Cloudflare). They are `<article
class="feature">` cards in exactly a `.project` card's material
(`.feature-grid`, `.feature__*` in `main.css`). They are never
`class="project"`: each of these projects already has its card further down,
and the scripts above would count it twice. His intro line sits under these
cards (`.cool__aside`), leading into the list.

The sections (his call, 2026-11-22): **Live & Demo-able** first, in three
`.cool__group`s, one per flagship (DeetsMusic, DeetsHealth,
Deets.Solutions), each followed by the projects that hang off it, plus
DeetsPics in its own one-card group beside DeetsHealth's (a
`.cool__group-row`: one-card groups side by side, each titled); then
Apps & experiences (Games folded in), then Tools & systems. A project's
card links to its repo under the repo's current name (DeetsHealthiOS is
the old DeetsHealth, renamed; DeetsHealth is now the phone agent).

## Resume: the card bullet and the Skills groups

- One scrolling page in DeetsHealth's shell (his call, 2026-11-22): each
  section is its own `.resume__sheet` card — the skin's card material — so
  busy canvases (Cyber's grid, Glass's aurora) stay behind a plate.
  Vanilla's card is flush with the canvas by design.

- Skills is four labelled groups (his calls, 2026-11-22), in the page's
  own order (customer work, then the healthcare domain, then the build
  side): Customer & Product, Healthcare Technology, Epic Certifications,
  Technical. The certifications are one bullet each; the other three are
  `.resume__inline` lines, items apart by his "•", each item kept whole.
  R lives in Technical (it was only in the master's older Skills line).
  Education carries his Enigma at UCLA role, its name a link to the club.

## Local dev & deploy: `_headers` and the DeetsMusic `?v=` stamps

- **`_headers` (repo root) overrides Pages' asset caching.** Pages serves
  HTML as `max-age=0` but static assets as `max-age=14400` — four hours in
  which a returning browser uses its cached CSS/JS *without asking*. Since
  the HTML is always fresh, a deploy pairs new markup with an old stylesheet,
  which is how the theme rename shipped a site that rendered unstyled for
  anyone who had visited recently. `_headers` sets `max-age=0,
  must-revalidate` on `/*.css` and `/*.js`, trading a ~100-byte 304 per asset
  per load for never thinking about it again. Three things worth knowing:
  `must-revalidate` alone does not help (it only applies once a response is
  already stale); purging the Cloudflare cache does not help (the stale copy
  is on the visitor's disk, not at the edge); and the globs match by
  extension, not directory, so per-tab and per-game assets are covered too.
  The generated JSONs are deliberately left on the default.
- **`?v=` stamps on the DeetsMusic page's assets** (moved here from a comment
  in `deetsmusic/index.html`, 2026-10-12). On 2026-09-15 `_headers` was found
  not to be applying at all, so a returning visitor keeps a four-hour-old
  copy of each CSS/JS file. Harmless for most changes, but not for the
  board-threads deploy: the worker began sending a post's pid instead of its
  code, and the previous `deetsmusic.js` looked for a code, so its up-arrow
  failed. `index.html` is `max-age=0` either way, so a stamped URL is one the
  visitor's cache has never seen and is fetched at once. Bump the date when
  that page's JS or CSS changes; drop the scheme once `_headers` works.

(The "globs match by extension" claim was wrong: `_headers` has one rule per
directory. `_headers` was found to apply on 2026-10-23; the zone's Browser
Cache TTL was what hid it, flipped 2026-11-23.)

## 2026-12-26: DeetsBall demo retirement

   `options` entry in `controls.js`, and the `<html>` attributes on all 22

3. The **same map, mirrored into every pre-paint head script** (22 pages
   as of 2026-12-02, `404.html` included; they must stay byte-identical, since

Eleven pages leave it out: Resume, the 404, `auth/done.html`, both Privacy
pages, the three DeetsBall pages, the DeetsHealth demo, and the DeetsMusic

intros (the Privacy pages). Fourteen pages use `.page-bar` directly: Home,

DeetsMusic page and its demo and admin pages, the three DeetsBall pages, and
the DeetsHealth demo. The other eight — SOTD, Movies, League, Radio, Profile,

  (`.site-nav__home`, wide only), then DeetsMusic, DeetsBall, DeetsHealth,

### DeetsBall (`ball/`, `ball/draft/`, `ball/draft/room/`)

**A demo, not the product** ([ball.md](ball.md)). `ball/` lists a team's
players from `ball/snapshot.json`, a copy of a DeetsBall snapshot (never
hand-edit it). `ball/draft/` and `ball/draft/room/` run a draft against the
demo worker at `ball-api.deets.solutions`. All three carry `noindex` and stay
out of the sitemap; the nav's DeetsBall group links `ball/`. Copy is
`ball/strings.js`, written plainly with no `[ph]` (his call). Styles are
main.css's DeetsBall sections.


  `/profile/*`, `/sotd/*`, `/ball/*`, `/deetshealth/*`,

  by **two hashes**: the pre-paint head script (byte-identical on all 22

Replaced when Aditya retired the DeetsBall demo and draft Worker.

## 2026-12-26: DeetsParty page

   `options` entry in `controls.js`, and the `<html>` attributes on all 17
3. The **same map, mirrored into every pre-paint head script** (17 pages
Eight pages leave it out: Resume, the 404, `auth/done.html`, both Privacy
the DeetsHealth demo. The other six — SOTD, Movies, Profile,
  `/deetsmusic/*`, `/cities/*`, `/mahjong/*`, `/poker/*`,
  by **two hashes**: the pre-paint head script (byte-identical on all 17

Replaced when DeetsParty joined Games.

## 2026-12-26: Separate DeetsParty playground

   `options` entry in `controls.js`, and the `<html>` attributes on all 18
3. The **same map, mirrored into every pre-paint head script** (18 pages
  `/deetsmusic/*`, `/cities/*`, `/mahjong/*`, `/party/*`, `/poker/*`,
  by **two hashes**: the pre-paint head script (byte-identical on all 18

Replaced when the playground moved to /party-dev/.
