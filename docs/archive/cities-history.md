---
status: archived
sources: []
updated: 2026-12-13
---
# DeetsCities — history

> Moved verbatim from [cities.md](../cities.md) on 2026-12-13: the dated build log, tuning narratives and measurements. The live doc describes the current game. Line numbers are from `cities.md` at commit `de50f0d`.

## The doc's old preamble and "What is not finished" (lines 19–29)

This document is both the original implementation contract and a running
record of what shipped — where the built UI refined the spec, the prose
below is updated to match, and the **Page layout** section carries the
*current* layout.

**What is not finished** (details in "State of the tab" near the end):

- **Spectator betting** — the server half exists; there is no UI to place
  a bet, and spectators see a "lands in a later build" note.
- **Copy** — no `[ph]` left: he cleared every prefix at once (2026-10-28).
- **Art** — the board and cards render as geometric placeholders.

## A lobby seat is held indefinitely: the hang it fixed (lines 378–389)

**A lobby seat is held indefinitely** — no grace, no timeout. The grace
window is a *mid-game* mechanism; `onGone` opens none when there's no
game. That hold is deliberate (reserve a seat, go get a drink), but it
left a hole: a seat that went dark in the lobby used to deal in as
neither bot nor connected human, so no turn clock armed, no phantom
owed an action, and the alarm was cleared — **the table hung forever**,
recoverable only by that player returning or the host kicking the seat,
with no countdown or toast to explain it. **Start** now converts any
disconnected seat to a bot as it deals (`takeover` events, so every
client says so). The host is warned before the press — a line under
Start counts the dark seats — so the substitution is never a surprise.
The indefinite hold itself is unchanged.

## The doorway and toolbar paragraph, before the rewrite (lines 586–618)

Doorway: the `.sotd__bar` combobox idiom verbatim (League/radio) — the
table code IS the title, slug preview, recents popover
(`localStorage`, "Recents"), peek-below-the-bar, create-confirm so
a typo never mints a table. An existing table's peek shows **Sit down**
+ **Spectate** when there's an open seat. When there ISN'T one (running
game, or a full lobby) both are replaced by a **single enabled pill**:
joining is one action there, and the worker decides what it means —
your token repossesses your seat if you hold one, otherwise you land as
a spectator. (The old layout grayed "Sit down" and left "Spectate" as
the only lit path, which misread badly for someone returning to their
own held seat — the reclaim happens whichever pill is pressed, so the
disabled one was describing a distinction that doesn't exist. `peek` is
deliberately tokenless — a device token is a bearer secret and has no
business in a URL — so the pill can't say "Rejoin" specifically without
a wire change.) The peek line is "Table full | {n} spectating" when a lobby is
full, else "{seated} players | {n} spectating" (`strings.js
peekFull/peekPlayers`, Aditya's wording). Toolbar pills: Invite
(copy link) · **View Settings** (final copy, Aditya's; a popover showing
players/timer/betting, available in any phase so the rules are always
one hover away — hover is a transient peek, **click pins it open**
through the shared popover kit, so Esc/outside-click dismiss it and the
pin survives toolbar re-renders) · Watch/Sit toggle where legal · Leave
· host-only
Close. **Since 2026-10-28 the toolbar matches mahjong's:** cities opts into
the shell's `iconToolbar` (Invite, Settings, Sit/Stand, Leave and Close as
link, cog, sit/stand, door and power glyphs, the words kept as tooltip and
accessible name) and `openButton` (the + / sit button beside the code in
place of the gate). Both are shell code; [mahjong.md](../mahjong.md) describes
the glyphs and the arrival. Its two strings (`openPrompt`, `guestName`)
copy mahjong's wording. Deep links `cities/#code`. **No meta line** under the bar (a
departure from the journals, Aditya's call): the game state already says
everything a status line would, so the bento sits flush under the bar
and transient notices (join refusals, reconnects) ride the toast host.

## The opening, step 4, with its measurement (lines 675–678)

4. **Only then may the first player place.** `stageTable` holds every
   broadcast behind the opening, so a bot that goes first waits too
   (measured: its first settlement shows 4.50 s after the flip, the lay
   ends at 4.44 s). The placement targets stay off while `laying()`.

## The dice tile, with the timer's design note (lines 732–750)

