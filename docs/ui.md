---
status: foundation
sources: [js/controls.js, js/account.js, js/toast.js, js/ocean.js, js/section-nav.js, styles/chrome.css]
updated: 2026-12-14
---
# UI

The site's interface components: how they're built, what markup and
classes they use, and the tokens they lean on. This is the component-level
companion to [architecture.md](architecture.md) — that file explains the
theme × skin token tiers and the page layout; this one documents the
interactive chrome that sits on top of them. Start there for the token
system; come here to change a control. Dated history and the retired Glass
skin's prose are in [archive/ui-history.md](archive/ui-history.md).

Every component below must survive all 18 theme × skin combos and reference
only tier-2/3 tokens (no hex codes, no hardcoded geometry) — see the token
discipline note in [architecture.md](architecture.md#appearance-system-theme--skin).

## The appearance picker (Vibe menu)

The site's one piece of app-like UI: a single header button that opens a
two-axis theme/skin chooser. Built entirely by
[js/controls.js](../js/controls.js); styled in the "Settings menu" section
of [chrome.css](../styles/chrome.css) (around the `.settings__trigger` rule).

### Mount and injection

Each page carries one empty mount at the right end of the header, after the
nav links, inside the dock wrapper (2026-11-23):

```html
<div class="site-dock"><span class="settings" data-settings></span></div>
```

`account.js` puts the Sign in slot (`.header-account`) beside it, in the same
wrapper. Below 82rem the wrapper is `display: contents`, so both sit in the top
header as before. In the wide layout it's the dock at the bottom left, where
the menu opens upward and its flyouts open to the right
([architecture.md](architecture.md), "The wide layout").

On load, `controls.js` (`buildMenu()`) finds `[data-settings]`, injects the
`.settings__trigger` button — labelled **Vibe** — and appends a hidden
`.menu` popover. If the mount is absent the script no-ops — pages opt in by
placing the span.
The same script also injects the two decorative background layers (ocean,
storm) that certain skins opt into; those are documented in
[architecture.md](architecture.md#appearance-system-theme--skin), not here.

### Structure: trigger → menu → group → flyout

The menu is a **two-level accordion + flyout**, not a flat list:

```
.settings                     mount span (position: relative anchor)
└─ .settings__trigger         the Vibe button (aria-haspopup, aria-expanded)
└─ .menu                      popover, hugs the right edge (right: 0)
   ├─ .menu__group            one per axis; gets .is-open when expanded
   │  ├─ .menu__row           clickable header button (Theme / Skin) + ‹ chev
   │  └─ .flyout              chip panel; opens LEFT (right: 100%), RIGHT in the dock
   │     └─ .flyout__item     one chip per option (role menuitemradio)
   └─ .menu__group            (the second axis)
```

`buildRow(name, axis, groups)` builds one group from an entry in the `AXES`
table. Clicking a `.menu__row` toggles `.is-open` on its group and collapses
the others (accordion — only one axis open at a time). The `.flyout` is shown
purely by CSS (`.menu__group.is-open .flyout { display: flex }`) — there are
no hover targets or dead-zone gaps to chase.

In the top header the flyout opens to the **left**, because the menu is
pinned to the right edge (under the right-aligned Vibe button). In the wide
layout's dock (82rem and up) the menu opens upward from the bottom left and
the flyout opens to the **right** (`.site-dock .flyout` in `chrome.css`).
Either way the chevron points where it will appear (it is mirrored in the
dock). `fitFlyout()` in `controls.js` slides an open flyout up to keep it
inside the window, and caps and scrolls one taller than the window.

### Self-tasting chips

The nice trick: every `.flyout__item` sets its *own* axis attribute
(`chip.setAttribute(axis.attr, opt.id)`), so its tokens resolve to *that*
choice. A theme chip shows its own color; a skin chip renders its label in
its own `--font-title`. Skin chips sit on `--surface` (skins name no color)
and bump their font a hair for legibility (`.flyout__item[data-skin]`). The
active chip carries `aria-checked="true"` and shows a `•` in a reserved
right gutter (`.flyout__item::after`).

### State, defaults, and no-flash

`apply(axis, id)` sets `data-theme` / `data-skin` on `<html>` and persists to
`localStorage` under `deets-theme` / `deets-skin`. A saved choice wins;
otherwise **both** axes follow the OS light/dark preference, landing on one
of two curated pairs: **Lilac × Press** in light, **Black & Red × Ocean** in
dark (his call, 2026-10-23; the earlier pairs are in the history file). The
dark pair ships tuned: the settings defaults carry Ocean's values (see
"Settings"). Settings › Reset to default clears the saved theme, skin and
settings, so the visitor lands back on these.

A saved choice is resolved through `RETIRED`, a map of retired ids to their
successor, before it is applied — and `apply()` then writes the successor
back, so the migration self-heals on first load. One map serves both axes
(safe only while no id sits on both). The map today:

| Old id | New id | Why |
| --- | --- | --- |
| `desk` | `press` | retired skin |
| `fairy`, `glade`, `hornet`, `viper` | `lilac`, `green`, `black-yellow`, `black-red` | the 2026-08-08 theme rename |
| `cyberstorm`, `retro-future` | `cyber` | the 2026-08-08 and 2026-09-17 skin renames |
| `vanilla`, `glass`, `metal` | `press`, `ocean`, `cyber` | skins retired 2026-11-24 (his call) |

See [architecture.md](architecture.md), "Renaming a theme or skin id".

That default logic lives in **two places on purpose**: the `AXES[...].def`
fields in `controls.js`, and the inline pre-paint `<script>` in every page's
`<head>` (which resolves both axes before CSS paints, so there's no flash of
the wrong look). The `RETIRED` map is mirrored there too, as `R`. **Change
one, change the other** — all three must stay in sync. Adding a page means
copying that head script too.

### Dismissal and keyboard

- Trigger toggles the menu; `aria-expanded` tracks open state.
- Flyouts are `role="menu"`; chips are `role="menuitemradio"` with
  `aria-checked`.
- **Escape** closes the menu and refocuses the trigger.
- **Outside click** closes it (capture-phase listener on `document`,
  scoped by `mount.contains(e.target)`).

### Material tokens

The menu and flyouts adopt the skin's panel material through two skin tokens
(`skin.css`): `--menu-surface` (opaque `--surface` in every current skin) and
`--menu-backdrop` (`none` in every current skin; a skin may opt into a
translucent mix and a blur). Shape comes from `--radius-panel` /
`--shadow-panel`, matching the page bar and journal control bars.

### Known constraints (read before a revamp)

- **The picker itself isn't responsive**, and no longer needs to be: in the
  top header the menu hugs the right edge and its flyout opens left (into the
  screen), so it fits down to phone widths; in the dock the flyout opens
  right and `fitFlyout()` keeps it on screen. What *is* responsive is the nav
  beside it — see the mobile nav menu below.
- **Click-only chips.** Despite radio semantics there's no arrow-key roving
  between chips, and the accordion rows aren't arrow-navigable either.
  Selection and dismissal are keyboard-reachable via Tab/Enter/Escape, but
  in-menu arrow navigation is not implemented.
- **Two axes are assumed.** The DOM and accordion behavior generalize to N
  groups, but the flyout geometry is tuned for the two placements above (the
  right end of the top header, the dock).
- **Every combo, every token.** Any new surface, chip state, or animation
  must resolve through tier-2/3 roles and hold up across all 18 combos — add
  a role rather than a literal.

## The mobile nav menu: the compact bar

Below the 56rem breakpoint the inline nav (Home plus six groups: DeetsMusic,
DeetsBall, DeetsHealth, Games, Blog, About Me) plus the Vibe button
don't fit (they overflow tablet widths, not just phones — which is why this
sits wider than the 41rem skin-default breakpoint), so the nav collapses:
the inline `.site-nav` is hidden and a **second header row, the compact bar**,
takes its place. It is DeetsHealth's console on a phone (its CONSOLE.md §11,
his ask 2026-11-25). The "Deets" wordmark stays a plain home link at every
width.

