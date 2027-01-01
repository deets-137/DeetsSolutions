---
status: live
sources: [party-dev/index.html, party/index.html, party/lobby.js, party/rooms.js, party/rules.mjs, party/match.js, party/show.js, party/qr.js, party/engine.js, party/math.js, party/memory.js, party/art.js, party/finale.js, party/fetch.js, party/trivia.js, party/tamil.js, scripts/pull-trivia.py, scripts/trivia-tamil.json, party-dev/party.js, party-dev/drawing.js, party/midnight.js, party/midnight.css, party/skyline.png, party/party.css, party/strings.js, party/checks.cjs]
updated: 2027-01-01
---
# DeetsParty

Choose Drawing or [Jeopardy](ideas/party-jeopardy.md) in the same lobby.

## City at Midnight

The entry page, host and phone use Ocean and Moonlight. The playground
loads the same page in both frames. Its outer controls follow the site look.
Vibe is hidden inside DeetsParty. Saved theme and skin choices stay intact.

The center buildings come from `../DeetsMusicWindows/src-tauri/nsis/art/skyline.png`.
The phone and entry page show a still skyline. On the host, snow falls
throughout play and fireworks run in the lobby, ready, drawing, breaks and
drawing finale. Reduced motion or background motion off keeps the wallpaper
still. Fetch runs independently on the existing game clock.

## Drawing playground

Games → DeetsParty opens [the room lobby](../party/index.html). Create a
room on the host and join with its four-letter code or QR. The host can
lock the roster, reopen it and close the room. See [rooms](ideas/party-room.md).
Start game locks the roster once two players have joined (his call, 2027-01-01).
The TV takes no seat. A joined owner phone counts and can run Drawing while playing.
The shared game picker in `party/lobby.js` maps each option to a Worker command.

The entry panel pairs the room code and Continue button beside the host
action, stacking Join above Host in narrow layouts. Open `/party-dev/`
directly for the playground. The live entry page omits its link.

The multiplayer game and [the drawing playground](../party-dev/index.html)
share rules, the lobby, drawing tools, gallery and results. The playground
simulates other phones in memory. Refresh resets it. For real socket testing,
use the local Worker URL described in [rooms](ideas/party-room.md).

### Playtest

The playground opens on individual drawing (his call, 2026-12-29).
The lobby starts empty. Choose New phone, enter a unique display name
and tap Join. Each player receives a team automatically. After joining,
switch teams or choose No team while the lobby is open (his call, 2026-12-29). Use
the phone picker to save edits or join again as another player. The host
count follows the roster (his call, 2026-12-29). Both games need two players. Select a joined phone to try Host on this phone. The host has no kick control for this in-person game.

The four team stacks show counts and full-color outlines. Players without
a team appear as plain names below the divider. New cards fade in by join order.
The last fade starts within two fade durations, even for 80 players.
A team change glides the affected card. Dense rows resize together to
avoid overlap. Reduced motion skips both animations.

Show the total in the lobby heading and keep set numbers for voting and
reveals. Team headings pair a dot with the name and count. For DeetsParty,
use a full outline or a separate marker for team colors. Avoid single-edge
color accents on cards (his call, 2026-12-29).

Dev · Simulate joins below the host adds the requested number of local
players, up to 80 total for testing. Assign teams, Clear teams and Clear
simulated players only affect those simulated joins.

Both previews use the real `/party/` page in separate same-origin frames.
The host defaults to a 1440 × 900 laptop viewport scaled to fit, with a
100% view and two desktop sizes. The phone starts at 390 × 844 CSS pixels.
On phones the voting and results panel puts the clock beside the prompt,
with voting status and pictures below. Each picture has an inverted letter
at top left. Only the reveal adds the inverted vote count at bottom right.
During the five-second break the
phone keeps the clock and TV reminder. The host shows the next set number.
Change sizes or rotate the phone without reloading. The playground keeps
its controls outside both frames. Check touch, safe areas and browser
controls on physical phones once rooms are available.

