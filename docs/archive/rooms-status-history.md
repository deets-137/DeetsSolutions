---
status: archived
sources: []
updated: 2026-12-13
---
# Rooms status row — the setup steps and the original notes

> Archived 2026-12-13 from [rooms-status.md](../rooms-status.md), which now describes the live
> row and keeps only a record of what was done. Below, word for word: the doc's opening note
> (2026-09-17), its §2 step by step, and its §6 as written before Rooms was set to replace the
> Radio tab. Links repointed to `../`.

## The opening note (2026-09-17)

> **Written 2026-09-17. The site side was built the same day** — §2b's markup is in
> `deetsmusic/index.html`, §2c's string is in `deetsmusic/strings.js` (approved by him the
> same day, no `[ph]` left), and `?mock`
> serves the row as healthy in every mode but `empty`. **§2a, the D1 insert, has not been
> run**, so the row reads "Not monitored" until it is. The worker it watches
> **is live**: `rooms.deets.solutions` (repo
> [DeetsMusicRooms](https://github.com/deets-137/DeetsMusicRooms), design in
> `../DeetsMusic/docs/integrations/ROOMS.md`). This doc is the site's side only — one more row in the
> DeetsMusic page's Status box, with its own dot, word, line and strip.
>
> It is **one insert and a paste**: one D1 row, one markup block, one string, and no new
> JavaScript. The page already loops over every `[data-dm-status-row]` and asks
> `/status?app=<id>` for each ([support.md](../support.md), "The page").

## 2. The three changes

### 2a. One D1 row in DeetsSupport

The cron probes every app that has a `health_url` ([support.md](../support.md), "What we
store"). Adding the row is the whole of the worker-side work:

```sql
INSERT INTO apps (id, label, health_url, sort)
VALUES ('deetsmusic-rooms', 'DeetsMusic rooms',
        'https://rooms.deets.solutions/health', 2);
```

```bash
npx wrangler d1 execute deets-support --remote --command "INSERT INTO apps (id, label, health_url, sort) VALUES ('deetsmusic-rooms', 'DeetsMusic rooms', 'https://rooms.deets.solutions/health', 2);"
```

`sort` 2 puts it under the Gatekeeper (0) and the installer (1). Checks start on the next
five-minute tick, and the strip fills over six hours; until then the row reads
`statusEmpty` on its own.

### 2b. One markup block in `deetsmusic/index.html`

Paste under the `deetsmusic-installer` row. It is the same block with two attributes
changed — nothing new to style, and `deetsmusic.js` picks it up with no edit:

```html
<div class="dm-status__row" data-dm-status-row="deetsmusic-rooms">
  <div class="dm-status__now">
    <span class="dm-dot" data-dm-status-dot data-state="unknown" aria-hidden="true"></span>
    <span class="dm-status__subject" data-s="statusSubject_rooms"></span>
    <span class="dm-status__word" data-dm-status-word></span>
  </div>
  <p class="dm-lead" data-dm-status-line hidden></p>
  <div class="dm-strip" data-dm-strip aria-hidden="true" hidden></div>
  <div class="dm-strip__legend" data-dm-strip-legend aria-hidden="true" hidden>
    <span data-s="stripOld"></span><span data-s="stripNow"></span>
  </div>
</div>
```

### 2c. Strings in `deetsmusic/strings.js`

One new string — the row's subject, **approved by Aditya in chat on 2026-09-17**:

```js
statusSubject_rooms: "DeetsMusic rooms:",
```

The words under the dot (`status_up`, `status_degraded`, `status_down`, `status_unknown`)
and the strip legend are already written and shared by every row.

## 6. Not in scope here (as written 2026-09-17)

The **Radio tab moving onto this worker** is a separate, older plan and is **not part of
this row** — see [HANDOFF.md](../HANDOFF.md), "Next up". DeetsMusic decided on 2026-09-17
that the site is out of scope for rooms (`../DeetsMusic/docs/integrations/ROOMS.md` §13), so the Radio
tab keeps its own worker and its own name until this site decides otherwise. This doc adds
a status row for a worker the site does not otherwise talk to.
