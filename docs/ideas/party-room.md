---
status: idea
sources: [party/index.html, party-dev/index.html, party-dev/party.js, party/engine.js]
updated: 2026-12-26
---
# DeetsParty rooms

Anyone can host a party without logging in. The first milestone is a lobby
that works across a laptop and several phones. The architecture below is a proposal.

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
5. Start locks the roster, names and team assignments until the room
   returns to the lobby (his call, 2026-12-26). Existing players can
   reconnect to their seats throughout the game. Late arrivals wait for
   the lobby to reopen. Revisit this rule when discussing uneven teams.

Keep host controls on the laptop for now (his call, 2026-12-26). The host
creates the room and starts the game. Aim for a passive display during play.

Only the browser profile that created the room can host it (his call,
2026-12-26). The join code and QR never grant host privileges. There is
no host succession, transfer or recovery PIN. If the organizer loses the
browser data, they need to create a new room.

Give the host a subtle × beside each name in the lobby (his call,
2026-12-26). Give it an accessible label identifying the player.
Removal frees the seat without banning the player from joining again.

Display names must be unique within each room (his call, 2026-12-26).
On join or rename, the room checks and claims the name in one operation,
excluding the player's own seat. If two phones claim the same name at once,
the first succeeds. Show the other phone a toast via `js/toast.js` and
leave the name field editable. A rejected join adds no seat. A rejected
rename keeps the existing name and team.

Seats never time out (his call, 2026-12-26). While the room exists, keep
each absent player's seat, team and name reserved until the host removes
them. Removal frees the name and invalidates access to that seat.
Proposed display behavior: keep the TV roster and counts unchanged without
a disconnect badge. When a phone returns, reconnect if needed and sync
the current room state.

The [playground](../../party-dev/index.html) still models four equal teams.
Keep its assumptions out of the room roster. Revisit scoring for uneven
teams after the core room works. Empty teams at game start are a gameplay
question for that later discussion.

## Room lifecycle (his call, 2026-12-26)

- Create Room assigns a random four-letter code unique among active rooms.
- Refreshing the host browser restores the room and controls automatically.
  Closing the laptop leaves the room available for the host to return.
- End Game returns everyone to the same lobby with the same code, names
  and teams. Players can play again without scanning the QR code again.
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

## First test with real devices

Use a signed-out laptop and three phones. Join by both routes. Put all three
players on one team and check that the TV shows 3, 0, 0, 0. Rename one player
and move another twice. Check the names and counts after each change.
Lock a phone, then test a network interruption and a refresh separately.
Verify that another phone cannot take the reserved name. Check that it can return to
the same seat without adding a duplicate. Refresh the laptop and check that
the room survives. Remove a player from the laptop and verify the old phone cannot reclaim
the seat automatically. Check that another player can take the freed name.
Keep betting and the four challenges out of this test.

Try a taken name on join and on rename. Check the toast on the requesting
phone and verify that the TV roster stays unchanged. Race two phones for
one free name and check that only one succeeds.

Once Start is available, try joining, renaming and switching teams after
Start. Verify that all three fail while a returning phone can still reclaim
its seat. Return to the lobby and verify that all three actions work again.

Check that End Game preserves the code and roster. Close Room and verify
that old host and player sessions cannot resume the room. Use a simulated
clock to check expiry after three hours with only heartbeats. Repeat with
a team change just before expiry and verify a fresh three-hour window.
Open the host URL in another browser and verify it has no host controls.

## Open decisions and suggested defaults

- Player identity: one seat per browser profile per room. The newest tab
  takes over. Another browser joins as a new player.
- Discovery: join by code or QR only, with no public directory, spectators
  or approval queue. Rate-limit creation and unsuccessful code attempts.
- Name comparison: trim surrounding whitespace and ignore case.
- Revisit mid-game removal, uneven scoring, missed challenges, submission
  deadlines, drawing storage and rematch balances after the lobby works.

See [DeetsParty](../party.md) for the current mock and the earlier ideas
about delivering timed challenges once rooms work.
