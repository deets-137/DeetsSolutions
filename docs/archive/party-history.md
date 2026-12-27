---
status: archived
sources: []
updated: 2026-12-26
---
# DeetsParty history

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
