---
status: archived
sources: []
updated: 2026-12-26
---
# DeetsParty room history

## 2026-12-30: Host tallies

The room sends anonymous drawings in slot order, rejects self-votes and
retries, and withholds counts until reveal. Return to lobby keeps the roster

## 2026-12-26: Host controls

- Where should host controls live? How does the organizer recover them if
  the laptop refreshes? A shared join code must never grant host privileges.

Aditya chose laptop controls for now. Host recovery remains open.

## 2026-12-26: Seat reservations

- How should a returning phone reclaim its player identity independently
  of its editable name? How should the TV show a disconnected player?

Aditya ruled out seat timeouts. The identity mechanism remains open.

## 2026-12-26: Roster lock

- How should the room handle simultaneous edits, roster locking at Start,
  late arrivals, abandoned rooms and abuse of anonymous room creation?

Aditya chose to lock rosters at Start pending the uneven-team balance discussion.

## 2026-12-26: Room expiry

- How should the room handle simultaneous edits, abandoned rooms and
  abuse of anonymous room creation?

Aditya chose a three-hour inactivity limit for abandoned rooms.

## 2026-12-26: Browser-bound hosting and architecture proposal

that works across a laptop and several phones. Architecture is the next discussion.

## Architecture discussion for next session

- How does the organizer recover host controls after a laptop refresh?
  A shared join code must never grant host privileges.
- How should a returning phone reclaim its seat independently of its name?
- How should the room handle simultaneous edits and abuse of anonymous room creation?
- Which parts of the [shared game shell](../games.md) fit this flow?
  Compare the [retired draft demo](../archive/ball.md) for the separate
  display and phone experience. Leave transport, storage and URL details open.

Aditya chose browser-bound hosting. The proposal below the room flow now separates open decisions from agreed behavior.

## 2026-12-29: Playground roster

The [playground](../../party-dev/index.html) still models four equal teams.
Keep its assumptions out of the room roster. Revisit scoring for uneven
teams after the core room works. Empty teams at game start are a gameplay
question for that later discussion.

Aditya chose the individual drawing playtest before building rooms.

## 2026-12-29: In-person team lobby

3. Each player enters a display name and picks any team. The TV lists names
   under each team and shows the four counts. Players can edit their own
   names and switch teams while the lobby is open. The TV updates live.

Give the host a subtle × beside each name in the lobby (his call,
2026-12-26). Give it an accessible label identifying the player.
Removal frees the seat without banning the player from joining again.

Seats never time out (his call, 2026-12-26). While the room exists, keep
each absent player's seat, team and name reserved until the host removes
them. Removal frees the name and invalidates access to that seat.

The [playground](../../party-dev/index.html) now defaults to individual
drawing with optional teams. The four-column lobby above describes the
original room plan. Revisit how to show unaffiliated players after the
drawing playtest. The race mock still uses four equal teams.

the room survives. Remove a player from the laptop and verify the old phone cannot reclaim
the seat automatically. Check that another player can take the freed name.

- Revisit mid-game removal, uneven scoring, missed challenges, submission
  deadlines, drawing storage and rematch balances after the lobby works.

Aditya chose four team stacks for the in-person lobby and retired the host removal option.

## 2026-12-29: Anonymous room lobby

Anyone can host a party without logging in. The first milestone is a lobby
that works across a laptop and several phones. The architecture below is a proposal.

Proposed display behavior: keep the TV roster and counts unchanged without
a disconnect badge. When a phone returns, reconnect if needed and sync
the current room state.

## Proposed architecture

- Serve the host and phones from `/party/`. Encode the public join link
  locally in the QR code. Scanning and typing the code use the same flow.
- Follow the sibling Worker pattern with `DeetsParty` at
  `party-api.deets.solutions`. Route each active room to one Durable Object
  that owns its roster, phase, deadlines and game state. Persist state
  across restarts and schedule expiry from the last accepted action.
- Process roster changes in the room, checking the lock and name availability
  when applying each change. A join processed after Start cannot add a seat.
- Follow the [retired draft demo](../archive/ball.md) for separate host
  and player credentials. Save private per-room tokens in browser local
  storage, never in the QR or URL. Validate them on reconnect and send
  the current state. Reusing a code must never revive an old credential.
