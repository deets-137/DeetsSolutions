---
status: archived
sources: []
updated: 2026-12-26
---
# DeetsParty history

## 2026-12-31 — City at Midnight

Its header keeps Deets and Vibe above the join panel (his call, 2026-12-29).

Open [Midnight](http://localhost:8787/party-dev/?midnight) to preview Ocean
and Moonlight in both frames. The preview hides Vibe inside the frames
and leaves saved preferences alone. The center buildings come from
`../DeetsMusicWindows/src-tauri/nsis/art/skyline.png`. The phone has a still
skyline. On the host, snow falls throughout play and fireworks pause for
ballots, reveals and trivia. Reduced motion or background motion off keeps
the scene still. This preview replaces the fullscreen Ocean behavior below.

For the local playground fullscreen hover test, the outer page and phone
pause ambient motion behind the TV. The host keeps Ocean visible and still.
Compare with `/party-dev/?movingOcean=1` to run the host waves alone. Escape
restores the previous motion settings. Dev · TV view inside the preview and
the room page still follow Vibe. The cause of intermittent flashing on
Aditya’s display is unconfirmed.

## 2026-12-30: Drawing timers

- Get ready for 5 seconds, then draw for 60. Deets and Happy play fetch on TV.
- Vote for 20 seconds per set. During voting and results the TV replaces the
- Reveal the counts on phones and highlight all tied leaders for 10 seconds.

## 2026-12-30: Reveal the artists

  Final team ranks still use averages. Keep artist names off the TV until
  the leaderboard. Reduced motion shows the settled list immediately and

## 2026-12-30: Spread teammates across drawing sets

Start game locks the roster and shuffles players independently of teams.

## 2026-12-30: Live voting on the TV

with voting status and pictures below. During the five-second break the

  Reduced motion skips the burst and the TV's rolling numbers. Keep names
  and team labels off the TV until the leaderboard. Take a 5-second break

distance. Happy pulls in the five highest chip balances. The scrollable

- Vote for 20 seconds per set. The TV shows the prompt and anonymous drawings.
- Reveal counts and highlight all tied leaders for 10 seconds. Keep names

get sample sketches. At vote close, the mock fills in random votes for
unattended phones. Visiting an eligible phone reserves its vote for a person.

## 2026-12-26: Chip chart

- The board switches between ticket counts and chip totals. The finish celebrates
  the leading team and the individual with the most chips.

Aditya requested one chip chart instead of separate ticket and chip counts.

## 2026-12-26: Stable host and phone layout

- Each market has a group of four bars on a common chip scale. The numbers below
  the axis count chips on locked bets. The phone pairs a team dropdown with a
  numeric text field. Draft markers stay in source and are hidden in this playground.
  The finish celebrates the leading team and the individual with the most chips.

## 2026-12-26: Separate DeetsParty playground

Games → DeetsParty opens the [local playground](http://localhost:8787/party/?mock).
`party/index.html`. The pull checks the table, selected years and role matches.

Replaced when the playground moved to /party-dev/.

Aditya requested a fixed betting area with race bets beside the lanes and a sliding challenge.

## 2026-12-26: Round bets by team

- First and last race bets share a scale on the left edge of the lanes. The two round
  markets share a separate scale on the lower left. The right half stays empty.

## 2026-12-26: Move round bets beside the lanes

- The host heading shows a room code placeholder, the round number and the phase
  or challenge. Race bets stay beside the lanes. Below them, each team has one row
  with chip totals and bars for 1st and Last in the round. Each pair of markets
  shares its own scale. The round table expands to full width on narrow hosts.
  Closing betting slides the track to the simulated challenge. Running the race slides
  it back before the sprites move. Locked chip totals remain visible through results
  and refresh when betting opens. Reduced motion skips the slide and walk.

## 2026-12-26: Chip standings above the controls

  its own scale. Host controls sit at bottom right and stack below on narrow screens.

## 2026-12-26: Playable math challenge

- Four teams of five to ten. The one-player-per-team option is for quick tests.

  Closing betting slides the track to the simulated challenge. Running the race slides
  it back before the sprites move. Reduced motion skips the slide and walk.

- Challenges are simulated. Planned formats are cumulative math over 20 seconds,
  configurable trivia (Tamil cinema, Tamil music, science), drawing a shared prompt and
  voting, and 10 seconds of memory exposure (5×5 grid, phone number and other puzzles).


Select a team size and payout mode, then start a new race. Lock a phone ticket, fill
other players, close betting, and adjust the simulated scores before running the round.
Switch phones before filling to enter several tickets by hand.

## 2026-12-26: Automatic starts and team columns

Choose the human player before closing betting. Start math begins a shared 3, 2, 1
countdown and then 30 seconds of play. The phone has the full deck up front.

The host shows rank, correct answers, attempts and progress for every player.
Ties share a rank, with roster order inside each tie. The scroll position stays put.
The host batches changes about every 300 ms and skips sliding under reduced motion.

Select a team size and payout mode, then start a new race. Lock a phone ticket, fill
other players and close betting. Start math or adjust the simulated scores for other
challenges. Switch phones before filling to enter several tickets by hand.

## 2026-12-26: Automatic race and lower tie awards

After time expires, Run race submits the four totals to the existing settlement path.

Non-math challenges still need simulated scores.

Eight rounds award 4/3/2/1 steps by place. Shared places skip the next place.

## 2026-12-26: Four rounds

- Math is playable in rounds 1 and 5. Trivia, drawing and memory still use
  simulated scores.

results stay up for ten seconds before the next bets open. Round eight stays on
the final standings.

Each of eight rounds adds one race point plus one for each team beaten. Distinct

to each winning race ticket, rounded to the nearest chip, of stake × (8 − round) / 7.

## 2026-12-26: Tamil trivia round

- The four rounds are Math, Trivia, Memory and Art, in that order. Math is playable.
  The other three still use simulated scores.


## Trivia design (planned)

Teams advance independently through the same 25 questions using one answering
phone per team. For a Tamil-only set, draw five distinct listed years per decade
from the 1980s through the 2020s. Use the [annual Tamil film table](https://en.wikipedia.org/wiki/Tamil_cinema#Highest-grossing_Tamil_films_by_year)
to shortlist titles and verify roles against each film’s cast. Alternate actor
and actress questions and name the character to disambiguate ensemble casts.


Other challenges use simulated scores.

## 2026-12-26: Playable Memory

- The four rounds are Math, Trivia, Memory and Art. The first two are playable.
  Memory and Art use simulated scores.

In the playground controls, Dev · End round stops Math or Trivia at the current

Memory and Art use simulated scores. After the phone countdown, the host has

## 2026-12-26: Playable Art

- The four rounds are Math, Trivia, Memory and Art. The first three are playable.
  Art still uses simulated scores.

Art uses simulated scores. After the phone countdown, the host has
ten seconds to edit the totals before the race runs, or can run it early.

## 2026-12-26: Simultaneous drawing and sequential ballots

## Art

The host announces one randomly chosen artist per team for five seconds.
All four artists get the same prompt on their phones. During the 60-second
drawing window, the host shows the timer and Deets and Happy playing fetch.
The phone keeps each artist's strokes in a fixed 800×600 coordinate system.
Pointer capture and touch handling apply to the drawing surface. The tools
move beside the canvas in landscape. Undo can restore a cleared drawing.

The host then displays four drawings in a 2×2 grid with live vote counts.
Every non-artist can vote for any one team, including their own. The phone
shows the prompt and matching thumbnails. Voting closes after 20 seconds
or when all eligible players vote. In a four-person test everyone draws,
so no votes are possible and all four teams tie. Otherwise the most votes
win Art. Race points use the existing placement rules. The gallery remains
visible during the ten-second score hold before the final race.

The mock switches to the selected team's artist, then to a voter. Use the
phone picker to draw for other teams or vote as other eligible players.
The mock supplies sample sketches for untouched opposing teams and random
votes for unattended phones. Drawings and votes stay in memory.

In Art, Dev · Show drawings advances to voting. Dev · End round closes voting
with the current totals.

## 2026-12-26: Final standings and personal recaps

  The finish celebrates the leading team and the individual with the most chips.

## 2026-12-29: Standalone drawing default

## Decisions from 2026-12-26

Games → DeetsParty opens `/party/`, reserved for rooms (his call, 2026-12-26).
It links to the [local playground](http://localhost:8787/party-dev/).
Only the playground loads `party-dev/party.js`. Game modules stay in `party/`.
The host display and one switchable phone share a single in-memory game. Refresh resets it.
There is no room service yet. See [the retired draft demo](archive/ball.md) for the
host and phone precedent. Revisit [the shared game shell](games.md) before wiring rooms.

It deals 15 prompts without replacement before reshuffling for larger teams.

Aditya chose an individual drawing playground before multiplayer rooms. The original race is available with the race query flag.

## 2026-12-29: Joined players and host preview

Set the total to 6–80 players, initially 40. Choose a phone from the picker
or click a roster name. Each player can edit their unique display name and
optionally choose Team 1–4. Dev · Assign teams distributes the roster evenly
for testing. Clear teams returns everyone to individual play.

The player preview loads the real `/party/` header, navigation and settings
in a same-origin frame. Only the preview replaces the room placeholder with
player controls. The host, phone picker and viewport controls stay outside.
The default viewport is 390 × 844 CSS pixels. Choose another size or rotate
without reloading the game. A narrow container scrolls instead of scaling
the phone down. Site links open in another tab so the game stays available.
Check browser bars, safe areas, the keyboard and touch on physical phones.

Aditya asked for the count to follow joins, a desktop host frame and a smaller player header.

## 2026-12-29: TV preview and team stacks

the phone picker to save edits or join again as another player. The × on
the host removes a player and frees their name. The host count follows
the roster (his call, 2026-12-29). Start game opens at six players.

Aditya requested grouped players and removed the kick control for in-person play.

## 2026-12-29: Anonymous room lobby

Games → DeetsParty opens `/party/`, reserved for rooms. It links to
[the playground](../party-dev/index.html). One in-memory game drives a TV
and a switchable phone. Refresh resets the room. There is no room service yet.
See [room flow](ideas/party-room.md) for the separate multiplayer proposal.

The lobby has a Worker. Drawing is still simulated.

## 2026-12-29: Automatic teams and multiplayer drawing

[The drawing playground](../party-dev/index.html) remains a separate
in-memory game. Its host and switchable phone share the live lobby's card
renderer, form and TV controls. Refresh resets the playground. The live
room stops at roster lock while multiplayer drawing is still pending.

The lobby starts empty. Choose New phone, enter a unique display name,
optionally choose Team 1–4 and tap Join. Each join adds one player. Use

The lobby stacks cards in four columns with team counts and matching
borders. Players without a team share a row underneath. Moving teams
glides the existing cards to their new positions. Reduced motion skips
the glide. Dense rosters tighten spacing, then scroll if necessary.

Automatic joins replace the initial picker. The local room service now runs the drawing game.

## 2026-12-30: Trivia

Parked for after Drawing · [Jeopardy board, phone controls and question bank](ideas/party-jeopardy.md).

The placeholder board is playable in the playground.

## 2026-12-30: Small room testing

With at least six players, Start game locks the roster and begins drawing.

Everyone draws once on the same clock. For n players, make ceil(n/4) sets of
four, then remove one slot from each of the first 4 × ceil(n/4) − n sets.
Six is the smallest roster that supports sets of three or four with voters.

  Each player outside that set can vote once. Even a full ballot gets its full time.

Drawing now supports any nonempty room for testing.

## 2026-12-31 — NYE game content

Each set shares one prompt. A game uses up to 20 of the 42 prompts.

Play again retains the roster, shuffles the groups and excludes all prompts
from the preceding game. Return to lobby allows edits. Close room resets
the local playground. Run `node party/engine.js` for checks.

## 2027-01-01: Shared Party lobby and room scores

After Drawing, try the [trivia board and quizmaster phone](ideas/party-jeopardy.md).

Start game locks the roster and begins drawing once anyone has joined.

Start game opens at six
players.

One to four players share a prompt.

  may instead vote for another drawing. A solo test has no votes. Even a

  Final team ranks still use averages. Reduced motion shows the settled list immediately and

Play again retains the roster and shuffles the groups.

Replaced to support phone hosting, independent starts and cumulative team scores.

## 2027-01-01: Two-game standings and inline confirmation

The room keeps team scores between games (his call, 2027-01-01).

Replaced for two-way game transitions and in-button confirmation.
