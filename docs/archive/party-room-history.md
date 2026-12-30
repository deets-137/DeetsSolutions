---
status: archived
sources: []
updated: 2026-12-26
---
# DeetsParty room history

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
