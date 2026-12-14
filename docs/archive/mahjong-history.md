---
status: archived
sources: []
updated: 2026-12-13
---
# DeetsMahjong — history

> Moved verbatim from [mahjong.md](../mahjong.md) on 2026-12-13: dated tuning narratives, measurements and fixes. The live doc describes the current game. Line numbers are from `mahjong.md` at commit `de50f0d`.

## The faan cap: when the setting was dropped (lines 31–34)

- **Faan cap is fixed at 13** (the engine's default). It was a host
  setting (8 / 10 / 13) until 2026-10-25, when he dropped the row as
  never used; `capFaan` stays in the engine and worker settings, so no
  re-vendor. Limit hands score the cap outright.

## One stage for every phase, with its dates (lines 281–300)

**One stage for every phase** (his call, 2026-10-25: switching screens
shouldn't jitter). Lobby, seating, play and the stats reveal all fill the
play layout's footprint, `--mjstageh` in mahjong.css: board + gap + rack
on desktop, bar + gap + merged board below 64rem (`--mjbarh` is the
desktop wall panel's height). `--mjrackh` and the
narrow `--mjboardh` are the measured maxima across all six skins plus
slack. Raise them if the rack or merged board grows. A phase change
moves only the dividers (the seams, 2026-10-25; shared since 2026-10-28 in
`games/stage.js`, see [games.md](../games.md), "The stage"): each
panel whose rect changes is cloned just before the render (a ghost,
its CSS animations landed on their end state and its scroll kept) and
laid over the new layout at its old rect. The ghosts' contents fade
first, then the ghosts themselves, so a divider opening across one old
panel dissolves out of its surface while the new contents come up
through it. A panel spanning an old divider starts with it cut out (an
SVG mask of the old rects, alpha `--seam-a`) and fills in. Shadows move
on a layer under the tiles, old to new with `plus-lighter`, so a shared
edge never dims. `--seam-shift` / `--seam-ease` in skin.css. A phase
that moves no divider (play → over) doesn't animate; leaving a table
resets it; reduced motion skips it.

## The open button, with the fixes behind it (lines 349–367)

**The open button (2026-10-26, his design).** Mahjong opts into the shell's
`openButton`, which replaces the gate with one button, right-aligned in the
bar. It shows **+** for a code nobody holds and the sit glyph for a table that
exists. Inside a table it is gone (the toolbar owns the bar) until Enter reads
a different code.
Enter reads the code and opens the words out to the glyph's left: "Open
table?", "Sit down", or "Spectate" when no seat is open (the worker still
hands a returning token its seat). A click spins the + a quarter turn (the
sit arrow dips instead). Then the table unfurls top-down (`--unfurl`) and the
lobby's rows wave in (`--wave-in`, `--wave-step`). Each rebuild pins the new
rows' animations to the same start time, so a broadcast mid-wave doesn't
restart it. Each row animates from one keyframe to its own resting opacity:
an explicit `opacity: 1` end once lit the dimmed rows (open seats, a disabled
Start) and snapped them back, a second wave. A click always reads the code
again: a remembered read went stale after a table closed, and the + tried to
join it ("No such table."). An empty box makes up a word-word code
(`jade-heron`). A guest with no name opens as "Guest". A taken name comes in
as "Name 2" (then 3, …). Either way, a seated arrival lands with its seat's
rename editor open.

## The clock pauses for the beats: measurement and the fixes that came with it (lines 449–464)

  **The clock pauses for the beats (his call, 2026-10-26).** The engine's
  `openingBonusMs(g)` returns the time the page needs: before the break,
  the build, plus the seating rest and the morph on the first hand; on
  the dealer's first turn, the break roll and the deal. The worker and
  the mock both grant it through `deadlineBonusMs`. The shell's readout
  never shows more than the budget, so the clock holds at full while the
  page plays and starts counting when the dealer can act. Measured in the
  mock at 45 s: the dealer has 44.8 s when the Roll appears and 44.1 s at
  their first discard. The lengths in `OPENING_MS` mirror the default
  skin's tokens; retune them together. Two fixes came with it. The
  table base now stamps the deadline before it builds a broadcast; it
  used to carry the previous obligation's. And held messages no longer
  reset the clock skew, which had made the readout run about 3 s long.
  Also: the deal keeps its own end timer. It once rode the tile queue's
  beat, which a hidden tab clears, and the dealer's drawn tile stayed
  hidden.

## Tile flights: what came before (lines 531–535)

(Built 2026-10-26 from his contact-sheet review: a perfectly neat pond, no
sound, everything else as proposed.) Before this, every tile was already in
its final place when its chip launched, so a copy flew over the real tile;
chips flew centre to centre, popped in from scale 0 and shrank out; and a
discard and the next draw left on the same frame, overlapping the next turn.

## Claim windows before the tiers (lines 597–603)

One table deadline at a time (`turnEndsAt` in every broadcast, ticked
client-side off `serverNow` skew): seating rolls, the break roll, the
discard turn — all `timerSec` when a HUMAN must act. Claim windows have
no deadline: they wait until the asked tier answers (his call, 2026-10-27;
before, they capped at 10 s and auto-passed). The hand-over interstitial has none: `nextHand` is a host verb
(`HOST_VERBS`, [games.md](../games.md)), so the table can talk between hands
and moves on when the host deals (his call, 2026-10-27).

## Copy: the 2026-07-23 pass (lines 632–636)

`strings.js`, radio/cities convention: Claude adds only `[ph]`-prefixed
placeholders; Aditya rewrites and drops the prefix; nothing carrying
`[ph]` ships. Aditya's copy pass landed 2026-07-23 — every string in the
file is now handwritten, so Claude edits none of them; only newly wired
UI arrives as `[ph]` and waits for him.

## The deck default, with its history (lines 653–657)

Every file of both decks is probed once at load; a face with no sprite
falls back to the CSS glyph. The deck is a **per-viewer** setting, not a
table one (`deets-mahjong-deck` in localStorage; `"blue"` default for now, his call
2026-11-04, to revisit in a few days; it was `"numeral"`. A viewer who ever
picked a deck keeps it) —