- **Dice tile** (right rail, top). The two dice; on `roll` the faces
  **tumble through random faces** (~70 ms shuffle for ~600 ms, the CSS
  jiggle on top) before the settle re-render reveals the result with a
  landing bounce — random deliberately: the broadcast carries the real
  dice up front, and spinning the *final* faces would leak the result
  early (honors `prefers-reduced-motion` by cutting straight to the
  result). Between rolls it shows the last result and whose roll it
  was; the caption line's height is always reserved (radio's meta idiom)
  so its appearance at Start doesn't grow the tile. **When the table has
  a turn timer**, a countdown box sits to the
  right of the two dice (dice shift left); it rides along **from the
  lobby on** — static configured duration until the clock arms in main —
  so Start doesn't shift the dice; it ticks from
  `turnEndsAt`/`serverNow` (client captures the clock skew per message),
  glows on the acting **human's** turn, turns urgent (red, pulsing)
  under 10 s, and shows the configured duration statically while a bot
  is thinking. (Design note: the spec first put the timer as a drain bar
  on the active player's strip; the dice-tile box is where it landed —
  and the strip idea returned later as the **timer ring**, below.)

## The art paragraph, with its date and branch (lines 957–976)

Until Aditya's hand-drawn sprites land, every art surface is a
geometric placeholder in these palette colors — rectangles for cards,
circles for tokens/icons, flat hex fills (see the placeholder-art
decision above). **Live PNG swap points** (2026-07-22, branch
`cities-art-polish`; the full contract lives in
`assets/sprites/cities/README.md`): every sprite is probed once at
load and replaces its placeholder the moment the file exists —
`robber.png` (the robber circle), `res-{resource}.png` (inline at text
height in every resource card's count, a 20×20 icon between a
producing hex's number token and its top point, and a 12×12 flag on a
backing disc pushed off-map along the coast edge's normal at each 2:1
port), `hex-{terrain}.png` (the hex fill — drawn **full-bleed**,
the board clips it with the vector hexagon so the silhouette never
stair-steps), and `die-{1..6}.png` (each rolled die face, the whole
face filling the die box edge to edge; the pre-roll `–` stays a
numeral). Committed starters are pixel-editable in place. Resource
cards now wear their resource color head to toe (`.cities-card--res`,
fixed white ink — part of this carve-out); sprites ride inline inside
the count span, so **a card with art is byte-identical in size to one
without** (the universal layout rule holds, art or no art).

## Bot takeover: the lobby auto-fill removal (lines 1070–1073)

- **Bot takeover**: the mock's phantom AI ports verbatim. The old
  lobby auto-fill is gone on BOTH sides (2026-07-21) — a bot drives a
  seat the host added via `addBot`, or whose human left mid-game (grace
  expired) or was kicked. Same `driveStep` loop, now paced by the alarm.

## State of the tab (lines 1087–1124; merged into the live doc's top)

**Built and live.** The rules engine (`engine.js`, with an inline
`selfTest()` of 69 assertions that runs fuzzed games under a
resource-conservation invariant — `node cities/engine.js`),
`board-data.js`, both transports, and the whole bento UI: gate, lobby,
SVG board, placement, dice tile, the two-column play area with in-panel
build/trade trays and in-hand dev cards, the full-height trade overlay,
the locked log, the discard/robber/steal interrupts, game over + stats,
and the View-settings hover pill. The worker (`../DeetsCities`,
`cities-api.deets.solutions`) vendors `engine.js`, `board-data.js`,
`colors.js` and `table-do.js` verbatim and is deployed; a 13-assertion WS
integration test (grace → returned → takeover → reclaim → flood) passed
against both `wrangler dev` and prod.

The turn timer and the seat accent are **not** cities' own — they are the
shell's ([games.md](../games.md), "Turn timer").

**Partly built — spectator betting.** The server half works: the host
toggle, a 100-chip grant to each spectator, the `bet` verb, `you.chips`
on the wire, and settlement of the book at game over (cities' existing
`onGameOver()` override). What is missing is the **client**: nothing in
`cities.js` ever sends a `bet`, so there is no way to place one. A
spectator sees their chip count and `bettingSoon` — "Spectator betting
lands in a later build." The design for the missing panel is in
"Betting" above.

**Not built — Aditya's passes.**

- **Copy**: none of `cities/strings.js` carries `[ph]` any more. He
  cleared every remaining prefix at once (chat, 2026-10-28), so the
  values stand as written; Claude edits none of them, and a new string
  still starts with `[ph]`.
- **Art**: the board and cards are geometric placeholders under
  `assets/sprites/cities/`, swappable by landing a file at the same path
  and size.
- **A real two-browser game**, which is the only way to exercise the
  disconnect/rejoin paths the mock doesn't model.