- Reuse or extend [shared transport](../games.md) for WebSocket retries,
  wake checks and state resync. Use a Party lobby and room controller
  without the table games' host succession, seat timers or bot takeovers.
- Keep the local mock and live protocol aligned. Share pure room rules
  between them and test the lobby separately from the betting engine.
  Later, run game timing and scoring on the server. Batch score updates
  and test bursts of answers and reconnects before promising capacity.

## Open decisions and suggested defaults

- Player identity: one seat per browser profile per room. The newest tab
  takes over. Another browser joins as a new player.
- Discovery: join by code or QR only, with no public directory, spectators
  or approval queue. Rate-limit creation and unsuccessful code attempts.
- Name comparison: trim surrounding whitespace and ignore case.
- Revisit uneven scoring, missed challenges, submission deadlines,
  drawing storage and rematch balances after the lobby works.

The room Worker now owns the lobby and reconnects. Aditya chose code or QR admission and newest-tab takeover.

## 2026-12-29: Automatic teams and multiplayer drawing

Anyone can host at `/party/` without logging in. The lobby uses the private
[DeetsParty Worker](https://github.com/deets-137/DeetsParty) at
`party-api.deets.solutions`. Drawing remains in [the playground](../party-dev/index.html).

3. Each player enters a display name and can optionally pick a team. The
   TV shows four team columns and counts, with unaffiliated players below
   (his call, 2026-12-29). Players can edit their own names and switch
   teams while the lobby is open. The TV updates live.

- The room stores membership and the deadline in SQLite. A single alarm
  rechecks inactivity. Lock roster is the host's test for the future game
  start. Reopen lobby retains all seats and the same code.

## Planned automatic teams

For an automatic join, let the Worker pick a team inside the same room
operation that checks the lock and unique name and persists the new player.
Count the current roster after each accepted join. Choose a smallest team,
rotating among ties. Do not await a network call between the count and write.
A duplicate or reconnect keeps its existing assignment. Explicit team
choices and No team remain available. Never rebalance existing players.
Test simultaneous batches of 40, 41 and 80, join retries and a lock during
a burst. From an empty lobby, automatic team counts should differ by at
most one. The current picker still uses explicit choices.

Once Start is available, try joining, renaming and switching teams after
Start. Verify that all three fail while a returning phone can still reclaim
its seat. Return to the lobby and verify that all three actions work again.

## Next

Agree on when to default to automatic assignment. Wire drawing submission,
room clocks, private prompts, anonymous ballots and score delivery next.

See [DeetsParty](../party.md) for the current mock and the earlier ideas
about delivering timed challenges once rooms work.

The room now assigns teams and runs the drawing game with shared rules.

## 2026-12-29: Multiplayer release

room and drawings. Use the local Worker for testing the multiplayer game.

The public room now supports drawing through results.

## 2026-12-30: Quizmaster phone

The [parked Jeopardy plan](party-jeopardy.md#mobile-admin-and-room-access)
proposes a signed-in phone controller for the game after Drawing.

Keep host controls on the laptop for now (his call, 2026-12-26). The host
creates the room and starts the game. Aim for a passive display during play.

The owner phone controls trivia after the laptop opts in.

## 2026-12-30: Small room testing

room and drawings at `party-api.deets.solutions`. Start with six or more players.

Start requires at least six players and locks the roster. The Worker owns

Drawing now supports any nonempty room for testing.

## 2027-01-01: Shared Party lobby and room scores

Any nonempty roster can start.

See [trivia after Drawing]

The laptop creates the room and controls Drawing (his call, 2026-12-26).
After Drawing the laptop can enable trivia controls on the owner's phone.

  and teams. Players can play again without scanning the QR code again.

  lock and version. Only the sender receives its acknowledgement.

  stages retain the room expiry. Host controls remain on the laptop.

Start locks a nonempty roster.

The site owns `party/rules.mjs`. In DeetsParty run `npm run vendor` to copy
it and regenerate the prompt keys after edits.

Replaced to support phone hosting, independent starts and cumulative team scores.

## 2027-01-01: Two-game standings and inline confirmation

  The TV confirms End Game and Close Room in the page. A failed exit offers

Replaced for two-way game transitions and in-button confirmation.
