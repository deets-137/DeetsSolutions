---
status: foundation
sources: [js/controls.js, js/section-nav.js, js/account.js, js/walkers.js, styles/chrome.css, styles/themes.css, styles/skin.css, scripts/dev.js, _headers]
updated: 2026-12-31
---
# Architecture

Technical companion to the [README](../README.md). The README says what the
site is; this file says how it works. Dated history (renames, his calls in
narrative form, how pages got their look) is in
[archive/architecture-history.md](archive/architecture-history.md). No build step, no framework, no
dependencies — every page is plain HTML that loads `styles/chrome.css`
(plus `styles/main.css` on the non-game tabs — see
[css-split.md](css-split.md)), `js/controls.js`,
`js/toast.js` (the shared toast host — see
[ui.md](ui.md), "Toasts"), and (for the home hub and the journal pages)
one page-local script.

## Appearance system: theme × skin

Two orthogonal axes, ported from the DeetsMusic app:

- **Theme = color only**, set as `data-theme` on `<html>`: Lilac, Green,
  Sepia, Moonlight, Black & Yellow, Black & Red. Every one of the six is
  named for the color it is rather than a mood it evokes — describing the
  mood is the skin axis's job.
- **Skin = everything that isn't color** (type, shape, material, motion),
  set as `data-skin`: Press, Ocean, Cyber. Vanilla, Glass and Metal were
  retired 2026-11-24 (his call) to their closest feel, Press, Ocean and Cyber,
  through `RETIRED`; their code is kept in
  [archive/old-skins.md](archive/old-skins.md).

Ids are the lowercase slug of the label (`black-yellow`, `cyber`).

Any theme pairs with any skin — 6 × 3 = 18 combos, all of which every
component must survive. That works because tokens cascade in strict tiers:

```
styles/palette.css   Tier 1  raw --paint-* hexes (the only hex codes anywhere)
styles/themes.css    Tier 2  color roles (--canvas, --title, --text, --card,
                             --surface, --border …) per [data-theme]
styles/skin.css      Tier 3  non-color tokens (--font-title, --radius-card,
                             --shadow-card, --dur-fast, --hover-lift …)
                             per [data-skin]
styles/chrome.css    Tier 4  shared rules + the tier 0-3 @imports; every
                             page links this FIRST
styles/main.css      Tier 4  one section per non-game tab (no imports)
styles/journals.css  Tier 4  SOTD and Movies card and toolbar adjustments
styles/table.css     Tier 4  the game table shell (`gt-` prefix)
<game>/<game>.css    Tier 4  one game's own art + layout
```

All tier-4 files reference ONLY tier 2/3 tokens.

**Token discipline:** no tier-4 file hardcodes a color or a geometry value.
If a rule needs a value that doesn't exist as a token, the fix is a new role
in tier 2/3, not a literal in tier 4. `themes.css` and `skin.css` open with
banners documenting every role.

**One card look.** The card tokens (`--card`, `--card-border-width`,
`--card-border`, `--radius-card`, `--shadow-card`, `--card-backdrop`) are applied
by one rule, `chrome.css` "Card material", which lists every card on the site.
A card never repeats them. A new kind of card is added to that list
([css-split.md](css-split.md), "Card material lives in one place").

`js/controls.js` renders the Vibe settings menu (its structure, state, and
known constraints are documented in [ui.md](ui.md)), persists both choices
in `localStorage` (`deets-theme` / `deets-skin`), and injects two inert
decorative SVG layers that individual skins opt into via a display token:
the **storm** (Cyber's lightning bolts) and the **ocean** (Ocean's swell:
three depth bands painted by `js/ocean.js` + `js/ocean-worker.js`, which
`controls.js` loads only when the skin is Ocean, plus a glow in today's Song
of the Day cover color —
[ui.md](ui.md) "Motion"). The storm's geometry lives in `controls.js`; in
both cases the ink is a theme role and the motion is skin tokens.