- **The row.** At the left, the **page pill**: the page's name with `▾`,
  opening a `.nav-menu` of every destination. At the right, **the page's own
  nav** where it has one: Resume and Portfolio's section pill
  (`js/section-nav.js` moves it into `.compact-bar__aside`). The two are equal
  halves; a page with no nav of its own gives the page pill the whole row (his
  pick 1A).
- **It pins** (his pick 2A): below 56rem the header is `position: sticky` with
  `top: -var(--header-h)`, so the wordmark row scrolls away and the pill row
  stays at the top of the screen. `html { scroll-padding-top }` keeps a `#jump`
  under it. The row's height is reserved in CSS (`--compact-bar-h`), so the
  script that fills it moves nothing on the first frame.
- **The pill kit is shared:** `.pick`, `.pick__button`, `.pick__menu`,
  `.pick__row` in `chrome.css` (DeetsHealth's `picker.ts` look: the accent
  pill, the current row filled, ▾ turning on open, `--pick-h` tall). The page
  pill's menu is the grouped `.nav-menu`, its current page filled the same way.
- **The page's name** is its own nav link's text. A link under a group whose
  label is the same page (DeetsMusic's "App") takes the group's name. A page
  the nav doesn't list (Profile, Privacy, 404) reads `S.pages` ("Pages",
  his call 2026-11-25).

