---
status: archived
sources: []
updated: 2026-12-13
---
# UI — history

Moved verbatim out of [ui.md](../ui.md) on 2026-12-13: the dated history (default pairs,
port dates, migrations) and the prose for the Glass skin, retired 2026-11-24 (its code is in
[old-skins.md](old-skins.md)). The live doc describes the interface as it is now. Kept for
debugging and for coming back to. Relative links were repointed from `docs/` to this folder;
the words are unchanged.

## State, defaults, and no-flash: the default pairs

`apply(axis, id)` sets `data-theme` / `data-skin` on `<html>` and persists to
`localStorage` under `deets-theme` / `deets-skin`. A saved choice wins;
otherwise **both** axes follow the OS light/dark preference, landing on one
of two curated pairs: **Lilac × Press** in light, **Black & Red × Ocean** in
dark (his call, 2026-10-23; before that Glass × Lilac / Ocean × Moonlight
from 2026-09-15, and Press × Lilac / Cyber × Black & Red before that). Each pair ships tuned: the settings defaults carry his Glass slider
values and Ocean's sand edges. Settings › Reset to default clears the saved
theme, skin and settings, so the visitor lands back on these.

A saved choice is resolved through `RETIRED`, a map of retired ids to their
successor, before it is applied — and `apply()` then writes the successor
back, so the migration self-heals on first load. One map serves both axes
(safe only while no id sits on both). It currently carries the retired `desk`
skin plus the five ids renamed on 2026-08-08; see
[architecture.md](../architecture.md), "Renaming a theme or skin id".

## Material tokens, with Glass

The menu and flyouts adopt the skin's panel material through two skin tokens
(`skin.css`): `--menu-surface` (opaque `--surface` for most skins; a
translucent `color-mix` for Glass) and `--menu-backdrop` (`none`, except
Glass's `blur(16px) saturate(1.4)`). Shape comes from `--radius-panel` /
`--shadow-panel`, matching the page bar and journal control bars.

## Known constraints: the flyout, as written for the top header

- **The picker itself isn't responsive**, and no longer needs to be: the menu
  hugs the right edge and its flyout opens left (into the screen), so it fits
  down to phone widths. What *is* responsive is the nav beside it — see the
  mobile nav menu below.

## The mobile nav menu: the dated nav changes

(2026-11-22: DeetsRadio moved under DeetsMusic,
and the Utilities group is gone; League has no nav link. 2026-11-24:
DeetsPoker left the Games menu the same way, his call; `/poker/` still
loads.)

## Motion, as written before 2026-12-13

Ported from DeetsMusic 2026-09-15 ([ui-direction.md](../ui-direction.md), steps 1–3).

- **Base durations** are DeetsMusic's: `--dur-fast .12s`, `--dur-med .18s`. Skins still
  override (Press `.1/.16`, Glass `.2`, Cyber `.08`).

  `.flyout` (keyed on `.menu__group.is-open`) and `.nav-group__menu` (keyed on `:hover` /
  `:focus-within`) carry twin rules. `.pop-enter` with `--pop-i` staggers rows in, for the
  settings panel to come.

- **Ambient layers** (ocean, aurora, storm) are injected by `controls.js` and animate only
  `transform` and `opacity`:

  - While the radio shell is open the parent page's sea is `display: none` (the framed
    page runs its own). (The Tanks designer's "classic" masked-wave sea was removed with
    Tanks, 2026-11-23: [archive/tanks.md](tanks.md).)
  - Glass's aurora: its own `.aurora` layer of three drifting blobs (`--aurora-*` tokens),
    no longer a `background-position` drift on `body::before`. `--canvas-bg` is for still
    patterns only.

- **Reduced motion:** aurora freezes, ocean holds still but stays visible, storm hides,
  pops appear instantly, `--hover-lift` is `none`, and spinners slow to `--dur-spin: 2.4s`
  rather than stopping.

## Settings, as written before 2026-12-13

Ported from DeetsMusic's settings card 2026-09-15 ([ui-direction.md](../ui-direction.md),
steps 4, 6 and 8). Built by `controls.js`'s `buildSettings()`; styles in `chrome.css`
§Settings.

- **Rows today** (section "Look and feel"): Animate look changes · Animate backgrounds
  (On / Reduced / Off → `data-bg-motion`) · Draw card edges + Sand width (Ocean only) ·
  Canvas glow, Dim canvas, Backlight, Tint cards (Glass only, back to front) · Show notices
  (Everything / Failures, gated in `toast.js`; a sticky toast with actions always shows).
  Last, under a hairline: **Reset to default** (confirm by re-arming: "Sure?" for 3 s).
  It writes every `DEFAULTS` value back and clears `deets-theme` / `deets-skin`, so the OS
  pair applies again under the cover.
- **Defaults are tuned per first-visit pair** (his call, 2026-09-15): Glass › Canvas glow
  74, Dim canvas 21, Backlight 65, Tint 26. Ocean › **soft** edges (sand width 20 when he
  picks Sand), **Card opacity 95** (his call, 2026-11-30; 60 from 2026-10-11, solid
  before) and **Album light 80** (his call, 2026-10-11; edges were sand before).
- **Sun / moon row** (his call, 2026-09-15): the Vibe menu's top row, above Theme and
  Skin, is a sun and a moon split by a hairline. Each is one click to its default look
  from `LOOK_PAIRS` in `controls.js`: the theme and the skin, plus that skin's own settings
  back to `DEFAULTS` (Glass's four sliders / Ocean's edges and sand). It is saved like a
  chip pick and plays the cover. The half whose pair is showing is `aria-pressed`.
  `LOOK_PAIRS` is also where the OS default (`AXES` `def`) reads the pairs from; the head
  scripts still carry their own copy. Its two labels are `[ph]`.
- **Copy** lives in the `S` table at the top of `controls.js` (shared chrome has no
  `strings.js`). Labels and hints are DeetsMusic's own; the one site-only hint carries
  `[ph]`.

### Skin sliders: Glass

- **Glass** (tokens in `skin.css`):
  - Canvas glow scales the aurora stops.
  - Dim canvas drives `--canvas-dim` on `body::after`, which sits over the ambient layers
    and under the content. The card frost undoes it with `brightness()`.
  - Backlight and Tint are the card's two background layers (`--card`), the tint over a
    glow of the accent roles. Every card rule already paints `background: var(--card)`, so
    no card rule changed.

## The page bar and shared chrome, as first written

The header panel that opens Home, Resume, and Cool Stuff (`.page-bar`), and
its relationship to the journals' sticky `.sotd__bar`, is documented in
[architecture.md](../architecture.md#page-bar).

## Toasts: the radio page's migration

- **Zero copy in the module.** Callers own their strings — the radio page
  feeds `strings.js` entries (its transient pops migrated 2026-07-14:
  invite copied, perm denied, disconnected sticky + reconnect,
  kicked, room closed, and the sticky audio-blocked toast that the
  unblocking click retires; the meta line keeps persistent status).
  Ephemeral by design: no history, no queue beyond the visible stack.

## 2026-12-26: DeetsBall demo retirement

Below the 56rem breakpoint the inline nav (Home plus six groups: DeetsMusic,
DeetsBall, DeetsHealth, Games, Blog, About Me) plus the Vibe button

Replaced when Aditya retired the DeetsBall demo and draft Worker.
