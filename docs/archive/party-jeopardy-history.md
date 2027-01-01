---
status: archived
sources: []
updated: 2026-12-30
---
# DeetsParty trivia history

## 2026-12-31 — Custom awards

4. **Judge.** The host can award any team the full tile value, including on a
   steal, or choose nobody. Passing alone awards nothing. Record one outcome
   per tile. A correction should replace the previous award without moving
   the turn again. Undo pass restarts the previous attempt. History allows corrections.

`Answer A | 200`. That gives 25 playable questions and 7,500 available points.

## 2026-12-30: Initial plan

Design only. Wait for the other session to finish [Drawing](../party.md#results)
and for Aditya to resume this work. Start with a complete placeholder board.
The family's questions can arrive later. This is separate from the original
race playground's Tamil cinema trivia.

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
4. **Judge.** The host can award any team the full tile value, including on a
   steal, or choose nobody. Passing alone awards nothing. Record one outcome
   per tile. A correction should replace the previous award without moving
   the turn again. Suggested controls include undo and question history.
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

Proposed route `/party/admin/`. Follow the [DeetsMusic admin](../support.md#the-admin-page)
sign-in pattern. The Party Worker should verify Aditya's Deets account and
room authorization for each privileged action. Keep regular Drawing rooms
anonymous. The current [room rules](party-room.md) give the creating browser
sole control. This proposal adds a trivia controller while preserving laptop
ownership. A player seat, code or public QR grants no admin access.

Proposed flow: associate the laptop's room with Aditya's account so his
signed-in phone can find it automatically. Resolve how to authorize that
association for an anonymously created room before building it. Keep
unrevealed answers out of public site files and audience messages. Only the
authorized controller needs the current answer before reveal.

## Question bank

Use a local bank with categories A through E and values 100, 200, 300, 400
and 500 in each. For example, category A at 200 has `Question A | 200` and
`Answer A | 200`. That gives 25 playable questions and 7,500 available points.
The game must work with this bank alone.

Aditya and family will fill the [Jeopardy tab](https://docs.google.com/spreadsheets/d/1MeYGgt10HjQAhmkGkyEfxNnjcQTxCjiZMGv3POYRrYg/edit?gid=305005100#gid=305005100).
The blank template was checked on 2026-12-30. Preserve its layout.

| Range | Meaning |
| --- | --- |
| A1:G1 | Points, Field and five category headers |
| C2:G2 | Family's category names |
| A3, A5, A7, A9, A11 | Values in ascending order |
| B3:B12 | Alternating Clue and Answer labels |
| C3:G12 | Each clue sits directly above its answer in the same column |

An optional offline script can later convert an export into the same bank
format. Validate all five names, expected values and 25 complete pairs before
replacing the bank. Keep real family content private. No in-game import,
admin import UI, Google connection or required generation step.

## Deets and Happy on TV

Use only Aditya's existing hand-drawn frames (his call, 2026-12-30).
No AI-generated frames or additional artwork. Reuse [the fetch scene](../../party/fetch.js)
and existing sprite strips. Keep the phone focused on controls. These are
optional staging ideas, and quiet idle poses are enough.

| Moment | Existing animation to try |
| --- | --- |
| Transition and board | Deets idles while Happy sits or walks along the bottom edge. |
| Tile selection | Aim Deets' existing ball throw at the tile, then open the clue. |
| Answering | Happy walks toward the ball alongside the visible clock. Reverse direction on steals. |
| Pause or timer off | Happy sits or idles. Resume from the saved clock position. |
| Reveal | Happy retrieves and drops the ball. Use existing confetti for an award. |
| Results | Reuse the fetch loop. |

Drive movement from the game clock. Never delay a host action for animation.
Keep scores and text clear, and use static poses with reduced motion.

## When work resumes

1. Recheck the finished Drawing results, timer and room protocol in both
   repositories. Follow [game change radius](../games.md#change-radius--read-this-before-you-edit).
   Prototype one full turn in the playground with the placeholder bank.
2. Settle the remaining questions with Aditya before depending on them.
   - At zero, should the clock alert the host and wait for a ruling
     (suggested for an answer already in progress), or advance automatically?
   - Who picks first? Four teams split 25 picks 7/6/6/6. Giving the last
     Drawing team first pick was suggested. Decide how to handle unassigned
     players and teams left empty when the quizmaster steps out.
   - Keep separate results or combine games? Drawing averages up to 1,000
     points per team. Agree on weighting before combining scores.
3. Share turn rules across playground and Worker. Check wraparound, all teams
   passing, full steals, overrides, duplicate taps, pause/off, the last tile
   and the manual reveal exit. Test real reconnects, private answers and
   unauthorized controls with the Worker and player phones disconnected.

The playable placeholder round supersedes this plan.

## 2026-12-30: Small room testing

- **Full night.** Join on the phone and add simulated players to reach six or
  more, or use mocks alone. Select the future quizmaster's phone before Start

Drawing now supports any nonempty room for testing.

## 2026-12-31 — NYE game content

Use a local bank with categories A through E and values 100, 200, 300, 400
and 500 in each. For example, category A at 200 has `Question A | 200` and
`Answer A | 200`. The 25 tiles have a combined face value of 7,500 points.
The game must work with this bank alone.

Aditya and family will fill the [Jeopardy tab](https://docs.google.com/spreadsheets/d/1MeYGgt10HjQAhmkGkyEfxNnjcQTxCjiZMGv3POYRrYg/edit?gid=305005100#gid=305005100).
The blank template was checked on 2026-12-30. Preserve its layout.

In the private DeetsParty repo, optional `import_quiz.py` converts a CSV
export to an ignored Worker input. The playground keeps its placeholders.
No runtime Google access or spreadsheet edits.

## 2027-01-01: Shared Party lobby and room scores

# DeetsParty · Jeopardy after Drawing

Open [/party-dev/](../../party-dev/index.html). No account needed.

In [connected rooms](party-room.md), the laptop opts in at Drawing results.
On the same phone used for Drawing, sign in to the owner account and tap
Host on this phone. Controls open in the existing room without a second join.

every `POST /quiz/CODE`, then checks epoch, match and Drawing seat token.

and the others six. Trivia scores start at zero and have a separate leaderboard.

The limit keeps the sum of 25 awards within safe integer range.

Replaced to support phone hosting, independent starts and cumulative team scores.

## 2027-01-01: Two-game standings and inline confirmation

  teams. End game returns to the lobby. Only the full flow offers Drawing results.

  speed this up. Choose Continue to trivia on the leaderboard. The phone

  choose Show results. End game on the TV returns to the lobby.

Replaced for two-way game transitions and in-button confirmation.