Dev · TV view beside the desktop size shows the TV layout inside that
preview, keeping the phone and dev controls usable alongside it. Fullscreen
and Escape preserve the toggle. Host controls hold their label widths
through play and keep text and fill colors paired on hover.

Fullscreen on the host opens the TV layout immediately (his call, 2026-12-29).
DeetsParty | Drawing, the phase, timer and controls replace the site header,
navigation and account dock. The host fills the screen when the browser
allows native fullscreen. Otherwise it fills the tab and follows window
resizes, including manual maximization. Exit or Escape returns to the
selected preview size without resetting the game. The phone and mock
controls are outside the TV view.

Start game locks the roster. On start and rematch, spread each team's artists
as evenly as possible across sets. A team appears at most once per set unless
it has more players than there are sets. Spread solo players evenly too.
Shuffle the artists within each set and preserve assignments on reconnect.
Everyone draws once on the same clock. Divide the players as evenly as
possible into ceil(n/4) sets. Small rooms can start for testing (his call,
2026-12-30). Two to four players share a prompt. Five split into two and three.
Each set shares one of 20 NYE prompts from Drawing Prompts B2:B21.
The first six favorites shuffle ahead of the rest. Older room IDs still
resolve through the legacy prompt list.

- Get ready for 5 seconds, then draw for 2 minutes. Deets and Happy play fetch on TV.
  Happy starts seated on the grass. Deets walks in from the left. Both exit
  left in the last two seconds of drawing. If voting starts early, they
  finish leaving without delaying the ballot. The same grass and entrance
  return for the five-second break, with both leaving before the next vote.
  Reduced motion keeps the pair seated or standing still.
  Submit locks that phone’s drawing early and leaves a preview on screen.
  The TV counts explicit submissions. When everyone submits, a running timer
  advances to voting. Paused or manual play still waits for the host.
  The deadline or Start vote uses the latest sketches, including unfinished ones.
- Vote for 30 seconds per set. During voting and results the TV replaces the
  phase label with a heading like `1/4 | A cat in a party hat` above the gallery.
  Each anonymous drawing has its letter at top left and its running vote count
  at bottom right. Both invert the ink beneath them and use the skin's title font.
  Each player outside that set can vote once. With a single set, each artist
  may instead vote for another drawing. Even a
  full ballot gets its full time.
- Allow 45 seconds per set for the reveal and points tally. Show the counts
  on phones and highlight all tied leaders.
  When voting closes, show each artist's name in bold below their picture
  on both TV and phones. In the points list, show that name beside the
  team-colored dot. Keep the team names on the running totals.
  Confetti bursts from each winning picture on the TV unless nobody voted.
  The pictures then move into a list by descending points, ties in letter
  order. Each award appears beside the picture and adds to its team's running
  total. Solo players keep individual points only. These totals are sums.
  Room scores use the final averages. Reduced motion shows the settled list immediately and
  skips confetti and rolling numbers. Take a 5-second break
  before the next vote. The last reveal goes straight to the finale.
- Pause timer freezes the current clock while drawing and voting stay open.
  Resume timer continues from the saved time. Turn timer off makes every
  transition manual until turned back on, including on a rematch. The host
  can advance early in either mode. Advancing while paused starts the next
  stage with its full timer. End game returns to the lobby.

Switch phones during play to test other artists or voters. The selected
starting phone keeps its own sketch, even if blank. Untouched other phones
get sample sketches. Simulated players vote at random times while the vote
clock runs. Visit a phone before it votes to reserve it for manual play.
At close the mock fills in any remaining unattended votes.

### Results

Score each artist by straight vote share (his call, 2026-12-29). Divide votes
received by votes cast in that set and multiply by 1,000, rounded to the nearest
point. Zero votes cast gives everyone zero. Exclude abstentions. Three-person
sets have the same formula as four-person sets. Optional team standings average
members’ points, rounded to whole points. Equal points share a rank with
roster order for display. Show five drawings, all player ranks and individual
phone recaps.

