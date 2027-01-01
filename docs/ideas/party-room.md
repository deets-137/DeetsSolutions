---
status: live
sources: [party/index.html, party/rooms.js, party/rules.mjs, party/match.js, party/show.js, party/qr.js, party/lobby.js, games/transport.js]
updated: 2027-01-01
---
# DeetsParty rooms

Anyone can host at `/party/` without logging in. The private
[DeetsParty Worker](https://github.com/deets-137/DeetsParty) owns the
room and drawings at `party-api.deets.solutions`. Both games need at least two joined players.
[The playground](../party-dev/index.html) remains a single-browser simulation.

See [Jeopardy and Drawing](party-jeopardy.md#mobile-admin-and-room-access)
for the owner phone controller.

## Agreed flow · 2026-12-26

1. The organizer opens `/party/` on a laptop connected to the TV and creates
   a room. The TV shows a QR code, a room code and four team columns. The
   display takes no player seat.
2. Everyone, including the organizer, joins on a phone by scanning the QR
   code or entering the room code at `/party/`. Joining needs no account.
3. Enter a unique display name. Joining assigns a team automatically.
   While the lobby is open, anyone can change their name, switch teams
   or choose No team (his call, 2026-12-29). The TV updates live.
4. Team selection is unrestricted. Even if everyone picks the same team,
   the lobby accepts those choices. No forced shuffle or balance check.
5. Start locks the roster, names and team assignments until the room
   returns to the lobby (his call, 2026-12-26). Existing players can
   reconnect to their seats throughout the game. Late arrivals wait for
   the lobby to reopen. Revisit this rule when discussing uneven teams.

The laptop creates the room. The laptop and signed-in owner phone can start
Drawing or Jeopardy directly, or continue from Drawing to Jeopardy (his call,
2027-01-01). Only the laptop can lock the lobby or close the room.

Only the browser profile that created the room can host it (his call,
2026-12-26). The join code and QR never grant host privileges. There is
no host succession, transfer or recovery PIN. If the organizer loses the
browser data, they need to create a new room.

The in-person lobby has no host kick control (his call, 2026-12-29).

Display names must be unique within each room (his call, 2026-12-26).
On join or rename, the room checks and claims the name in one operation,
excluding the player's own seat. If two phones claim the same name at once,
the first succeeds. Show the other phone a toast via `js/toast.js` and
leave the name field editable. A rejected join adds no seat. A rejected
rename keeps the existing name and team.

Seats never time out (his call, 2026-12-26). While the room exists, keep
each absent player's seat, team and name reserved.
Keep the roster and counts unchanged on disconnect. The returning phone
resumes its seat and gets the current snapshot.

The [playground](../../party-dev/index.html) models these team choices
for individual drawing. The original race mock still uses four equal teams.

## Room lifecycle (his call, 2026-12-26)

- Create Room assigns a random four-letter code unique among active rooms.
- Refreshing the host browser restores the room and controls automatically.
  Closing the laptop leaves the room available for the host to return.
- End Game returns everyone to the same lobby with the same code, names,
  teams and scores. Players can play again without scanning the QR code.
  End Game and Close Room change to Confirm? in place. Press the same
  button again within 2.6 seconds. Escape, moving focus or tapping away
  cancels the action. A failed exit offers
  Retry and Back to DeetsParty. A closed room clears the room URL.
- Close Room permanently ends the room and releases its code. Three hours
  of complete room inactivity has the same effect. This limit applies to
  the whole room, never to an individual player's seat.

Only meaningful actions reset the three-hour clock, such as joining,
changing teams, starting a game or submitting an answer. Open sockets,
heartbeats and automatic reconnects leave the deadline unchanged. An
unattended laptop showing the lobby cannot keep the room alive overnight.

Keep gameplay data only for the life of the room. Closing or expiring the
room deletes its roster, credentials and game state. Keep no permanent
player profiles, game history or lifetime stats.

## TV layout and larger parties

Plan for 20–40 players at a typical party and test with 60–80 before
setting a room cap. Check both balanced teams and a crowded single team.

Give the laptop a fullscreen button in the lobby and during play (his call,
2026-12-26). The [shared game fullscreen control](../games.md) keeps the
page layout intact. For Party, also hide the site navigation and expand
the host view into that space. Keep host controls and toasts available.
Restore the normal layout on exit, including when the host presses Escape.

An eight-minute Art vote is acceptable (his call, 2026-12-26). Keep the
current ballot timer for the first playtests and tune it based on pacing.

## Room protocol

Code or QR alone admits a player. There is no approval queue, public
directory or spectator role. One player per browser profile per room.
The newest tab takes over (his call, 2026-12-29). Trim names and compare
case-insensitively. The current test ceiling is 80 players.

- POST /rooms claims a random code on a named Durable Object and returns
  the host credential and a fresh room epoch. POST /rooms/CODE looks up
  only the epoch. The Worker rate-limits requests. The QR is generated locally.
- The host and player have separate per-room tokens in local storage.
  The epoch changes when a code is reused. A new tab advances the connection
  generation. Reconnects reuse it. The server rejects superseded tabs even
  after a network interruption, and closes the older socket with 4408.
- [Shared transport](../games/transport.js) connects to /table/CODE/ws and
  handles ping, reconnect, version gaps and wake checks. Snapshots include
  the viewer's ID. Public state contains names, team choices, IDs, roster
  lock, room scores and version. Only the sender receives its acknowledgement.
- SQLite stores the roster, game state and individual sketches. A single
  alarm follows the next phase deadline or room expiry. Manual and paused
  stages retain the room expiry. The owner phone sends Drawing actions to
  `POST /admin/CODE` with the current room version, epoch and seat token.
  The Worker checks the account for every action. The TV uses the same game
  rules through the existing host socket.
- To test locally, run `npm run play` in DeetsParty and `npm run dev` in
  DeetsSolutions. Open `/party/?partyPort=PORT` on the site server using
  the printed loopback Worker port. Test other players in separate profiles.

## Automatic teams

The room chooses a smallest team after checking the name and roster lock,
rotating through ties. Count and save in one synchronous operation. An
existing seat keeps its assignment on retry and reconnect. A manual move
changes the counts used for the next join without moving anybody else.

## Drawing protocol

Start locks the roster of two or more players. For a single set the Worker accepts one vote
per artist for a different picture. With multiple sets only players outside
the current set may vote. The Worker owns
prompt assignment, timing, votes, scores and rematches. The timer can be
paused or disabled. Early submissions lock drawings. Drafts arrive at most
about once every 300 ms. At the deadline the latest received draft counts,
so an offline or last-moment stroke can be missing. Submit sends the full
drawing. Each packet has at most 512 strokes and 6,000 sampled points.

Each phone sends at most one unacknowledged `patch`. Its `base` is the artist's
last saved revision for that match. Keep the first `keep` strokes, append
`extend` coordinates to the last of those strokes, then replace the rest with
`ink`. Skipping unchanged drafts also covers pointer events that round to
the same coordinates. The Worker validates the complete drawing and privately
returns `draftAck` with the revision. A rejected patch triggers a replacement
with `keep: 0`. Reconnect uses the saved ink and revision as the new base.
Older clients still send complete `draft` packets. Submit always sends full ink.

Only an artist sees their prompt while drawing. A reconnect restores that
artist's saved sketch. Each vote carries the game, stage and ballot index.
The room sends anonymous drawings in slot order and rejects self-votes and
retries. During voting only the host receives totals. Host snapshots include
`voteCounts`, and each accepted vote sends a `tally` with the match ID, ballot
index and absolute slot counts. Phones get their own private receipt and see
totals at reveal. Return to lobby keeps the roster
and clears sketches. Play again uses a fresh deck and a new game ID.

With `reuseEntries: true` at join, each socket receives the drawings once
per ballot. Timer updates and reveal can carry `reuseEntries: true` in the
game in place of the sketches. Reuse only with matching game ID and ballot
index. A fresh snapshot always includes the gallery. Older clients still
receive full galleries. A returning artist resends local draft edits and
keeps the submitted preview independent of any older snapshot.

With both `galleryV1` and `reuseEntries`, the first vote and each subsequent
intermission carry anonymous artwork as base64 delta-encoded strokes. The
room verifies a lossless round trip before sharing one encoded set across
sockets. During rest the server index still names the previous set. Keep
the decoded preload separate until voting opens for index + 1 in the same
match. A missing reference or decoding error reconnects without `galleryV1`.
The original sketches remain in storage until normal game cleanup.

The site owns `party/rules.mjs` and `party/quiz.mjs`. In DeetsParty run `npm run vendor`
to copy both and regenerate the prompt keys after edits. Verify with `npm run check:vendor`
and `npm test`. Run `node party/engine.js` in DeetsSolutions.

Then run `node stress.mjs` in DeetsParty for the local 8, 37 and 80 player
rehearsals through trivia results. The 37-player case staggers submissions
and votes, and tests late commands. Repeat with real devices on the venue
network before relying on a player count.

At reveal the room sends `artists` to the host and phones in the same slot
order as `entries`. Resolve these IDs against the roster for display names.
During reveal the host alone receives `awards`. Slots contain team and points
in ballot order, with no artist IDs. The totals sum settled awards through
this set. Rebuild them from the ballots on reconnect so replaying a screen
cannot award points twice.

## First test with real devices

Use a signed-out laptop and three phones. Join by both routes. Put all three
players on one team and check that the TV shows 3, 0, 0, 0. Rename one player
and move another twice. Check the names and counts after each change.
Lock a phone, then test a network interruption and a refresh separately.
Verify that another phone cannot take the reserved name. Check that it can return to
the same seat without adding a duplicate. Refresh the laptop and check that
the room survives. Verify that switching teams moves the existing card
and updates both counts without changing the number of players.
Keep betting and the four challenges out of this test.

Try a taken name on join and on rename. Check the toast on the requesting
phone and verify that the TV roster stays unchanged. Race two phones for
one free name and check that only one succeeds.

Use six players to test joining, renaming and switching teams after Start.
Verify all three fail while a returning phone can still reclaim its seat.
Return to the lobby and verify that all three actions work again.

Check that End Game preserves the code and roster. Close Room and verify
that old host and player sessions cannot resume the room. Use a simulated
clock to check expiry after three hours with only heartbeats. Repeat with
a team change just before expiry and verify a fresh three-hour window.
Open the host URL in another browser and verify it has no host controls.

## Next

Exercise drawing and vote bursts on slower networks before choosing a
production capacity. See [DeetsParty](../party.md) for the rules and timer controls.
