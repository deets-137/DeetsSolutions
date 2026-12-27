---
status: idea
sources: [party/index.html, party-dev/index.html, party-dev/party.js, party/engine.js]
updated: 2026-12-26
---
# DeetsParty rooms

Anyone can host a party without logging in. The first milestone is a lobby
that works across a laptop and several phones. Architecture is the next discussion.

## Agreed flow · 2026-12-26

1. The organizer opens `/party/` on a laptop connected to the TV and creates
   a room. The TV shows a QR code, a room code and four team columns. The
   display takes no player seat.
2. Everyone, including the organizer, joins on a phone by scanning the QR
   code or entering the room code at `/party/`. Joining needs no account.
3. Each player enters a display name and picks any team. The TV lists names
   under each team and shows the four counts. Players can edit their own
   names and switch teams while the lobby is open. The TV updates live.
4. Team selection is unrestricted. Even if everyone picks the same team,
   the lobby accepts those choices. No forced shuffle or balance check.

The [playground](../../party-dev/index.html) still models four equal teams.
Keep its assumptions out of the room roster. Revisit scoring for uneven
teams after the core room works. Empty teams at game start are a gameplay
question for that later discussion.

## First test with real devices

Use a signed-out laptop and three phones. Join by both routes. Put all three
players on one team and check that the TV shows 3, 0, 0, 0. Rename one player
and move another twice. Check the names and counts after each change.
Refresh a phone and interrupt its connection. Check that it can return to
the same seat without adding a duplicate. Refresh the laptop and check that
the room survives. Keep betting and the four challenges out of this test.

## Architecture discussion for next session

- Where should host controls live? How does the organizer recover them if
  the laptop refreshes? A shared join code must never grant host privileges.
- How should a returning phone reclaim its player identity independently
  of its editable name? How should the TV show a disconnected player?
- How should the room handle simultaneous edits, roster locking at Start,
  late arrivals, abandoned rooms and abuse of anonymous room creation?
- Which parts of the [shared game shell](../games.md) fit this flow?
  Compare the [retired draft demo](../archive/ball.md) for the separate
  display and phone experience. Leave transport, storage and URL details open.

See [DeetsParty](../party.md) for the current mock and the earlier ideas
about delivering timed challenges once rooms work.
