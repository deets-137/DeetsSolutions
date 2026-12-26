---
status: built
sources: [party/index.html, party/engine.js, party/party.js, party/party.css, party/strings.js, party/checks.cjs]
updated: 2026-12-26
---
# DeetsParty

## Decisions from 2026-12-26

Games → DeetsParty opens the [local playground](http://localhost:8787/party/?mock).
The host display and one switchable phone share a single in-memory game. Refresh resets it.
There is no room service yet. See [the retired draft demo](archive/ball.md) for the
host and phone precedent. Revisit [the shared game shell](games.md) before wiring rooms.

- Four teams of five to ten. The one-player-per-team option is for quick tests.
  Deets and Happy walk to the right. Their inverted versions stand in for two future sprites.
- Players start with 100 chips. Each of four markets takes one team and one whole-chip
  amount, including zero. A player may pick their own team. First and last in the round
  use challenge scores. First and last in the race use final distance. Race bets stay
  locked until the finish, with better rewards for earlier calls.
- Each team starts in column one of ten with its name above the lane. Forward-facing
  idle frames bob at rest. The walk cycle plays during movement. Progress is continuous
  between column centers, scaled to the leader on the final round.
- First and last race bets share a scale on the left edge of the lanes. The two round
  markets share a separate scale on the lower left. The right half stays empty.
  Closing betting slides the track to the simulated challenge. Running the race slides
  it back before the sprites move. Locked chip totals remain visible through results
  and refresh when betting opens. Reduced motion skips the slide and walk.
- The phone pairs a team dropdown with a numeric text field. The phone panel scrolls
  internally for long bet lists. Draft markers stay in source and are hidden here.
  The finish celebrates the leading team and the individual with the most chips.
- Challenges are simulated. Planned formats are cumulative math over 20 seconds,
  configurable trivia (Tamil cinema, Tamil music, science), drawing a shared prompt and
  voting, and 10 seconds of memory exposure (5×5 grid, phone number and other puzzles).

## Test settings

Select a team size and payout mode, then start a new race. Lock a phone ticket, fill
other players, close betting, and adjust the simulated scores before running the round.
Switch phones before filling to enter several tickets by hand.

Eight rounds award 4/3/2/1 steps by place. Shared places skip the next place.
Ties pay all matching picks. Pooled mode splits each market by winning stake, returning
stakes if nobody wins. Integer leftovers go to the largest fractional shares in ticket
order. Fixed mode returns three times a winning stake. In both modes add a house bonus
to each winning race ticket, rounded to the nearest chip, of stake × (8 − round) / 7.
These values are trial settings. Run `node party/engine.js` for settlement checks.
