---
status: foundation
sources: [styles/chrome.css, styles/main.css, styles/table.css]
updated: 2026-12-14
---
# The stylesheets — the split, and what's left

The site's CSS is split by audience: shared chrome, the non-game tabs, the
game table, and one file per game. Phase 1 of the split (2026-07-28) moved
the games and the shared chrome out of `main.css`. Phase 2, splitting
`main.css` itself, is open and unscheduled ("What's left", below). How
phase 1 was done and verified, and what it exposed, is in
[archive/css-split-history.md](archive/css-split-history.md).

## Current architecture

Loaded in this order:

```
styles/chrome.css        every page, FIRST — carries the token @imports
styles/main.css          non-game pages only (no @imports of its own)
styles/table.css         game pages only — the gt- table shell
<game>/<game>.css        game pages only, last
```

| File | Lines (2026-12-13) | Owns |
| ---- | ----- | ---- |
| `styles/chrome.css`   | ~2,140 | Token imports + everything every page needs |
| `styles/main.css`     | ~5,770 | One section per non-game tab |
| `styles/table.css`    | ~410  | The shared game table shell |
| `cities/cities.css`   | ~770  | The DeetsCities block |
| `mahjong/mahjong.css` | ~1,040 | The DeetsMahjong block |
| `poker/poker.css`     | ~1,080 | The DeetsPoker block |

`chrome.css` carries, in order: the four `@import`s and the structural
tokens; the canvas texture, the ambient ocean/storm layers, sprite walkers;
**card material** (the one list of every card on the site, see below);
header, wordmark, nav, the grouped nav dropdowns, the mobile nav menu; **the
compact bar** (`--compact-bar-h`) and **the `.pick` pill kit**; the settings
menu; the main canvas; `.page-bar`; the `.sotd__bar` / `.sotd-toolbar` bar
primitive; the `tb-` pill/popover kit; the pop motion; the Settings panel,
Animate backgrounds and the look-change cover; toasts; the focus ring;
`.account-btn`; `.prose` / `.auth-done`; and last **the wide layout** (82rem
and up, [architecture.md](architecture.md), "The wide layout"), with **the
page transitions** at its end.

**Card material lives in one place (2026-12-14).** The card look (fill,
keyline, corner, shadow, blur: all skin tokens) is one rule in `chrome.css`,
"Card material", listing every card selector on the site, grouped by page.
A card's own rule keeps only what is its own (padding, layout, hover, an
extra such as `.dm-notice`'s colored left edge). **A new kind of card goes
in two lists:** that one, and the Ocean Sand list in `main.css`, "Ocean sand
edges" (under Sand, `--card` is transparent and that section draws the card;
a card missing there has no fill at all). Before this, the look was copied
into 20 rules: six hardcoded a 1px border and drifted from the skin, and the
Sand list had lost four cards. Two exceptions, each marked in place: the wide
layout's nav panel (`.site-nav`) keeps its own copy, because below 82rem it
is the top header's nav; and boxes inside a card that skip the blur or the
shadow (League's chips and match rows, the draft room's inner grid, a
DeetsHealth role pick) are not cards and stay out of the list.

**`main.css` must never be linked without `chrome.css`** — it has no imports,
so on its own it resolves no tokens at all.

**Game pages do not link `main.css`.** If a game needs a rule that lives
there, the rule is in the wrong file — promote it to `chrome.css` rather than
copy it. See the "Change radius" table in [games.md](games.md).

Three pages are chrome-only: `privacy/index.html`, `privacy/deetsfilm/` and
`auth/done.html`.

**Stamps.** Every link carries a `?v=<date>` stamp, and they can differ by
file and by page (since 2026-12-14 every page links the same `main.css` and
`chrome.css` stamps). Bump a file's stamp in every page that links it
when you change it ([architecture.md](architecture.md), "Token stamps").

### `.sotd__bar` is chrome, not journal CSS

Eight pages open with it — sotd, movies, league, radio, profile, cities,
mahjong, poker. It was filed under the "Song of the Day" banner only because
that is the tab it was born in. It lives in `chrome.css`, **unrenamed**: the
class name is load-bearing in those pages, and renaming it buys nothing. It
sits beside `.page-bar`, which it is required to stay visually in sync with
(CLAUDE.md).

## What's in `main.css` today

One banner-delimited section each, in file order (rough sizes):

| Section | Lines |
| --- | --- |
| Song of the Day | ~390 |
| Movies | ~70 |
| Portfolio (its banner still says "Cool Stuff I Did") | ~265 |
| Home | ~515 |
| Section nav (Resume and Portfolio's shell) | ~150 |
| Resume | ~115 |
| League | ~330 |
| DeetsRadio | ~1,180 |
| Profile | ~375 |
| DeetsMusic: the page, the admin dashboard, boards, polls, then the DeetsMusic demo and DeetsHealth demo subsections | ~2,010 |
| DeetsBall: the demo, then the draft | ~345 |

## What's left (phase 2, unscheduled)

**DeetsMusic (~2,010 lines), DeetsRadio (~1,180) and Home (~515) are the
ones worth moving**; Movies, Portfolio and Resume are too small to earn their
own files. DeetsRadio is retiring; DeetsMusic Rooms will replace the page
([rooms-web.md](rooms-web.md)).

**The blocker for the journals specifically:** the `.song*` card primitives
are not sotd/movies-only. `league.js` and `radio.js` both use `.song__chip`,
and `home.js` uses a wider slice (`song__art`, `song__cover`, `song__mono`,
`song__play`, `song__link`, `song__links`, `song__tags`). The card block
cannot be cut cleanly until those chip/cover primitives are promoted to
`chrome.css` first. That is a real refactor, not a cut-and-paste.

## Known issue

- **`games/colors.js` has a stale comment** placing the `--gseat-*` carve-out
  in `main.css`; it is in `table.css`. Left alone deliberately — that file is
  vendored byte-identically into the worker repos, so a comment fix forces a
  re-vendor. Fold it into the next vendored change.

(Two issues listed in 2026-07-28 are gone: `--font-display` and `--fs-h2` are
no longer referenced, and `--toast-accent` is set per kind in `chrome.css`'s
toast rules.)

## Per-rule constraints

Token discipline (tier-2/3 tokens only, no hex, no hardcoded geometry), the
18-combo rule, the `gt-` prefix rule, the art carve-outs. Those are per-rule
constraints; the split is per-file.
