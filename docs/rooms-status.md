---
status: live
sources: [deetsmusic/index.html, deetsmusic/strings.js]
updated: 2026-12-13
---
# The Rooms status row on the DeetsMusic page

> **Live.** The row is monitored: `GET https://support.deets.solutions/status?app=deetsmusic-rooms`
> answers `monitored: true`, status `up` (checked 2026-12-13). It watches the rooms worker,
> `rooms.deets.solutions` (repo [DeetsMusicRooms](https://github.com/deets-137/DeetsMusicRooms),
> design in `../DeetsMusic/docs/integrations/ROOMS.md`). This doc is the site's side only — one
> row in the DeetsMusic page's Status box, with its own dot, word, line and strip. The page
> loops over every `[data-dm-status-row]` and asks `/status?app=<id>` for each
> ([support.md](support.md), "The page"); `?mock` serves the row as healthy in every mode but
> `empty`. The setup steps are in
> [archive/rooms-status-history.md](archive/rooms-status-history.md).

**Terms used here.** **Rooms** — DeetsMusic's listening rooms: several copies of the app
follow one queue and one clock, each playing through its own Apple Music subscription.
**The worker** — `deetsmusic-rooms`, on `rooms.deets.solutions`. **The row** — a line in
the Status box: a dot, a subject, a word, a lead line and the six-hour strip.

---

## 1. What the row is watching

`GET https://rooms.deets.solutions/health` — the same shape the other two rows probe.

```json
{ "ok": true, "v": 1, "minV": 1 }
```

Three things make it safe to probe every five minutes:

1. **It answers before the rate limit.** The worker limits `POST /room`, `peek` and the
   socket join to 30 per minute per IP; `/health` is checked first, so the cron never
   spends that budget. (This is the same rule the installer row needed: the cron's
   in-process probe has no client IP of its own.)
2. **It touches no room.** No Durable Object is woken, nothing is written, and no room
   code, member name or queue is read. The reply is three constants.
3. **It reports the kill switch.** While the worker's `KILL_ROOMS` var is set, `/health`
   answers **503** with `{"ok": false, "reason": "off"}` — so switching rooms off shows as
   a red dot rather than a green one over a closed door.

Unlike the other two rows, this probe is a **real fetch across the edge**, because the
worker is a different worker on a different custom domain. So this row, alone of the
three, does see DNS and the edge — if it goes red while the other two are green, the
network between Support and Rooms is a live suspect.

---

## 2. What was set up

Three changes, no new JavaScript (the step-by-step, with the exact SQL and markup, is in
[archive/rooms-status-history.md](archive/rooms-status-history.md)):

- **The D1 row** in DeetsSupport's `apps` table: id `deetsmusic-rooms`, label "DeetsMusic
  rooms", `health_url` `https://rooms.deets.solutions/health`, `sort` 2 (under the
  Gatekeeper at 0 and the installer at 1). The cron probes it every five minutes.
- **The markup block** in `deetsmusic/index.html`, `[data-dm-status-row="deetsmusic-rooms"]`,
  under the installer row: the same block as the other rows with two attributes changed.
- **One string**, `statusSubject_rooms` in `deetsmusic/strings.js` (his words, 2026-09-17).
  The words under the dot and the strip legend are shared by every row.

---

## 3. What the dot means here

This is the part worth getting right, because "down" means something different for rooms
than it does for the other two rows.

| Reading | What is true for someone using DeetsMusic |
|---|---|
| **Up** | Rooms can be started and joined. |
| **Down** | **Rooms stop, including rooms already playing.** The worker keeps the clock, so when it is unreachable the apps in a room go quiet at the end of the song they are on and wait. Everything else in DeetsMusic keeps working — the library, playback on your own, playlists, the mint. |
| **Down, while the other two are up** | Only rooms are affected. Nobody's music stops unless they are in a room. |
| **Off (`KILL_ROOMS`)** | Deliberate. New rooms are refused and new members cannot join; rooms already running are left alone to finish. The dot reads down, and the reason in the strip cell is the 503. |

That "including rooms already playing" line is the one a visitor most needs, and the row
cannot say it — a status row is a dot and a word. If the box ever grows a sentence per
row, this is the sentence for this one. **Aditya's words, not mine, when it does.**

---

## 4. What the site must NOT show

The worker knows every live room's code, its members' display names and its queue. **None
of that belongs on a status page**, and `/status` never carries it: the row shows a dot, a
word and the check history, exactly like the other two. There is no room count on the
page, and the worker exposes no route that would give one.

A room code is the only thing protecting a room — eight characters, unlisted, no directory
(`../DeetsMusic/docs/integrations/ROOMS.md` §6). A "rooms live now" number would be harmless; a list
would not be. Do not add one without deciding which it is.

---

## 5. If the row goes red

1. `curl https://rooms.deets.solutions/health` — a 503 with `"reason": "off"` is the kill
   switch, not a fault. Clear `KILL_ROOMS` in the worker's `wrangler.jsonc` and deploy.
2. `npx wrangler tail deetsmusic-rooms` from the DeetsMusicRooms repo.
3. `node scripts/check.mjs https://rooms.deets.solutions` in that repo drives the whole
   protocol against the live worker — 28 checks. Note that two runs inside a minute trip
   the worker's own IP limit and the second will report failures: that is the guard
   working, not a fault.
4. Cloudflare dashboard → Workers → `deetsmusic-rooms`. The free-tier limit it reaches
   first is SQLite rows written (`../DeetsMusic/docs/integrations/ROOMS.md` §3.2), which is about 200
   evening-long rooms a day.

---

## 6. Not in scope here

**Rooms on the site** is its own project: the rooms web port is set to replace the Radio tab
([rooms-web.md](rooms-web.md); Radio is retiring and not maintained). That work is not part of
this row. This doc covers only the status row, which reads `/status` and never talks to the
rooms worker itself. (Its 2026-09-17 note, from when the site was out of scope for rooms, is in
the history file.)