Built by `controls.js`'s `buildNavMenu()`, appended to `.site-header`. Two
decisions keep it honest:

- **Links are cloned from the live `.site-nav`**, so the destinations and each
  page's `aria-current` stay defined in one place — the page's own markup —
  rather than re-listed in JS. A "Home" link is prepended. **Every tab rides
  it, grouped like the desktop dropdowns** (2026-10-24): each `.nav-group`'s
  label becomes a small heading (`.nav-menu__group`) over clones of that
  group's links. Links marked **`data-nav-desktop`** stay off it — DeetsRadio,
  which he is retiring and not keeping up for phones — and a group left with
  no links drops its heading. League and Poker have no nav link (both pages
  still load). The menu caps at the viewport height and scrolls, for landscape
  phones. `account.js` appends Sign in last.
- **Keyboard and touch are DeetsHealth's:** ↓ or ↑ on a pill opens its menu on
  the current row; ↑ ↓ Home End move; Escape closes and refocuses the pill;
  Tab, a press outside, or crossing 56rem closes it. Hover washes apply only
  with `hover: hover`; with `pointer: coarse` rows are `--pick-h` tall.

## Motion

From DeetsMusic ([ui-direction.md](ui-direction.md), steps 1–3).

- **Base durations** are DeetsMusic's: `--dur-fast .12s`, `--dur-med .18s`. Press
  overrides them (`.1/.16`), Cyber its fast one (`.08`); Ocean keeps the base.
- **Pop.** Every floating panel (`.menu`, `.nav-menu`, `.tb-pop`) fades and scales in from
  the corner it hangs from, driven by its `hidden` attribute: `@starting-style` plus
  `transition: display … allow-discrete`, no JS. Tokens are `--pop-in/-out/-shift/-scale/-ease`
  in `skin.css`. A left-anchored panel sets `--pop-origin: top left` in its own rule.
  `.flyout` (keyed on `.menu__group.is-open`) and `.nav-group__menu` (keyed on `:hover` /
  `:focus-within`) carry twin rules. `.pop-enter` with `--pop-i` staggers rows in: the
  Settings panel's rows when it opens, and a section's rows when it unfolds
  (`enterRows()` in `controls.js`, first 12 only).
  - **Measuring a pop:** use `offsetWidth`/`offsetHeight`, never
    `getBoundingClientRect()`, right after showing it. The rect reads the 0.97 starting
    scale (radio.js / deetsmusic.js context menus).
