---
status: built
sources: [party-dev/nye.mjs, party/quiz.mjs, party/quiz-ui.js, party-dev/drawing.js, party/match.js, party/rooms.js, party/fetch.js, party/checks.cjs]
updated: 2027-01-01
---
# DeetsParty · Jeopardy

## Try the playground

Open [/party-dev/](../../party-dev/index.html). No account needed.

- **Direct start.** Join at least two players, select a phone and choose
  Jeopardy from the TV or phone lobby. Start game opens setup with the same
  teams. After the last question tap Show results. Continue to Drawing on
  the TV or quizmaster phone starts Drawing with the same players, teams
  and cumulative scores. End game returns to the lobby.

- **Full night.** Join on the phone and add two simulated players for a
  three-person test, or use mocks alone. Select the quizmaster phone before Start
  game. Draw, vote and finish all sets. Drawing's early advance controls can
  speed this up. Choose Continue to Jeopardy on the leaderboard. The phone
  switches back to the original player, labelled Quizmaster. Switch to
  another seat to check the passive view.
- **Shortcut.** Test trivia with mocks fills the lobby to at least eight
  players and uses the selected phone or the first player.
- **Setup.** Confirm at least two teams and tap Open board. Teams with players
  besides the quizmaster are checked by default. Solo players can play aloud
  with a team. These choices leave Drawing's roster alone. From the full flow,
  Return to Drawing results works until the board opens.
- **Try a steal.** Pick A, then 200. Only the phone should show the answer.
  Pass twice, award another team, correct the score and return to the board.
  Check that the next picker follows the original picker. After all 25 tiles
  choose Show results. If Drawing already finished, check the combined
  standings. End game on the TV returns to the lobby.

## One room, two games

Aditya creates the room on the laptop connected to the TV, joins on his phone
and plays Drawing like everyone else. Keep Drawing's laptop controls and his
Drawing results. At the leaderboard, offer a host-led transition to the board
without a lobby reset, another QR scan or a fresh team assignment.

Aditya becomes quizmaster and stops competing. Everyone else can put their
phones away, even disconnect. Teams pick aloud, discuss and answer aloud.
The TV stays audience-facing. Only the quizmaster needs a phone.

## Running one question

The selection flow, rotation, scoring overrides, clocks and manual reveal exit
are Aditya's decisions (2026-12-30).

1. **Board.** Show five categories, five values each, used tiles, team scores
   and the picking team on TV. On mobile show the current picker with a team
   selector, scores, progress and five large category rows with remaining
   counts. Tap a category, then a value. Allow going back. Disable exhausted
   categories and spent values. A spent value can show who won it or that
   nobody scored. Browsing on the phone leaves the TV alone.
2. **Question.** Selecting an unused value shows the category, value, clue,
   answering team and numeric countdown on TV. Start 45 seconds when the clue
   is readable. The phone also shows the private answer, attempt order and
   large buttons to award the current team or pass to the named next team.
3. **Pass.** Keep the clue visible. Move to the next team in the fixed order,
   wrapping once. Give each steal 15 seconds. Each team gets one attempt.
   Remove Pass after the last attempt. Keep the original picker unchanged.
4. **Judge.** Tap to award the full tile value, choose another team, or
   give no points. Custom points lets the quizmaster choose one team and
   any positive whole amount, even above face value. The current answerer
   is selected initially. Passing alone awards nothing. Undo pass restarts
   the previous attempt. Correct score and History replace the single outcome
   without moving the turn. Choosing a standard team button restores face value.
5. **Reveal.** Show the answer on TV with the recipient, points and updated
   score, or a neutral no-award result. Leave time for discussion. Only the
   host advances back to the board, even with timers enabled. After the last
   reveal the host advances to results.

Track the picker, current answering team and award recipient separately.
Advance the picker exactly once from the original picker, regardless of
passes, steals, overrides or no award. For example, in Orange → Blue → Green
→ Purple order, Blue picks for 400, Green passes after Blue, and Purple
earns 400. Green still picks next. If the host credits Orange instead,
Green still picks next.

Reuse Drawing's pause, resume, timer off/on and early advance behavior.
Pause preserves remaining time. Advancing while paused starts the next
attempt with its full clock. Timer off keeps transitions manual until enabled
again. The reveal never has a countdown.

## Mobile admin and room access

In [connected rooms](party-room.md), join as a player and sign in as the owner.
Open Host on this phone to choose a game, run Drawing's clock, advance stages,
replay, continue to trivia or end Drawing. The owner can draw and vote as usual.
In Jeopardy setup, tap Host on this phone to claim quizmaster controls.

The Party Worker verifies the DeetsAccounts session and primary owner for
every `POST /quiz/CODE`, then checks epoch, match and player seat token.
The first authorized sync binds the controller to that seat. Only the private
reply includes the current answer before reveal. WebSocket snapshots carry
the public view. Changes require the current revision. Refresh restores the
controller through the seat and a fresh authorized sync. The laptop retains
room ownership. See the private Worker README for required secrets.

The private view advertises `maxPoints`. Older Workers omit it, so the phone
hides custom awards until the Worker supports them. The optional `points`
on `award` and `correct` lives in the tile history. Missing amounts use the
bank value. The limit reserves space for the opening scores and 25 awards within safe integer range.

## Question bank

The [NYE board](https://docs.google.com/spreadsheets/d/1MeYGgt10HjQAhmkGkyEfxNnjcQTxCjiZMGv3POYRrYg/edit?gid=305005100#gid=305005100)
has 25 tiles worth 7,500 points at face value. The public playground includes
the full answer key by request. Live room broadcasts still withhold answers
until reveal. The A–E placeholders remain available for isolated rules tests.

| Range | Meaning |
| --- | --- |
| A1:G1 | Points, Field and five category headers |
| C2:G2 | Family's category names |
| A3, A5, A7, A9, A11 | Values in ascending order |
| B3:B12 | Alternating Clue and Answer labels |
| C3:G12 | Each clue sits directly above its answer in the same column |

The public snapshot lives in `party-dev/nye.mjs`. It uses the shape returned
by `import_quiz.py` in DeetsParty. Keep the template layout. The import
corrects the spelling of Miscellaneous and preserves Category?. Run
`npm run vendor` in DeetsParty to generate `src/nye.json` alongside the
drawing prompt IDs. A private `src/family.json` overrides the Worker bank
if present. No runtime Google access or spreadsheet edits.

## Deets and Happy on TV

Use only Aditya's hand-drawn frames (his call, 2026-12-30).
[The fetch scene](../../party/fetch.js) keeps the pair still on the board.
Deets throws along the bottom strip. Happy walks with the visible clock
and reverses direction for steals. Pause and manual mode use sitting poses.
Reveals and results use fetch, with team confetti for an award. Reduced
motion uses still poses. Nothing waits for an animation.

## Defaults to playtest

At zero the display waits for the host's ruling. The first active team starts
unless the host changes the picker. With four teams the first gets seven picks
and the others six. Trivia adds awards to the opening room scores. Corrections
replace the original award. End game saves the corrected totals even mid-board.
Ties share rank. Test on physical phones and a TV before game night.