DeetsParty sets `data-custom-background` on the root to skip both ambient
layers and the Ocean worker. After the shared pre-paint script,
`party/midnight.js` pins Ocean and Moonlight for this page only. See
[City at Midnight](party.md#city-at-midnight).

Each page resolves both axes inline in `<head>`, before CSS paints, so
there's no flash of the wrong look. A saved choice wins; otherwise both axes
follow the OS light/dark preference, landing on **Lilac × Press** (light) or
**Black & Red × Ocean** (dark), his call 2026-10-23. That default logic lives in two places on purpose — the pre-paint head script on every
page and the AXES table in `controls.js` — and they must be kept in sync.

### Renaming a theme or skin id

An id is a contract with every visitor's `localStorage`, so a rename is a
migration, not a find-and-replace. Three things move together:

1. The `[data-theme]` / `[data-skin]` block in `themes.css` / `skin.css`, the
   `options` entry in `controls.js`, and the `<html>` attributes on all 19
   pages.
2. A **`RETIRED` entry** in `controls.js` mapping old id → new. `current()`
   resolves through it and `apply()` writes the new id back, so a saved choice
   self-heals on first load instead of silently falling back to the default.
   One map serves both axes, which is safe only while no id appears on both.
3. The **same map, mirrored into every pre-paint head script** (19 pages
   as of 2026-12-26, `404.html` included; they must stay byte-identical, since
   `_headers`' CSP allows the script by its hash) — an id
   resolved only after `controls.js` runs is exactly the flash of the wrong
   look those blocks exist to prevent.

There is also a cache hazard specific to renames: HTML and CSS are separate
requests, so a visitor can hold new markup and an old stylesheet that has never
heard of the new id. `_headers` (see "Local dev & deploy") shrinks that window
to nothing in the normal case. To close it by construction — worth it for a
rename that lands during heavy traffic — go two-phase: ship the CSS carrying
**both** selectors (`[data-theme="fairy"], [data-theme="lilac"]`), flip the
HTML in a later deploy, then drop the alias. Stamping the asset URLs
("Token stamps", below) also closes it in one deploy. The two past renames
(2026-08-08 and 2026-09-17) are told in the history file.

### Token stamps

Every page links its CSS and JS with a `?v=<date>` stamp
(`chrome.css?v=…`, `controls.js?v=…`, `main.css?v=…`), and `chrome.css`'s four
`@import`s carry their own. A stamp is the date it was last bumped, with a
letter added for a second bump the same day (`2026-11-24b`). New HTML
then asks for a URL no browser has cached. Stamps differ by file and by page:
not every page links the same `main.css` stamp. Bump a file's stamp when you
change it.

Since 2026-10-23 every page's `<head>` also **preloads** `chrome.css`'s four
`@import`s (fonts, palette, themes, skin), so they download beside
`chrome.css` instead of after it (PageSpeed's render-blocking chain). A preload
only helps when its URL is exactly the import's, `?v=` included. So a change to
a token sheet is three edits: its `@import` stamp in `chrome.css`, its preload
in every head, and `chrome.css`'s own stamp in every head (so a visitor holding
the old `chrome.css` gets the new imports). A missed preload costs a second
download, not a broken page. `_headers` applies and asks for `max-age=0` (the
zone's Browser Cache TTL was set to "Respect Existing Headers" on 2026-11-23),
so the stamps are a second guard, not the only one.

## Sprite walkers

A third decorative layer: Deets and Happy — the pixel-art characters from
the DeetsLife game — strolling across the bottom of the viewport.
`js/walkers.js` (pages opt in by including it) spawns one walker soon after
load and then keeps the gap between strolls under 30 seconds: Deets alone,
Happy alone (who may pause for a sit), or the pair with Happy trailing.
Nine pages leave it out: DeetsParty, Resume, the 404, `auth/done.html`, both Privacy
pages, the DeetsHealth demo, and the DeetsMusic
demo and admin pages.

The rides (Ocean's rowboat; the hot-air balloon, still keyed to the retired
Glass skin) do not auto-spawn. `randomKind()` in walkers.js has held them back
since 2026-07-13, while he redraws the art; `DeetsWalkers.spawn` (below) still
summons either for testing.

The character art is the game's own
4-frame side-walk strips in `assets/sprites/`, played by a CSS `steps(4)`
animation at the game's 7 fps (the "Sprite walkers" section of `chrome.css`);
the travel is a Web Animations API animation so the sit break can pause it.
Walkers are `aria-hidden`, `pointer-events: none`, sit above `.site-main`
but below the header's menus, and are never spawned under
`prefers-reduced-motion`. `DeetsWalkers.spawn("deets" | "happy" | "pair" |
"boat" | "balloon")` in the console summons one on demand.

Art contracts: the character sprites are copied from the game repo
(`../DeetsLife/game/assets/sprites/`) — if the game art is redrawn, re-copy
the strips. The rides in `assets/sprites/vehicles/` are single-frame
composites (both characters drawn aboard), **graybox placeholders awaiting
Aditya's art**: `boat.png` 96×72, `balloon.png` 64×96, side view facing
LEFT (walkers.js mirrors for rightward travel), rendered at 2×. Same
filename + size = drop-in, zero code changes; a new ride is one `SPRITES`
entry in walkers.js plus a `.walker__sprite--<name>` block in chrome.css.

## Page bar

Every page opens with the same header panel: `.page-bar`, title left and
optional action pills (`.home__cta`) right. Since 2026-11-23 a page's
tagline or status line sits inside the bar, in its second tier: a full-width
row under a hairline (`.page-bar__lede`), with an optional full-strength
`.page-bar__headline` and a quieter `.page-bar__support`, both at a reading
width with balanced line breaks. Home and Portfolio carry his pitch (keep the
two identical), Resume its updated-on date, DeetsMusic its tagline, and the
404 its message. The `.page-meta` dim line under the bar remains for longer
intros (the Privacy pages). Eleven pages use `.page-bar` directly: Home,
Portfolio, Resume, the 404, both Privacy pages, the auth landing, the
DeetsMusic page and its demo and admin pages, and
the DeetsHealth demo. DeetsParty pairs the host and phone under its own heading. Six pages — SOTD, Movies, Profile,
Cities, Mahjong and Poker — open with `.sotd__bar` instead, because it pins
(sticky) and carries the toolbar. Despite the name,
`.sotd__bar` is **shared chrome, not journal CSS**: both primitives live
side by side in `styles/chrome.css`. `.page-bar` deliberately mirrors `.sotd__bar`'s desktop
material and geometry (menu surface + backdrop, panel radius/border/
shadow, same padding), so the title sits in the same place in the same
dress on every tab — a geometry change to one should visit the other.

## The wide layout (82rem and up)

Below 82rem (about 1312px) the site is
the top header described above. From 82rem, every page becomes DeetsHealth's
console shell. It needs no page-specific code and is the same markup on every
page: `styles/chrome.css`, "The wide layout", is nearly all of it.

**Grid.** `body` becomes a two-column grid: the nav column (`--rail-w`,
17rem, fixed so nothing jitters) and the content, up to `--content-max-wide`
(88rem). The header's own box dissolves (`display: contents`), so its parts take
grid cells. The base frame below 82rem is `--content-max-base` (68rem). A page
not yet redesigned keeps its old width with it: the DeetsMusic page does
(`.site-main[data-dm]`), and Resume keeps its own 66rem reading width. Both
start at the nav, with open space to their right.

**Parts.**
- *Title*: "Deets Solutions" (`.wordmark` + `.wordmark__more`, hidden below
  82rem), sticky at the top over the nav column.
- *Nav panel*: `.site-nav` as a sticky glass card under the title, its groups
  open as small bold headings over their pages. Home comes first
  (`.site-nav__home`, wide only), then DeetsMusic, DeetsHealth,
  Games, Blog, About Me. A page
  with a section nav (Portfolio, Resume) has it moved into the panel under its
  own item by `js/section-nav.js`, loaded `blocking="render"` so the move lands
  before the first frame.
- *The glass*: `.site-nav__glass`, one empty element per nav, pinned under the
  current page's item by CSS anchor positioning (`anchor-name: --nav-current`).
  It's DeetsHealth's solid accent pill, and the current label turns `--canvas`
  on it. A browser without anchor positioning puts the accent behind the
  current item instead.
- *Dock*: `.site-dock` wraps Vibe on every page, and `account.js` puts Sign in
  beside it. Below 82rem it is `display: contents`, so the top header is
  unchanged. From 82rem it's a glass panel the nav's width, stuck to the bottom
  of the screen. The nav's max height leaves room for it (`--dock-h`).

**Page transitions.** Moving between pages is a cross-document view
transition. Three things make it reliable, and LESSONS.md, "Page transitions",
has the why:
1. The opt-in, `@view-transition { navigation: auto }`, is an **inline
   `<style>` in every page's `<head>`**, not in `chrome.css`.
2. Every page has `<link rel="expect" href="#main" blocking="render">` and
   `<main id="main">`.
3. The page itself swaps at once (`root` has no animation). Only the glass
   slides (`nav-glass`). Every nav item has its own name, keyed by its path, so
   its text stays put and only crossfades its color.

The motion is `--dur-glide` / `--ease-glide` in `skin.css` ("Heavy",
`cubic-bezier(0.83, 0, 0.17, 1)` over 0.44s). The dev server's Glide picker
tries others ([tooling.md](tooling.md) §3d). Pages outside the nav (League,
Poker, Profile, Privacy, the 404, DeetsMusic admin) have no glass, so arriving
there just swaps. [pages.md](pages.md) shows each page's nav tile and what its
first frame waits for.

**Text width.** `--measure` (75ch) caps running text that spans a wide box:
`.page-meta`, the bar's second tier, and the DeetsMusic page's fine print.

## The pages

### Home (`index.html`)

The hub. A `.page-bar` (name + Resume / GitHub / LinkedIn pills, and his
pitch in the bar's second tier, the same as Portfolio's), then two
columns (one under 60rem). The left holds a DeetsMusic card (app icon, name,
latest release) over the SOTD hub (hero, stat chips, cover calendar, liner
notes). The right is a side stack of two `.home-card` sections: the
portfolio card (still titled "Cool Stuff I Did", his call) and Movies. Each side card holds a
`.home-strip`: a sideways-scrolling shelf of that tab's real cards, newest
on the left. The film strip rebuilds `movies.js`'s `.song.movie` DOM from
`movies.json` (most recently watched first); the project strip fetches
`portfolio/index.html` and lifts its `.project` articles in page order,
so the portfolio stays the single source. `js/home.js` also fills each
card's `[data-live]` line with a count and the latest entry (latest by
`date` for songs; latest watched, `status: "watched"` only, for films);
if JS or a fetch fails, the static fallback copy simply stays and the
strips stay hidden.

**Content grows with the screen (2026-12-14).** On a wide screen the page
used to fill out with blank space: the calendar's square days grow with
the column's width, the left column grows taller, and the side cards
stretched to match with a gap under each strip. Now the content grows instead:
- Each strip is a `.shelf` (main.css, top: one row of cards that scrolls
  sideways, `--shelf-n` across, never narrower than `--shelf-min`; the
  DeetsMusic page's earlier-releases row and polls use it too). Projects are
  2 across (floor 16rem), posters 2.5 (floor 11rem), so a poster grows in
  both directions. The floors are the old fixed widths, so a phone and the
  1280–1440 range look as before, and the growth shows from about 1600px.
- **Cool Stuff is the spring.** From 60rem the side stack's rows are
  `1fr auto`: Movies keeps the height its posters need, and Cool Stuff takes
  whatever the left column leaves. Its strip fills that height, the project
  cards stretch, and the description takes the extra room (no line count;
  height 0 + grow, so a long one never makes the card taller; its last line
  fades if it still runs out of room). Under 60rem the 3-line clamp stands.
- The SOTD album art stays at most 12rem (his call, 2026-12-14). The DeetsMusic
  icon is 72px, the size of the DeetsMusic page's install icon (one rule, the
  same exact-size files). `home.js`'s `sizes` hint for posters follows the
  larger cards.

**Nothing moves on arrival (2026-11-24).** The two columns stretch to one
height, so a late change in either one moves the other. Both hold their final
size from the first paint. Each strip holds a ghost card. The SOTD hub is an
unseen skeleton of its own anatomy (`data-hub-pending`) until `songs.json`
lands, and every part of it is a fixed size: the track 2 lines, the other
texts 1 line (ellipsis, full text in `title`), the stat chips one row that
scrolls sideways, the calendar always 6 week rows, and the liner notes always
6 slots, an unused one left as an unseen placeholder. A change there must keep
the skeleton in `index.html` and the filled hub the same height. Check both
against each other in every skin. If the fetch fails, the hub folds. The fonts'
metric-matched fallbacks (`fonts.css`) keep a late web font from reflowing
either column. The head carries the site's only
meta description + Open Graph tags — the home page is the recruiter
landing page, so it's the one that must index well.

### SOTD (`sotd/`)

A Song-of-the-Day journal scraped from a Discord channel by
[DeetsDiscordBot](https://github.com/deets-137/DeetsDiscordBot) (separate repo), whose `journal.scan --web` exports
`songs.json` — display data only, no private Discord ids — which is committed
here and served flat. `sotd.js` fetches it and builds the card grid.

Controls (all client-side over the loaded array, persisted in
`localStorage` under `deets-sotd-state`):

- **Sort** — added date · release date · artist · uploader · length, with a
  direction toggle. Missing values sink to the bottom in either direction.
- **View** — Full · Small · Line (see "Card anatomy" below).
- **Filter** — a soft "password" gate (locked = only Deets' picks; the word
  unlocks everyone), then Uploader / Genre / Month facets: OR within a facet,
  an AND/OR toggle across facets. Long facets get a sift box.
- **Search** — live substring over title / artist / album / genre / uploader.

SOTD and Movies load `styles/journals.css` after `main.css`. At 56rem and
below, the toolbar menus span the panel even when the buttons wrap. Line
view keeps the cover, title, artist or year, and duration or rating. Tap a
row to show the remaining details below the cover.
On both pages the Line view chevron follows the row's `aria-expanded`
state. It points down when closed and up in the title color when open.

Below 41rem the title wrapper uses `display: contents` so the toolbar
stays pinned below the compact nav while the title scrolls away. From
41rem the title and toolbar pin together. Compact screens and coarse
pointers use the page picker's minimum height for toolbar controls.

### Movies (`movies/`)

A Letterboxd film log in the same shape. `movies.json` is generated from a
Letterboxd data export by `journal.letterboxd_web` (also in the DeetsDiscordBot repo) —
see [data.md](data.md) for the pipeline, poster lookup, and refresh commands.

`movies.js` reuses the `.song__*` card classes and the whole toolbar kit, so
the three views and all 18 theme×skin combos come from `main.css` for free;
movie-only styles live in one small `.movie__*` section there. Its state key
is `deets-movies-state`. Differences from SOTD:

- Sorts: watched date · rating · release year · name · rewatch count.
- Facets: rating (half-star values present in the data) · decade · extras
  (liked / rewatched / reviewed) · status (watched / watchlist). No gate.
- The View popover has a **Grouped / Every watch** toggle: one card per film
  (default), or one per diary sitting. Expanded cards are shallow clones of
  the film wearing that watch's own date, rating, review, and a
  "↻ Watch n of m" chip; the whole filter/sort/search pipeline runs on
  whichever list is active. The Rewatched facet matches on the *film's*
  rewatch status so first watches stay visible in Every-watch mode.
- Cards with a TMDB poster (`movie--poster`) show it at 2:3; films TMDB
  doesn't know keep the themed monogram tile, shrunk to a 21:9 banner in
  full view.

### Retired: DeetsRadio and League (2026-12-14)

Both pages, their CSS and their CSP hosts are gone; `_redirects` sends
`/radio/` to the DeetsMusic page (until DeetsMusic Rooms takes it over:
[rooms-web.md](rooms-web.md)) and `/league/` to Portfolio. Their designs and
how to restore them (from `359055c`): [archive/radio.md](archive/radio.md),
[archive/league.md](archive/league.md). Radio's hand-drawn blank cover stays at
`assets/sprites/radio/cover-blank.svg` (keep the path, never redraw it).

### DeetsCities (`cities/`)

A real-time hex-settlement board game (no trademarks — resources/pieces
are generic in code, named in `cities/strings.js`). Full design in
[cities.md](cities.md). Live on the DeetsCities worker
(`cities-api.deets.solutions`); the mock is `cities/?mock`. Anatomy: a
`.sotd__bar` table-code combobox and a stable **bento** (board · dice ·
players · log · role tiles) on the shared table shell ([games.md](games.md)).
The rules live in `cities/engine.js`, a **pure, DOM-free module**
(`applyAction(game, action, ctx) → {game, events}`) that the in-page mock
runs directly and the worker vendors verbatim. Page-specific rules: **copy
lives in `cities/strings.js`** (his pass is done; zero `[ph]` left); the
**board and cards are a token carve-out** (a fixed game palette that ignores
theme/skin, like League's champion art), while every other surface stays
on the token system and must survive all 18 combos; and the bento obeys a
**no-reflow rule** — the log is JS-locked to a constant height and scrolls
internally, the trade panel floats full-height over the board rather than
pushing tiles, and the play area's build/trade tray opens in-panel. The tab
is in the phone menu, but the board needs 56rem: below it the bento hides and
a desktop-only note shows (`cities.css`, "desktop-only guard"). The phase-1
version of this entry is in the history file.

### DeetsParty (`party/`)

[DeetsParty](party.md) is a local two-panel race playground under Games.

### DeetsMahjong (`mahjong/`)

Hong Kong mahjong, locked to four seats. Full design in
[mahjong.md](mahjong.md). Live on the DeetsMahjong worker
(`../DeetsMahjong`, `mahjong-api.deets.solutions`); the mock is
`mahjong/?mock`, against host-added bots. The same bar/bento anatomy as
cities (table · dice · players · log · rack tiles, plus the claim window
docked where cities' trade hub sits) and a **pure, DOM-free
`mahjong/engine.js`** the worker vendors verbatim alongside the shared
`games/table-do.js` and `games/colors.js`. Every game sits on ONE
foundation — the table shell, transport, seat colors, DO base and their
CSS all live in `games/` + `styles/table.css`
([games.md](games.md)). What's new versus cities is **hidden information**:
hands, the drawn tile, and per-seat claim options ride only each
connection's `you`; the worker (and the mock) builds per-seat views and
masks claim acks. Page-specific rules: **copy lives in
`mahjong/strings.js`** (his pass is done; zero `[ph]` left); the **tile
faces, backs, dice, and felt are the token carve-out** (`--mj*` literals;
hand-drawn sprites swap in at `assets/sprites/mahjong/{deck}/tile-{id}.png`
+ `back.png`, two host-picked decks — `numeral/`, `traditional/`); the
bento keeps cities' no-reflow spirit. The tab is in the phone menu. Below
64rem the board restacks (`mahjong.css`); the narrow layout is still being
designed, so `mahjong.js` sets `narrowOk: true` and shows no desktop-only
note.

### Portfolio (`portfolio/`)

The project portfolio, and the link he gives recruiters. The old
`/cool-stuff/` URL 301s here (`_redirects`). The cards are hand-written `<article
class="project">` blocks directly in `portfolio/index.html`, grouped
under `cool__section` headings. To add a project, copy an existing card
block and edit it — and if it has no GitHub link, add it to the
`OVERRIDES` table in `scripts/build-project-dates.py` so the home strip
can date it ([data.md](data.md), "Projects"). Styles are the `.cool__*` /
`.project__*` sections at the bottom of `main.css`.

Since 2026-11-22 the page uses the Resume's section nav (`main.css`,
"Section nav"; `js/section-nav.js`): each group is a `<section id>` in
`.section-layout__body`, and the nav lists them by their headings. A new
group needs its own `<section id>` and a link in the nav. The cards must
stay `<article class="project">` exactly: `stamp-crawl.js`,
`build-project-dates.py` and `home.js` find them by that tag.

Layout, top to bottom:
- **The bar:** his name, a split Resume | download pill (`.split-cta`; the
  icon's gate animation is `js/download-gate.js` plus main.css's "Download
  gate"), the GitHub and LinkedIn pills, and the pitch in two tiers
  (`.cool__lede`: `.cool__headline`, `.cool__support`).
- **Three flagships** (`.cool__featured`), above the list, outside the
  section nav, with no heading. They are `<article class="feature">` cards in
  a `.project` card's material (`.feature-grid`, `.feature__*`). Never
  `class="project"`: each flagship already has a card further down, and the
  scripts above would count it twice. His intro line (`.cool__aside`) follows.
- **The sections:** Live & Demo-able (one `.cool__group` per flagship, with
  its projects; one-card groups sit side by side in a `.cool__group-row`),
  then Apps & experiences, then Tools & systems. A card links to its repo
  under the repo's current name.

How the page got this shape (his calls, 2026-11-22 and 2026-11-23) is in the
history file.

### Resume (`resume/`)

The resume in the site's type system, and the source of truth for the
downloadable PDF (see [data.md](data.md) for the rebuild pipeline).

- **The text is verbatim** from Aditya's master resume — original
  punctuation (plain hyphens, no em dashes), month names, capitalization
  after semicolons. Don't reword it. The one deliberate difference: the
  master's phone + email stay off the site; public contact is the
  LinkedIn pill in the page bar, plus the updated-on line in the bar's
  second tier (`.page-bar__support`; restamped by the rebuild script and
  hidden in print, like the pills).
- One scrolling page in DeetsHealth's shell (his call, 2026-11-22): each
  section is its own `.resume__sheet` card — the skin's card material — so
  busy canvases (Press's halftone, Cyber's grid, Ocean's sea) stay behind a
  plate.
- `.section-nav` at the left stays in view and lists the sections as
  `#anchor` links (their labels are the section headings, so no new
  copy). `js/section-nav.js` (shared with Portfolio) marks the section in view and slides the
  `--title` pill onto it (`--dur-pill` / `--ease-pill` in skin.css). Below
  56rem it becomes DeetsHealth's compact dropdown (its chat page on a
  phone): one sticky pill naming the section, a menu of all five. Without
  JS the links still jump, as a sideways row on a phone. Print hides it.
- Skills is labelled groups: the certifications one bullet each, the others
  `.resume__inline` lines, items apart by his "•", each item kept whole.
  The page itself is the record of the groups and their order.
- Entry heads mirror the source PDF: a bold company + location
  `.resume__row`, then an italic role + dates row. Rows don't wrap — the
  left text flexes and wraps internally while the right column holds the
  first line — so dates stay right-aligned in every skin, including the
  wide-set Cyber faces. One company with several roles nests
  `.resume__role-group`s under a single company row.
- The in-page `media="print"` stylesheet **is** the PDF layout, and is
  deliberately theme-exempt (paper, not a theme surface): it collapses
  every role to black-on-white, pins both fonts to the source's serif,
  centers the uppercase name, swaps the screen meta line for a
  print-only contact line, and shrinks the print root `font-size` — the
  page is sized in rem throughout, so that one knob scales type and
  spacing together. The PDF runs to two pages (his call, 2026-11-22:
  the site keeps every entry), and no entry splits across the break.

### DeetsHealth demo (`deetshealth/demo/`)

A `.page-bar` page that frames the DeetsHealth console's shell. The frame's
`deetshealth/demo/app/` is a **build copy** from the DeetsHealth repo (its
`docs/ops/PUBLIC-DEMO.md` §11, `npm run shell:publish`): never hand-edit it,
copy a new build instead. `deetshealth/demo/demo.js` adds a role picker and a
Start over button; the shell keeps a visitor's changes in this site's
localStorage (`deets.health.shell`, `deets.health.shell.role`). The app
carries its own enforced CSP (see "Security headers and CSP"). Copy is
`deetshealth/demo/strings.js`; styles are main.css's "DeetsHealth demo".

## Card anatomy and the three views

A journal card is built once as one DOM shape (`.song` → `.song__cover` +
`.song__body`, the body holding head / tags / foot / links) and never
re-rendered on view change. The grid's `data-view` attribute switches
layout purely in CSS:

- **full** — vertical card, cover on top (base rules).
- **small** — horizontal card, square cover left, one-line clamps on the
  text (full text via `title` attr tooltips).
- **line** — one row per card; `.song__body`, `.song__tags`, and
  `.song__foot` become `display: contents` so their children flatten into
  fixed-width, ellipsised columns that align down the list. Elements that
  don't fit the column grid are `display: none`d.

## Toolbar / popover kit

The control bar is built from "pills" (`makePill`) that each anchor one
popover: option lists (`optButton`, radio semantics), facet checkbox groups
(`facetGroup`, with optional sift box), worded toggle footers (the AND/OR
combine, Movies' Grouped / Every watch), icon rails (`.tb-pop__rail` — a
vertical hairline column of icon toggles: the Sort popovers' ↑/↓
direction arrows, League's single/split layout squares), and the search
box. Opening one closes another; Escape closes and refocuses;
outside-click closes. State persists per page in `localStorage`. A pill
can also wear its current pick inline ("Queue | Arena ▾",
`.tb-pill__value`).

**Deliberate duplication:** this kit is copy-pasted between `sotd.js`,
`movies.js`, `league.js`, and `radio/radio.js` (pills + popover open/close;
the journals also share the facet/search popovers) rather than extracted
into a shared module, keeping each page self-contained. The cost: a fix to
the toolbar machinery in one file must be mirrored in the others. Each file
header carries this warning.

## Local dev & deploy

- `npm run dev` (or `.claude/launch.json` → `deets-site`) runs
  `scripts/dev.js`: `wrangler pages dev .` on the first free port from 8787
  up. `package.json` is gitignored, since Pages would otherwise install and
  publish `node_modules`. On a fresh clone, run
  `npm install --save-dev wrangler` once first.
  It serves the site the way Pages does, `_headers` included, so
  `curl -sI localhost:<port>/styles/main.css` shows the cache headers the
  rules ask for. Any plain static server (`python -m http.server`) still works
  but ignores `_headers`. Not `cf dev`: it scaffolds the site as a Worker,
  not a Pages project (and as of cf 1.0.0-beta.12 it crashed on Windows,
  `spawn EFTYPE`; not re-tried on the Mac).
- **Copy editor (dev only).** `scripts/dev.js` fronts wrangler with a small
  proxy that injects `scripts/copy-edit.js` into every HTML page. An "Edit
  copy" pill (bottom left, or Alt+E) traces each piece of on-screen text to
  where it lives and makes it typeable. Text found exactly once in the page's
  own `.html` body saves there. Otherwise text that equals one `strings.js`
  value (a `[data-s]` node, or rendered text, with `{tokens}` as wildcards)
  saves to that key and shows the raw string. Text that maps to several
  places stays locked, with a dotted outline and a tooltip naming where to
  edit it. `[ph]` strings are dashed. Enter or clicking away saves, and Esc
  reverts. Leaving edit mode reloads. It skips the shared site header and
  settings menu (one copy per page), the resume (it mirrors the master
  resume and its PDF), anything rendered from JSON or an API (it is in
  neither file), alt text and placeholders, and whatever a page draws after
  edit mode starts (toggle again to pick it up). Nothing in the served tree
  references it, so it never reaches Pages. It is for Aditya typing his own
  words: the Copy rule for Claude is unchanged.
- **Dev driver (dev only, 2026-10-25).** The same proxy injects
  the dev driver's page half (`scripts/dev-driver/`), so `curl
  localhost:<port>/__dev/*` can drive a real open tab, or a headless one it
  opens itself (2026-10-26): build a mock table, wait server-side for a
  phase, eval, reload, set the look, step animations, screenshot. Locally the proxy also sends JS/CSS
  as `no-store` and widens the HTML's CSP for the driver. Pages keeps the
  real `_headers` and CSP. Full API and recipes:
  [tooling.md](tooling.md).
- Hosted on Cloudflare Pages; push to the connected branch and it deploys.
  The generated JSONs are committed, so a data refresh is: regenerate,
  commit, push. `scripts/healthcheck.sh` sanity-checks DNS/hosting.
- **`_headers` (repo root) overrides Pages' asset caching.** Pages serves
  HTML as `max-age=0` but static assets as `max-age=14400` — four hours in
  which a returning browser uses its cached CSS/JS *without asking*. Since
  the HTML is always fresh, a deploy would pair new markup with an old
  stylesheet. `_headers` sets `max-age=0, must-revalidate` with **one rule
  per directory that holds CSS or JS**: `/styles/*`, `/js/*`, `/games/*`,
  `/deetsmusic/*`, `/cities/*`, `/mahjong/*`, `/party/*`, `/party-dev/*`, `/poker/*`,
  `/profile/*`, `/sotd/*`, `/deetshealth/*`,
  `/movies/*`. **A new tab with its own assets needs a line there.** Each
  costs a ~100-byte 304 per asset per load. Worth knowing:
  - `must-revalidate` alone does not help (it only applies once a response
    is already stale); purging the Cloudflare cache does not help (the stale
    copy is on the visitor's disk, not at the edge).
  - The rules apply. The zone's Browser Cache TTL must stay at "Respect
    Existing Headers" (set 2026-11-23), or Cloudflare raises `max-age=0` to
    its own value. Check with `curl -sI https://deets.solutions/styles/main.css`.
  - A URL that matches two rules gets both rules' headers, joined. The
    generated feeds (`songs.json`, `movies.json`) detach the directory's
    header with `! Cache-Control` and go back to four hours.
  - `/assets/fonts/*` is kept a year, `immutable`: a changed face ships under
    a new file name. Sprites keep the four-hour default.
  - The `?v=` stamps ("Token stamps") are a second guard on top.

  The history (the wrong "globs match by extension" claim, the DeetsMusic
  page's stamp story) is in the history file.
- After editing resume content, `powershell -File
  scripts/build-resume-pdf.ps1` restamps the updated-on date and reprints
  the downloadable PDF; commit the page and PDF together.
- Posters are hotlinked from TMDB's CDN — the repo stores only URLs
  (~120 KB of JSON), nowhere near Cloudflare's 25 MB per-file cap.

## Security headers and CSP

`_headers`' `/*` rule sends, on every response: HSTS (a year, subdomains,
no `preload`), `X-Frame-Options: SAMEORIGIN`, `nosniff`, and
`Cross-Origin-Opener-Policy: same-origin-allow-popups` (keeps the sign-in
tab working).

- **The site-wide CSP is `Content-Security-Policy-Report-Only`.** It blocks
  nothing; a visitor's console lists what an enforced policy would block.
  Scripts are `'self'` plus a short host list, and inline scripts are allowed
  by **two hashes**: the pre-paint head script (byte-identical on all 19
  pages) and `auth/done.html`'s hand-off. Change either script and recompute
  its hash (the command is in `_headers`' comment). Styles stay
  `'unsafe-inline'`. Enforcing waits on Cloudflare's injected bot-detection
  script, which has no fixed hash.
- **`/deetsmusic/demo/app/*` drops it** (`! Content-Security-Policy-Report-Only`):
  that build copy carries its own CSP design (the DeetsMusic repo).
- **`/deetshealth/demo/app/*` swaps it for the DeetsHealth console's own
  policy, enforced**: `default-src 'none'`, `frame-ancestors 'self'`,
  `require-trusted-types-for 'script'` with the `deets-html` Trusted Types
  policy, plus `Referrer-Policy: no-referrer` and
  `Cross-Origin-Resource-Policy: same-origin`. It comes from that repo's
  `console/security-headers.json`; change it there first.