- **Ambient layers** (ocean, storm) are injected by `controls.js` and animate only
  `transform` and `opacity`:
  - Ocean: DeetsMusic's swell (the app's `docs/features/OCEAN.md` §3, ported 2026-10-06;
    plan and decisions in [deetsmusic-page-pass.md](archive/deetsmusic-page-pass.md) §7).
    `controls.js` injects `.ocean` (three `.ocean__bob--{far,mid,near}` boxes, each around
    an `.ocean__train--*`, then `.ocean__glow`) and loads `js/ocean.js` the first time the
    skin is Ocean (path resolved from its own `src`, same `?v=`), so no page carries a tag
    for it. `ocean.js` has `js/ocean-worker.js` (a classic Worker; the painter, ported from
    the app's `ocean-texture.ts`) paint about 30 Gerstner rows in perspective into three
    PNG bands (tiles 360 / 720 / 1200 px, painted at the sea's height, dpr capped at 2) and
    sets each as a plain background; CSS then only rolls (90 / 90 / 100 s per tile) and
    bobs them. Colors are skin.css tokens from theme roles: `--ocean-water-top/-bottom`,
    `--ocean-swell-ink` (a `light-dark()` pair), `--ocean-trough` / `--ocean-trough-light`.
    Repaints on a `data-theme` or `data-skin` change, a sea height change of 24 px or more
    (debounced), and a `devicePixelRatio` change; old blob URLs are released. Without
    Worker or OffscreenCanvas it loads `ocean-worker.js` as a plain script and paints on
    the main thread, one band per task.
  - Ocean's **album light** (the app's OCEAN.md §7, ported 2026-10-11; Settings › Album
    light, 0–100, default 80): each `.ocean__train--*` holds two `.ocean__neon` layers.
    Above 0, `ocean.js` has the worker paint each band again in neon mode (`neonColumn`,
    the band's own rows and seed), only the crest lines and their bloom in the cover's
    color (`asNeon`), on the unlit layer; then all three bands crossfade at once
    (`--ocean-neon-fade` 1.1 s). `--ocean-light` on `<html>` sets the neon's opacity and
    raises the glow from `--ocean-glow` toward `--ocean-light-glow` (0.7) and
    `--ocean-light-reach` (35%) taller. No heave on the site, so no pulse. At 0 nothing is
    painted; no cover, the neon fades out.
  - Ocean's **glow from the deep** takes the color of today's Song of the Day cover (the
    newest song in `sotd/songs.json` with `artwork_url`): a 60×60 copy from mzstatic (CORS
    `*`), its dominant colors, the most colorful one, then the app's `asGlow` mapping, set as
    `--ocean-glow-color` on `.ocean` (transparent with no cover). Cached in localStorage
    `deets-ocean-glow` (`{at, art, date, rgb}`); songs.json is checked at most every 20 h,
    3 s after load so the home page and the SOTD journal can hand their copy over first
    (`DeetsAppearance.offerSotd`). No heave, ripples or neon (they need a player).
  - While the radio shell is open the parent page's sea is `display: none` (the framed
    page runs its own).
  - `--canvas-bg` (Press's halftone, Cyber's grid) is for still patterns only; a canvas
    that moves draws on an ambient layer.
  - Storm: a clip wipe (strike box slides, hold box counter-slides) instead of a
    `stroke-dashoffset` draw under a drop-shadow.
  - Loops step at `--ambient-fps` (30) where `round()` and unit division are supported,
    and pause while the tab is hidden (`data-ambient="paused"`).
- **Reduced motion:** ocean holds still but stays visible, storm hides,
  pops appear instantly, `--hover-lift` is `none`, and spinners slow to `--dur-spin: 2.4s`
  rather than stopping.
- **Focus ring** covers `a`, `button`, `summary`, `select`, `[role=switch]`,
  `[role=slider]`. Text inputs show focus with their own border.

## Settings (the Vibe menu's last row)

From DeetsMusic's settings card ([ui-direction.md](ui-direction.md),
steps 4, 6 and 8). Built by `controls.js`'s `buildSettings()`; styles in `chrome.css`
§Settings.

