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