The room keeps team scores across games and pairs (his call, 2027-01-01).
One completed Drawing and one completed Jeopardy, in either order, show
combined final standings. Drawing counts at its leaderboard. Jeopardy counts
when the host chooses Show results after the last tile. Ending early or
replaying the same game does not complete a pair. The next lobby start after
the combined standings clears the two completion flags and keeps the scores.
Each finished Drawing adds each team's rounded average once. Individual scores
and the reveal's running sums apply to that Drawing only. Ending Drawing before
the finale skips its contribution. Each Jeopardy award counts until corrected.
The lobby shows totals by team. Switching teams leaves previous points with
the original team. Closing or expiring the room clears scores.

Play again retains the roster and scores and shuffles the groups. Deal prompts absent
from the preceding game first. Reuse only as many as needed for larger
rooms and never repeat within a game. Return to lobby allows edits. Close
room resets the local playground. Run `node party/engine.js` for checks.

## Original race playground

Open `/party-dev/?race` for the previous
four-challenge mock. Its rules and test controls below apply only to that mode.

- Four equal teams. Enter a positive whole number of players per team.
  Deets and Happy walk to the right. Their inverted versions stand in for two future sprites.
- Players start with 100 chips. Each of four markets takes one team and one whole-chip
  amount, including zero. A player may pick their own team. First and last in the round
  use challenge scores. First and last in the race use final distance. Race bets stay
  locked until the finish, with better rewards for earlier calls.
- Each team starts in column one of ten with its name above the lane. Forward-facing
  idle frames bob at rest. The walk cycle plays during movement. Progress is continuous
  between column centers, scaled to the leader on the final round.
- The host heading shows a room code placeholder, the round number and the phase
  or challenge. Round bets sit beside the lanes and clear on payout. Final position
  bets accumulate in the lower left through the finish. Each pair of markets shares
  its own scale. Standings and controls sit to the right and stack below on narrow screens.
  The top five players and all four teams rank by balance plus unsettled stakes.
  Team totals include every member. Ties retain the original roster order.
  Closing betting slides the track to the challenge. Running the race slides
  it back before the sprites move. Reduced motion skips the slide and walk.
- The phone pairs a team dropdown with a numeric text field. The phone panel scrolls
  internally for long bet lists. Draft markers stay in source and are hidden here.
- All four rounds are playable in the local mock, in order of Math, Trivia, Memory and Art.

## Game copy

Keep host announcements short. Name the next event in countdowns, as in
“Race in 5s”. Give players a direct action on their phones, as in “Tap the
12 black tiles”. Use second person for feedback. Let Deets and Happy carry
the celebration. Draft copy stays in `party/strings.js` with a `[ph]` prefix.

## Math in the playground

When everyone locks or skips, the host shows the upcoming challenge and counts
down from 10. The phone then counts down from 3. Math starts automatically and
runs for 30 seconds. The phone has the full deck up front.
Each of addition, subtraction, multiplication, exact division, powers and polynomial
evaluation gets three questions and four choices per question. Each answer advances
immediately. A correct choice earns one point, with no deduction for a miss.
The number of choices below the answer varies independently of button order.
The other players answer automatically. Team scores sum correct answers.

Each team has a fixed column with a sticky team score. Players move vertically
within their team by correct answers. Ties share a rank and preserve roster order.
The host shows attempts and progress, keeps the scroll position, batches changes
about every 300 ms and skips sliding under reduced motion.
After the last pending answers settle or expire, the host shows the scores and
race points for ten seconds. The race runs automatically. Once movement finishes,
results stay up for ten seconds before the next bets open. Round four stays on
the final standings.

Simulate disconnect holds phone answers in memory. Clear it to replay pending answers.
The phone stops accepting taps at 30 seconds. Pending answers have three more seconds
to arrive. A retry cannot score twice or replace a choice. Refresh loses the queue.

## Tamil cinema trivia

