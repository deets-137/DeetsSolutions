---
status: archived
sources: []
updated: 2026-12-13
---
# Deets accounts — history

> Moved verbatim from [accounts.md](../accounts.md) on 2026-12-13: phase 1's framing, where the button used to live, and the "Beyond phase 1" build log. The live doc describes the current state. Line numbers are from `accounts.md` at commit `de50f0d`.

## Phase 1's framing (lines 12–15; its "no game worker changes" stopped being true when seats gained the uid)

Phase 1 was **auth only**; the profile page (`/profile/`, "The profile
page" below) is the first thing built on top of it. Still true either
way: **no game worker changes** — `games/table-do.js` and both vendored
copies are untouched, so signing in cannot break a live table.

## The button, before the dock and the phone header (lines 178–187)

Injected at runtime into the header's **second row**, left of Vibe
(2026-09-14; it lived in the Games dropdown before). On desktop the header
is a grid whose row 2 has zero height, so Sign in + Vibe hang into the gap
above the page content without moving it. The button sits at the left
edge of a fixed-width slot (`.header-account`), so a signed-in name never
shifts it or Vibe; a long name ellipsizes. Below 56rem the slot is hidden
and the mobile menu's copy is the control. It is *not* hardcoded into
markup, because the header is duplicated in every page's HTML and a static
button would need adding to all of them and keeping in sync forever.
`controls.js` already establishes runtime nav injection.

## The mobile menu append, before buildNavMenu walked the groups (lines 200–202)

**The mobile menu needs its own append.** `buildNavMenu()` clones
`a[data-nav-core]` — a `<button>` won't come along, so without this the
control silently vanishes below the 56rem breakpoint.

## Beyond phase 1 (lines 302–326)

**Built (2026-07-27): seats carry the account uid.** Not via an `auth`
field on `join` as first sketched — the `ds_sess` cookie is scoped to
`.deets.solutions`, so it already rides the WebSocket upgrade to every
game worker; the DO verifies its HMAC against the shared
`SESSION_SECRET` and tags the seat. Cross-device seat reclaim falls out
of that ([games.md](../games.md), "Identity and rejoin" — dark seats only,
kick severs, uid never broadcast).

**Results and stats — SHIPPED 2026-07-29, live.** Finished
tables POST themselves over a service binding under an idempotency key of
`game:tableId:rematchIndex`, and D1 grew six tables for the outcome, the
occupancy and the event stream. The verified per-seat uid the reclaim work
added is exactly the hook they hang on.

Two things the design pass changed from the sketch above. A table where a
seat changed hands is **not** flagged unrated — `unrated` is a verdict, and
a verdict baked into a row is one you can't revise; the spans ledger records
the occupancy as fact and lets any read-time policy decide. And the uid
turned out to be **deleted from a seat on every departure path**, so
attribution had to be recorded as it happened rather than read at game over.

**See [stats.md](../stats.md)** for the standings model, the schema, and what
each engine counts. Still open there: the outbox sweep and Elo.
