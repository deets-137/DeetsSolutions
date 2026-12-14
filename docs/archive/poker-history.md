---
status: archived
sources: []
updated: 2026-12-13
---
# DeetsPoker — history

> Moved verbatim from [poker.md](../poker.md) on 2026-12-13: build phases, measurements, first attempts and the secret-rotation story. The live doc describes the current game. Line numbers are from `poker.md` at commit `de50f0d`.

## The intro: where it was built (lines 8–11)

The poker tab: no-limit Texas Hold'em played as a **cash game** on the
shared table foundation ([games.md](../games.md) — read that first; this file
covers only what makes poker itself). Built on branch `gamba`,
design settled with Aditya in chat 2026-08-03.

## Build phases (lines 27–51)

**Phase 1: mock-first.** The whole game was built and reviewed against
the in-page mock, which ran WITHOUT `?mock` behind a `mockDefault: true`
flag in poker.js's shell config. Everything the worker would need was
shaped for vendoring from the start: `engine.js` is the contract file,
the mock spec is the DO subclass hook-for-hook. The flag is gone now, but
the shell hook stays — the next game gets to build this way too.

**Phase 2: the worker (LIVE).** `../DeetsPoker` is deployed at
`poker-api.deets.solutions` — a `PokerTable` subclass of the shared
`GameTable` base, vendoring `table-do.js`, `colors.js` and
`poker/engine.js` byte-identically, and porting `transport-mock.js` hook
for hook (the mock is the reference implementation; where the two
disagree, the mock is right). The away-seat half of the base landed with
it (see "Stepping away"), as did the stats hooks (`poker_seats` counters
on the accounts D1, `score` = net cents).

The mock is still one `?mock` away and is still where a rules change gets
tried first. Three checks guard the pair, all dependency-free:
`node src/engine.js` (the rules), `scripts/check.mjs` (the results
payload maps onto the D1 columns), `scripts/check-table.mjs` (the away
paths, through the real DO over fake sockets — the mock models no
disconnects, so that file is the only thing standing between a
grace-expiry bug and somebody's stack).

## Seats past the six presets: the closed gap (lines 120–127)

- **12 seats vs six presets**: `--gseat-6..11` fallbacks were added to
  `styles/table.css` (empty-seat dots), and seats past the presets are
  assigned by **`Colors.freeColor`** — see docs/games.md, "Seat colors".
  poker.js still auto-recolors its own seat when a PROFILE color lands on
  someone (the table can't see that one coming), now drawing from the
  same generator. The old "two bots past seat six share a preset" gap is
  closed: it was every seat past the sixth, not two, and they shared an
  identical hex rather than a near one.

## "You're in at the next deal": where it used to sit (lines 135–141)

That line's slot is also where **"You're in at the next deal"** goes when
you are waiting to be dealt in (his call, 2026-08-05). It used to sit
beside the empty card slots, where it read as a caption on the
right-hand one; it is the same kind of sentence as the made hand — what
you are holding, or why you are holding nothing — so it takes the same
place, blanked when there is nothing to say so the two branches reserve
identical height.

## Rotation: the original behavior, and the blind badges' contrast story (lines 178–191)

Display only — a per-viewer localStorage preference
(`deets-poker-rotate`), nothing on the wire, and two people at the same
table may read it differently. Rotate Seats was the original and only
behavior; it is a real convention (the button anchors the geometry) but
it means the table rearranges itself every hand, which is the opposite
of what a table is for. Hence the default flip.

Related, same conversation: the **1** and **2** blind badges now wear the
dealer's dress. They were a transparent variant inked in `--pkface` —
ivory on a seat pill whose background is `--menu-surface`, which is ivory
in all three light themes. 10–26 redmean units apart, against
`colors.js`'s own `MIN_DIST` of 60: not subtle, *invisible*, and only in
half the themes. A carve-out literal used as a foreground is the failure
mode to watch for here.

## Bet piles: the measurement, the percentage ring, the pot's move (lines 323–358)

**A bet pile** is the third, and the smallest: 5 × 2 over 3px bands, and
no `×N` line at all. The size is measured, not chosen. The pot sits at
`top: 60%` and reserves a full column plus its amount; the six o'clock
seat is centred at 92% and stands ~82px tall, which leaves the bottom
pile about 7% of the felt — some 29px. A felt tray reserves 40px on its
own (`--pkside × 10`), so reusing it would have run chips through the
pot at the seat a host most often takes. Five chips over 3px reserve
15px. The amount **stays under the pile** (unlike the rail) because what
a call costs you is a number you read, not a heap you judge.

The pile is a **felt-level child**, not a row inside the seat. A seat is
centred on its anchor, so a pile that grew with the bet would have
re-centred it on **every raise** — the flop jitter, firing all hand
instead of once a street. It is always in the DOM and always reserves
its height, blanked with `visibility` rather than omitted: the flights
need a target that exists before the chips land, and `visibility:
hidden` keeps the layout `FLY.point` measures.

**It sits on the seat's own ray, pulled `BET_PULL` PIXELS toward the
middle** — `calc(<seat>% - cos(θ)·62px)`. A percentage ring was the
first attempt and it overlapped the seat at the diagonals: a seat's box
is sized in px (name + tag + a 40px tray ≈ 70px tall) and reaches ~35px
inward whatever the felt measures, so a percentage pull clears it at 12
and 6 o'clock, where the pull is mostly vertical, and not at all at 10
and 2, where `sin` is small. A fixed pixel pull gives every angle the
same clearance; the ring still scales with the felt because the anchor
is a percentage.

**The pot moved from `top: 60%` to `54%`** to pay for this. On a
minimum-height felt the pot reserves ~58px, the six o'clock seat reaches
~35px up from its 92% anchor and the pile between them wants ~28px:
121px of content for the 125px between 60% and 92%, which is not a
layout, it is a coincidence. 54% spends the dead gap that was sitting
between the board and the pot and leaves the bottom pile ~24px of air.

Two rules keep a stack from *looking* wrong, both learned the hard way:

## The old Seating row (lines 407–410)

The old separate **Seating** row (`open` / `lobby`) is gone: it was the
same axis wearing a second name, and two controls that could contradict
each other (a "lobby only" table at an `"anyone"` re-join) is a bug
waiting to be filed.

## The burn pile was fanned at first (lines 872–877)

**Both piles square up** and grow straight upward, like a deck someone
has tapped level. The burn was fanned sideways at first — a heap of dead
cards nobody tidies — but sitting next to the deck it read as a
different-shaped *object* rather than as a second pile, so he squared it
(chat 2026-08-04). `cardPile`'s `dx` still fans a pile; both callers
pass 0.

## Deferred / open: the secret rotation and the copy passes (lines 915–928)

- **The worker's two secrets are SET** (2026-08-03, by rotation — the old
  values were unrecoverable, so a fresh pair went to all five workers at
  once via `DeetsPoker/scripts/put-secrets.mjs`; they must match
  DeetsAccounts or auth degrades silently). Without `SESSION_SECRET`
  every seat is a guest and cross-device return doesn't work; without
  `INGEST_SECRET` a finished game waits in the DO's outbox.
- The profile page prints poker's money counters only once it grows a
  cents formatter — `net`, `bought` and `biggest_pot` land in the
  database now but carry no label yet ([stats.md](../stats.md)).
- The copy pass is **done — three passes** (2026-08-03, 2026-08-04 ×2):
  79 placeholders in the first, the showdown-polish batch in the second,
  and the six bot-tier labels approved 2026-08-04 with the bots merge.
  **Zero `[ph]` in `poker/strings.js`** — every string is his and off
  limits to reword.