- **Shape (his call).** "Settings" is the last row of the Vibe menu, under a hairline.
  It **expands in place**: the menu grows to `--set-panel-w` and down (`--pop-grow`), and
  the rows slide in (`.pop-enter`). It joins the Theme / Skin accordion, so opening one
  closes the others. A control lives in exactly one place: theme and skin stay in their
  flyouts.
- **Anatomy.** One scrolling column (`.set`, `max-height` bounded by the viewport, the
  thumb fades in only while it scrolls). Sections have an uppercase fold header with a
  row count; folds persist per section title in `deets-settings-folds`. Row kinds:
  - toggle: the whole row is `role="switch"`, with a `•` in the right gutter.
  - choice: a split pill of up to three halves (`radiogroup`, `aria-pressed`).
  - range: a slider (`role="slider"`), with the handle as the skin's
    `--scrubber-handle` mask. A drag previews, and the release saves. Arrow keys step 1,
    Shift steps 10, and Home / End jump to the ends.
  - A row with `when` shows only under its skin.

  Everything applies live, with no Save. Focus and scroll survive every re-render.
  Hints are `title` tooltips only.
- **Store.** One JSON object in `deets-settings` (DeetsMusic's key names and defaults),
  via `window.DeetsSettings.get / set / onChange`. Theme and skin keep their own
  `deets-theme` / `deets-skin` keys. `DeetsSettings.request(rowId)` opens the menu at a
  row and flashes it (`set-flash`), for a toast's [Settings] action.
- **Rows today** (one section, "Look and feel"; `SECTIONS` in `controls.js`), in order:
  - Animate look changes (toggle, `appearanceMotion`).
  - Animate backgrounds (On / Reduced / Off → `data-bg-motion`; `backgroundMotion`).
  - Ocean only, in the app's order: Card opacity (`oceanCardOpacity`), Album light
    (`oceanLight`), Draw card edges (Sand / Soft, `oceanEdges`), and Sand width
    (`oceanSand`, shown only when edges are Sand).
  - Show notices (Everything / Failures, gated in `toast.js`; a sticky toast with
    actions always shows).

  Last, under a hairline: **Reset to default** (confirm by re-arming: "Sure?" for 3 s).
  It writes every `DEFAULTS` value back and clears `deets-theme` / `deets-skin`, so the OS
  pair applies again under the cover.
- **Defaults are tuned for the dark first-visit pair** (his calls; `DEFAULTS` in
  `controls.js`): Ocean › **soft** edges (sand width 20 when he picks Sand), **Card
  opacity 95** (2026-11-30) and **Album light 80** (2026-10-11). Card
  opacity is the app's row: `--ocean-card-opacity`
  mixes `--ocean-card` (the card fill and the sand fill) toward transparent, so the
  swell shows through. The tiles inside a home card (`.project`, `.song`) are cards
  too, so they stack (95 over 95 ≈ 99.75%) and read a touch darker than their card. The CSS
  `var()` fallbacks (`--ocean-light, 80` in chrome.css) and the opt-in sand selector
  (`[data-ocean-edges="sand"]`) mirror them, so the first frame matches before
  `controls.js` runs. A visitor whose stored `deets-settings` already holds
  `oceanEdges: "sand"` keeps it: the store saves every key on any change, so the new
  default reaches only fresh stores (and Reset / the moon).
- **Sun / moon row** (his call, 2026-09-15): the Vibe menu's top row, above Theme and
  Skin, is a sun and a moon split by a hairline. Each is one click to its default look
  from `LOOK_PAIRS` in `controls.js`: the theme and the skin, plus that skin's own settings
  back to `DEFAULTS` (Press has none; Ocean's card opacity, edges, sand and album light).
  It is saved like a chip pick and plays the cover. The half whose pair is showing is
  `aria-pressed`. `LOOK_PAIRS` is also where the OS default (`AXES` `def`) reads the pairs
  from; the head scripts still carry their own copy. Its two labels ("Light default
  look", "Dark default look") are plain, with no `[ph]`.
- **An unpicked look is never saved.** Before 2026-09-15 the Vibe menu wrote the OS
  default into `deets-theme` / `deets-skin` on every load. Visitors from before then are
  pinned to the old pairs until they pick or reset.
- **Copy** lives in the `S` table at the top of `controls.js` (shared chrome has no
  `strings.js`). Labels and hints are DeetsMusic's own or his; the table has no `[ph]`
  left. Known leftovers, his call to clear (open in HANDOFF): the four unused Glass keys
  (`glassCanvas`, `glassDim`, `glassBacklight`, `glassTint` and their hints), and
  `bgMotionHint`, which still names Glass.
- **Not yet pre-paint.** The slider values, `data-bg-motion` and `data-ocean-edges` apply
  when `controls.js` runs (deferred). A visitor who changed them can see the defaults for
  a frame. The shared `js/prepaint.js` (ui-direction step 5) is where they move.

### Look-change cover

A theme or skin chip runs under an opaque `--canvas` cover (`<html data-boot>`, stages
veil → wait → lift). The outgoing skin's `--cover-in-*` times the fade in, and the new
skin's fonts load under it. The incoming skin's `--boot-*` times the rise of
`.site-main`'s direct children (staggered, capped at six). Games only get the veil:
`table.css` sets `--boot-from-opacity: 1; --boot-from: none` on `.site-main`. It never
runs on page load. It is skipped when "Animate look changes" is off or under reduced
motion. `--boot-safety` lifts the cover by CSS alone.

### Skin sliders

- **Ocean sand**: under `data-ocean-edges="sand"` the card box paints nothing, and
  `::before` / `::after` draw the grainy fill and specks. The card list is in `main.css`
  §Ocean sand edges, written once (nesting): every page card in `chrome.css`'s "Card
  material" list, plus League's chips and match rows. A new card goes in both lists
  ([css-split.md](css-split.md), "Card material lives in one place"). Known gap: the wide
  layout's dock and nav panel aren't in it (below 82rem they are `display: contents` and
  the header's nav, where a `::before` would draw sand over the header), so under Sand they
  paint nothing.

## The page bar and shared chrome

The header panel that opens most pages (`.page-bar`), and
its relationship to the journals' sticky `.sotd__bar`, is documented in
[architecture.md](architecture.md#page-bar). The journal toolbar/popover kit
(pills, facet popovers, search — duplicated between `sotd.js` and
`movies.js`) is covered in
[architecture.md](architecture.md#toolbar--popover-kit). Those aren't
repeated here; this doc is the appearance-picker reference.

## Toasts (js/toast.js)

Shared chrome like `controls.js` — loaded on every page, deliberately NOT
part of the duplicated toolbar kit (a toast has no page-specific logic).
`window.DeetsToast.push({ kind, text, sticky, timeout, actions })` →
`{ dismiss, update }`; the API contract is documented in the file's
header (`update(text)` rewrites the toast in place — the cities page's
disconnect-grace countdown ticks through it).

- **Host**: a fixed top-right column under the header (`.toast-host`,
  z 50 — above the radio site-shell (35) and row menus (40), so the room
  reaches you while browsing in the shell). Newest on top, capped at 4
  (the oldest timed toast yields first). `aria-live="polite"`; an error
  toast carries `role="alert"`.
- **Severity wears the traffic-light roles** (2026-07-14, Aditya's call):
  success `--go`, warn `--pause`, error `--stop` as a left accent stripe;
  info stays neutral (`--panel-border`). Every theme — the monochrome
  ones included — expresses them in-family for free, since the roles
  already exist per theme.
- **Timed by default** (3.2 s): a thin countdown bar drains over the
  toast's life; hovering pauses bar and reaper together. `sticky: true`
  never times out — give it an action; **Dismiss is an ordinary action
  button** on sticky toasts (timed ones get none). Fly-in from the right
  on `--dur-med`/`--ease-ui`; reduced-motion drops the slide.
- **Zero copy in the module.** Callers own their strings, fed from their
  page's `strings.js`. Ephemeral by design: no history, no queue beyond the
  visible stack.