The countdown names one randomly chosen phone per team. Every local seat is
treated as connected. The phone panel follows the chosen phone for the selected
team. The other three teams play automatically. A live room will need to check
connectivity before assigning phones and allow a replacement on disconnect.

After 3, 2, 1 the four teams get 120 seconds to work independently through the
same shuffled 25 films, five distinct years per decade from the 1980s through
the 2020s. Actor and actress questions alternate. Each prompt names a character
and gives four choices. The film title includes its release year in parentheses. A correct answer earns one point. Skip counts as a
completed question worth zero. The round ends at the deadline or when every
team finishes, then uses the same score hold, race and results timing as Math.

The host tracks completed questions vertically and orders teams left to right
by correct answers. The scale follows the furthest team. An up arrow marks
teams above the visible range. Each box shows correct over completed and
completed over 25. Narrow hosts use the full track width during trivia.

### Refreshing the film bank

The source is Wikipedia’s [annual Tamil film table](https://en.wikipedia.org/wiki/Tamil_cinema#Highest-grossing_Tamil_films_by_year).
Each generated row links to the film's cast. The browser loads the local bank.
Use Python 3 and curl from the repo root. Preview credits, review the character
pairs in the configuration, then regenerate. Use a fresh cache for each refresh.

```sh
cache=$(mktemp -d)
python3 scripts/pull-trivia.py scripts/trivia-tamil.json --cache "$cache"
python3 scripts/pull-trivia.py scripts/trivia-tamil.json --cache "$cache" --output party/tamil.js
node party/engine.js
```

Review changed credits before shipping and bump the bank's cache stamp in
`party-dev/index.html`. The pull checks the table, selected years and role matches.
It cannot establish which cast members are leads or resolve disputed grosses.

For another film industry, copy the JSON config and change the English Wikipedia
page, section ID, zero-based table columns and year range. Preview the new list.
Choose one actor character and one actress character per year, in that order.
Use aliases to merge name variants. Write to a separate bank. The parser expects
a year and film link per row and cast list items with “as” credits. Different
table or cast formats may need parser changes. Only the Tamil bank is loaded.

## Memory

One 10-second lead-in starts when betting closes. Each of three games gives
everyone 10 seconds to study the host, then hides the target for a 3-second
countdown before opening the phone controls for 20 seconds. A 10-second break
separates games. The schedule takes 129 seconds before the usual score hold.

1. Select the 12 black cells in a 5×5 grid. Tapping a cell again removes it.
2. Recreate ten digits displayed as a US phone number. Formatting is ignored.
3. Study five shapes, each in a different color. Their orders shuffle independently.
   Only after the display disappears does everyone learn which order to enter.

Each phone can revise its answer until the deadline. A matching black tile,
correctly placed digit or correctly placed sequence item earns one point, up to
27 per player. The host shows complete response counts during recall. Partial
answers count toward the team total. The mock simulates all other players.

Deets and Happy play fetch for each 23-second countdown and recall window.
Reduced motion holds a resting pose. The local PNGs under `party/fetch/` are
unchanged copies from `../DeetsMusicWindows/src/assets/skins/happy/` (Deets
throw and watch, Happy sit, run with ball and drop, grass and small ball).
The site already has the matching walk strip used for the outbound run.
The scene timing is local to `party/fetch.js`.

## Art

After a five-second introduction, everyone draws during the same 60 seconds.
The host shows the timer and Deets and Happy playing fetch. The mock shuffles
each team's roster and matches one player per team on each shared prompt.
It draws from the same prompt bank as the standalone game, reshuffling when empty.

The phone keeps each artist's strokes in a fixed 800×600 coordinate system.
Pointer capture and touch handling apply to the drawing surface. The tools
move beside the canvas in landscape. Undo can restore a cleared drawing.

The host displays one prompt's four drawings at a time in a 2×2 grid with
live vote counts. The four featured artists sit out that ballot. Everyone
else can vote once for any team, including their own. The phone shows the
prompt and matching thumbnails. Each ballot closes after 20 seconds or when
all eligible players vote. Between ballots the host shows cumulative team
totals for five seconds. Total votes across all prompts determine placement
for the final race. With one player per team nobody can vote and all teams tie.

Use the phone picker to draw or vote as other players. The mock supplies
sample sketches for untouched phones other than the selected human's and
random votes for unattended phones. Drawings and votes stay in memory.

## Finish

After the final walk and payouts, Deets presents the four teams by race
distance. Happy faces the scoreboard and backs up, pulling it by a braided
rope that follows his muzzle. This animation is exclusive to the race finale.
The scoreboard shows the five highest chip balances. The scrollable
leaderboard lists every player by settled balance and shows net changes.
Equal values share a rank, with roster order breaking display ties. Reduced
motion shows all standings immediately.

Switch phones to see each player's rank, balance, net change, chips bet,
payouts including bonuses, winning bets and refunds. The recap also shows
team placement, personal Math and Memory scores, team Trivia score and
votes for that player's drawing.

## Proposed room delivery

Start with the [room flow and open architecture questions](ideas/party-room.md).
The timed challenge proposals below come after the lobby.

The host display runs on a laptop connected to the TV. It takes no player seat.
The organizer joins on a phone like every other player (his call, 2026-12-26).

- Before the countdown, send each phone the question IDs, prompts and choices.
  Keep the key on the room server. Confirm readiness, estimate the server clock
  offset and announce one start and end time. Rejoins use the original deadline.
- Save each tap in a persistent phone queue before advancing. Send immediately
  and remove only acknowledged answers. Retry unacknowledged entries on reconnect
  in small batches. A final flush carries only missing entries.
- Derive identity from the authenticated seat. Deduplicate by room, round, seat
  and question, accept out-of-order arrivals and acknowledge exact retries.
  Persist accepted answers before acknowledging. Update totals once per new answer.
- Send batched score changes to the host and a snapshot on reconnect. Keep answer
  ingestion independent of host rendering. Freeze the results once before payout.
- The mock trusts local tap times. A real server cannot verify an offline tap time
  from the phone clock alone. Decide whether to allow a bounded grace window for
  casual play or enforce server receipt by the deadline before enabling live rooms.
  Test simultaneous submissions, reconnect bursts and lost acknowledgements against
  the actual service before claiming a room capacity.

## Race test settings

Dev · Simulate full game starts a new race with the selected team size and
payout mode. It plays all seats, including the displayed phone. Betting,
countdowns, each challenge stage, score holds, ballots and breaks each last
five seconds. Race animations keep their normal pace. The simulation stops
on the final standings. Dev · Stop simulation resets to regular betting.

In the playground controls, Dev · End round stops Math, Trivia or Memory at the current
score. Pending Math answers still get their delivery grace period. Dev · Skip wait
advances past the score or results hold without changing the automatic timing.

Select a team size and payout mode, then start a new race. Switch phones to enter
several tickets by hand. Choose the human player, simulate the others and lock or
skip to start the countdown. Close betting remains a shortcut for early starts.
In Art, Dev · Show drawings starts the first ballot. Dev · End vote closes
the current ballot and Dev · Skip wait skips the break between ballots.

Each of four rounds adds one race point plus one for each team beaten. Distinct
scores award 4/3/2/1. Tied teams take the lowest place they occupy, so a tie at
the top awards 3/3/2/1 and a four-way tie awards 1/1/1/1. The race uses cumulative
points. Round bets still use challenge scores, including all tied leaders or trailers.
Ties pay all matching picks. Pooled mode splits each market by winning stake, returning
stakes if nobody wins. Integer leftovers go to the largest fractional shares in ticket
order. Fixed mode returns three times a winning stake. In both modes add a house bonus
to each winning race ticket, rounded to the nearest chip, of stake × (4 − round) / 3.
These values are trial settings. Run `node party/engine.js` for settlement checks.
